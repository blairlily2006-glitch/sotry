const STORAGE_KEY = "dreamy-tales-app-v1";

const scenes = [
  { title: "夜色刚刚降临", text: "太阳把最后一抹金色，轻轻收进了山的后面。小满趴在窗边，数着天上一颗、两颗、三颗刚刚亮起的星星。", tag: "月亮与星空", image: "./public/assets/storybook-reference.png" },
  { title: "一封特别的信", text: "忽然，一只戴着蓝色邮差帽的小兔子，扑棱着耳朵落在窗台上。\\n「请问，小满在吗？月亮先生寄来了一封信。」", tag: "月亮与星空", image: "./public/assets/storybook-reference.png" },
  { title: "出发去找星星", text: "信里说，一颗迷路的小星星躲进了森林。小满披上软软的外套，和兔子邮差一起，沿着月光铺成的小路出发了。", tag: "月亮与星空", image: "./public/assets/paper-world-reference.jpg" },
  { title: "森林里的微光", text: "树叶间传来沙沙声，萤火虫提着小灯笼，为他们照亮前方。走了好一会儿，他们终于听见一阵细细的、像铃铛一样的哭声。", tag: "月亮与星空", image: "./public/assets/storybook-reference.png" },
  { title: "把星星送回家", text: "小满伸出手，那颗小星星轻轻落进掌心。「别担心，」小满说，「我送你回到月亮身边。」小兔子点点头，带他们搭上了云朵邮车。", tag: "月亮与星空", image: "./public/assets/paper-world-reference.jpg" },
  { title: "晚安，小小星星", text: "月亮先生把小星星安放回夜空。它闪呀闪，像是在说谢谢。小满也回到温暖的被窝里，闭上眼睛，梦见自己正乘着云朵，慢慢回家。", tag: "月亮与星空", image: "./public/assets/storybook-reference.png" }
];

const defaultStory = {
  id: "demo-moon-postman",
  title: "月亮邮差和迷路的小星星",
  childName: "小满",
  childId: null,
  theme: "月亮与星空",
  length: "5 分钟",
  createdAt: "今晚的睡前精选",
  image: "./public/assets/storybook-reference.png",
  favorite: true,
  scenes
};

let state = loadState();
let currentStoryId = defaultStory.id;
let currentPage = 0;
let libraryFilter = "all";
let toastTimer;

function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (parsed && Array.isArray(parsed.stories) && Array.isArray(parsed.characters)) {
      return parsed;
    }
  } catch {}
  return {
    characters: [{ id: "character-xiaoman", name: "小满", age: "4–6 岁", interests: ["小兔子", "星星"], photo: "", portrait: "", createdAt: "今天" }],
    stories: [],
    photoRemovedStoryPolicy: "keep-story"
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  updateCounts();
}

function allStories() {
  return [defaultStory, ...state.stories];
}

