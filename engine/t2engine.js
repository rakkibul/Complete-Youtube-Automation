// Shared engine for Type 2 (true-story) Shorts: white round-head stick figures
// as billboards over colourful 3D scenes, 1080x1920, white Poppins captions.
// A story page builds scenes with sceneGroup(k), defines SHOT + PLAN, then calls run().
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export { THREE, RoundedBoxGeometry };

export const W = 1080, H = 1920;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const Lp = (a, b, p) => a.clone().lerp(b, p);
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const sm = p => { p = clamp(p); return p * p * (3 - 2 * p); };
export const mix = (a, b, p) => a + (b - a) * p;
function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export let R = rng(5);
export const pick = a => a[Math.floor(R() * a.length)];
export const srgb = t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const RB = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, r);
export const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75 }, o));
export const add = (parent, geo, m, x = 0, y = 0, z = 0, shadow = true) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = shadow; me.receiveShadow = true; parent.add(me); return me; };
export function canvasTex(w, h, draw, repeat) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = srgb(new THREE.CanvasTexture(c)); if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); } return t; }

export let scene, camera, renderer, composer, sky, skyU, hemi, sun, bloom, LT, TOTAL;
export const E = {};
export const ENV = {
  winter: { sky: ["#8fa6c4", "#c4d1e0", "#e9eef4"], sun: ["#fff2e2", 1.7], dir: [-0.5, 0.75, 0.45], hemi: ["#dfe8f5", "#8a8f99", 1.9], fog: ["#d9e1ea", 50, 240], sunAmt: 0.3, exp: 1.1 },
  day: { sky: ["#3f86e0", "#8cc0f0", "#dcefff"], sun: ["#fff4dc", 2.8], dir: [0.45, 0.8, 0.4], hemi: ["#dcecff", "#a89a7a", 1.7], fog: ["#d6e9fb", 90, 420], sunAmt: 1, exp: 1.05 },
  tropical: { sky: ["#1f6fd6", "#5eaaf2", "#c3e7ff"], sun: ["#fff0cc", 3.2], dir: [0.45, 0.85, 0.35], hemi: ["#cfe8ff", "#c9b48a", 1.7], fog: ["#cbe7ff", 90, 420], sunAmt: 1, exp: 1.05 },
  overcast: { sky: ["#7d8796", "#a9b1bc", "#cfd4da"], sun: ["#f4f0e8", 1.6], dir: [-0.3, 0.8, 0.4], hemi: ["#e0e4ea", "#6a665e", 1.9], fog: ["#b9bfc7", 45, 200], sunAmt: 0.1, exp: 1.1 },
  indoor: { sky: ["#2a2018", "#2a2018", "#2a2018"], sun: ["#ffe6c0", 1.6], dir: [0.4, 1, 0.5], hemi: ["#ffe2c0", "#3a2c20", 1.3], fog: ["#2a2018", 30, 90], sunAmt: 0, exp: 1.12 },
  night: { sky: ["#070b22", "#141c48", "#263266"], sun: ["#b8c8ff", 1.2], dir: [-0.4, 0.8, 0.3], hemi: ["#8a9ad8", "#202030", 1.1], fog: ["#141c48", 60, 300], sunAmt: 0, exp: 1.15 },
  dusk: { sky: ["#3a3f8f", "#d97898", "#ffb46b"], sun: ["#ffb072", 2.2], dir: [-0.85, 0.2, -0.3], hemi: ["#ffc8a8", "#4a3a5a", 1.3], fog: ["#e7a884", 70, 380], sunAmt: 1, exp: 1.1 },
  golden: { sky: ["#4c8be0", "#f0c08a", "#ffdcaa"], sun: ["#ffd29a", 2.9], dir: [-0.55, 0.55, 0.45], hemi: ["#ffe3c0", "#9a7a5a", 1.6], fog: ["#f4d4aa", 70, 340], sunAmt: 1, exp: 1.08 },
  studio: { sky: ["#25304d", "#33416a", "#4a5a88"], sun: ["#fff0c8", 2.6], dir: [0.55, 0.6, 0.55], hemi: ["#c8d4ff", "#3a3020", 1.25], fog: ["#33416a", 40, 200], sunAmt: 0, exp: 1.1 },
};
export function applyEnv(name, origin) {
  const e = typeof name === "string" ? ENV[name] : name;
  skyU.top.value.set(e.sky[0]); skyU.mid.value.set(e.sky[1]); skyU.bot.value.set(e.sky[2]);
  const d = V(...e.dir).normalize(); skyU.sunDir.value.copy(d); skyU.sunCol.value.set(e.sun[0]); skyU.sunAmt.value = e.sunAmt;
  sun.color.set(e.sun[0]); sun.intensity = e.sun[1]; sun.position.copy(origin).addScaledVector(d, 100); sun.target.position.copy(origin);
  hemi.color.set(e.hemi[0]); hemi.groundColor.set(e.hemi[1]); hemi.intensity = e.hemi[2];
  scene.fog.color.set(e.fog[0]); scene.fog.near = e.fog[1]; scene.fog.far = e.fog[2];
  renderer.toneMappingExposure = e.exp;
}
export async function boot(cfg) {
  R = rng(cfg.seed || 5);
  const TIMING = await (await fetch("/" + cfg.timing)).json(); LT = TIMING.lines; TOTAL = TIMING.total;
  await document.fonts.load("800 84px Poppins"); await document.fonts.load("900 100px 'Playfair Display'");
  const glCanvas = document.createElement("canvas"); E.glCanvas = glCanvas;
  renderer = new THREE.WebGLRenderer({ canvas: glCanvas, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 60, 300);
  camera = new THREE.PerspectiveCamera(45, W / H, 0.05, 2000); scene.add(camera);
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { samples: 8, type: THREE.HalfFloatType }));
  composer.addPass(new RenderPass(scene, camera)); bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.22, 0.5, 0.93); composer.addPass(bloom); composer.addPass(new OutputPass());
  skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunDir: { value: V(0, 1, 0) }, sunCol: { value: new THREE.Color() }, sunAmt: { value: 1 } };
  sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: "varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader: "uniform vec3 top;uniform vec3 mid;uniform vec3 bot;uniform vec3 sunDir;uniform vec3 sunCol;uniform float sunAmt;varying vec3 vP;void main(){float h=vP.y;vec3 c=mix(mid,top,smoothstep(0.05,0.65,h));c=mix(bot,c,smoothstep(-0.02,0.2,h));float d=max(dot(normalize(vP),normalize(sunDir)),0.0);c+=sunCol*(pow(d,900.0)*2.5+pow(d,40.0)*0.35)*sunAmt;gl_FragColor=vec4(c,1.0);}" }));
  scene.add(sky);
  hemi = new THREE.HemisphereLight(0xffffff, 0x555555, 1.5); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 260 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
  E.out = document.getElementById("out"); E.o2 = E.out.getContext("2d");
  buildTex();
}
/* ---------- textures ---------- */
export const TEX = {};
export let iceMat, glassMat;
function buildTex() {
  Object.assign(TEX, {
    planks: (r, tint = 1) => canvasTex(512, 512, (x) => { for (let i = 0; i < 8; i++) { const g = (120 + R() * 40) * tint; x.fillStyle = `rgb(${g},${g * 0.68},${g * 0.42})`; x.fillRect(0, i * 64, 512, 64); x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(0, i * 64, 512, 3); for (let k = 0; k < 3; k++) { x.fillStyle = "rgba(60,35,15,.25)"; x.fillRect(R() * 512, i * 64 + 10 + R() * 40, 60 + R() * 120, 2); } x.fillStyle = "rgba(0,0,0,.3)"; x.fillRect((i % 2) * 256 + 128, i * 64, 3, 64); } }, r),
    bricks: (c1, c2, r) => canvasTex(512, 512, (x) => { x.fillStyle = c2; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { const o = (j % 2) * 32; const v = R() * 0.18 - 0.09; const c = new THREE.Color(c1).offsetHSL(0, 0, v); x.fillStyle = "#" + c.getHexString(); x.fillRect(i * 64 + o + 3, j * 32 + 3, 58, 26); } }, r),
    stones: (r, base = 95) => canvasTex(512, 512, (x) => { x.fillStyle = "#4a4a50"; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const o = (j % 2) * 60; const g = base + R() * 40; x.fillStyle = `rgb(${g},${g},${g + 6})`; x.beginPath(); x.roundRect(i * 120 + o + 4, j * 64 + 4, 112, 56, 14); x.fill(); } }, r),
    snow: (r) => canvasTex(256, 256, (x) => { x.fillStyle = "#f4f7fb"; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(170,190,215,${R() * 0.25})`; x.beginPath(); x.arc(R() * 256, R() * 256, 1 + R() * 5, 0, 7); x.fill(); } }, r),
    sand: (r) => canvasTex(256, 256, (x) => { x.fillStyle = "#ecd39a"; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${170 + R() * 60},${130 + R() * 50},${70 + R() * 40},${R() * 0.35})`; x.fillRect(R() * 256, R() * 256, 2, 2); } }, r),
    grass: (r, base = "#7fb65a") => canvasTex(256, 256, (x) => { x.fillStyle = base; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 1200; i++) { const c = new THREE.Color(base).offsetHSL((R() - 0.5) * 0.03, 0, (R() - 0.5) * 0.14); x.fillStyle = "#" + c.getHexString(); x.fillRect(R() * 256, R() * 256, 2, 3 + R() * 3); } }, r),
    dirt: (r) => canvasTex(256, 256, (x) => { x.fillStyle = "#9a7a52"; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 1000; i++) { x.fillStyle = `rgba(${90 + R() * 70},${65 + R() * 50},${40 + R() * 30},${0.3 + R() * 0.5})`; x.beginPath(); x.arc(R() * 256, R() * 256, 1 + R() * 3, 0, 7); x.fill(); } }, r),
    cobble: (r) => canvasTex(512, 512, (x) => { x.fillStyle = "#57534e"; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const o = (j % 2) * 16; const g = 110 + Math.floor(R() * 40); x.fillStyle = `rgb(${g},${g - 4},${g - 10})`; x.beginPath(); x.roundRect(i * 32 + o + 2, j * 32 + 2, 28, 28, 7); x.fill(); } }, r),
    wallpaper: (c1, c2, r) => canvasTex(256, 256, (x) => { x.fillStyle = c1; x.fillRect(0, 0, 256, 256); x.fillStyle = c2; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(i * 64 + 32 + (j % 2) * 32, j * 64 + 32, 8, 0, 7); x.fill(); } }, r),
  });
  iceMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe8ff, roughness: 0.08, transmission: 0.35, thickness: 1.2, ior: 1.31, clearcoat: 1, emissive: 0x6fb8e8, emissiveIntensity: 0.18, transparent: true, opacity: 0.93 });
  glassMat = new THREE.MeshPhysicalMaterial({ color: 0xd8f0ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
}
// paper with a big headline (newspapers, letters, signs)
export function paperTex(title, sub, headline, o = {}) { return canvasTex(1024, 1320, (x) => { x.fillStyle = o.bg || "#efe6cf"; x.fillRect(0, 0, 1024, 1320); x.fillStyle = "rgba(120,90,40,.08)"; for (let i = 0; i < 60; i++) { x.beginPath(); x.arc(R() * 1024, R() * 1320, 20 + R() * 80, 0, 7); x.fill(); }
  x.fillStyle = "#1c1a17"; x.textAlign = "center"; let fs = 112; x.font = `900 ${fs}px 'Playfair Display', Georgia, serif`; while (x.measureText(title).width > 920) { fs -= 6; x.font = `900 ${fs}px 'Playfair Display', Georgia, serif`; } x.fillText(title, 512, 150); x.fillRect(60, 180, 904, 6);
  x.font = "700 34px Georgia, serif"; x.fillText(sub, 512, 232); x.fillRect(60, 254, 904, 3);
  const hl = headline.split("\n"); fs = o.hs || 150; x.font = `900 ${fs}px 'Playfair Display', Georgia, serif`; for (const l of hl) while (x.measureText(l).width > 930) { fs -= 6; x.font = `900 ${fs}px 'Playfair Display', Georgia, serif`; } hl.forEach((l, k) => x.fillText(l, 512, 400 + k * fs * 1.02));
  const y0 = 420 + hl.length * fs; x.fillStyle = "#3a3630"; for (let c = 0; c < 2; c++) for (let i = 0; i < Math.floor((1260 - y0) / 38); i++) x.fillRect(70 + c * 460, y0 + i * 38, i % 6 === 5 ? 250 : 420, 14);
}); }
export function signTex(text, o = {}) { return canvasTex(o.w || 1024, o.h || 256, (x, w, h) => { x.fillStyle = o.bg || "#f3e6c4"; x.fillRect(0, 0, w, h); if (o.border !== false) { x.strokeStyle = o.fg || "#2a2018"; x.lineWidth = 14; x.strokeRect(10, 10, w - 20, h - 20); } x.fillStyle = o.fg || "#2a2018"; x.textAlign = "center"; x.textBaseline = "middle"; let fs = o.fs || 130; x.font = `900 ${fs}px 'Playfair Display', Georgia, serif`; while (x.measureText(text).width > w - 80) { fs -= 6; x.font = `900 ${fs}px 'Playfair Display', Georgia, serif`; } x.fillText(text, w / 2, h / 2 + 6); }); }

/* ---------- stick characters (flat billboards) ---------- */
const INK = "#1b1b1d";
function drawStick(o) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 1024; const x = c.getContext("2d");
  x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = INK;
  const line = (a, b, cc, d, w = 16) => { x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(cc, d); x.stroke(); };
  if (o.pose === "sit") { line(228, 770, 150, 790); line(150, 790, 150, 975); line(284, 770, 210, 795); line(210, 795, 214, 975); } else if (o.pose === "walk") { line(228, 770, 170, 970); line(284, 770, 330, 970); } else { line(228, 770, 214, 975); line(284, 770, 298, 975); }
  x.fillStyle = INK; const feet = o.pose === "walk" ? [[160, 978], [342, 978]] : (o.pose === "sit" ? [[140, 982], [206, 982]] : [[200, 982], [312, 982]]); for (const f of feet) { x.beginPath(); x.ellipse(f[0], f[1], 30, 14, 0, 0, 7); x.fill(); }
  const SL = [200, 560], SR = [312, 560];
  const P = { down: [[160, 770], [352, 770]], walk: [[150, 740], [362, 740]], sit: [[205, 690], [307, 690]], cheer: [[120, 380], [392, 380]], point: [[160, 770], [455, 470]], pointL: [[57, 470], [352, 770]], hold: [[205, 650], [307, 650]], holdUp: [[200, 330], [312, 330]], hips: [[150, 650, 200, 720], [362, 650, 312, 720]], shrug: [[118, 520, 150, 470], [394, 520, 362, 470]], facepalm: [[160, 770], [380, 560, 300, 360]], wave: [[160, 770], [420, 400, 440, 300]], think: [[160, 770], [360, 640, 300, 450]], ear: [[160, 770], [380, 520, 400, 340]] }[o.pose || "down"];
  const arm = (s, p) => { if (p.length === 4) { line(s[0], s[1], p[0], p[1]); line(p[0], p[1], p[2], p[3]); return [p[2], p[3]]; } line(s[0], s[1], p[0], p[1]); return p; };
  const hL = arm(SL, P[0]), hR = arm(SR, P[1]);
  x.fillStyle = o.coat || "#3b5998"; x.lineWidth = 10; x.beginPath(); x.moveTo(196, 530); x.quadraticCurveTo(256, 515, 316, 530); x.lineTo(338, 785); x.quadraticCurveTo(256, 800, 174, 785); x.closePath(); x.fill(); x.stroke();
  if (o.dress) { x.fillStyle = o.coat; x.beginPath(); x.moveTo(184, 700); x.lineTo(338, 700); x.lineTo(370, 900); x.quadraticCurveTo(256, 920, 142, 900); x.closePath(); x.fill(); x.stroke(); }
  if (o.detail === "buttons") { x.fillStyle = "#e9c46a"; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(256, 580 + i * 50, 8, 0, 7); x.fill(); } }
  if (o.detail === "vest") { x.fillStyle = "#f4f1ea"; x.beginPath(); x.moveTo(236, 528); x.lineTo(276, 528); x.lineTo(256, 640); x.closePath(); x.fill(); x.fillStyle = o.tie || "#b23a3a"; x.beginPath(); x.moveTo(246, 535); x.lineTo(266, 535); x.lineTo(256, 575); x.closePath(); x.fill(); }
  if (o.detail === "belt") { x.fillStyle = INK; x.fillRect(180, 690, 152, 16); }
  if (o.detail === "apron") { x.fillStyle = "#f4f1ea"; x.beginPath(); x.roundRect(200, 600, 112, 190, 10); x.fill(); x.lineWidth = 6; x.stroke(); }
  if (o.detail === "stripes") { x.fillStyle = "rgba(255,255,255,.85)"; for (let i = 0; i < 4; i++) x.fillRect(184 + i * 2, 570 + i * 55, 146 - i * 4, 14); }
  if (o.detail === "cross") { x.fillStyle = "#d33"; x.fillRect(246, 580, 20, 70); x.fillRect(221, 605, 70, 20); }
  // props in the right hand
  const pr = o.prop, hx0 = hR[0], hy0 = hR[1];
  if (pr === "paper") { x.save(); x.translate(256, 640); x.rotate(-0.05); x.fillStyle = "#f3ecd8"; x.lineWidth = 6; x.fillRect(-120, -95, 240, 175); x.strokeRect(-120, -95, 240, 175); x.fillStyle = "#333"; x.fillRect(-100, -78, 200, 18); for (let i = 0; i < 6; i++) x.fillRect(-100, -45 + i * 18, i % 3 === 2 ? 120 : 200, 6); x.restore(); }
  if (pr === "tube") { x.save(); x.translate(hx0, hy0); x.rotate(-0.9); x.fillStyle = "#f3ecd8"; x.lineWidth = 6; x.fillRect(-14, -150, 28, 170); x.strokeRect(-14, -150, 28, 170); x.restore(); }
  if (pr === "cane") line(hx0, hy0, hx0 + 10, 980, 10);
  if (pr === "lantern") { x.fillStyle = "#ffd27a"; x.lineWidth = 6; x.beginPath(); x.roundRect(hx0 - 26, hy0 + 10, 52, 64, 8); x.fill(); x.stroke(); }
  if (pr === "book") { x.fillStyle = o.propColor || "#7a2e2e"; x.lineWidth = 6; x.beginPath(); x.roundRect(186, 590, 140, 100, 6); x.fill(); x.stroke(); }
  if (pr === "needle") { x.save(); x.translate(hx0, hy0); x.rotate(-0.6); x.fillStyle = "#cfe6f0"; x.lineWidth = 5; x.fillRect(-8, -110, 16, 90); x.strokeRect(-8, -110, 16, 90); line(0, -110, 0, -150, 4); x.restore(); }
  if (pr === "handle") { x.fillStyle = "#3a3a40"; x.lineWidth = 6; x.beginPath(); x.roundRect(hx0 - 10, hy0 - 120, 20, 140, 8); x.fill(); x.stroke(); }
  if (pr === "camera") { x.fillStyle = "#5a3a22"; x.lineWidth = 6; x.beginPath(); x.roundRect(186, 590, 140, 110, 8); x.fill(); x.stroke(); x.fillStyle = "#222"; x.beginPath(); x.arc(256, 645, 30, 0, 7); x.fill(); }
  if (pr === "key") { x.fillStyle = "#c8a24a"; x.lineWidth = 5; x.beginPath(); x.roundRect(hx0 - 40, hy0 - 16, 70, 26, 6); x.fill(); x.stroke(); }
  for (const h of [hL, hR]) { x.fillStyle = "#fbfbf8"; x.strokeStyle = INK; x.lineWidth = 7; x.beginPath(); x.arc(h[0], h[1], 17, 0, 7); x.fill(); x.stroke(); }
  const hx = 256, hy = 330, hr = 172;
  x.fillStyle = "#fbfbf8"; x.lineWidth = 12; x.beginPath(); x.arc(hx, hy, hr, 0, 7); x.fill(); x.stroke();
  x.fillStyle = "rgba(0,0,0,.05)"; x.beginPath(); x.arc(hx + 30, hy + 40, hr - 30, 0, 7); x.fill();
  const e = o.expr || "neutral"; x.fillStyle = INK; x.strokeStyle = INK;
  const eye = (cx, cy, rx, ry) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); };
  const brow = (a, b, cc, d) => line(a, b, cc, d, 11);
  const EL = [200, 330], ER = [312, 330];
  if (e === "laugh" || e === "happyClosed") { x.lineWidth = 11; for (const p of [EL, ER]) { x.beginPath(); x.arc(p[0], p[1] + 10, 22, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); } }
  else if (e === "shock") { for (const p of [EL, ER]) { x.fillStyle = "#fff"; x.lineWidth = 8; x.beginPath(); x.ellipse(p[0], p[1], 30, 36, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = INK; eye(p[0], p[1] + 4, 10, 12); } }
  else if (e === "smug" || e === "sleepy") { for (const p of [EL, ER]) { eye(p[0], p[1] + 6, 15, 17); x.fillStyle = "#fbfbf8"; x.fillRect(p[0] - 20, p[1] - 22, 40, 22 + (e === "sleepy" ? 10 : 0)); x.fillStyle = INK; line(p[0] - 20, p[1] + (e === "sleepy" ? 10 : 0), p[0] + 20, p[1] + (e === "sleepy" ? 10 : 0), 8); } }
  else { eye(EL[0], EL[1], 15, 21); eye(ER[0], ER[1], 15, 21); }
  if (e === "smug") { brow(176, 285, 222, 292); brow(290, 278, 336, 268); x.lineWidth = 10; x.beginPath(); x.moveTo(226, 420); x.quadraticCurveTo(275, 438, 306, 404); x.stroke(); }
  if (e === "neutral" || e === "sleepy") { x.lineWidth = 10; x.beginPath(); x.arc(256, 395, 32, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke(); }
  if (e === "happy" || e === "happyClosed") { x.fillStyle = "#7a2230"; x.beginPath(); x.moveTo(200, 400); x.quadraticCurveTo(256, 480, 312, 400); x.closePath(); x.fill(); x.lineWidth = 10; x.stroke(); }
  if (e === "laugh") { x.fillStyle = "#7a2230"; x.beginPath(); x.moveTo(196, 392); x.quadraticCurveTo(256, 500, 316, 392); x.closePath(); x.fill(); x.lineWidth = 10; x.stroke(); x.fillStyle = "#e46a7c"; x.beginPath(); x.ellipse(256, 450, 26, 14, 0, 0, 7); x.fill(); x.fillStyle = "#79c7ff"; x.beginPath(); x.ellipse(160, 360, 9, 14, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(352, 360, 9, 14, 0, 0, 7); x.fill(); }
  if (e === "sad") { brow(170, 290, 222, 274); brow(290, 274, 342, 290); x.lineWidth = 10; x.beginPath(); x.arc(256, 455, 36, 1.15 * Math.PI, 1.85 * Math.PI); x.stroke(); x.fillStyle = "#79c7ff"; x.beginPath(); x.moveTo(316, 356); x.quadraticCurveTo(300, 392, 316, 398); x.quadraticCurveTo(332, 392, 316, 356); x.fill(); }
  if (e === "determined") { brow(168, 280, 226, 302); brow(286, 302, 344, 280); line(222, 418, 290, 418, 10); }
  if (e === "angry") { brow(168, 276, 226, 306); brow(286, 306, 344, 276); x.lineWidth = 10; x.beginPath(); x.arc(256, 450, 32, 1.15 * Math.PI, 1.85 * Math.PI); x.stroke(); }
  if (e === "shock") { brow(168, 262, 222, 250); brow(290, 250, 344, 262); x.fillStyle = INK; x.beginPath(); x.ellipse(256, 430, 24, 32, 0, 0, 7); x.fill(); }
  if (e === "worried") { brow(172, 288, 222, 276); brow(290, 276, 340, 288); x.lineWidth = 9; x.beginPath(); x.moveTo(222, 420); x.quadraticCurveTo(240, 405, 256, 420); x.quadraticCurveTo(272, 435, 290, 420); x.stroke(); }
  if (e === "mock") { brow(170, 286, 222, 280); brow(290, 268, 342, 262); x.fillStyle = "#7a2230"; x.beginPath(); x.moveTo(214, 400); x.quadraticCurveTo(262, 470, 318, 392); x.closePath(); x.fill(); x.lineWidth = 9; x.stroke(); }
  if (e === "sick") { x.fillStyle = "rgba(120,190,90,.35)"; x.beginPath(); x.arc(hx, hy + 20, hr - 20, 0, 7); x.fill(); x.fillStyle = INK; brow(172, 288, 222, 276); brow(290, 276, 340, 288); x.lineWidth = 9; x.beginPath(); x.arc(256, 450, 26, 1.15 * Math.PI, 1.85 * Math.PI); x.stroke(); }
  if (o.beard) { x.fillStyle = o.beard; x.lineWidth = 9; x.beginPath(); x.moveTo(150, 380); x.quadraticCurveTo(256, 560, 362, 380); x.quadraticCurveTo(256, 450, 150, 380); x.fill(); x.stroke(); }
  if (o.mustache) { x.fillStyle = o.mustache; x.beginPath(); x.ellipse(230, 385, 30, 12, 0.2, 0, 7); x.fill(); x.beginPath(); x.ellipse(282, 385, 30, 12, -0.2, 0, 7); x.fill(); }
  if (o.glasses) { x.lineWidth = 7; x.beginPath(); x.arc(200, 330, 34, 0, 7); x.stroke(); x.beginPath(); x.arc(312, 330, 34, 0, 7); x.stroke(); line(234, 326, 278, 326, 7); }
  x.lineWidth = 10; x.strokeStyle = INK;
  const hat = o.hat;
  if (hat === "top") { x.fillStyle = "#1e1e24"; x.beginPath(); x.ellipse(256, 178, 150, 26, 0, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.roundRect(170, 20, 172, 160, 10); x.fill(); x.stroke(); x.fillStyle = o.band || "#7a2e2e"; x.fillRect(174, 140, 164, 26); }
  if (hat === "bowler") { x.fillStyle = o.hatColor || "#3a2a20"; x.beginPath(); x.ellipse(256, 190, 150, 24, 0, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.arc(256, 190, 112, Math.PI, 0); x.fill(); x.stroke(); }
  if (hat === "cap") { x.fillStyle = o.hatColor || "#4a5568"; x.beginPath(); x.ellipse(256, 175, 165, 70, 0, Math.PI, 0); x.fill(); x.stroke(); x.beginPath(); x.ellipse(300, 182, 120, 22, 0.08, 0, 7); x.fill(); x.stroke(); }
  if (hat === "straw") { x.fillStyle = "#e3c06a"; x.beginPath(); x.ellipse(256, 175, 205, 34, 0, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.roundRect(186, 95, 140, 82, 30); x.fill(); x.stroke(); x.fillStyle = "#b33"; x.fillRect(188, 150, 136, 16); }
  if (hat === "sailor") { x.fillStyle = "#fff"; x.beginPath(); x.ellipse(256, 168, 120, 46, 0, Math.PI, 0); x.fill(); x.stroke(); x.fillStyle = "#2b4c8c"; x.fillRect(140, 160, 232, 22); }
  if (hat === "bun") { x.fillStyle = o.hatColor || "#3a2418"; x.beginPath(); x.arc(256, 300, 178, Math.PI * 1.05, Math.PI * 1.95); x.lineTo(410, 260); x.quadraticCurveTo(256, 190, 102, 260); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.arc(256, 128, 52, 0, 7); x.fill(); x.stroke(); }
  if (hat === "wig") { x.fillStyle = o.hatColor || "#eeeae0"; for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(256 + s * 170, 280 + k * 60, 38, 0, 7); x.fill(); x.stroke(); } } x.beginPath(); x.arc(256, 300, 178, Math.PI * 1.05, Math.PI * 1.95); x.quadraticCurveTo(256, 200, 102, 260); x.fill(); x.stroke(); }
  if (hat === "crown") { x.fillStyle = "#f2c230"; x.beginPath(); x.moveTo(150, 190); x.lineTo(150, 70); x.lineTo(203, 125); x.lineTo(256, 40); x.lineTo(309, 125); x.lineTo(362, 70); x.lineTo(362, 190); x.closePath(); x.fill(); x.stroke(); x.fillStyle = "#7fd3ff"; for (const p of [[203, 160], [256, 150], [309, 160]]) { x.beginPath(); x.arc(p[0], p[1], 16, 0, 7); x.fill(); x.stroke(); } }
  if (hat === "bonnet") { x.fillStyle = o.hatColor || "#f4efe2"; x.beginPath(); x.arc(256, 300, 190, Math.PI * 1.0, Math.PI * 2.0); x.quadraticCurveTo(256, 230, 66, 300); x.fill(); x.stroke(); }
  if (hat === "helmet") { x.fillStyle = o.hatColor || "#e0b84a"; x.beginPath(); x.arc(256, 230, 160, Math.PI, 0); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.ellipse(256, 230, 200, 20, 0, 0, 7); x.fill(); x.stroke(); }
  if (hat === "hair") { x.fillStyle = o.hatColor || "#3a2418"; x.beginPath(); x.arc(256, 300, 178, Math.PI * 1.08, Math.PI * 1.92); x.quadraticCurveTo(256, 210, 110, 250); x.fill(); x.stroke(); }
  if (hat === "chef") { x.fillStyle = "#fff"; x.beginPath(); x.roundRect(180, 60, 152, 120, 20); x.fill(); x.stroke(); for (const cx of [190, 256, 322]) { x.beginPath(); x.arc(cx, 70, 50, 0, 7); x.fill(); x.stroke(); } }
  return srgb(new THREE.CanvasTexture(c));
}
const stickCache = {};
function stickTex(o) { const k = JSON.stringify(o); return stickCache[k] || (stickCache[k] = drawStick(o)); }
let blobTex;
export const chars = [];
export function stick(parent, x, z, o, scale = 1, y = 0) {
  if (!blobTex) blobTex = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, "rgba(0,0,0,.45)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 3.4).translate(0, 1.7, 0), new THREE.MeshBasicMaterial({ map: stickTex(o), alphaTest: 0.5, toneMapped: false, side: THREE.DoubleSide }));
  m.scale.setScalar(scale); g.add(m);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(1.6 * scale, 0.7 * scale), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.position.y = 0.02; g.add(b);
  const c = { g, m, base: o, o: Object.assign({}, o), phase: R() * 6, scale }; chars.push(c); return c;
}
export function setLook(c, over) { const o = Object.assign({}, c.base, over || {}); const k = JSON.stringify(o); if (c.key !== k) { c.key = k; c.m.material.map = stickTex(o); c.o = o; } }
export const wpos = c => c.g.getWorldPosition(V());

/* ---------- builders ---------- */
export const waters = [];
export function water(parent, cx, cz, w, d, color, y = -0.6, segs = 90) { const geo = new THREE.PlaneGeometry(w, d, segs, segs); geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.18, metalness: 0.1, flatShading: true })); m.position.set(cx, y, cz); m.receiveShadow = true; parent.add(m); waters.push({ m, base: geo.attributes.position.array.slice() }); return m; }
export function ground(parent, w, d, tex, x = 0, z = 0, color) { const g = add(parent, new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex || null, color: color || 0xffffff, roughness: 1 }), x, 0, z); g.rotation.x = -Math.PI / 2; return g; }
export function ship(parent, x, z, ry, s = 1, name) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); parent.add(g);
  const sh = new THREE.Shape(); sh.moveTo(-8, 3); sh.lineTo(8.5, 3); sh.quadraticCurveTo(8.2, 0.5, 5.5, -1); sh.lineTo(-6.5, -1); sh.quadraticCurveTo(-8.3, 0.4, -8, 3);
  const hullG = new THREE.ExtrudeGeometry(sh, { depth: 4.4, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 3 }); hullG.translate(0, 0, -2.2);
  add(g, hullG, mat("#5a3520", { roughness: 0.7 })); add(g, new THREE.BoxGeometry(16.8, 0.35, 4.9), mat("#e3c27a"), 0.2, 2.2, 0); add(g, new THREE.BoxGeometry(16.4, 0.2, 4.5), mat("#9b6a3c"), 0.2, 3.05, 0); add(g, RB(4, 1.4, 3.6, 0.1), mat("#6b4428"), -5, 3.8, 0);
  const sailM = mat("#f3ead4", { side: THREE.DoubleSide, roughness: 0.9 });
  for (const [mx, h] of [[-1.5, 15], [4, 13]]) { add(g, new THREE.CylinderGeometry(0.16, 0.22, h, 10), mat("#4a2e1c"), mx, 3 + h / 2, 0); for (const [sy, sw, shh] of [[3 + h * 0.42, 6.4, 4.2], [3 + h * 0.75, 5, 3.2]]) { const sg = new THREE.PlaneGeometry(sw, shh, 10, 6); const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / sw; p.setZ(i, (1 - 4 * u * u) * 0.7); } sg.computeVertexNormals(); const smh = add(g, sg, sailM, mx, sy, 0.25); smh.rotation.y = Math.PI / 2; add(g, new THREE.CylinderGeometry(0.08, 0.08, sw + 0.4, 6), mat("#4a2e1c"), mx, sy + shh / 2, 0.2).rotation.x = Math.PI / 2; } }
  if (name) { const t = canvasTex(1024, 192, (x) => { x.font = "900 130px 'Playfair Display', Georgia, serif"; x.textAlign = "center"; x.fillStyle = "#f3dfa2"; x.fillText(name, 512, 140); }); add(g, new THREE.PlaneGeometry(6, 1.1), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6 }), 1.5, 1.2, 2.62, false); }
  g.userData.bob = R() * 6; return g;
}
export function house(parent, x, z, ry, o = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const w = o.w || 7 + R() * 3, h = o.h || 6 + R() * 5, d = o.d || 7;
  add(g, new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: o.tex || null, color: o.tex ? 0xffffff : (o.wall || "#d8c8a8"), roughness: 0.9 }), 0, h / 2, 0);
  if (o.flat) { add(g, new THREE.BoxGeometry(w + 0.4, 0.6, d + 0.4), mat(o.trim || "#f2e6cf"), 0, h + 0.3, 0); if (o.dome) add(g, new THREE.SphereGeometry(w * 0.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(o.dome), 0, h + 0.6, 0); }
  else { const roof = add(g, new THREE.ConeGeometry(Math.max(w, d) * 0.78, 3.5, 4), mat(o.roof || "#5a4a44"), 0, h + 1.75, 0); roof.rotation.y = Math.PI / 4; if (o.snowRoof) { const sr = add(g, new THREE.ConeGeometry(Math.max(w, d) * 0.8, 1.6, 4), mat("#f4f7fb"), 0, h + 2.8, 0); sr.rotation.y = Math.PI / 4; } }
  const winM = new THREE.MeshStandardMaterial({ color: o.win || "#2b3445", emissive: o.glow || "#000000", emissiveIntensity: 0.9, roughness: 0.3 });
  for (let fy = 1; fy < h / 3.2; fy++) for (const sx of [-w / 3.2, 0, w / 3.2]) { if (o.arch) { add(g, new THREE.CircleGeometry(0.6, 16, 0, Math.PI), winM, sx, fy * 3 + 0.5, d / 2 + 0.03, false); add(g, new THREE.PlaneGeometry(1.2, 1.1), winM, sx, fy * 3 - 0.05, d / 2 + 0.03, false); } else add(g, new THREE.PlaneGeometry(1.1, 1.5), winM, sx, fy * 3, d / 2 + 0.03, false); }
  if (o.door !== false) add(g, new THREE.PlaneGeometry(1.4, 2.4), mat(o.doorC || "#4a2e1c"), 0, 1.2, d / 2 + 0.04, false);
  g.userData.size = [w, h, d]; return g;
}
export function palm(parent, x, z, h = 7) { const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g); const tm = mat("#8a6a44"); let px = 0, py = 0; for (let i = 0; i < 7; i++) { const s = add(g, new THREE.CylinderGeometry(0.28 - i * 0.02, 0.34 - i * 0.02, h / 7 + 0.1, 8), tm, px, py + h / 14, 0); s.rotation.z = -0.05 * i; px += 0.08 * i; py += h / 7; } const lm = mat("#2f8f4a", { side: THREE.DoubleSide }); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.55, 4.2, 4), lm); leaf.scale.set(1, 1, 0.25); leaf.position.set(px + Math.cos(a) * 1.6, py - 0.2, Math.sin(a) * 1.6); leaf.rotation.set(0, -a, 0); leaf.rotateZ(Math.PI / 2 + 0.45); leaf.castShadow = true; g.add(leaf); } return g; }
export function pine(parent, x, z, snow = false, s = 1) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g); add(g, new THREE.CylinderGeometry(0.25, 0.35, 2, 8), mat("#5a3d28"), 0, 1, 0); for (let i = 0; i < 3; i++) { add(g, new THREE.ConeGeometry(2 - i * 0.5, 2.6, 8), mat("#2f5a46"), 0, 2.6 + i * 1.3, 0); if (snow) add(g, new THREE.ConeGeometry(1.6 - i * 0.45, 1, 8), mat("#f4f7fb"), 0, 3.4 + i * 1.3, 0); } return g; }
export function tree(parent, x, z, s = 1, leaf) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g); add(g, new THREE.CylinderGeometry(0.3, 0.45, 3, 8), mat("#6a4428"), 0, 1.5, 0); const lv = mat(leaf || pick(["#4f9a45", "#5aa84a", "#3f8a3f"]), { roughness: 0.9 }); add(g, new THREE.IcosahedronGeometry(2.2, 1), lv, 0, 4.2, 0); add(g, new THREE.IcosahedronGeometry(1.5, 1), lv, 1.1, 3.6, 0.4); add(g, new THREE.IcosahedronGeometry(1.4, 1), lv, -1, 3.8, -0.4); return g; }
export function horse(parent, x, z, ry, col = "#7a5232") { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); const m = mat(col, { roughness: 0.8 }); add(g, RB(2.4, 1.1, 0.9, 0.35), m, 0, 1.9, 0); const nk = add(g, RB(0.6, 1.3, 0.55, 0.2), m, 1.2, 2.5, 0); nk.rotation.z = -0.5; add(g, RB(1.0, 0.5, 0.5, 0.18), m, 1.7, 3.0, 0); add(g, RB(0.3, 0.9, 0.12, 0.05), mat("#2a1a10"), 1.0, 2.7, 0); for (const [lx, lz] of [[-0.9, -0.3], [-0.9, 0.3], [0.9, -0.3], [0.9, 0.3]]) add(g, new THREE.CylinderGeometry(0.13, 0.12, 1.4, 8), m, lx, 0.7, lz); add(g, RB(0.15, 0.9, 0.15, 0.05), mat("#2a1a10"), -1.3, 1.7, 0).rotation.z = 0.5; for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(0.05, 6, 6), mat("#111"), 1.85, 3.12, s * 0.22); return g; }
export function cow(parent, x, z, ry) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); const m = mat("#f4f1ea", { roughness: 0.85 }); add(g, RB(2.3, 1.2, 1.1, 0.35), m, 0, 1.6, 0); for (const [sx, sz, sy] of [[-0.4, 0.56, 1.7], [0.5, -0.56, 1.5], [0.1, 0.56, 1.3]]) add(g, new THREE.CircleGeometry(0.3, 16), mat("#2a2420"), sx, sy, sz * 1.0, false).rotation.y = sz > 0 ? 0 : Math.PI; add(g, RB(0.8, 0.7, 0.7, 0.2), m, 1.4, 2.0, 0); add(g, RB(0.45, 0.35, 0.6, 0.12), mat("#f0b8b0"), 1.85, 1.85, 0); for (const s of [-1, 1]) { add(g, new THREE.ConeGeometry(0.07, 0.35, 8), mat("#e8dcc0"), 1.35, 2.45, s * 0.3); add(g, new THREE.SphereGeometry(0.05, 6, 6), mat("#111"), 1.8, 2.15, s * 0.22); } for (const [lx, lz] of [[-0.8, -0.35], [-0.8, 0.35], [0.8, -0.35], [0.8, 0.35]]) add(g, new THREE.CylinderGeometry(0.14, 0.13, 1.0, 8), m, lx, 0.5, lz); add(g, new THREE.SphereGeometry(0.22, 10, 8), mat("#f0b8b0"), -0.4, 0.95, 0); return g; }

