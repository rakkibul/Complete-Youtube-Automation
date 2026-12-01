// Renders square profile-picture candidates of the mascot (idle + wave) from mascot.html.
// node channel-art/dp-render.mjs   -> channel-art/dp_idle.png, channel-art/dp_wave.png (about 1200x1200)
// Final 1024x1024 PNG (pick one):
//   ffmpeg -i channel-art/dp_wave.png -vf "crop=1208:1208:0:1,scale=1024:1024:flags=lanczos" channel-art/channel-dp.png
import { fileURLToPath } from "node:url";
import path from "node:path";
const { default: puppeteer } = await import(new URL("../engine/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js", import.meta.url));

const DIR = path.dirname(fileURLToPath(import.meta.url)).split(path.sep).join("/");
const b = await puppeteer.launch({
  executablePath: process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: "new",
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"],
});
const p = await b.newPage();
p.on("pageerror", e => console.log("[err]", e.message));
await p.setViewport({ width: 1500, height: 1250, deviceScaleFactor: 2 });
await p.goto(`file:///${DIR}/mascot.html`, { waitUntil: "networkidle0" });
await new Promise(r => setTimeout(r, 2000));
await p.click("#p-avatar"); // camera moves to the profile-picture framing
await new Promise(r => setTimeout(r, 1800));
await p.evaluate(() => {
  const m = document.getElementById("mask"); m.style.transition = "none"; m.classList.remove("show");
  document.getElementById("hint").hidden = true;
});
for (const pose of ["idle", "wave"]) {
  await p.click("#p-" + pose);
  await new Promise(r => setTimeout(r, pose === "wave" ? 1150 : 2600));
  const box = await p.evaluate(() => { const r = document.querySelector("#mask div").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
  await p.screenshot({ path: `${DIR}/dp_${pose}.png`, clip: box });
}
await b.close();
console.log("done");