function safeText(value = "") {
  return String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function avatarMarkup(character, extraClass = "") {
  if (character.photo) return `<img class="${extraClass}" src="${character.photo}" alt="${safeText(character.name)}">`;
  return `<span class="${extraClass} avatar-emoji">${character.portrait || "☾"}</span>`;
}

function updateCounts() {
  document.getElementById("storyCount").textContent = allStories().length;
}

function renderCharacters() {
  const nav = document.getElementById("characterList");
  nav.innerHTML = state.characters.map(character => `<div class="character-nav-row" data-character="${safeText(character.id)}">${avatarMarkup(character, "character-nav-avatar")}<span class="character-nav-name">${safeText(character.name)}<small class="character-nav-subtitle">${safeText(character.age || "小小故事主角")}</small></span></div>`).join("");
  nav.querySelectorAll("[data-character]").forEach(row => row.addEventListener("click", () => openCreateModal(row.dataset.character)));

  const grid = document.getElementById("charactersGrid");
  document.getElementById("characterPageCount").textContent = `${state.characters.length} 位小主角`;
  if (!state.characters.length) {
    grid.innerHTML = `<div class="empty-state"><strong>还没有小主角加入</strong>添加孩子角色，保存形象后就能在不同故事里再次见面。</div>`;
    return;
  }
  grid.innerHTML = state.characters.map(character => `<article class="character-card">${avatarMarkup(character, "character-portrait")}<button class="character-more" data-edit-character="${safeText(character.id)}" aria-label="编辑 ${safeText(character.name)}">···</button><h3>${safeText(character.name)}</h3><p>${safeText(character.age || "睡前故事小主角")}</p><div class="character-card-actions"><button class="small-outline" data-edit-character="${safeText(character.id)}">编辑资料</button><button class="small-outline" data-create-for="${safeText(character.id)}">为 TA 讲故事</button></div></article>`).join("");
  grid.querySelectorAll("[data-edit-character]").forEach(button => button.addEventListener("click", () => openCharacterModal(button.dataset.editCharacter)));
  grid.querySelectorAll("[data-create-for]").forEach(button => button.addEventListener("click", () => openCreateModal(button.dataset.createFor)));
}

function storyCard(story, detailed = false) {
  const cover = story.scenes?.[0]?.image || story.image || "./public/assets/storybook-reference.png";
  const subtitle = story.childName ? `和 ${safeText(story.childName)} 一起的冒险` : "一个温柔的睡前故事";
  return `<article class="story-card" data-open-story="${safeText(story.id)}">
    <div class="story-card-art"><img src="${cover}" alt=""><span class="story-card-badge">${safeText(story.theme || "睡前故事")}</span></div>
    <div class="story-card-info"><h3>${safeText(story.title)}</h3><p>${subtitle}</p><div class="story-card-footer"><span>${safeText(story.createdAt || "刚刚")} · ${safeText(story.length || "5 分钟")}</span><span class="story-card-actions"><button data-favorite="${safeText(story.id)}" title="收藏故事" aria-label="${story.favorite ? "取消收藏" : "收藏故事"}">${story.favorite ? "♥" : "♡"}</button>${state.stories.some(item => item.id === story.id) ? `<button data-delete-story="${safeText(story.id)}" title="删除故事" aria-label="删除故事">×</button>` : ""}</span></div></div>
  </article>`;
}

function bindStoryCards(container) {
  container.querySelectorAll("[data-open-story]").forEach(card => card.addEventListener("click", event => {
    if (event.target.closest("[data-favorite]")) return;
    openReader(card.dataset.openStory);
  }));
  container.querySelectorAll("[data-favorite]").forEach(button => button.addEventListener("click", event => {
    event.stopPropagation();
    const story = state.stories.find(item => item.id === button.dataset.favorite);
    if (story) story.favorite = !story.favorite;
    else defaultStory.favorite = !defaultStory.favorite;
    renderAll();
    showToast(story?.favorite ?? defaultStory.favorite ? "已加入收藏" : "已取消收藏");
  }));
  container.querySelectorAll("[data-delete-story]").forEach(button => button.addEventListener("click", event => {
    event.stopPropagation();
    const story = state.stories.find(item => item.id === button.dataset.deleteStory);
    if (!story) return;
    openConfirm("删除这本故事？", `“${story.title}”将从这台设备的故事书架中删除。`, "删除故事", () => {
      state.stories = state.stories.filter(item => item.id !== story.id);
      saveState();
      renderAll();
      closeModal();
      showToast("故事已删除");
    });
  }));
}

function renderStories() {
  const homeGrid = document.getElementById("homeStoryGrid");
  const userStories = [...state.stories].reverse();
  const homeItems = userStories.slice(0, 2);
  if (homeItems.length < 2) homeItems.push(defaultStory);
  homeGrid.innerHTML = homeItems.map(story => storyCard(story)).join("");
  bindStoryCards(homeGrid);

  const libraryGrid = document.getElementById("libraryGrid");
  const stories = allStories().filter(story => libraryFilter !== "saved" || story.favorite);
  libraryGrid.innerHTML = stories.length ? stories.map(story => storyCard(story, true)).join("") : `<div class="empty-state"><strong>收藏夹还是空的</strong>在故事卡片上点一下♡，把喜欢的故事留在这里。</div>`;
  bindStoryCards(libraryGrid);
  updateCounts();
}

function renderAll() {
  renderCharacters();
  renderStories();
}

function setView(viewName) {
  document.querySelectorAll(".page-view").forEach(view => view.classList.remove("active"));
  const view = document.getElementById(`${viewName}View`);
  if (view) view.classList.add("active");
  document.querySelectorAll(".nav-item").forEach(item => item.classList.toggle("active", item.dataset.view === viewName));
  const labels = { home: "晚安，准备好听故事了吗？", library: "我的故事", characters: "孩子角色" };
  document.getElementById("pageTitle").textContent = labels[viewName] || "";
  document.getElementById("mobileMenuButton").setAttribute("aria-expanded", "false");
  document.querySelector(".sidebar").classList.remove("mobile-open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2400);
}

function openModal(content) {
  const backdrop = document.getElementById("modalBackdrop");
  document.getElementById("modalPanel").innerHTML = content;
  backdrop.classList.add("open");
  backdrop.onclick = event => {
    if (event.target === backdrop) closeModal();
  };
  backdrop.querySelectorAll("[data-close-modal]").forEach(button => button.addEventListener("click", closeModal));
}

function closeModal() {
  document.getElementById("modalBackdrop").classList.remove("open");
  document.getElementById("modalPanel").innerHTML = "";
}

function openCharacterModal(characterId = null) {
  const character = state.characters.find(item => item.id === characterId);
  const editing = Boolean(character);
  const temp = { photo: character?.photo || "" };
  const content = `
    <button class="modal-close" data-close-modal aria-label="关闭">×</button>
    <div class="modal-kicker">LITTLE DREAMER PROFILE</div><h2 id="modalTitle">${editing ? "编辑孩子角色" : "认识一位小主角"}</h2>
    <p class="modal-subtitle">保存孩子的故事形象，下次创作时可以继续使用。</p>
    <form id="characterForm">
      <label class="form-label" for="characterName">孩子的称呼 <span style="color:#d58570">*</span></label>
      <input class="text-input" id="characterName" name="name" maxlength="20" required placeholder="例如：小满" value="${safeText(character?.name || "")}">
      <div class="form-row"><div><label class="form-label" for="characterAge">年龄段</label><select class="text-input" id="characterAge" name="age"><option value="">暂不选择</option>${["0–3 岁", "4–6 岁", "7–9 岁", "10 岁以上"].map(age => `<option ${character?.age === age ? "selected" : ""}>${age}</option>`).join("")}</select></div>
      <div><label class="form-label" for="characterInterests">喜欢的事物</label><input class="text-input" id="characterInterests" name="interests" placeholder="小兔子、星星" value="${safeText((character?.interests || []).join("、"))}"></div></div>
      <label class="form-label">孩子的照片 <span style="color:#aaa79c;font-weight:400">可选</span></label>
      <div class="upload-zone"><img class="upload-preview ${temp.photo ? "" : "upload-placeholder"}" id="uploadPreview" src="${temp.photo || ""}" alt="照片预览" ${temp.photo ? "" : "style=\"display:none\""}><span class="upload-preview upload-placeholder" id="uploadPlaceholder" ${temp.photo ? "style=\"display:none\"" : ""}>＋</span><div class="upload-text"><strong id="uploadTitle">${temp.photo ? "已选择一张照片" : "选择一张孩子的照片"}</strong><small id="uploadSubtitle">照片用于绘本角色参考，保存在当前设备</small></div><div class="upload-actions"><label class="file-picker-button" for="characterPhoto">选择照片</label>${temp.photo ? `<button type="button" id="removePhotoButton">移除</button>` : ""}<input class="hidden-file-input" id="characterPhoto" type="file" accept="image/png,image/jpeg,image/webp"></div></div>
      <div class="privacy-note"><strong>照片仅用于创作故事角色。</strong>当前版本将资料保存在这台设备的浏览器中，不会上传至服务器。清除浏览器数据会同时移除保存的资料。</div>
      <div class="modal-footer">${editing ? `<button class="secondary-button danger-button" type="button" id="deleteCharacterButton">删除角色</button>` : ""}<button class="secondary-button" type="button" data-close-modal>取消</button><button class="primary-button" type="submit">${editing ? "保存修改" : "保存小主角"} <span>→</span></button></div>
    </form>`;
  openModal(content);
  const photoInput = document.getElementById("characterPhoto");
  photoInput.addEventListener("change", () => {
    const file = photoInput.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return showToast("请选择图片文件");
    if (file.size > 4 * 1024 * 1024) return showToast("照片请控制在 4MB 以内");
    const reader = new FileReader();
    reader.onload = () => {
      temp.photo = reader.result;
      const preview = document.getElementById("uploadPreview");
      preview.src = temp.photo;
      preview.style.display = "block";
      document.getElementById("uploadPlaceholder").style.display = "none";
      document.getElementById("uploadTitle").textContent = "已选择一张照片";
      document.getElementById("uploadSubtitle").textContent = "保存后会用于后续绘本角色";
      if (!document.getElementById("removePhotoButton")) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.id = "removePhotoButton";
        remove.textContent = "移除";
        remove.onclick = removePhoto;
        document.querySelector(".upload-actions").prepend(remove);
      }
    };
    reader.readAsDataURL(file);
  });
  function removePhoto() {
    temp.photo = "";
    photoInput.value = "";
    document.getElementById("uploadPreview").style.display = "none";
    document.getElementById("uploadPlaceholder").style.display = "grid";
    document.getElementById("uploadTitle").textContent = "选择一张孩子的照片";
    document.getElementById("uploadSubtitle").textContent = "照片用于绘本角色参考，保存在当前设备";
    document.getElementById("removePhotoButton")?.remove();
  }
  document.getElementById("removePhotoButton")?.addEventListener("click", removePhoto);
  document.getElementById("characterForm").addEventListener("submit", event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    if (!name) return showToast("先给小主角起个称呼吧");
    const data = {
      name,
      age: String(form.get("age") || ""),
      interests: String(form.get("interests") || "").split(/[、,，]/).map(item => item.trim()).filter(Boolean),
      photo: temp.photo,
      portrait: character?.portrait || "☾",
      createdAt: character?.createdAt || "今天"
    };
    if (editing) Object.assign(character, data);
    else state.characters.push({ id: `character-${crypto.randomUUID()}`, ...data });
    saveState();
    renderAll();
    closeModal();
    showToast(editing ? "小主角资料已更新" : "小主角已经准备好啦");
  });
  document.getElementById("deleteCharacterButton")?.addEventListener("click", () => {
    openConfirm("删除这位小主角？", "角色照片和资料会从当前设备移除，已生成的故事会保留。", "删除角色", () => {
      state.characters = state.characters.filter(item => item.id !== character.id);
      saveState();
      renderAll();
      closeModal();
      showToast("角色资料已删除");
    });
  });
}

