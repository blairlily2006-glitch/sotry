import http from "node:http";
import { readFile, mkdir, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
async function loadApiKey() {
  if (process.env.OPENAI_API_KEY) return;
  try {
    process.loadEnvFile(path.join(root, ".env"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
await loadApiKey();
const port = Number(process.env.PORT || 4173);
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml" };

function send(res, status, data) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(data));
}

async function body(req) {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  if (raw.length > 1_000_000) throw new Error("请求内容过大");
  return JSON.parse(raw || "{}");
}

async function openai(endpoint, payload) {
  const response = await fetch(`https://api.openai.com/v1/${endpoint}`, {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(180_000)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error?.message || `模型服务返回 ${response.status}`);
  return result;
}

async function generateStory(input) {
  await loadApiKey();
  if (!process.env.OPENAI_API_KEY) throw Object.assign(new Error("服务端尚未配置 OPENAI_API_KEY"), { status: 503 });
  const storyId = randomUUID();
  const minutes = input.length === "短篇" ? "3-4 分钟" : input.length === "长篇" ? "8-10 分钟" : "5-6 分钟";
  const prompt = `你是儿童睡前绘本作家。只返回 JSON 对象，字段为 title, protagonist, character_reference, scenes。character_reference 是简短稳定的外观设定。scenes 必须恰好 6 个对象，每个对象字段 scene_id,title,narrative,visual_description,characters,environment,action,mood。narrative 是该页完整中文故事正文。故事 ${minutes}，有开始、发展、意外转折、高潮行动、温暖结尾；情节原创连贯，适龄舒缓。自然使用全部关键词，并让主题左右冲突、人物行动和价值表达。主角有性格和目标。每个画面只描述该页真实出现的人物、事件和环境。输入：${JSON.stringify(input)}`;
  const generated = await openai("chat/completions", {
    model: process.env.STORY_MODEL || "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [{ role: "system", content: "你擅长创作有逻辑、温柔、细节丰富的原创儿童故事。" }, { role: "user", content: prompt }],
    temperature: 0.9
  });
  const story = JSON.parse(generated.choices?.[0]?.message?.content || "{}");
  if (!story.title || !Array.isArray(story.scenes) || story.scenes.length < 5 || story.scenes.length > 8 || story.scenes.some(scene => !scene.title || !scene.narrative || !scene.visual_description || !Array.isArray(scene.characters) || !scene.environment || !scene.action || !scene.mood)) {
    throw new Error("故事模型返回的数据不完整，请重试");
  }
  story.id = storyId;
  story.scenes = story.scenes.map((scene, index) => ({ ...scene, scene_id: `${storyId}-${index + 1}`, text: scene.narrative }));
  await mkdir(path.join(root, "generated", storyId), { recursive: true });
  await writeFile(path.join(root, "generated", storyId, "story.json"), JSON.stringify(story, null, 2));
  return story;
}

async function generateImages(storyId) {
  await loadApiKey();
  if (!process.env.OPENAI_API_KEY) throw Object.assign(new Error("服务端尚未配置 OPENAI_API_KEY"), { status: 503 });
  const file = path.join(root, "generated", storyId, "story.json");
  const story = JSON.parse(await readFile(file, "utf8"));
  try {
  for (let index = 0; index < story.scenes.length; index++) {
    const scene = story.scenes[index];
    const prompt = `儿童睡前绘本插画，温柔细腻的手绘动画电影质感，柔和水彩和纸张纹理，统一的柔暖光影与色彩。角色外观严格保持一致：${story.character_reference || story.protagonist}。此页画面：${scene.visual_description}。角色：${scene.characters.join("、")}。环境：${scene.environment}。动作：${scene.action}。情绪：${scene.mood}。构图清晰、适合儿童绘本，无文字无水印。`;
    const image = await openai("images/generations", { model: process.env.IMAGE_MODEL || "gpt-image-1", prompt, size: "1024x1024", quality: "low" });
    const encoded = image.data?.[0]?.b64_json;
    if (!encoded) throw new Error(`第 ${index + 1} 页插画生成失败`);
    const name = `scene-${index + 1}.png`;
    await writeFile(path.join(root, "generated", storyId, name), Buffer.from(encoded, "base64"));
    scene.image = `/generated/${storyId}/${name}`;
  }
  story.image = story.scenes[0].image;
  await writeFile(file, JSON.stringify(story, null, 2));
  return story;
  } catch (error) {
    await rm(path.dirname(file), { recursive: true, force: true });
    throw error;
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (req.method === "POST" && url.pathname === "/api/stories") {
      const input = await body(req);
      if (!input.keywords?.trim() || !input.theme || !input.protagonist || !input.length) return send(res, 400, { error: "请填写关键词、主题、主角和故事长度" });
      const story = await generateStory(input);
      return send(res, 201, story);
    }
    if (req.method === "POST" && /^\/api\/stories\/[a-f0-9-]+\/illustrations$/.test(url.pathname)) {
      const story = await generateImages(url.pathname.split("/")[3]);
      return send(res, 200, story);
    }
    if (req.method === "GET") {
      const relative = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
      const target = path.resolve(root, `.${relative}`);
      if (!target.startsWith(root + path.sep)) return send(res, 403, { error: "禁止访问" });
      const data = await readFile(target);
      res.writeHead(200, { "content-type": mime[path.extname(target)] || "application/octet-stream" });
      return res.end(data);
    }
    send(res, 404, { error: "接口不存在" });
  } catch (error) {
    send(res, error.status || 500, { error: error.message || "生成失败，请稍后重试" });
  }
});

server.listen(port, () => console.log(`Dreamy Tales listening at http://127.0.0.1:${port}`));