/* ---------- scenes + shot helpers ---------- */
export const SC = []; export const O = k => V(k * 500, 0, 0);
export function sceneGroup(k) { const g = new THREE.Group(); g.position.copy(O(k)); scene.add(g); SC[k] = g; return g; }
export const at = (k, x, y, z) => O(k).add(V(x, y, z));
export const seg = i => ({ a: LT[i].start, b: LT[i].start + LT[i].dur });
export const prog = (i, t) => { const s = seg(i); return clamp((t - s.a) / (s.b - s.a)); };
export const progRange = (i0, i1, t) => { const a = seg(i0).a, b = seg(i1).b; return clamp((t - a) / (b - a)); };

/* ---------- captions + loop ---------- */
let ALLW = null;
function caption(t) {
  if (!ALLW) { ALLW = []; LT.forEach(L => L.words.forEach(w => ALLW.push(w))); }
  let k = -1; for (let j = 0; j < ALLW.length; j++) { if (ALLW[j].t <= t + 0.02) k = j; else break; }
  if (k < 0) return; const w = ALLW[k], nx = ALLW[k + 1]; const end = nx ? Math.min(nx.t, w.t + w.d + 0.4) : w.t + w.d + 0.4; if (t > end) return;
  const o2 = E.o2; const txt = w.w; const age = t - w.t; const s = 1 + 0.12 * Math.max(0, 1 - age / 0.1);
  o2.save(); o2.translate(W / 2, H * 0.635); o2.scale(s, s); let fs = 84; o2.font = `800 ${fs}px Poppins, 'Arial Black', sans-serif`; const mw = o2.measureText(txt).width; if (mw > W * 0.86) { fs = Math.floor(fs * W * 0.86 / mw); o2.font = `800 ${fs}px Poppins, 'Arial Black', sans-serif`; }
  o2.textAlign = "center"; o2.textBaseline = "middle"; o2.lineJoin = "round"; o2.lineWidth = 16; o2.strokeStyle = "#000"; o2.strokeText(txt, 0, 4); o2.strokeText(txt, 0, 0); o2.fillStyle = "#ffffff"; o2.fillText(txt, 0, 0); o2.restore();
}
function lineAt(t) { let i = 0; for (let k = 0; k < LT.length; k++) if (LT[k].start <= t) i = k; return i; }
// PLAN[i] = [shot,...]; shot = {s:"name", ...extra}; SHOT[name](p, shot, t) -> {k, env, pos, look, fov}; animate(t, i, k, shot, p)
export async function run(PLAN, SHOT, animate) {
  if (PLAN.length !== LT.length) console.warn("PLAN has " + PLAN.length + " lines, narration has " + LT.length);
  let lastEnv = ""; const dummyV = V();
  window.renderFrame = function (t) {
    const i = Math.min(lineAt(t), PLAN.length - 1), L = LT[i], plan = PLAN[i];
    const local = Math.min(L.dur, t - L.start), n = plan.length, sl = L.dur / n;
    const k = Math.min(n - 1, Math.floor(local / sl)), p = Math.min(1, Math.max(0, (local - k * sl) / sl));
    const sh = plan[k]; const cam = SHOT[sh.s](p, sh, t);
    const envKey = (typeof cam.env === "string" ? cam.env : JSON.stringify(cam.env)) + cam.k; if (lastEnv !== envKey) { applyEnv(cam.env, O(cam.k)); lastEnv = envKey; }
    const sw = V(Math.sin(t * 1.7) * 0.02, Math.sin(t * 2.3) * 0.015, 0);
    camera.position.copy(cam.pos).add(sw); camera.fov = cam.fov || 45; camera.updateProjectionMatrix(); camera.up.set(0, 1, 0); camera.lookAt(cam.look); if (cam.roll) camera.rotateZ(cam.roll);
    sky.position.copy(camera.position);
    SC.forEach((g, idx) => { if (g) g.visible = idx === cam.k; });
    for (const w of waters) { let par = w.m.parent; while (par && SC.indexOf(par) < 0) par = par.parent; if (!par || SC.indexOf(par) !== cam.k) continue; const a = w.m.geometry.attributes.position; for (let j = 0; j < a.count; j++) { const x = w.base[j * 3], z = w.base[j * 3 + 2]; a.array[j * 3 + 1] = Math.sin(x * 0.18 + t * 1.6) * 0.18 + Math.sin(z * 0.23 + t * 1.2) * 0.14 + Math.sin((x + z) * 0.5 + t * 2.3) * 0.05; } a.needsUpdate = true; w.m.geometry.computeVertexNormals(); }
    SC[cam.k] && SC[cam.k].traverse(o => { if (o.userData && o.userData.bob !== undefined) { o.position.y = Math.sin(t * 1.3 + o.userData.bob) * 0.18 - 0.2; o.rotation.z = Math.sin(t * 1.1 + o.userData.bob) * 0.025; } });
    animate(t, i, cam.k, sh, p);
    for (const c of chars) {
      const wp = c.g.getWorldPosition(dummyV); c.m.rotation.y = Math.atan2(camera.position.x - wp.x, camera.position.z - wp.z) - c.g.rotation.y;
      const e = c.o.expr, pose = c.o.pose; let y = 0, rz = 0;
      if (e === "laugh" || e === "mock") { y = Math.abs(Math.sin(t * 11 + c.phase)) * 0.09; rz = Math.sin(t * 11 + c.phase) * 0.04; }
      else if (pose === "cheer") y = Math.abs(Math.sin(t * 6 + c.phase)) * 0.28;
      else if (pose === "walk") { y = Math.abs(Math.sin(t * 7 + c.phase)) * 0.08; rz = Math.sin(t * 7 + c.phase) * 0.03; }
      else y = Math.sin(t * 2 + c.phase) * 0.015;
      c.m.position.y = y; c.m.rotation.z = rz; c.m.scale.y = c.scale * (1 + Math.sin(t * 2.2 + c.phase) * 0.012);
    }
    composer.render(); E.o2.drawImage(E.glCanvas, 0, 0, W, H); caption(t);
    return E.out.toDataURL("image/jpeg", 0.93);
  };
  window.renderFrame(0.3); window.READY = { total: TOTAL };
}