function openConfirm(title, description, actionLabel, onConfirm, danger = true) {
  openModal(`<button class="modal-close" data-close-modal aria-label="关闭">×</button><div class="confirm-icon">☾</div><h2 id="modalTitle">${safeText(title)}</h2><p class="modal-subtitle">${safeText(description)}</p><div class="modal-footer"><button class="secondary-button" data-close-modal>取消</button><button class="primary-button ${danger ? "danger-button" : ""}" id="confirmAction">${safeText(actionLabel)}</button></div>`);
  document.getElementById("confirmAction").addEventListener("click", onConfirm);
}

const themes = [
  ["🌙", "月亮与星空"], ["🌳", "魔法森林"], ["🐚", "海边与海洋"],
  ["🪁", "勇气与探索"], ["🍞", "友谊与分享"], ["🦊", "动物伙伴"]
];

function openCreateModal(selectedCharacterId = "") {
  const selectedCharacter = state.characters.find(character => character.id === selectedCharacterId);
  const firstCharacter = selectedCharacter || state.characters[0] || null;
  const selectedTheme = "月亮与星空";
  const content = `
    <button class="modal-close" data-close-modal aria-label="关闭">×</button>
    <div class="modal-kicker">TONIGHT'S LITTLE ADVENTURE</div><h2 id="modalTitle">今晚想听什么故事？</h2>
    <p class="modal-subtitle">选好小主角和灵感，故事就要开始啦。</p>
    <form id="storyForm">
      <label class="form-label" for="storyCharacter">故事主角</label>
      <select class="text-input" id="storyCharacter" name="character">${state.characters.length ? state.characters.map(character => `<option value="${safeText(character.id)}" ${firstCharacter?.id === character.id ? "selected" : ""}>${safeText(character.name)}${character.photo ? " · 已保存照片角色" : ""}</option>`).join("") : `<option value="">小小主角</option>`}<option value="temporary">临时创建一位主角</option></select>
      <div id="temporaryNameWrap" style="display:none"><label class="form-label" for="temporaryName">主角称呼</label><input class="text-input" id="temporaryName" name="temporaryName" placeholder="例如：小满"></div>
      <label class="form-label">选择一个主题</label><div class="theme-grid" id="themeGrid">${themes.map(([icon, label], index) => `<button class="theme-option ${index === 0 ? "selected" : ""}" type="button" data-theme="${label}"><span>${icon}</span>${label}</button>`).join("")}</div>
      <label class="form-label" for="storyKeywords">故事关键词</label><input class="text-input" id="storyKeywords" name="keywords" placeholder="小兔子、会唱歌的月亮" value="小兔子、会唱歌的月亮">
      <p class="form-hint">写下孩子今晚最喜欢的事物，故事会因此变得特别。</p>
      <label class="form-label">故事长度</label><div class="option-row" id="lengthOptions">${["短一点 · 3 分钟", "刚刚好 · 5 分钟", "慢慢听 · 8 分钟"].map((label, index) => `<button type="button" class="option-chip ${index === 1 ? "selected" : ""}" data-length="${label}">${label}</button>`).join("")}</div>
      <div class="privacy-note">故事会以温柔、适龄的方式展开。孩子照片（如有）仅作角色参考。</div>
      <div class="modal-footer"><button class="secondary-button" type="button" data-close-modal>先等等</button><button class="primary-button" type="submit">开始编织故事 <span>✦</span></button></div>
    </form>`;
  openModal(content);
  let theme = selectedTheme;
  let length = "5 分钟";
  document.querySelectorAll("[data-theme]").forEach(button => button.addEventListener("click", () => {
    document.querySelectorAll("[data-theme]").forEach(item => item.classList.remove("selected"));
    button.classList.add("selected");
    theme = button.dataset.theme;
  }));
  document.querySelectorAll("[data-length]").forEach(button => button.addEventListener("click", () => {
    document.querySelectorAll("[data-length]").forEach(item => item.classList.remove("selected"));
    button.classList.add("selected");
    length = button.dataset.length.includes("3") ? "3 分钟" : button.dataset.length.includes("8") ? "8 分钟" : "5 分钟";
  }));
  document.getElementById("storyCharacter").addEventListener("change", event => {
    document.getElementById("temporaryNameWrap").style.display = event.target.value === "temporary" ? "block" : "none";
  });
  document.getElementById("storyForm").addEventListener("submit", event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const characterId = String(form.get("character") || "");
    const character = state.characters.find(item => item.id === characterId);
    const childName = character?.name || String(form.get("temporaryName") || "").trim() || "小小主角";
    const keywords = String(form.get("keywords") || "").trim();
    if (!keywords) return showToast("添一两个今晚的故事灵感吧");
    const id = `story-${crypto.randomUUID()}`;
    const story = {
      id,
      childId: character?.id || null,
      childName,
      title: `${childName}和${theme}的小秘密`,
      theme,
      keywords,
      length,
      createdAt: "刚刚",
      image: character?.photo || "./public/assets/storybook-reference.png",
      favorite: false,
      scenes: createStoryScenes(childName, keywords, theme, character?.photo || "")
    };
    closeModal();
    showGeneration(story);
  });
}

