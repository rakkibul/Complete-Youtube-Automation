// Shared engine for Type 1 (fantasy-rule loop story) blocky-toy-look Shorts. Each story page imports this,
// builds its own world, props, characters, PLAN and shots, then calls run().
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export { THREE, RoundedBoxGeometry };

export const W = 1080, H = 1440;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const Lp = (a, b, p) => a.clone().lerp(b, p);
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const sm = p => { p = clamp(p); return p * p * (3 - 2 * p); };
export const mix = (a, b, p) => a + (b - a) * p;
export function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export let R = rng(7);
export const pick = a => a[Math.floor(R() * a.length)];
export const srgb = t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const RB = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, r);
export const plastic = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0 }, o));
export const fwd = r => V(Math.sin(r), 0, Math.cos(r));
export function canvasTex(w, h, draw, repeat) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = srgb(new THREE.CanvasTexture(c)); if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); } return t; }

export let scene, camera, renderer, composer, E;
export function add(parent, geo, m, x = 0, y = 0, z = 0, shadow = true) { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = shadow; me.receiveShadow = true; (parent || scene).add(me); return me; }

/* ---------------- boot ---------------- */
export async function boot(cfg) {
  R = rng(cfg.seed || 7);
  E = {};
  const TIMING = await (await fetch("/" + cfg.timing)).json();
  E.LT = TIMING.lines; E.TOTAL = TIMING.total;
  const glCanvas = document.createElement("canvas"); E.glCanvas = glCanvas;
  renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = cfg.exposure || 1.15;
  scene = new THREE.Scene();
  const f = cfg.fog || ["#9db4d8", 90, 400]; scene.fog = new THREE.Fog(f[0], f[1], f[2]);
  camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 2500); scene.add(camera);
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { samples: 8, type: THREE.HalfFloatType }));
  composer.addPass(new RenderPass(scene, camera));
  const b = cfg.bloom || [0.25, 0.5, 0.92]; E.bloom = new UnrealBloomPass(new THREE.Vector2(W, H), b[0], b[1], b[2]); composer.addPass(E.bloom);
  composer.addPass(new OutputPass());
  // sky dome with optional sun disc
  E.skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunDir: { value: V(0, 1, 0) }, sunCol: { value: new THREE.Color("#fff") }, sunAmt: { value: 0 } };
  E.sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: E.skyU,
    vertexShader: "varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader: "uniform vec3 top;uniform vec3 mid;uniform vec3 bot;uniform vec3 sunDir;uniform vec3 sunCol;uniform float sunAmt;varying vec3 vP;void main(){float h=vP.y;vec3 c=mix(mid,top,smoothstep(0.03,0.7,h));c=mix(bot,c,smoothstep(-0.05,0.2,h));float d=max(dot(normalize(vP),normalize(sunDir)),0.0);c+=sunCol*(pow(d,700.0)*2.0+pow(d,30.0)*0.3)*sunAmt;gl_FragColor=vec4(c,1.0);}" }));
  E.sky.renderOrder = -10; scene.add(E.sky);
  E.setSky = (t, m, bt) => { E.skyU.top.value.set(t); E.skyU.mid.value.set(m); E.skyU.bot.value.set(bt); };
  E.setSky(...(cfg.sky || ["#0a1440", "#2b4590", "#7486c0"]));
  if (cfg.stars) { const g = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 1600; i++) { const u = R() * Math.PI * 2, y = 0.1 + R() * 0.9, r = Math.sqrt(1 - y * y); p.push(Math.cos(u) * r * 1500, y * 1500, Math.sin(u) * r * 1500); } g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    E.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe6ecff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: cfg.stars })); scene.add(E.stars); }
  const hm = cfg.hemi || ["#c4d0ff", "#4a4450", 2.2]; E.hemi = new THREE.HemisphereLight(hm[0], hm[1], hm[2]); scene.add(E.hemi);
  E.fill = new THREE.DirectionalLight(0xfff1dc, cfg.fill == null ? 0.9 : cfg.fill); camera.add(E.fill); E.fill.position.set(0.3, 0.4, 0); E.fill.target.position.set(0, 0, -1); camera.add(E.fill.target);
  const k = cfg.key || ["#e2e9ff", 2.6, [22, 70, -100]]; E.key = new THREE.DirectionalLight(k[0], k[1]); E.key.position.set(...k[2]); E.key.castShadow = true;
  E.key.shadow.mapSize.set(4096, 4096); const sb = cfg.shadowBox || 80;
  Object.assign(E.key.shadow.camera, { left: -sb, right: sb, top: sb, bottom: -sb, near: 1, far: 400 }); E.key.shadow.bias = -0.0004; E.key.shadow.normalBias = 0.02; E.key.shadow.radius = 3;
  scene.add(E.key, E.key.target);
  E.out = document.getElementById("out"); E.o2 = E.out.getContext("2d");
  return E;
}
export const seg = i => { const L = E.LT[i]; return { a: L.start, b: L.start + L.dur }; };
export const prog = (i, t) => { const s = seg(i); return clamp((t - s.a) / (s.b - s.a)); };
export const progRange = (i0, i1, t) => { const a = seg(i0).a, b = seg(i1).b; return clamp((t - a) / (b - a)); };

