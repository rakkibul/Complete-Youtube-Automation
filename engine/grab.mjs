// Renders render.html frame by frame in headless Chrome and encodes an MP4 with ffmpeg.
// node render.mjs stills            -> stills/*.jpg at sample times (quick look)
// node render.mjs full [out.mp4]    -> full 30fps video with narration + music
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import puppeteer from "puppeteer-core";

import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const MODE = process.argv[2] || "stills";
const FPS = 30;
const PAGE = process.env.PAGE || "render.html";
const PREFIX = process.env.PREFIX || "";
const VW = +(process.env.VW || 1080), VH = +(process.env.VH || 1440);
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json" };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const PORT = server.address().port;

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: "new",
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl", "--disable-gpu-sandbox", `--window-size=${VW},${VH}`],
});
const page = await browser.newPage();
page.on("console", m => { if (m.type() === "error" || m.type() === "warn") console.log("[page]", m.text()); });
page.on("pageerror", e => console.log("[pageerror]", e.message));
page.on("response", r => { if (r.status() >= 400) console.log("[http]", r.status(), r.url()); });
page.on("requestfailed", r => console.log("[failed]", r.url(), r.failure()?.errorText));
await page.setViewport({ width: VW, height: VH });
await page.goto(`http://127.0.0.1:${PORT}/${PAGE}`, { waitUntil: "load" });
await page.waitForFunction("window.READY", { timeout: 25000 });
const total = await page.evaluate("window.READY.total");
const gl = await page.evaluate(() => { const c = document.createElement("canvas").getContext("webgl2"); const e = c.getExtension("WEBGL_debug_renderer_info"); return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : "unknown"; });
console.log("GPU:", gl, "| total", total.toFixed(2), "s");

const grab = async t => Buffer.from((await page.evaluate(`window.renderFrame(${t})`)).split(",")[1], "base64");

if (MODE === "stills") {
  const dir = path.join(ROOT, PREFIX + "stills"); fs.mkdirSync(dir, { recursive: true });
  const timing = JSON.parse(fs.readFileSync(path.join(ROOT, PREFIX + "timing.json"), "utf8"));
  // items: "12" = line 12 at 30%, "12.8" = line 12 at 80%
  const items = (process.argv[3] || "0").split(",").filter(Boolean);
  for (const [n, it] of items.entries()) {
    const [li, fr] = it.split("."); const L = timing.lines[+li]; const t = L.start + L.dur * (fr ? +("0." + fr) : 0.3);
    fs.writeFileSync(path.join(dir, `s_${String(n).padStart(2, "0")}.jpg`), await grab(t));
  }
  console.log("stills done");
} else {
  const outFile = path.resolve(process.argv[3] || "output.mp4");
  const music = path.join(ROOT, PREFIX + "music.wav");
  // ambient drone: two detuned low sines + slowly swelling filtered noise
  if (!fs.existsSync(music)) spawnSync("ffmpeg", ["-y", "-v", "error",
    "-f", "lavfi", "-i", `aevalsrc=0.22*sin(2*PI*55*t)+0.22*sin(2*PI*55.4*t)+0.05*sin(2*PI*82.41*t)+0.035*sin(2*PI*110.6*t)*(0.6+0.4*sin(2*PI*0.05*t)):s=48000:d=${total + 1}`,
    "-f", "lavfi", "-i", `anoisesrc=color=brown:amplitude=0.25:d=${total + 1}:r=48000`,
    "-filter_complex", "[1]lowpass=f=500,volume='0.5+0.5*sin(2*PI*0.06*t)':eval=frame[n];[0][n]amix=inputs=2:normalize=0,afade=t=in:d=0.5[a]",
    "-map", "[a]", "-ac", "1", music], { stdio: "inherit" });
  const ff = spawn("ffmpeg", ["-y", "-v", "error",
    "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
    "-i", path.join(ROOT, PREFIX + "narration.wav"), "-i", music,
    "-filter_complex", "[1]volume=1.0,highpass=f=70,acompressor=threshold=-18dB:ratio=3:attack=5:release=80[v];[2]volume=0.32[m];[v][m]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=9[a]",
    "-map", "0:v", "-map", "[a]",
    "-c:v", "h264_nvenc", "-preset", "p7", "-rc", "vbr", "-cq", "18", "-b:v", "0", "-pix_fmt", "yuv420p", "-profile:v", "high",
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", "-shortest", outFile], { stdio: ["pipe", "inherit", "inherit"] });
  const frames = Math.ceil(total * FPS);
  const t0 = Date.now();
  for (let f = 0; f < frames; f++) {
    const buf = await grab(f / FPS);
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once("drain", r));
    if (f % 150 === 0) console.log(`frame ${f}/${frames}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on("close", r));
  console.log("wrote", outFile, ((Date.now() - t0) / 1000).toFixed(0) + "s");
}
await browser.close(); server.close();