function createStoryScenes(name, keywords, theme, image) {
  const idea = keywords.split(/[、,，\s]+/).filter(Boolean);
  const friend = idea[0] || "一只小兔子";
  const magical = idea[1] || "一颗闪亮的星星";
  const setting = {
    "月亮与星空": ["月亮照亮的小路", "云朵邮车", "把星星送回夜空"],
    "魔法森林": ["长满萤火花的林间小路", "会说话的橡果车", "让森林重新亮起来"],
    "海边与海洋": ["月光下的沙滩", "贝壳小船", "把迷路的小海龟送回珊瑚湾"],
    "勇气与探索": ["安静山谷里的石阶", "会发光的指南针", "发现藏在山顶的惊喜"],
    "友谊与分享": ["开满小花的草地", "装满点心的小篮子", "和新朋友一起分享快乐"],
    "动物伙伴": ["动物们住着的绿树林", "松果做的小马车", "帮助森林伙伴找到回家的路"]
  }[theme] || ["月亮照亮的小路", "云朵邮车", "把星星送回夜空"];
  const paragraphs = [
    `${name}刚刚钻进软软的被窝，窗外的夜空就亮起了一颗、两颗、三颗星星。${name}把脸贴近窗户，发现今晚的月色好像比平时更温柔。`,
    `忽然，窗边传来轻轻的敲门声。${friend}带着一张小小的地图来找${name}：「${magical}遇到一点小麻烦，我们一起去看看吧。」`,
    `${name}披上外套，沿着${setting[0]}出发。路边的花儿轻轻摇晃，微风像在悄悄指路，${magical}就在前方等着他们。`,
    `他们遇到一段需要耐心通过的小路。${name}和${friend}互相帮忙，听见风儿轻轻唱歌，心里也渐渐有了主意。`,
    `${name}终于找到${magical}，原来它只是需要一位朋友陪伴。大家一起完成了任务，${setting[2]}，周围也亮起了温柔的光。`,
    `回家的路上，${name}打了一个小小的哈欠。月亮送来一片软软的云，把${name}轻轻托回温暖的被窝。今晚，所有好梦都在窗边亮晶晶地等候。`
  ];
  const titles = ["一个特别的夜晚", "窗边的小客人", "沿着线索出发", "一起想个办法", "完成温柔的约定", "好梦正在路上"];
  return paragraphs.map((text, index) => ({ title: titles[index], text, image: image || (index === 2 || index === 4 ? "./public/assets/paper-world-reference.jpg" : "./public/assets/storybook-reference.png"), tag: theme }));
}