/* ---------------- textures + builders ---------------- */
export function cobbleTex(rep = 18, base = "#4a4f60", lo = 88) { return canvasTex(512, 512, (x) => { x.fillStyle = base; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const o = (j % 2) * 16; const g = lo + Math.floor(R() * 30); x.fillStyle = `rgb(${g},${g + 4},${g + 14})`; x.beginPath(); x.roundRect(i * 32 + o + 2, j * 32 + 2, 28, 28, 5); x.fill(); } }, [rep, rep]); }
export function noiseTex(base, spots, rep = 20, n = 900, sz = 4) { return canvasTex(256, 256, (x) => { x.fillStyle = base; x.fillRect(0, 0, 256, 256); for (let i = 0; i < n; i++) { x.fillStyle = pick(spots); x.globalAlpha = 0.25 + R() * 0.5; x.beginPath(); x.arc(R() * 256, R() * 256, 0.5 + R() * sz, 0, 7); x.fill(); } x.globalAlpha = 1; }, [rep, rep]); }
export function ground(color, size = 1600, tex) { const g = add(scene, new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ color: tex ? 0xffffff : color, map: tex || null, roughness: 1 }), 0, 0, 0, false); g.rotation.x = -Math.PI / 2; return g; }
export function plane(w, d, m, x, y, z) { const g = add(scene, new THREE.PlaneGeometry(w, d), m, x, y, z, false); g.rotation.x = -Math.PI / 2; return g; }
export const WALLS = ["#e3d3b6", "#cdbb9e", "#efe2c8", "#b7a58e", "#d4c2a2", "#c3c9cf", "#e8d0b0"], ROOFS = ["#8a3b2e", "#4b4a5e", "#7a5636", "#5d3a30", "#38506a", "#9a4a32"];
export function house(x, z, ry, o = {}) {
  const w = o.w || 6.5 + R() * 3, h = o.h || 5.5 + R() * 4, d = o.d || 6.5; const g = new THREE.Group();
  const winMat = o.winMat || new THREE.MeshBasicMaterial({ color: o.win || 0xffc56a });
  const trim = new THREE.MeshStandardMaterial({ color: o.trim || 0x5b4333, roughness: .8 });
  add(g, RB(w, h, d, 0.12), new THREE.MeshStandardMaterial({ color: o.wall || pick(WALLS), roughness: .85 }), 0, h / 2, 0);
  const roofH = 3 + R() * 2; const roof = add(g, new THREE.ConeGeometry(Math.max(w, d) * 0.8, roofH, 4), new THREE.MeshStandardMaterial({ color: o.roof || pick(ROOFS), roughness: .7 }), 0, h + roofH / 2 - 0.1, 0); roof.rotation.y = Math.PI / 4;
  if (o.snow) { const s = add(g, new THREE.ConeGeometry(Math.max(w, d) * 0.82, roofH * 0.45, 4), plastic("#f4f7fb", { roughness: 0.9 }), 0, h + roofH * 0.78, 0); s.rotation.y = Math.PI / 4; }
  add(g, new THREE.BoxGeometry(w + 0.3, 0.5, d + 0.3), trim, 0, 0.25, 0);
  for (const s of [-1, 1]) { add(g, new THREE.BoxGeometry(1.25, 1.45, 0.12), trim, s * w / 4, h * 0.6, d / 2 + 0.05); add(g, new THREE.PlaneGeometry(1, 1.2), winMat, s * w / 4, h * 0.6, d / 2 + 0.12, false); }
  add(g, new THREE.BoxGeometry(1.3, 2.3, 0.15), new THREE.MeshStandardMaterial({ color: o.door || 0x4a2e1c, roughness: .8 }), 0, 1.15, d / 2 + 0.05);
  if (o.chimney) add(g, RB(0.9, 2.4, 0.9), plastic("#7a6a62"), w * 0.25, h + 1.8, -d * 0.15);
  g.position.set(x, o.y || 0, z); g.rotation.y = ry; (o.parent || scene).add(g); g.userData.size = [w, h, d]; return g;
}
export function pine(x, z, s = 1, o = {}) { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(0.3, 0.45, 3, 8), plastic("#5a3d28"), 0, 1.5, 0); const lv = plastic(o.leaf || pick(["#2f6b3f", "#3b7a45", "#2a5e3a"]), { roughness: .9 }); for (let i = 0; i < 3; i++) { add(g, new THREE.ConeGeometry(2.6 - i * 0.6, 3, 8), lv, 0, 3.6 + i * 1.5, 0); if (o.snow) add(g, new THREE.ConeGeometry(2.0 - i * 0.55, 1.1, 8), plastic("#f4f7fb"), 0, 4.6 + i * 1.5, 0); } g.position.set(x, 0, z); g.scale.setScalar(s); (o.parent || scene).add(g); return g; }
export function roundTree(x, z, s = 1, o = {}) { const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(0.3, 0.45, 3, 8), plastic("#6a4428"), 0, 1.5, 0); const lv = plastic(o.leaf || pick(["#4f9a45", "#5aa84a", "#3f8a3f"]), { roughness: .9 }); add(g, new THREE.IcosahedronGeometry(2.2, 1), lv, 0, 4.2, 0); add(g, new THREE.IcosahedronGeometry(1.5, 1), lv, 1.1, 3.6, 0.4); add(g, new THREE.IcosahedronGeometry(1.4, 1), lv, -1, 3.8, -0.4); g.position.set(x, 0, z); g.scale.setScalar(s); (o.parent || scene).add(g); return g; }
export function rock(x, z, s = 1, c = "#7d7a78") { const m = add(scene, new THREE.DodecahedronGeometry(s, 0), plastic(c, { roughness: 0.95, flatShading: true }), x, s * 0.5, z); m.rotation.set(R() * 3, R() * 3, R() * 3); return m; }
export function mountain(x, z, r, h, c = "#6a7088", snow = true) { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); add(g, new THREE.ConeGeometry(r, h, 7), plastic(c, { roughness: 1, flatShading: true }), 0, h / 2, 0, false); if (snow) add(g, new THREE.ConeGeometry(r * 0.36, h * 0.36, 7), plastic("#f2f4f8", { roughness: 1, flatShading: true }), 0, h * 0.82 + 0.1, 0, false); return g; }
export function lamp(x, z, light = true, c = 0xffb35c) { add(scene, new THREE.CylinderGeometry(0.14, 0.18, 5.4, 10), plastic("#23262e", { metalness: 0.4, roughness: 0.5 }), x, 2.7, z); add(scene, new THREE.BoxGeometry(0.7, 0.8, 0.7), new THREE.MeshBasicMaterial({ color: c }), x, 5.6, z, false); if (light) { const L = new THREE.PointLight(c, 90, 42, 2); L.position.set(x, 5.3, z); scene.add(L); return L; } }
export function cloudTex(col = "rgba(235,240,255,.95)") { return canvasTex(512, 256, (x) => { for (let i = 0; i < 26; i++) { const cx = 90 + R() * 330, cy = 120 + (R() - 0.5) * 60, r = 30 + R() * 55; const g = x.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r); g.addColorStop(0, col); g.addColorStop(.6, "rgba(220,226,245,.75)"); g.addColorStop(1, "rgba(200,210,240,0)"); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); } }); }
export function clouds(n, o = {}) { const arr = []; const tex = cloudTex(); for (let i = 0; i < n; i++) { const m = new THREE.SpriteMaterial({ map: tex, color: o.color || 0xffffff, fog: false, depthWrite: false, transparent: true, opacity: o.opacity || 0.9 }); const s = new THREE.Sprite(m); const sc = (o.size || 80) * (0.8 + R() * 0.8); s.scale.set(sc, sc * 0.5, 1); const ang = (R() - 0.5) * Math.PI * 2; const d = (o.dist || 260) * (0.8 + R() * 0.7); s.position.set(Math.sin(ang) * d, (o.y || 60) + R() * (o.yr || 60), -Math.cos(ang) * d); scene.add(s); arr.push(s); } return arr; }
export const waters = [];
export function water(cx, cz, w, d, color, y = -0.3, o = {}) { const geo = new THREE.PlaneGeometry(w, d, o.seg || 90, o.seg || 90); geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.18, metalness: 0.1, flatShading: true })); m.position.set(cx, y, cz); m.receiveShadow = true; scene.add(m); waters.push({ m, base: geo.attributes.position.array.slice(), amp: o.amp || 1 }); return m; }
export function animWater(t) { for (const w of waters) { if (!w.m.visible) continue; const a = w.m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = w.base[i * 3], z = w.base[i * 3 + 2]; a.array[i * 3 + 1] = w.amp * (Math.sin(x * 0.18 + t * 1.6) * 0.18 + Math.sin(z * 0.23 + t * 1.2) * 0.14 + Math.sin((x + z) * 0.5 + t * 2.3) * 0.05); } a.needsUpdate = true; w.m.geometry.computeVertexNormals(); } }
export function glowSprite(color, size, pos) { const t = canvasTex(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(.35, "rgba(255,255,255,.35)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending })); s.scale.set(size, size, 1); if (pos) s.position.copy(pos); scene.add(s); return s; }

/* ---------------- Roblox-style characters ---------------- */
export const HEAD = (() => {
  const pts = [], r = 0.34, h = 0.31, cr = 0.11;
  pts.push(new THREE.Vector2(0.0001, -h));
  for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * (Math.PI / 2) / 5; pts.push(new THREE.Vector2(r - cr + Math.cos(a) * cr, -h + cr + Math.sin(a) * cr)); }
  const sideStart = pts.length - 1;
  for (let i = 1; i <= 8; i++) pts.push(new THREE.Vector2(r, -h + cr + i * (2 * (h - cr)) / 8));
  const sideEnd = pts.length - 1;
  for (let i = 1; i <= 5; i++) { const a = i * (Math.PI / 2) / 5; pts.push(new THREE.Vector2(r - cr + Math.cos(a) * cr, h - cr + Math.sin(a) * cr)); }
  pts.push(new THREE.Vector2(0.0001, h));
  const geo = new THREE.LatheGeometry(pts, 48, Math.PI, Math.PI * 2); const n = pts.length - 1;
  return { geo, vS: sideStart / n, vE: sideEnd / n, sideH: 2 * (h - cr), r };
})();
export function drawFace(x, kind) {
  x.fillStyle = "#151515"; x.strokeStyle = "#151515"; x.lineCap = "round";
  const eye = (cx, cy, rx, ry) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill(); };
  const brows = (a, b) => { x.lineWidth = 6; x.beginPath(); x.moveTo(62, a); x.lineTo(108, b); x.stroke(); x.beginPath(); x.moveTo(148, b); x.lineTo(194, a); x.stroke(); };
  if (kind === "blank") return;
  if (kind === "creepy") { x.fillStyle = "#fff"; x.lineWidth = 5; for (const p of [[88, 112], [168, 112]]) { x.beginPath(); x.ellipse(p[0], p[1], 20, 24, 0, 0, Math.PI * 2); x.fill(); x.stroke(); } x.fillStyle = "#151515"; eye(92, 117, 5, 6); eye(164, 117, 5, 6); x.lineWidth = 6; x.beginPath(); x.arc(128, 130, 62, 0.1 * Math.PI, 0.9 * Math.PI); x.stroke(); return; }
  if (kind === "whistle") { x.lineWidth = 7; x.beginPath(); x.arc(88, 112, 16, 1.15 * Math.PI, 1.85 * Math.PI); x.stroke(); x.beginPath(); x.arc(168, 112, 16, 1.15 * Math.PI, 1.85 * Math.PI); x.stroke(); x.beginPath(); x.ellipse(140, 172, 11, 13, 0, 0, 7); x.stroke(); return; }
  if (kind === "glow") { x.fillStyle = "#fff6c0"; eye(88, 112, 16, 22); eye(168, 112, 16, 22); return; }
  if (kind === "sleep") { x.lineWidth = 7; x.beginPath(); x.arc(88, 106, 16, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke(); x.beginPath(); x.arc(168, 106, 16, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke(); x.beginPath(); x.arc(128, 160, 12, 0, Math.PI * 2); x.stroke(); return; }
  const big = kind === "scared" || kind === "shock";
  eye(88, 112, big ? 16 : 13, big ? 27 : 22); eye(168, 112, big ? 16 : 13, big ? 27 : 22);
  if (big) { x.fillStyle = "#fff"; eye(84, 102, 5, 6); eye(164, 102, 5, 6); x.fillStyle = "#151515"; }
  x.lineWidth = 7;
  if (kind === "neutral") { x.beginPath(); x.arc(128, 140, 34, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke(); }
  if (kind === "smile") { x.beginPath(); x.arc(128, 132, 48, 0.12 * Math.PI, 0.88 * Math.PI); x.stroke(); }
  if (kind === "mustache") { x.beginPath(); x.arc(128, 150, 30, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke(); x.fillStyle = "#3a2414"; x.beginPath(); x.ellipse(108, 150, 24, 9, 0.2, 0, 7); x.fill(); x.beginPath(); x.ellipse(148, 150, 24, 9, -0.2, 0, 7); x.fill(); }
  if (kind === "specs") { x.beginPath(); x.arc(128, 145, 30, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke(); x.lineWidth = 6; x.beginPath(); x.arc(88, 112, 30, 0, 7); x.stroke(); x.beginPath(); x.arc(168, 112, 30, 0, 7); x.stroke(); x.beginPath(); x.moveTo(118, 110); x.lineTo(138, 110); x.stroke(); }
  if (kind === "freckles") { x.beginPath(); x.arc(128, 132, 44, 0.12 * Math.PI, 0.88 * Math.PI); x.stroke(); x.fillStyle = "#b0602a"; for (const [fx, fy] of [[62, 148], [74, 158], [56, 162], [194, 148], [182, 158], [200, 162]]) { x.beginPath(); x.arc(fx, fy, 5, 0, 7); x.fill(); } x.fillStyle = "#151515"; x.lineWidth = 6; x.beginPath(); x.moveTo(70, 72); x.lineTo(104, 80); x.stroke(); x.beginPath(); x.moveTo(152, 80); x.lineTo(186, 72); x.stroke(); }
  if (kind === "joyTear") { x.beginPath(); x.moveTo(84, 160); x.quadraticCurveTo(128, 220, 172, 160); x.closePath(); x.fill(); x.fillStyle = "#5ab4ff"; for (const cx of [70, 186]) { x.beginPath(); x.moveTo(cx, 135); x.quadraticCurveTo(cx - 10, 165, cx, 170); x.quadraticCurveTo(cx + 10, 165, cx, 135); x.fill(); } }
  if (kind === "happy") { x.beginPath(); x.moveTo(84, 160); x.quadraticCurveTo(128, 225, 172, 160); x.closePath(); x.fill(); x.fillStyle = "#c33"; x.beginPath(); x.ellipse(128, 192, 18, 9, 0, 0, 7); x.fill(); }
  if (kind === "worried" || kind === "scared") brows(big ? 70 : 80, big ? 58 : 66);
  if (kind === "worried") { x.lineWidth = 7; x.beginPath(); x.arc(128, 198, 30, 1.18 * Math.PI, 1.82 * Math.PI); x.stroke(); }
  if (kind === "scared") eye(128, 180, 15, 21);
  if (kind === "shock") { brows(66, 54); eye(128, 182, 20, 26); }
  if (kind === "sad") { brows(70, 82); x.lineWidth = 7; x.beginPath(); x.arc(128, 200, 30, 1.18 * Math.PI, 1.82 * Math.PI); x.stroke(); x.fillStyle = "#5ab4ff"; x.beginPath(); x.moveTo(176, 140); x.quadraticCurveTo(166, 168, 176, 172); x.quadraticCurveTo(186, 168, 176, 140); x.fill(); }
  if (kind === "angry" || kind === "determined") { x.lineWidth = 8; x.beginPath(); x.moveTo(62, 70); x.lineTo(108, 88); x.stroke(); x.beginPath(); x.moveTo(148, 88); x.lineTo(194, 70); x.stroke(); }
  if (kind === "angry") { x.beginPath(); x.arc(128, 196, 28, 1.15 * Math.PI, 1.85 * Math.PI); x.stroke(); }
  if (kind === "determined") { x.beginPath(); x.moveTo(104, 172); x.lineTo(154, 166); x.stroke(); }
  if (kind === "grumpy") { x.lineWidth = 7; x.beginPath(); x.moveTo(62, 70); x.lineTo(108, 84); x.stroke(); x.beginPath(); x.moveTo(148, 84); x.lineTo(194, 70); x.stroke(); x.beginPath(); x.moveTo(104, 176); x.lineTo(152, 176); x.stroke(); }
}
const headTexCache = {};
export function headTex(bg, kind) {
  const key = bg + kind; if (headTexCache[key]) return headTexCache[key];
  const S = 1024, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d");
  x.fillStyle = bg; x.fillRect(0, 0, S, S);
  const circ = 2 * Math.PI * HEAD.r, pxU = S / circ, pxV = (HEAD.vE - HEAD.vS) * S / HEAD.sideH, old = 0.52 / 256, cy = (1 - (HEAD.vS + HEAD.vE) / 2) * S;
  x.save(); x.translate(S / 2, cy); x.scale(old * pxU, old * pxV); x.translate(-128, -128); drawFace(x, kind); x.restore();
  return (headTexCache[key] = srgb(new THREE.CanvasTexture(c)));
}
export const PARTS = { legL: [0.5, 1, 0.5, -0.25, 0.5, 0], legR: [0.5, 1, 0.5, 0.25, 0.5, 0], armL: [0.5, 1, 0.5, -0.75, 1.5, 0], armR: [0.5, 1, 0.5, 0.75, 1.5, 0], torso: [1, 1, 0.5, 0, 1.5, 0] };
export const HEADY = 2.33;
export const chars = [];
export function makeChar(o) {
  const g = new THREE.Group(), u = {};
  const ad = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; (parent || g).add(m); return m; };
  const mm = c => o.matFn ? o.matFn(c) : plastic(c);
  u.torso = ad(RB(1, 1, 0.5), mm(o.shirt), 0, 1.5, 0);
  if (o.zip) { ad(new THREE.BoxGeometry(0.07, 0.95, 0.02), mm(o.zip), 0, 1.5, 0.262); ad(RB(1.04, 0.16, 0.56), mm(o.zip), 0, 1.95, 0); }
  if (o.belt) ad(RB(1.04, 0.14, 0.56), mm(o.belt), 0, 1.08, 0);
  if (o.cape) { const c = ad(RB(1.0, 1.6, 0.08), mm(o.cape), 0, 1.2, -0.32); u.cape = c; }
  for (const n of ["armL", "armR"]) { const p = PARTS[n]; const pv = new THREE.Group(); pv.position.set(p[3], 1.9, 0); g.add(pv); ad(RB(0.5, 1, 0.5), mm(o.sleeve || o.shirt), 0, -0.4, 0, pv); u[n] = pv; }
  for (const n of ["legL", "legR"]) { const p = PARTS[n]; const pv = new THREE.Group(); pv.position.set(p[3], 1.0, 0); g.add(pv); ad(RB(0.5, 1, 0.5), mm(o.pants), 0, -0.5, 0, pv); u[n] = pv; }
  const headMat = o.headMat || new THREE.MeshStandardMaterial({ map: headTex(o.skin, o.face || "neutral"), roughness: 0.55 });
  u.headG = new THREE.Group(); u.headG.position.set(0, HEADY, 0); g.add(u.headG);
  u.head = ad(HEAD.geo, headMat, 0, 0, 0, u.headG); u.headMat = u.head.material; u.skin = o.skin;
  const H0 = 0;
  if (o.hair) { const hm = mm(o.hair); ad(RB(0.72, 0.15, 0.72), hm, 0, H0 + 0.33, -0.01, u.headG); if (o.long) ad(RB(0.74, 0.95, 0.18), hm, 0, H0 - 0.08, -0.31, u.headG); else ad(RB(0.74, 0.4, 0.16), hm, 0, H0 + 0.12, -0.3, u.headG); if (o.fringe) ad(RB(0.6, 0.12, 0.12), hm, 0.06, H0 + 0.24, 0.3, u.headG); }
  if (o.hat === "cap") { ad(RB(0.74, 0.22, 0.74), mm(o.hatC || "#c33"), 0, 0.38, 0, u.headG); ad(RB(0.6, 0.06, 0.4), mm(o.hatC || "#c33"), 0, 0.3, 0.45, u.headG); }
  if (o.hat === "beanie") { ad(RB(0.76, 0.34, 0.76, 0.12), mm(o.hatC || "#2f5aa0"), 0, 0.36, 0, u.headG); ad(new THREE.SphereGeometry(0.13, 12, 8), mm("#fff"), 0, 0.6, 0, u.headG); }
  if (o.hat === "top") { ad(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 24), mm(o.hatC || "#1e1e24"), 0, 0.33, 0, u.headG); ad(new THREE.CylinderGeometry(0.34, 0.34, 0.6, 24), mm(o.hatC || "#1e1e24"), 0, 0.63, 0, u.headG); }
  if (o.hat === "crown") { ad(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 8, 1, true), plastic("#f2c230", { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }), 0, 0.48, 0, u.headG); }
  if (o.hat === "hood") { ad(RB(0.82, 0.78, 0.8, 0.2), mm(o.hatC || o.shirt), 0, 0.06, -0.06, u.headG).scale.set(1, 1, 1); }
  if (o.hat === "straw") { ad(new THREE.CylinderGeometry(0.75, 0.75, 0.05, 24), mm("#e3c06a"), 0, 0.33, 0, u.headG); ad(new THREE.CylinderGeometry(0.36, 0.38, 0.26, 24), mm("#e3c06a"), 0, 0.46, 0, u.headG); }
  if (o.beard) ad(RB(0.55, 0.32, 0.12), mm(o.beard), 0, -0.2, 0.33, u.headG);
  if (o.glasses) { const gm = plastic("#111"); for (const s of [-1, 1]) { const r = ad(new THREE.TorusGeometry(0.09, 0.02, 6, 16), gm, s * 0.13, 0.02, 0.35, u.headG); } }
  g.scale.setScalar(o.scale || 1);
  g.userData = u; (o.parent || scene).add(g); chars.push(g); return g;
}
export function setFace(ch, kind) { const u = ch.userData; const t = headTex(u.skin, kind); if (u.headMat.map !== t) { u.headMat.map = t; u.headMat.needsUpdate = true; } }
// pose: "idle" | "walk" | "run" | "armsUp" | "point" | "hold" | "wave" | "cheer" | "sit" | "fly"
export function pose(ch, kind, t, ph = 0) {
  const u = ch.userData; const s = Math.sin((t + ph) * (kind === "run" ? 12 : 8.5));
  u.armL.rotation.set(0, 0, 0); u.armR.rotation.set(0, 0, 0); u.legL.rotation.set(0, 0, 0); u.legR.rotation.set(0, 0, 0); u.headG.rotation.set(0, 0, 0);
  let y = 0;
  if (kind === "walk" || kind === "run") { const a = kind === "run" ? 1.1 : 0.75; u.armL.rotation.x = s * a; u.armR.rotation.x = -s * a; u.legL.rotation.x = -s * a * 0.85; u.legR.rotation.x = s * a * 0.85; y = Math.abs(Math.cos((t + ph) * (kind === "run" ? 12 : 8.5))) * (kind === "run" ? 0.15 : 0.07); }
  else if (kind === "armsUp") { u.armL.rotation.x = u.armR.rotation.x = -Math.PI * 0.95 + Math.sin((t + ph) * 3) * 0.05; }
  else if (kind === "cheer") { u.armL.rotation.x = u.armR.rotation.x = -Math.PI * 0.9; u.armL.rotation.z = -0.3; u.armR.rotation.z = 0.3; y = Math.abs(Math.sin((t + ph) * 6)) * 0.3; }
  else if (kind === "point") { u.armR.rotation.x = -Math.PI / 2; }
  else if (kind === "hold") { u.armL.rotation.x = u.armR.rotation.x = -Math.PI / 2.3; }
  else if (kind === "holdUp") { u.armR.rotation.x = -2.6; u.armR.rotation.z = 0.15; }
  else if (kind === "wave") { u.armR.rotation.x = -Math.PI * 0.85; u.armR.rotation.z = 0.35 + Math.sin((t + ph) * 8) * 0.35; }
  else if (kind === "sit") { u.legL.rotation.x = u.legR.rotation.x = -Math.PI / 2; y = -0.5; }
  else if (kind === "fly") { u.armL.rotation.x = u.armR.rotation.x = -Math.PI; u.legL.rotation.x = 0.25 + s * 0.15; u.legR.rotation.x = 0.25 - s * 0.15; }
  else if (kind === "push") { u.armL.rotation.x = u.armR.rotation.x = -Math.PI / 2; u.legL.rotation.x = 0.5; u.legR.rotation.x = -0.4; }
  else if (kind === "cower") { u.armL.rotation.x = u.armR.rotation.x = -2.4; u.armL.rotation.z = 0.5; u.armR.rotation.z = -0.5; u.headG.rotation.x = 0.3; }
  else { u.armL.rotation.x = u.armR.rotation.x = Math.sin((t + ph) * 1.3) * 0.02; }
  u.torso.scale.y = 1 + Math.sin((t + ph) * 2.1) * 0.012;
  return y;
}

/* ---------------- instanced crowd ---------------- */
export const SKIN = ["#f8d24a", "#f8d24a", "#f8d24a", "#f2c9a0", "#e0a86e", "#b0743f", "#ffe0bd"], SHIRT = ["#5f8fc9", "#c94b3c", "#3f8a55", "#e0b84a", "#8a62b0", "#f0ece2", "#4a5262", "#d7823c", "#2f5aa0", "#b0476e", "#5ab0a8"], PANTS = ["#2b2f3a", "#3c4a6b", "#5a4632", "#26262b", "#6d6f78", "#2f4f7a"], HAIR = ["#2a1d14", "#5a3a1e", "#e0aa40", "#1b1b1b", "#8a5a2b", "#c0c0c0", "#b5512a"];
// list: [[x,z,ry],...]; o: {armR: angle, armL: angle, face, shirts:[], skins:[], pants:[]}
export function crowd(list, o = {}) {
  const N = list.length, inst = {}, partGeo = {}, dummy = new THREE.Object3D(), col = new THREE.Color();
  for (const k of Object.keys(PARTS)) { const p = PARTS[k]; const g = RB(p[0], p[1], p[2]); if ((k === "armR" && o.armR) || (k === "armL" && o.armL)) { g.translate(0, -0.4, 0); g.rotateX(k === "armR" ? o.armR : o.armL); g.translate(p[3], 1.9, p[5]); } else g.translate(p[3], p[4], p[5]); partGeo[k] = g; }
  partGeo.head = HEAD.geo.clone().translate(0, HEADY, 0);
  partGeo.hairTop = RB(0.72, 0.15, 0.72).translate(0, HEADY + 0.33, -0.01);
  partGeo.hairBack = RB(0.74, 0.4, 0.16).translate(0, HEADY + 0.12, -0.3);
  for (const k of Object.keys(partGeo)) { const mat = k === "head" ? new THREE.MeshStandardMaterial({ map: headTex("#ffffff", o.face || "neutral"), roughness: 0.55 }) : (o.matFn ? o.matFn() : plastic("#ffffff")); const m = new THREE.InstancedMesh(partGeo[k], mat, N); m.castShadow = m.receiveShadow = true; inst[k] = m; (o.parent || scene).add(m); }
  const hasHair = [], pos = list.map(p => p.slice());
  for (let i = 0; i < N; i++) {
    const skin = pick(o.skins || SKIN), shirt = pick(o.shirts || SHIRT), pants = pick(o.pants || PANTS), hair = pick(HAIR), bare = R() < 0.35;
    const cm = { legL: pants, legR: pants, armL: bare ? skin : shirt, armR: bare ? skin : shirt, torso: shirt, head: skin, hairTop: hair, hairBack: hair };
    for (const k in cm) inst[k].setColorAt(i, col.set(cm[k])); hasHair.push(R() < 0.75);
  }
  const C = { N, inst, pos, vis: new Array(N).fill(true), y: new Array(N).fill(0), s: new Array(N).fill(1) };
  C.place = (i) => { const p = C.pos[i]; for (const k in inst) { const show = C.vis[i] && !((k === "hairTop" || k === "hairBack") && !hasHair[i]); dummy.position.set(p[0], C.y[i], p[1]); dummy.rotation.set(0, p[2], 0); dummy.scale.setScalar(show ? C.s[i] : 0); dummy.updateMatrix(); inst[k].setMatrixAt(i, dummy.matrix); } };
  C.commit = () => { for (const k in inst) inst[k].instanceMatrix.needsUpdate = true; };
  C.all = () => { for (let i = 0; i < N; i++) C.place(i); C.commit(); };
  // world position of the right hand (for strings, lanterns...)
  C.hand = (i, side = 1) => { const p = C.pos[i], a = side > 0 ? (o.armR || 0) : (o.armL || 0); const l = V(0.75 * side, 1.9 + -0.9 * Math.cos(a), -0.9 * Math.sin(a)); l.applyAxisAngle(V(0, 1, 0), p[2]); return l.multiplyScalar(C.s[i]).add(V(p[0], C.y[i], p[1])); };
  C.all(); return C;
}
export function grid(cols, rows, dx, dz, x0, z0, ry, jit = 0.25) { const l = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) l.push([x0 + (c - (cols - 1) / 2) * dx + (R() - 0.5) * jit, z0 + r * dz + (R() - 0.5) * jit, ry + (R() - 0.5) * 0.18]); return l; }

/* ---------------- captions ---------------- */
let ALLW = null;
export function captionAt(t) {
  if (!ALLW) { ALLW = []; E.LT.forEach((L, i) => L.words.forEach(w => ALLW.push({ w: w.w, t: w.t, d: w.d, i }))); }
  let k = -1; for (let j = 0; j < ALLW.length; j++) { if (ALLW[j].t <= t + 0.02) k = j; else break; }
  if (k < 0) return null; const w = ALLW[k];
  const next = ALLW[k + 1]; const end = next ? Math.min(next.t, w.t + w.d + 0.45) : w.t + w.d + 0.45;
  if (t > end) return null; return { text: w.w.replace(/[^A-Za-z0-9']/g, "").toLowerCase(), age: t - w.t };
}
export function drawCaption(t) {
  const c = captionAt(t); if (!c || !c.text) return; const o2 = E.o2;
  const s = 1 + 0.16 * Math.max(0, 1 - c.age / 0.11);
  o2.save(); o2.translate(W / 2, H * 0.69); o2.scale(s, s);
  let fs = 96; o2.font = `${fs}px 'Lilita One', 'Arial Black', sans-serif`; const mw = o2.measureText(c.text).width; if (mw > W * 0.86) { fs = Math.floor(fs * W * 0.86 / mw); o2.font = `${fs}px 'Lilita One', 'Arial Black', sans-serif`; }
  o2.textAlign = "center"; o2.textBaseline = "middle"; o2.lineJoin = "round";
  o2.lineWidth = 20; o2.strokeStyle = "#000"; o2.strokeText(c.text, 0, 6); o2.strokeText(c.text, 0, 0); o2.fillStyle = "#ffd83b"; o2.fillText(c.text, 0, 0); o2.restore();
}

/* ---------------- frame loop ---------------- */
export function lineAt(t) { let i = 0; for (let k = 0; k < E.LT.length; k++) if (E.LT[k].start <= t) i = k; return i; }
// PLAN[i] = [shot, shot...]; shot = {s:"name", ...}; update(t, i, shot, p) sets story state; SH[name](p, shot, t) -> {pos, look, fov, roll}
export async function run(PLAN, SH, update, post) {
  if (PLAN.length !== E.LT.length) console.warn("PLAN has " + PLAN.length + " lines, narration has " + E.LT.length);
  window.renderFrame = function (t) {
    const i = Math.min(lineAt(t), PLAN.length - 1), L = E.LT[i], plan = PLAN[i];
    const local = Math.min(L.dur, t - L.start), n = plan.length, sl = L.dur / n;
    const k = Math.min(n - 1, Math.floor(local / sl)), p = Math.min(1, Math.max(0, (local - k * sl) / sl));
    const shot = plan[k];
    update(t, i, shot, p);
    const cam = SH[shot.s](p, shot, t);
    const sw = V(Math.sin(t * 1.7) * 0.02 + Math.sin(t * 3.1) * 0.01, Math.sin(t * 2.3) * 0.015, 0).multiplyScalar(cam.shake || 1);
    camera.position.copy(cam.pos).add(sw); camera.fov = cam.fov || 45; camera.updateProjectionMatrix(); camera.up.set(0, 1, 0); camera.lookAt(cam.look);
    if (cam.roll) camera.rotateZ(cam.roll);
    E.sky.position.copy(camera.position); if (E.stars) E.stars.position.copy(camera.position);
    composer.render();
    E.o2.drawImage(E.glCanvas, 0, 0, W, H);
    if (post) post(t, i, E.o2);
    drawCaption(t);
    return E.out.toDataURL("image/jpeg", 0.93);
  };
  await document.fonts.load("96px 'Lilita One'");
  window.renderFrame(0.5);
  window.READY = { total: E.TOTAL };
}
