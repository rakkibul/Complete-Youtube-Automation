// Renders the channel banner: 1) mascot + island on a transparent background from mascot.html,
// 2) composes banner.html at 2560x1440 and saves channel-banner.png.
// Channel name: CHANNEL_NAME="MY CHANNEL" node channel-art/banner-render.mjs
// node channel-art/banner-render.mjs [guides]   (run `npm install` in engine/ first)
// Edit banner.html for the channel name, colors and layout; "guides" draws the YouTube safe areas.
import { fileURLToPath } from "node:url";
import path from "node:path";
const { default: puppeteer } = await import(new URL("../engine/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js", import.meta.url));

const DIR = path.dirname(fileURLToPath(import.meta.url)).split(path.sep).join("/");
const b = await puppeteer.launch({
  executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new",
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--allow-file-access-from-files"],
});
const sleep = ms => new Promise(r => setTimeout(r, ms));

// 1) mascot cut-out
const p = await b.newPage();
p.on("pageerror", e => console.log("[err]", e.message));
await p.setViewport({ width: 1000, height: 1000, deviceScaleFactor: 2 });
await p.goto(`file:///${DIR}/mascot.html`, { waitUntil: "networkidle0" });
await sleep(1500);
await p.evaluate(() => {
  document.documentElement.style.background = "transparent";
  document.body.style.background = "transparent";
  const z = window.__mascot;
  const st = document.getElementById("stage");
  document.querySelectorAll("header, .controls, .card, #bubble, #mask, #hint").forEach(e => e.style.display = "none");
  st.style.cssText = "position:fixed;left:0;top:0;width:900px;height:900px;max-height:none;aspect-ratio:auto;background:transparent;border:0;border-radius:0";
  z.scene.background = null; z.scene.fog = null;
  z.moon.visible = false; z.halo.visible = false;
  z.scene.traverse(o => { if (o.isPoints || o.isSprite) o.visible = false; });
  z.camera.position.set(2.3, 2.3, 9.4);
  z.controls.target.set(0, 0.95, 0);
  z.setPose("wave");
});
await sleep(1150);
await p.screenshot({ path: `${DIR}/mascot-cutout.png`, clip: { x: 0, y: 0, width: 900, height: 900 }, omitBackground: true });

// 2) compose the banner
const q = await b.newPage();
await q.setViewport({ width: 2560, height: 1440, deviceScaleFactor: 1 });
await q.goto(`file:///${DIR}/banner.html?name=${encodeURIComponent(process.env.CHANNEL_NAME || "YOUR CHANNEL")}${process.argv[2] ? "#guides" : ""}`, { waitUntil: "networkidle0" });
await sleep(800);
await q.screenshot({ path: `${DIR}/${process.argv[2] ? "banner-guides" : "channel-banner"}.png`, clip: { x: 0, y: 0, width: 2560, height: 1440 } });
await b.close();
console.log("done");