function showGeneration(story) {
  openModal(`<div class="generation-panel"><div class="generation-illustration"><span class="generation-moon">☾</span><span class="generation-star">✦</span><span class="generation-cloud cloud-a"></span><span class="generation-cloud cloud-b"></span></div><div class="modal-kicker">A LITTLE MAGIC IS HAPPENING</div><h2 id="modalTitle">故事正在慢慢长出来</h2><p class="modal-subtitle">月亮邮差正在为 ${safeText(story.childName)} 整理今晚的冒险……</p><div class="generation-steps"><span class="generation-step active"><i>✓</i>编织故事</span><b></b><span class="generation-step" id="generationIllustrations"><i>2</i>绘制插画</span><b></b><span class="generation-step"><i>3</i>准备好啦</span></div><p class="generation-footnote">大约需要几秒钟，请把想象力借给我们。</p></div>`);
  const panel = document.getElementById("modalPanel");
  panel.querySelector(".modal-close")?.remove();
  setTimeout(() => {
    document.getElementById("generationIllustrations")?.classList.add("active");
    if (document.getElementById("generationIllustrations")) document.getElementById("generationIllustrations").innerHTML = "<i>✓</i>绘制插画";
  }, 700);
  setTimeout(() => {
    state.stories.push(story);
    saveState();
    renderAll();
    closeModal();
    openReader(story.id);
    showToast("今晚的故事已经准备好啦");
  }, 1500);
}

function openReader(storyId) {
  const story = allStories().find(item => item.id === storyId) || defaultStory;
  currentStoryId = story.id;
  currentPage = 0;
  const reader = document.getElementById("readerView");
  document.querySelectorAll(".page-view").forEach(view => view.classList.remove("active"));
  reader.classList.add("active");
  document.getElementById("readerTitle").textContent = story.title;
  document.getElementById("pageTitle").textContent = "一起读个故事";
  document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
  drawReaderPage();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function drawReaderPage() {
  const story = allStories().find(item => item.id === currentStoryId) || defaultStory;
  const page = story.scenes[Math.min(currentPage, story.scenes.length - 1)];
  const total = story.scenes.length;
  const spread = document.querySelector(".book-spread");
  spread.classList.remove("page-turn");
  void spread.offsetWidth;
  spread.classList.add("page-turn");
  document.getElementById("readerImage").src = page.image || story.image || "./public/assets/storybook-reference.png";
  document.getElementById("readerImage").alt = `${page.title}：绘本故事插画`;
  document.getElementById("readerSceneTitle").textContent = page.title;
  document.getElementById("readerText").textContent = page.text;
  document.getElementById("readerPageNumber").textContent = String(currentPage + 1).padStart(2, "0");
  document.getElementById("readerProgressCount").textContent = `${currentPage + 1} / ${total}`;
  document.getElementById("readerProgressLabel").textContent = currentPage === total - 1 ? "故事的尾声" : currentPage === 0 ? "故事的开始" : "正在发生的小冒险";
  document.getElementById("readerProgressBar").style.width = `${((currentPage + 1) / total) * 100}%`;
  document.getElementById("readerSaveButton").textContent = story.favorite ? "♥" : "♡";
  document.getElementById("readerSaveButton").setAttribute("aria-label", story.favorite ? "取消收藏" : "收藏故事");
}

function finishStory() {
  const story = allStories().find(item => item.id === currentStoryId) || defaultStory;
  document.getElementById("goodnightName").textContent = story.childName || "小小梦想家";
  document.querySelectorAll(".page-view").forEach(view => view.classList.remove("active"));
  document.getElementById("goodnightView").classList.add("active");
  document.getElementById("pageTitle").textContent = "晚安，好梦";
}

document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => setView(button.dataset.view)));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => setView(button.dataset.go)));
document.getElementById("newStoryButton").addEventListener("click", () => openCreateModal());
document.getElementById("libraryCreateButton").addEventListener("click", () => openCreateModal());
document.getElementById("addCharacterButton").addEventListener("click", () => openCharacterModal());
document.getElementById("characterPageAdd").addEventListener("click", () => openCharacterModal());
document.getElementById("readFeatureButton").addEventListener("click", () => openReader(defaultStory.id));
document.getElementById("readerBack").addEventListener("click", () => setView("home"));
document.getElementById("previousPage").addEventListener("click", () => {
  if (currentPage > 0) {
    currentPage -= 1;
    drawReaderPage();
  }
});
document.getElementById("nextPage").addEventListener("click", () => {
  const story = allStories().find(item => item.id === currentStoryId) || defaultStory;
  if (currentPage < story.scenes.length - 1) {
    currentPage += 1;
    drawReaderPage();
  } else finishStory();
});
document.getElementById("readerSaveButton").addEventListener("click", () => {
  const story = state.stories.find(item => item.id === currentStoryId);
  if (story) story.favorite = !story.favorite;
  else defaultStory.favorite = !defaultStory.favorite;
  drawReaderPage();
  renderStories();
  showToast(story?.favorite ?? defaultStory.favorite ? "已加入收藏" : "已取消收藏");
});
document.getElementById("goodnightHome").addEventListener("click", () => setView("home"));
document.getElementById("mobileMenuButton").addEventListener("click", () => {
  const open = document.querySelector(".sidebar").classList.toggle("mobile-open");
  document.getElementById("mobileMenuButton").setAttribute("aria-expanded", String(open));
});
document.getElementById("privacyButton").addEventListener("click", () => openModal(`<button class="modal-close" data-close-modal aria-label="关闭">×</button><div class="modal-kicker">A NOTE FOR PARENTS</div><h2 id="modalTitle">关于照片和资料</h2><p class="modal-subtitle">当前版本是本地体验：孩子的角色照片和故事仅保存在这台设备的浏览器存储中，不会上传到服务器。清除浏览器数据会移除保存的角色与故事。请使用家长设备管理孩子资料。</p><div class="privacy-note"><strong>你可以随时管理资料。</strong>在「孩子角色」页面编辑或删除角色。删除角色会移除本地保存的照片，已生成故事会保留。</div><div class="modal-footer"><button class="primary-button" data-close-modal>知道了</button></div>`));
document.getElementById("listenButton").addEventListener("click", () => {
  if (!("speechSynthesis" in window)) return showToast("此浏览器暂不支持朗读");
  const label = document.getElementById("listenLabel");
  if (speechSynthesis.speaking) {
    speechSynthesis.cancel();
    label.textContent = "听一听这一页";
    document.getElementById("listenButton").textContent = "▶";
    return;
  }
  const utterance = new SpeechSynthesisUtterance(document.getElementById("readerText").textContent);
  utterance.lang = "zh-CN";
  utterance.rate = 0.84;
  utterance.onend = () => {
    label.textContent = "听一听这一页";
    document.getElementById("listenButton").textContent = "▶";
  };
  speechSynthesis.speak(utterance);
  label.textContent = "正在轻声朗读";
  document.getElementById("listenButton").textContent = "Ⅱ";
});
document.querySelectorAll(".filter-tab").forEach(button => button.addEventListener("click", () => {
  libraryFilter = button.dataset.filter;
  document.querySelectorAll(".filter-tab").forEach(tab => tab.classList.toggle("selected", tab === button));
  renderStories();
}));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && document.getElementById("modalBackdrop").classList.contains("open")) closeModal();
  if (!document.getElementById("readerView").classList.contains("active")) return;
  if (event.key === "ArrowRight") document.getElementById("nextPage").click();
  if (event.key === "ArrowLeft") document.getElementById("previousPage").click();
});

renderAll();
