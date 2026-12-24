// 造物主之島：渲染器、天空與光、工具（堆山、挖地、下雨、泉水）、鏡頭、任務、存檔
import * as THREE from 'three';
import { pass, vec3, mix, smoothstep, positionWorld, normalize, float, max, uniform, uv, mx_noise_float } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { GpuSim } from './sim.js';
import { CpuSim } from './simcpu.js';
import { makeIsland, World, Trees } from './world.js';
import { Villages, VMAX } from './villages.js';
import { Lesson, openGuide, guideOpen, tapHand, holdHand, dragHand } from '../../kit/guide.js';
import { cell, pick as pickBtn, ROWS } from './howto.js';

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches;
const step = async (k, m) => { $('loadBar').style.width = Math.round(k * 100) + '%'; if (m) $('loadMsg').textContent = m; await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); };
const SAVE_KEY = 'mwLabTerra.v1';
const save = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch { return {}; } })();
save.done = save.done || {}; save.seed = save.seed || 7;
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { } };

// ---------------------------------------------------------------- 渲染器
await step(0.08, '啟動顯示卡…');
const canvas = $('view');
const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance', forceWebGL: params.has('gl') });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
await renderer.init();
const WEBGPU = !!renderer.backend.isWebGPUBackend;
const HIGH = (params.get('q') || (WEBGPU && !isTouch ? 'high' : 'low')) === 'high';
const N = +(params.get('n') || (WEBGPU ? (HIGH ? 256 : 192) : 96));
$('engine').textContent = `${WEBGPU ? 'WebGPU' : '相容模式（CPU 模擬）'} · ${N}×${N} 格`;
renderer.shadowMap.enabled = HIGH;

const scene = new THREE.Scene();
// 天空：上深下淺的藍，地平線偏暖；也拿來當環境光（水面、反射）
const skyMat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
const gloom = uniform(0);   // 下雨時天空變灰
const night = uniform(0);   // 0 白天 → 1 晚上（日夜循環）
// 季節：自動四季（每季 90 秒）或固定一季。snow＝地上積雪、ice＝河和湖結冰（水幾乎不流）
const season = { snow: uniform(0), ice: uniform(0), autumn: uniform(0) };
let seasonMode = save.season ?? 0, seasonT = 0.2, autumnV = 0, meltT = 0, lastSeason = -1;
const SEASON_NAMES = ['春天', '夏天', '秋天', '冬天'];
skyMat.colorNode = (() => { const d = normalize(positionWorld); const c = mix(mix(vec3(0.85, 0.78, 0.68), vec3(0.45, 0.66, 0.9), smoothstep(-0.02, 0.25, d.y)), vec3(0.18, 0.36, 0.7), smoothstep(0.25, 0.9, d.y)); const day = mix(c, vec3(0.5, 0.55, 0.6).mul(float(1).sub(d.y.mul(0.3))), gloom.mul(0.8));
  // 晚上：深藍漸層＋星星（雨天看不到星星）
  const nightC = mix(vec3(0.05, 0.06, 0.14), vec3(0.01, 0.015, 0.05), smoothstep(0, 0.6, d.y));
  const stars = smoothstep(0.82, 0.9, mx_noise_float(d.mul(260))).mul(smoothstep(0.02, 0.15, d.y)).mul(float(1).sub(gloom)).mul(1.5);
  return mix(day, nightC.add(vec3(stars)), night); })();
const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), skyMat); scene.add(sky);
scene.fog = new THREE.Fog(0xa9c4d8, N * 1.2, N * 4);
const sun = new THREE.DirectionalLight(0xfff1dc, 2.6); sun.position.set(-N * 0.5, N * 0.6, N * 0.3); scene.add(sun, sun.target);
if (HIGH) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -N * 0.6; c.right = c.top = N * 0.6; c.far = N * 3; sun.shadow.bias = -0.0008; }
const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x4a5a3a, 1.1); scene.add(hemi);
{ const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(); es.add(new THREE.Mesh(sky.geometry, skyMat)); scene.environment = pm.fromScene(es, 0.02).texture; scene.environmentIntensity = 0.6; }
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.5, 5000);

await step(0.3, '產生一座島…');
let sim, world, trees;
function build(seed) {
  const H = makeIsland(N, seed);
  if (world) { scene.remove(world.terrain, world.water); }
  sim = WEBGPU ? new GpuSim(renderer, N, H) : new CpuSim(N, H);
  world = new World(scene, N, sim.tex, { high: HIGH, season });
  if (!trees) trees = new Trees(scene, N, Math.round(N * N / 70), season.snow, season.autumn);
  snap = { H: H.slice(), W: new Float32Array(N * N) }; H0 = H.slice();
  springs = []; sim.setSprings(springs); refreshSpringMarks();
  if (!villages) villages = new Villages(scene, N, night); villages.clear(); undoStack.length = 0; touched = new Uint8Array(N * N); volcs = []; parts.length = 0;
}
let villages = null, lastTapV = null, lastTapT = 0; const undoStack = [];
let volcs = [], roadN = 0; const parts = [];   // 火山和煙的粒子（下面「火山」那段）
// 被工具直接改過的格子：三角洲、山谷任務只算「水和泥沙自己做出來的」，不算用工具堆的、挖的
let touched = new Uint8Array(N * N);
function markTouched(b) { const r = Math.ceil(b.r); for (let y = Math.max(0, Math.floor(b.y - r)); y <= Math.min(N - 1, b.y + r); y++) for (let x = Math.max(0, Math.floor(b.x - r)); x <= Math.min(N - 1, b.x + r); x++) if (Math.hypot(x - b.x, y - b.y) < b.r) touched[y * N + x] = 1; }
let snap = null, H0 = null, springs = [];
const springMarks = new THREE.Group(); scene.add(springMarks);
function refreshSpringMarks() {
  springMarks.clear();
  for (const s of springs) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 1.2, 12), new THREE.MeshStandardNodeMaterial({ color: 0x8fd8ff, emissive: 0x2a8acc, roughness: 0.3 })); m.userData.s = s; springMarks.add(m); }
}

await step(0.5, '編譯水流和沖刷的 compute shader…');
build(save.seed);
const pipeline = new THREE.RenderPipeline(renderer);
{ const sp = pass(scene, camera), col = sp.getTextureNode(); pipeline.outputNode = col.add(bloom(col, 0.12, 0.3, 0.85)); }
const OFF = params.has('offscreen') ? new THREE.RenderTarget(1, 1) : null;
void float; void max;

// ---------------------------------------------------------------- 鏡頭：cam 是現在的樣子，goal 是要去的樣子（慢慢靠過去，轉動和縮放比較滑順）
const cam = { yaw: 0.6, pitch: 0.75, dist: N * 1.25, tx: 0, tz: 0, ty: 0 };
const goal = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist, tx: 0, tz: 0 };
const HOME = { ...goal };
const DMIN = N * 0.1, DMAX = N * 2.4, PMIN = 0.18, PMAX = 1.5;
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
function groundH(x, z) { const half = (N - 1) / 2, i = Math.round(clampN(z + half, 0, N - 1)) * N + Math.round(clampN(x + half, 0, N - 1)); return Math.max(0, snap.H[i] || 0); }
function updateCamera(dt) {
  const k = dt == null ? 1 : 1 - Math.exp(-dt * 14);
  for (const key of ['yaw', 'pitch', 'dist', 'tx', 'tz']) cam[key] += (goal[key] - cam[key]) * k;
  // 看的那一點跟著地面高度走（拉近山頂的時候不會鑽進山裡）
  cam.ty += (groundH(cam.tx, cam.tz) * 0.85 - cam.ty) * (dt == null ? 1 : 1 - Math.exp(-dt * 3));
  const cp = Math.cos(cam.pitch);
  camera.position.set(cam.tx + Math.sin(cam.yaw) * cp * cam.dist, cam.ty + Math.sin(cam.pitch) * cam.dist, cam.tz + Math.cos(cam.yaw) * cp * cam.dist);
  const floorY = groundH(camera.position.x, camera.position.z) + 2.5;   // 鏡頭不要鑽到山裡
  if (camera.position.y < floorY) camera.position.y = floorY;
  camera.lookAt(cam.tx, cam.ty, cam.tz);
  camera.updateMatrixWorld();
}
function clampCam() { const L = N * 0.6; for (const o of [cam, goal]) { o.tx = clampN(o.tx, -L, L); o.tz = clampN(o.tz, -L, L); } goal.dist = clampN(goal.dist, DMIN, DMAX); goal.pitch = clampN(goal.pitch, PMIN, PMAX); }
addEventListener('resize', () => { if (typeof dock === 'function' && villages) dock(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight, false); });
camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();

// 螢幕上的一點，對到「看的那一點同高的水平面」上的哪裡（拿來抓著地面平移、對著手指縮放）
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), _pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function planeAt(cx, cy) {
  ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  _pl.constant = -cam.ty; const p = ray.ray.intersectPlane(_pl, new THREE.Vector3());
  if (!p || p.distanceTo(camera.position) > cam.dist * 6) return null; return p;
}
// 抓著地面拖：手指底下的那塊地跟著手指走（直接動，不等滑順）
const fling = { x: 0, z: 0 };
function grabPan(x0, y0, x1, y1, dt) {
  const a = planeAt(x0, y0), b = planeAt(x1, y1); if (!a || !b) return;
  let dx = a.x - b.x, dz = a.z - b.z; const m = Math.hypot(dx, dz), lim = cam.dist * 0.4; if (m > lim) { dx *= lim / m; dz *= lim / m; }
  cam.tx += dx; cam.tz += dz; goal.tx += dx; goal.tz += dz; clampCam(); updateCamera();
  if (dt) { fling.x = fling.x * 0.5 + dx / dt * 0.5; fling.z = fling.z * 0.5 + dz / dt * 0.5; }
}
// 縮放：對著手指（或滑鼠）那一點拉近拉遠
function zoomAt(cx, cy, f, direct) {
  const nd = clampN(goal.dist * f, DMIN, DMAX); f = nd / goal.dist;
  const p = cx == null ? null : planeAt(cx, cy);
  goal.dist = nd; if (direct) cam.dist = clampN(cam.dist * f, DMIN, DMAX);
  if (p) { const ox = (p.x - goal.tx) * (1 - f), oz = (p.z - goal.tz) * (1 - f); goal.tx += ox; goal.tz += oz; if (direct) { cam.tx += ox; cam.tz += oz; } clampCam(); }
}
function rotateBy(dyaw, dpitch, direct) { goal.yaw += dyaw; goal.pitch = clampN(goal.pitch + dpitch, PMIN, PMAX); if (direct) { cam.yaw += dyaw; cam.pitch = clampN(cam.pitch + dpitch, PMIN, PMAX); } }

// ---------------------------------------------------------------- 點到島上的哪一格（用讀回來的高度，沿著視線一步步走）
function pick(cx, cy) {
  ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const o = ray.ray.origin, d = ray.ray.direction, half = (N - 1) / 2, p = new THREE.Vector3();
  const stepL = Math.max(0.25, cam.dist / 500);
  for (let t = 0; t < cam.dist * 4; t += stepL) {
    p.copy(o).addScaledVector(d, t);
    const x = p.x + half, y = p.z + half;
    if (x < 0 || y < 0 || x > N - 1 || y > N - 1) { if (p.y < 0) return null; continue; }
    const i = Math.round(y) * N + Math.round(x);
    if (p.y <= Math.max(snap.H[i], 0)) return { x, y, p };
  }
  return null;
}

// ---------------------------------------------------------------- 工具
const TOOLS = [
  { k: 'look', emoji: '✋', name: '移動', tip: isTouch ? '拖曳移動地圖。兩根手指：捏合縮放、轉一轉轉向、一起上下推改變角度。' : '拖曳移動地圖。滾輪縮放、右鍵拖曳轉向，也可以用 WASD 和 Q／E。' },
  { k: 'raise', emoji: '⛰️', name: '堆山', mode: 1, amt: 14, r: 9, tip: '按住拖曳，地面會慢慢長高。' },
  { k: 'dig', emoji: '⛏️', name: '挖地', mode: 2, amt: 12, r: 6, tip: '按住拖曳，挖出河道或湖。挖到海平面以下，海水就會灌進來。' },
  { k: 'rain', emoji: '🌧️', name: '下雨', mode: 3, amt: 2.2, r: 12, tip: '按住拖曳，那裡會下大雨。雨水會往低處流，匯成小河。' },
  { k: 'spring', emoji: '💧', name: '泉水', tip: '點一下放一個泉水（最多 8 個），會一直冒水。點泉水旁邊可以拿掉。' },
  { k: 'smooth', emoji: '🧹', name: '整平', mode: 4, amt: 8, r: 7, tip: '按住拖曳，把尖尖的山和小坑磨平，適合蓋村莊或修河堤。' },
  { k: 'volcano', emoji: '🌋', name: '火山', mode: 5, amt: 12, r: 13, tip: '按住不放，長出一座有火山口的山。下雨後火山口會變成湖。' },
  { k: 'village', emoji: '🏘️', name: '村莊', tip: `點一下蓋村莊（最多 ${VMAX} 個）。附近有河或湖會長大，被淹到房子會被沖走。點村莊可以拿掉。` },
];
const SIZES = [['小', 0.55], ['中', 1], ['大', 1.7]];
let tool = 'raise', globalRain = false, speed = 1, brush = null, sizeK = save.size ?? 1;
const curTool = () => TOOLS.find((q) => q.k === tool);
function dock() {
  const d = $('dock'); d.innerHTML = '';
  const add = (html, title, fn, on) => { const b = document.createElement('button'); b.className = 'db' + (on ? ' on' : ''); b.innerHTML = html; b.title = title; b.onclick = fn; d.appendChild(b); return b; };
  for (const t of TOOLS) add(`<b>${t.emoji}</b>${t.name}`, t.tip, () => { tool = t.k; dock(); if (!Lesson.on) toast(t.tip); }, tool === t.k).dataset.k = t.k;
  const sep = document.createElement('span'); sep.className = 'sep'; d.appendChild(sep);
  add(`<b>${globalRain ? '☔' : '☀️'}</b>${globalRain ? '全島下雨' : '晴天'}`, '整座島一起下雨', () => { globalRain = !globalRain; dock(); toast(globalRain ? '☔ 整座島都在下雨，看看河流會怎麼長出來' : '☀️ 雨停了，水會慢慢流走、蒸發'); }, globalRain);
  add(`<b>${['🌗', '☀️', '🌙'][dayMode]}</b>${['日夜', '白天', '晚上'][dayMode]}`, '切換：自動日夜／一直白天／一直晚上', () => { dayMode = (dayMode + 1) % 3; save.dayMode = dayMode; persist(); dock(); toast(['🌗 太陽會慢慢下山，晚上村莊的窗戶會亮', '☀️ 一直是白天', '🌙 一直是晚上：看看岩漿和村莊的燈'][dayMode]); });
  add(`<b>${['🔄', '🌸', '☀️', '🍁', '❄️'][seasonMode]}</b>${['四季', ...SEASON_NAMES][seasonMode]}`, '切換：四季輪流／固定春、夏、秋、冬', () => { seasonMode = (seasonMode + 1) % 5; save.season = seasonMode; persist(); dock(); if (!seasonMode) toast('🔄 四季會輪流（每季一分半）'); });
  add('<b>↩️</b>復原', '回到上一筆之前的地形', undo).disabled = !undoStack.length;
  add('<b>🗺️</b>新的島', '換一座新的島（會清掉現在的地形）', () => { if (!confirm('要換一座新的島嗎？現在的地形會不見。')) return; save.seed = (save.seed * 31 + 17) % 9973; persist(); clearWorld(); build(save.seed); toast('🏝️ 新的島出現了'); });
  // 筆刷大小：只有用筆刷的工具才出現
  const sb = $('sizeBar'), t = curTool();
  sb.classList.toggle('hidden', !t.mode);
  sb.innerHTML = '<span>筆刷</span>' + SIZES.map(([n, k], i) => `<button data-i="${i}" class="${sizeK === i ? 'on' : ''}">${n}</button>`).join('');
  sb.querySelectorAll('button').forEach((b) => { b.onclick = () => { sizeK = +b.dataset.i; save.size = sizeK; persist(); dock(); }; });
  // 工具列可能換行（手機）：訊息、說明、筆刷大小都放在工具列上面
  const r = d.getBoundingClientRect(); document.documentElement.style.setProperty('--dockH', Math.round(innerHeight - r.top) + 'px');
}
// 復原：每一筆開始畫之前記下地形（最多 10 筆）
function pushUndo() { undoStack.push({ H: snap.H.slice(), springs: springs.map((q) => ({ ...q })) }); if (undoStack.length > 10) undoStack.shift(); if (undoStack.length === 1) dock(); }
function silentUndo() { const u = undoStack.pop(); if (!u) return; sim.setH(u.H); snap = { H: u.H, W: snap.W }; springs = u.springs; sim.setSprings(springs); refreshSpringMarks(); dock(); }
function undo() {
  const u = undoStack.pop(); if (!u) return;
  sim.setH(u.H); snap = { H: u.H, W: snap.W }; springs = u.springs; sim.setSprings(springs); refreshSpringMarks();
  toast('↩️ 回到上一步'); dock(); dirty = true;
}
let toastT;
// 訊息：一次一則；很多則一起來（村莊、任務）就排隊，不會一閃就被蓋掉
const toastQ = [];
function toast(t, wait) {
  if (wait && toastT) { if (toastQ.length < 4) toastQ.push(t); return; }
  const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT);
  toastT = setTimeout(() => { el.classList.remove('show'); toastT = null; if (toastQ.length) setTimeout(() => toast(toastQ.shift()), 300); }, 2600);
}

// ---------------------------------------------------------------- 操作
// 不讓瀏覽器把整個網頁放大（按鈕和文字跟著變大）：兩根手指、觸控板捏合、連點兩下都只動鏡頭
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
let gScale = 1;
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => {
  e.preventDefault();
  // Safari 電腦版：觸控板捏合只有 gesture 事件（手機的捏合交給 pointer 事件處理）
  if (isTouch) return;
  if (ev === 'gesturestart') gScale = 1; else if (ev === 'gesturechange') { zoomAt(e.clientX, e.clientY, gScale / e.scale); gScale = e.scale; }
}, { passive: false });
document.addEventListener('dblclick', (e) => e.preventDefault());
addEventListener('wheel', (e) => {
  const onCanvas = e.target === canvas;
  if (!onCanvas && !e.ctrlKey) return;          // 任務清單之類的面板照常捲動
  e.preventDefault();                           // ctrl＋滾輪（觸控板捏合）不要放大整個網頁
  const d = e.deltaY * (e.deltaMode === 1 ? 30 : 1);
  zoomAt(e.clientX, e.clientY, Math.exp(clampN(d, -120, 120) * (e.ctrlKey ? 0.01 : 0.0015)));
}, { passive: false });

const ptrs = new Map(); let drag = null;
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  try { canvas.setPointerCapture(e.pointerId); } catch { }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  $('help').style.opacity = 0; fling.x = fling.z = 0;
  if (ptrs.size === 2) {
    // 手指還沒真的開始畫就變成兩根：取消；剛畫一下下（不到 0.3 秒）就變成兩根：當作誤觸，悄悄復原
    if (drag && drag.kind === 'tool') { clearTimeout(drag.timer); if (drag.started && performance.now() - drag.started < 300 && undoStack.length > drag.undoLen) silentUndo(); }
    const [a, b] = [...ptrs.values()]; drag = { kind: 'two', a: { ...a }, b: { ...b }, mode: null, acc: 0 }; brush = null; cursor.visible = false; return; }
  if (ptrs.size > 2) return;
  // 右鍵轉向；中鍵、按著空白鍵或用「移動」工具＝拖曳平移；其他＝用工具
  const kind = e.button === 2 ? 'rot' : (e.button === 1 || keys.has(' ') || tool === 'look') ? 'pan' : 'tool';
  drag = { kind, lx: e.clientX, ly: e.clientY, t: performance.now() };
  if (kind !== 'tool') return;
  // 觸控：等一下下再開始畫，看是不是要變成兩根手指（移動鏡頭），才不會先在島上畫出一坨
  const go = () => { if (drag && drag.kind === 'tool') { drag.started = performance.now(); drag.undoLen = undoStack.length; useTool(drag.lx, drag.ly, true); } };
  if (e.pointerType === 'touch') drag.timer = setTimeout(go, 110); else go();
});
canvas.addEventListener('pointermove', (e) => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!drag) { hoverAt(e.clientX, e.clientY); return; }
  if (drag.kind === 'two') {
    if (ptrs.size < 2) return; const [a, b] = [...ptrs.values()], la = drag.a, lb = drag.b;
    const pd = Math.hypot(la.x - lb.x, la.y - lb.y), nd = Math.hypot(a.x - b.x, a.y - b.y);
    const pmx = (la.x + lb.x) / 2, pmy = (la.y + lb.y) / 2, nmx = (a.x + b.x) / 2, nmy = (a.y + b.y) / 2;
    // 一開始先看手勢：兩根手指一起上下推＝改變俯視角度；其他＝平移＋縮放＋轉向
    if (!drag.mode) {
      drag.acc += Math.abs(a.y - la.y) + Math.abs(b.y - lb.y) + Math.abs(a.x - la.x) + Math.abs(b.x - lb.x);
      drag.sy = (drag.sy || 0) + (a.y - la.y) + (b.y - lb.y); drag.sd = (drag.sd || 0) + Math.abs(nd - pd); drag.sx = (drag.sx || 0) + Math.abs(nmx - pmx);
      if (drag.acc > 24) drag.mode = Math.sign(a.y - la.y || 1) === Math.sign(b.y - lb.y || 1) && Math.abs(drag.sy) > drag.sd * 3 + drag.sx * 2 && Math.abs(drag.sy) > 18 ? 'tilt' : 'free';
    }
    if (drag.mode === 'tilt') rotateBy(0, (nmy - pmy) * 0.006, true);
    else if (drag.mode === 'free') {
      grabPan(pmx, pmy, nmx, nmy);
      if (nd > 10 && pd > 10) zoomAt(nmx, nmy, pd / nd, true);
      let da = Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(lb.y - la.y, lb.x - la.x); da = Math.atan2(Math.sin(da), Math.cos(da));
      if (nd > 60) rotateBy(-da, 0, true);
      updateCamera();
    }
    drag.a = { ...a }; drag.b = { ...b }; return;
  }
  const now = performance.now(), dt = Math.max(0.004, (now - drag.t) / 1000); drag.t = now;
  const lx = drag.lx, ly = drag.ly; drag.lx = e.clientX; drag.ly = e.clientY;
  if (drag.kind === 'rot') { rotateBy(-(e.clientX - lx) * 0.006, (e.clientY - ly) * 0.004, false); return; }
  if (drag.kind === 'pan') { grabPan(lx, ly, e.clientX, e.clientY, dt); return; }
  if (drag.kind === 'tool' && drag.started) useTool(e.clientX, e.clientY, false);
});
const endP = (e) => {
  ptrs.delete(e.pointerId);
  // 很快點一下（放泉水、蓋村莊）：還沒等到開始就放手了 → 現在做
  if (drag && drag.kind === 'tool' && !drag.started && !ptrs.size) { clearTimeout(drag.timer); drag.started = 1; useTool(drag.lx, drag.ly, true); }
  if (drag && drag.kind === 'pan' && performance.now() - drag.t > 80) fling.x = fling.z = 0;   // 停住才放手就不要滑
  if (!ptrs.size) { if (!drag || drag.kind !== 'pan') fling.x = fling.z = 0; drag = null; brush = null; return; }
  // 兩根手指放掉一根：用「移動」工具時接著平移，用其他工具時不要突然開始畫
  if (drag && drag.kind === 'two') { const [p] = [...ptrs.values()]; drag = tool === 'look' ? { kind: 'pan', lx: p.x, ly: p.y, t: performance.now() } : { kind: 'wait' }; }
};
canvas.addEventListener('pointerup', endP); canvas.addEventListener('pointercancel', endP);

// 鍵盤：WASD／方向鍵移動、Q E 轉向、R F 俯仰、＋－縮放、Home 回到全島
const keys = new Set();
addEventListener('keydown', (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys.add(k); if (k === 'Home' || k === '0') resetView(); if (k === ' ' || k.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys.delete(k); });
addEventListener('blur', () => keys.clear());
const held = new Set();   // 畫面右邊的鏡頭按鈕（按住會一直動）
function moveInput(dt) {
  const has = (...ks) => ks.some((k) => keys.has(k) || held.has(k));
  let f = 0, s = 0;
  if (has('w', 'ArrowUp')) f += 1; if (has('s', 'ArrowDown')) f -= 1; if (has('d', 'ArrowRight')) s += 1; if (has('a', 'ArrowLeft')) s -= 1;
  if (f || s) { const v = goal.dist * 0.9 * dt, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw); goal.tx += (fx * f + -fz * s) * v; goal.tz += (fz * f + fx * s) * v; clampCam(); }
  if (has('q', 'rotL')) rotateBy(1.6 * dt, 0); if (has('e', 'rotR')) rotateBy(-1.6 * dt, 0);
  if (has('r', 'tiltUp')) rotateBy(0, 1 * dt); if (has('f', 'tiltDn')) rotateBy(0, -1 * dt);
  if (has('=', '+', 'zin')) zoomAt(null, null, Math.exp(-1.6 * dt)); if (has('-', '_', 'zout')) zoomAt(null, null, Math.exp(1.6 * dt));
  // 放手後地圖還會滑一下
  if (fling.x || fling.z) { goal.tx += fling.x * dt; goal.tz += fling.z * dt; cam.tx += fling.x * dt; cam.tz += fling.z * dt; clampCam(); const k = Math.exp(-dt * 5); fling.x *= k; fling.z *= k; if (Math.hypot(fling.x, fling.z) < 0.5) fling.x = fling.z = 0; }
}
function resetView() { Object.assign(goal, HOME); goal.yaw = cam.yaw + Math.atan2(Math.sin(HOME.yaw - cam.yaw), Math.cos(HOME.yaw - cam.yaw)); fling.x = fling.z = 0; }
for (const b of document.querySelectorAll('#camPad button')) {
  const a = b.dataset.a;
  if (a === 'home') { b.onclick = resetView; continue; }
  if (a === 'top') { b.onclick = () => { goal.pitch = goal.pitch > 1.2 ? 0.75 : 1.45; }; continue; }
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); held.add(a); b.setPointerCapture(e.pointerId); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => held.delete(a));
}

// 小地圖：看得到整座島、鏡頭在哪裡、朝哪邊看；點一下（或拖曳）就飛過去
const mini = $('mini'), mctx = mini.getContext('2d'), MS = Math.min(N, 128);
const mbase = document.createElement('canvas'); mbase.width = mbase.height = MS; const mbctx = mbase.getContext('2d'), mimg = mbctx.createImageData(MS, MS);
function drawMiniBase(s) {
  const d = mimg.data;
  for (let y = 0; y < MS; y++) for (let x = 0; x < MS; x++) {
    const i = Math.floor(y * N / MS) * N + Math.floor(x * N / MS), h = s.H[i], w = s.W[i], o = (y * MS + x) * 4;
    let r, g, b;
    if (h < 0) { const k = clampN(-h / 10, 0, 1); r = 40 - 25 * k; g = 120 - 60 * k; b = 170 - 50 * k; }
    else if (w > 0.05) { r = 60; g = 150; b = 210; }
    else if (h < 1.5) { r = 210; g = 190; b = 130; }
    else if (h < 22) { const k = h / 22; r = 70 + 60 * k; g = 130 - 20 * k; b = 50 + 30 * k; }
    else if (h < 32) { r = 135; g = 128; b = 120; } else { r = 240; g = 240; b = 245; }
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
  }
  mbctx.putImageData(mimg, 0, 0);
}
function drawMini() {
  const W = mini.width, k = W / N, half = (N - 1) / 2;
  mctx.imageSmoothingEnabled = true; mctx.drawImage(mbase, 0, 0, W, W);
  const cx = (cam.tx + half) * k, cy = (cam.tz + half) * k;
  // 看得到的範圍（大概）：一個跟著鏡頭轉的扇形
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), r = Math.min(W, cam.dist * k * 0.9), sp = 0.6;
  const px = (camera.position.x + half) * k, py = (camera.position.z + half) * k;
  mctx.fillStyle = 'rgba(255,230,120,.22)'; mctx.strokeStyle = 'rgba(255,230,120,.9)'; mctx.lineWidth = 1.5;
  mctx.beginPath(); mctx.moveTo(px, py);
  const ang = Math.atan2(fz, fx); mctx.arc(px, py, Math.hypot(cx - px, cy - py) + r * 0.5, ang - sp, ang + sp); mctx.closePath(); mctx.fill(); mctx.stroke();
  mctx.fillStyle = '#ffd76a'; mctx.beginPath(); mctx.arc(cx, cy, 3.5, 0, 7); mctx.fill();
  for (const s of springs) { mctx.fillStyle = '#8fe0ff'; mctx.fillRect(s.x * k - 2, s.y * k - 2, 4, 4); }
  for (const v of villages.list) { mctx.fillStyle = '#ff7a5a'; mctx.fillRect(v.x * k - 3, v.y * k - 3, 6, 6); }
}
{
  let down = false;
  const go = (e) => { const r = mini.getBoundingClientRect(), half = (N - 1) / 2; goal.tx = (e.clientX - r.left) / r.width * N - half; goal.tz = (e.clientY - r.top) / r.height * N - half; fling.x = fling.z = 0; clampCam(); };
  mini.addEventListener('pointerdown', (e) => { down = true; mini.setPointerCapture(e.pointerId); go(e); });
  mini.addEventListener('pointermove', (e) => { if (down) go(e); });
  for (const ev of ['pointerup', 'pointercancel']) mini.addEventListener(ev, () => { down = false; });
}

// 筆刷游標：地上一個圈
const cursor = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: 0xffe27a, transparent: true, opacity: 0.85, depthTest: false }));
cursor.renderOrder = 9; cursor.visible = false; scene.add(cursor);
const radius = (t) => (t.r || 2) * (t.mode ? SIZES[sizeK][1] : 1);
function hoverAt(cx, cy) {
  const t = curTool();
  if (!t.mode && tool !== 'spring' && tool !== 'village') { cursor.visible = false; return; }
  const h = pick(cx, cy); if (!h) { cursor.visible = false; return; }
  cursor.visible = true; cursor.position.set(h.p.x, h.p.y + 0.3, h.p.z); cursor.scale.setScalar(radius(t));
}
function useTool(cx, cy, first) {
  const t = curTool(), h = pick(cx, cy);
  hoverAt(cx, cy);
  if (!h) { brush = null; return; }
  if (t.mode) { if (first && t.mode !== 3) pushUndo(); brush = { x: h.x, y: h.y, r: radius(t), mode: t.mode, amt: t.amt }; if (first && tool === 'rain') sound.rain(true); return; }
  if (tool === 'village' && first) {
    const near = villages.list.find((v) => Math.hypot(v.x - h.x, v.y - h.y) < 5);
    if (near) {
      // 點一下看村莊的狀況；很快再點一次才拿掉（不會一不小心就把村莊拆了）
      if (near === lastTapV && performance.now() - lastTapT < 2500) { villages.removeNear(h.x, h.y); villages.draw(snap); toast(`拿掉了${near.name}`); lastTapV = null; return; }
      lastTapV = near; lastTapT = performance.now();
      toast(`${near.name}：${near.pop} 間房子，${near.wet ? '淹水了！' : near.fresh > 6 ? '附近有河或湖 👍' : near.sea > 4 ? '靠海捕魚，長得慢' : '附近沒有水 😢'}（再點一次拿掉）`); return;
    }
    const why = villages.canBuild(snap, h.x, h.y);
    if (why) { toast('🏘️ ' + why); return; }
    if (!villages.add(h.x, h.y)) { toast(`村莊最多 ${VMAX} 個`); return; }
    villages.draw(snap); toast(`🏘️ 蓋了${villages.list[villages.list.length - 1].name}！附近要有河或湖才會長大`); sound.ding(); return;
  }
  if (tool === 'spring' && first) {
    pushUndo();
    const near = springs.findIndex((s) => Math.hypot(s.x - h.x, s.y - h.y) < 4);
    if (near >= 0) { springs.splice(near, 1); toast('拿掉一個泉水'); }
    else if (springs.length >= 8) toast('泉水最多 8 個');
    else { springs.push({ x: h.x, y: h.y, r: 2.2, rate: 2.5 }); toast('💧 放了一個泉水'); }
    sim.setSprings(springs); refreshSpringMarks(); dirty = true;
  }
}

// ---------------------------------------------------------------- 任務：看讀回來的高度和水深
const GOALS = [
  { id: 'river', t: '🌊 放一個泉水，讓河流流到海裡', check(s) {
    if (!springs.length) return 0;
    // 從泉水開始，沿著「有水的格子」往外找，看能不能走到海
    const seen = new Uint8Array(N * N), q = [];
    for (const sp of springs) { const i = Math.round(sp.y) * N + Math.round(sp.x); if (s.W[i] > 0.01) { seen[i] = 1; q.push(i); } }
    let far = 0;
    while (q.length) { const i = q.pop(); if (s.H[i] < -0.2) return 1; const x = i % N, y = (i / N) | 0; for (const j of [x > 0 ? i - 1 : -1, x < N - 1 ? i + 1 : -1, y > 0 ? i - N : -1, y < N - 1 ? i + N : -1]) if (j >= 0 && !seen[j] && s.W[j] > 0.01) { seen[j] = 1; q.push(j); far++; } }
    return Math.min(0.95, far / 600);
  } },
  { id: 'lake', t: '🏞️ 在陸地上做一個湖（積水很深的地方）', check(s) { let n = 0; for (let i = 0; i < N * N; i++) if (H0[i] > 0.3 && s.W[i] > 0.8) n++; return Math.min(1, n / (N * N / 450)); } },
  { id: 'peak', t: '🏔️ 堆一座 45 公尺高的山', check(s) { let m = 0; for (let i = 0; i < N * N; i++) m = Math.max(m, s.H[i]); return Math.min(1, Math.max(0, (m - 25) / 20)); } },
  { id: 'canyon', t: '🏜️ 讓雨水和河流沖刷出山谷', check(s) { let e = 0; for (let i = 0; i < N * N; i++) if (!touched[i] && H0[i] > 1 && s.H[i] < H0[i] && s.H[i] > H0[i] - 6) e += H0[i] - s.H[i]; return Math.min(1, e / (N * N / 70)); } },
  { id: 'delta', t: '🏖️ 泥沙在河口堆出新的陸地（三角洲）', check(s) { let n = 0; for (let i = 0; i < N * N; i++) if (!touched[i] && H0[i] < -0.2 && s.H[i] > -0.05) n++; return Math.min(1, n / (N * N / 1200)); } },
  { id: 'village', t: '🏘️ 讓一個村莊長到 10 間房子（要靠近河或湖）', check() { return Math.min(1, Math.max(0, ...villages.list.map((v) => v.pop)) / 10); } },
  { id: 'crater', t: '🌋 火山口變成湖（高山上的湖）', check(s) { let n = 0; for (let i = 0; i < N * N; i++) if (s.H[i] > 14 && s.W[i] > 0.6) n++; return Math.min(1, n / (N * N / 3000)); } },
  { id: 'falls', t: '🏞️ 做出一道瀑布（水從很陡的地方沖下來）', check(s) {
    let n = 0;
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; if (s.W[i] > 0.1 && s.H[i] > 0.5 && Math.hypot(s.H[i + 1] - s.H[i - 1], s.H[i + N] - s.H[i - N]) * 0.5 > 1.0) n++; }
    return Math.min(1, n / (N * N / 3000));
  } },
  { id: 'isle', t: '🏝️ 在海上堆出一座新的小島', check(s) {
    // 找出所有陸地塊；原本是海的格子佔八成以上、夠大的那塊就是新的小島
    const seen = new Uint8Array(N * N), q = []; let best = 0;
    for (let st = 0; st < N * N; st++) {
      if (seen[st] || s.H[st] <= 0.05) continue;
      let size = 0, was = 0; q.push(st); seen[st] = 1;
      while (q.length) { const i = q.pop(); size++; if (H0[i] < -0.2) was++; const x = i % N; for (const j of [x > 0 ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < N * N && !seen[j] && s.H[j] > 0.05) { seen[j] = 1; q.push(j); } }
      if (was > size * 0.8) best = Math.max(best, size);
    }
    return Math.min(1, best / (N * N / 2500));
  } },
];
let goalsOpen = innerWidth > 640 && innerHeight > 520;   // 手機上（直拿、橫拿）先收起來，不要擋住島
$('goalsToggle').textContent = goalsOpen ? '收起' : '打開';
$('goalsToggle').onclick = () => { goalsOpen = !goalsOpen; $('goalsToggle').textContent = goalsOpen ? '收起' : '打開'; renderGoals(); };
const prog = {};
function renderGoals() {
  const L = $('goalList');
  $('goalCount').textContent = `${GOALS.filter((g) => save.done[g.id]).length}/${GOALS.length}`;
  L.innerHTML = !goalsOpen ? '' : GOALS.map((g) => { const d = save.done[g.id], p = d ? 1 : prog[g.id] || 0; return `<li class="${d ? 'done' : ''}">${d ? '✅' : '⬜'} ${g.t}${d ? '' : `<div class="bar2"><i style="width:${Math.round(p * 100)}%"></i></div>`}</li>`; }).join('');
}
function checkGoals() {
  for (const g of GOALS) {
    if (save.done[g.id]) continue;
    const p = g.check(snap); prog[g.id] = p;
    if (p >= 1) { save.done[g.id] = true; persist(); toast(`✅ 任務完成：${g.t}`, true); sound.ding(); }
  }
  renderGoals();
}

// ---------------------------------------------------------------- 聲音：雨聲、水聲（很簡單的白噪音）
const sound = {
  ctx: null, on: !save.soundOff,
  start() { if (this.ctx) return; try { this.ctx = new AudioContext(); } catch { return; } const c = this.ctx, len = c.sampleRate * 2, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.src = c.createBufferSource(); this.src.buffer = b; this.src.loop = true; this.f = c.createBiquadFilter(); this.f.type = 'bandpass'; this.f.frequency.value = 1400; this.g = c.createGain(); this.g.gain.value = 0;
    this.src.connect(this.f).connect(this.g).connect(c.destination); this.src.start(); },
  rain(v) { if (!this.ctx) this.start(); this.target = v; },
  update(r) { if (!this.g) return; this.g.gain.value += ((this.on ? r : 0) - this.g.gain.value) * 0.05; },
  ding() { if (!this.ctx || !this.on) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(660, c.currentTime); o.frequency.setValueAtTime(990, c.currentTime + 0.12); g.gain.setValueAtTime(0.15, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.6); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.6); },
};
$('soundBtn').textContent = sound.on ? '🔊' : '🔇';
$('soundBtn').onclick = () => { sound.start(); sound.on = !sound.on; save.soundOff = !sound.on; persist(); $('soundBtn').textContent = sound.on ? '🔊' : '🔇'; };
$('speedBtn').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; $('speedBtn').textContent = `⏩ ×${speed}`; };
addEventListener('pointerdown', () => sound.start(), { once: true });

// ---------------------------------------------------------------- 存下做好的島（地形、泉水、村莊）：重新整理、下次再來都還在
// 另一個 key，不動原本的存檔格式。地形用 Int16（公尺 × 400）再轉 base64，256×256 大約 175KB；水不存（泉水和雨會再把湖填滿）
const WORLD_KEY = 'mwLabTerra.world.v1';
let dirty = false, saveT = 0;
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function saveWorld() {
  if (!dirty || !snap) return; dirty = false;
  const q = new Int16Array(N * N); for (let i = 0; i < N * N; i++) q[i] = Math.round(clampN(snap.H[i], -80, 80) * 400);
  const data = { seed: save.seed, N, h: b64(new Uint8Array(q.buffer)), springs, villages: villages.list.map((v) => ({ x: v.x, y: v.y, pop: v.pop, name: v.name, seed: v.seed })), volcs: volcs.map((v) => ({ x: v.x, y: v.y, r: v.r, heat: v.heat })), touched: b64(touched) };
  try { localStorage.setItem(WORLD_KEY, JSON.stringify(data)); } catch { /* 空間不夠就算了，下次再試 */ dirty = true; }
}
function loadWorld() {
  let d; try { d = JSON.parse(localStorage.getItem(WORLD_KEY)); } catch { return false; }
  if (!d || d.seed !== save.seed || !d.h) return false;
  const raw = Uint8Array.from(atob(d.h), (c) => c.charCodeAt(0)), q = new Int16Array(raw.buffer), M = d.N;
  if (q.length !== M * M) return false;
  // 畫質不一樣（格子數不同）：用最近的格子換算
  const H = new Float32Array(N * N), k = (M - 1) / (N - 1);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = q[Math.round(y * k) * M + Math.round(x * k)] / 400;
  sim.setH(H); snap = { H, W: snap.W };
  if (M === N && d.touched) touched = Uint8Array.from(atob(d.touched), (c) => c.charCodeAt(0));
  const r = (N - 1) / (M - 1);
  springs = (d.springs || []).slice(0, 8).map((s) => ({ ...s, x: s.x * r, y: s.y * r })); sim.setSprings(springs); refreshSpringMarks();
  volcs = (d.volcs || []).map((v) => ({ x: v.x * r, y: v.y * r, r: v.r * r, heat: v.heat, steam: 0 }));
  for (const v of d.villages || []) { villages.add(v.x * r, v.y * r); Object.assign(villages.list[villages.list.length - 1], { pop: v.pop, best: v.pop, name: v.name, seed: v.seed ?? 0 }); }
  villages.draw(snap);
  return true;
}
function clearWorld() { try { localStorage.removeItem(WORLD_KEY); } catch { } dirty = false; }
addEventListener('pagehide', saveWorld);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveWorld(); });

// ---------------------------------------------------------------- 火山：用 🌋 堆出來的山會記下來（最多 4 座）。剛長出來是熱的：火山口有岩漿、冒煙、噴火星；
// 火山口積水（下雨變火山湖）就慢慢冷掉，冒白色蒸氣，最後只剩黑色的玄武岩
function noteVolcano(b) {
  const v = volcs.find((q) => Math.hypot(q.x - b.x, q.y - b.y) < q.r * 0.6);
  if (v) { v.heat = 1; v.r = Math.max(v.r, b.r); return; }
  if (volcs.length >= 4) volcs.shift();
  volcs.push({ x: b.x, y: b.y, r: b.r, heat: 1, steam: 0 });
}
const PARTS = 220;
const puffMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
{ const d = uv().sub(0.5).length().mul(2); puffMat.opacityNode = smoothstep(1, 0.2, d).mul(0.55); }
const puffs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), puffMat, PARTS); puffs.frustumCulled = false; puffs.count = 0; puffs.renderOrder = 4;
puffs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(PARTS * 3), 3); scene.add(puffs);
const sparkMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(4, 1.4, 0.3) });
{ const d = uv().sub(0.5).length().mul(2); sparkMat.opacityNode = smoothstep(1, 0, d); }
const sparks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), sparkMat, PARTS); sparks.frustumCulled = false; sparks.count = 0; sparks.renderOrder = 5; scene.add(sparks);
const _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
function updateVolcanoes(dt) {
  const half = (N - 1) / 2;
  volcs.forEach((v, k) => {
    const i = Math.round(v.y) * N + Math.round(v.x), top = snap.H[i] || 0, wet = snap.W[i] || 0;
    if (wet > 0.3 && v.heat > 0) { v.heat = Math.max(0, v.heat - dt * 0.12); v.steam = 1; } else v.steam = Math.max(0, v.steam - dt * 0.2);
    // 冒煙（熱）／冒蒸氣（正在冷掉）；熱的時候噴火星
    const rate = v.heat > 0.05 ? 7 * v.heat + 2 : v.steam * 6;
    v.acc = (v.acc || 0) + dt * rate;
    while (v.acc > 1 && parts.length < PARTS) {
      v.acc -= 1; const a = Math.random() * 6.28, rr = Math.random() * v.r * 0.15;
      const steam = v.steam > 0.3 && Math.random() < 0.7;
      parts.push({ kind: 0, x: v.x - half + Math.cos(a) * rr, y: top + 0.5, z: v.y - half + Math.sin(a) * rr, vx: 0.6, vy: steam ? 3 : 2.2, vz: 0.3, age: 0, life: 5 + Math.random() * 3, s: 1 + Math.random(), steam });
      if (v.heat > 0.5 && Math.random() < 0.8) parts.push({ kind: 1, x: v.x - half, y: top + 0.3, z: v.y - half, vx: (Math.random() - 0.5) * 6, vy: 7 + Math.random() * 6, vz: (Math.random() - 0.5) * 6, age: 0, life: 1.6 + Math.random(), s: 0.35 });
    }
    const W = world.volc[k]; W.set(v.x - half, v.y - half, v.r, v.heat);
  });
  for (let k = volcs.length; k < 4; k++) world.volc[k].set(0, 0, 0, 0);
  // 村莊的田
  villages.list.forEach((v, k) => world.farm[k].set(v.x - half, v.y - half, v.pop > 2 ? 4 + v.pop * 0.55 : 0, 0));
  for (let k = villages.list.length; k < 6; k++) world.farm[k].set(0, 0, 0, 0);
  // 路：房子 4 間以上的村莊，用最短的連法（最小生成樹）連起來，太遠（70 格以上）的不連
  const big = villages.list.filter((v) => v.pop >= 4), segs = [];
  if (big.length > 1) {
    const inT = [big[0]], out = big.slice(1);
    while (out.length) {
      let best = null, bd = 1e9;
      for (const a of inT) for (const b of out) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < bd) { bd = d; best = [a, b]; } }
      inT.push(best[1]); out.splice(out.indexOf(best[1]), 1); if (bd < 70) segs.push(best);
    }
  }
  for (let k = 0; k < 5; k++) { const sgm = segs[k]; if (sgm) world.roads[k].set(sgm[0].x - half, sgm[0].y - half, sgm[1].x - half, sgm[1].y - half); else world.roads[k].set(0, 0, 0, 0); }
  if (segs.length > (roadN || 0)) toast('🛤️ 村莊之間開了一條路', true);
  roadN = segs.length;
  // 粒子：煙往上飄、越來越大越淡（用縮放和顏色），火星拋物線掉下來
  let np = 0, ns = 0;
  for (const q of parts) {
    q.age += dt; if (q.age > q.life) { q.dead = true; continue; }
    const t = q.age / q.life;
    if (q.kind === 0) { q.x += q.vx * dt; q.y += q.vy * dt * (1 - t * 0.5); q.z += q.vz * dt; }
    else { q.vy -= 14 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; }
    _p.set(q.x, q.y, q.z);
    if (q.kind === 0) {
      _s.setScalar(q.s * (1 + t * 4)); _m.compose(_p, camera.quaternion, _s); puffs.setMatrixAt(np, _m);
      const f = 1 - t; if (q.steam) _c.setRGB(0.9 * f + 0.05, 0.92 * f + 0.05, 0.95 * f + 0.05); else _c.setRGB(0.28 * f + 0.02, 0.26 * f + 0.02, 0.25 * f + 0.02);
      puffs.setColorAt(np++, _c);
    } else { _s.setScalar(q.s * (1 - t * 0.6)); _m.compose(_p, camera.quaternion, _s); sparks.setMatrixAt(ns++, _m); }
  }
  for (let k = parts.length - 1; k >= 0; k--) if (parts[k].dead) parts.splice(k, 1);
  puffs.count = np; sparks.count = ns; puffs.instanceMatrix.needsUpdate = true; puffs.instanceColor.needsUpdate = true; sparks.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- 雨滴（看得到在下雨）、下雨時天變暗；村莊頭上的名牌
const DROPS = 1400, rainPos = new Float32Array(DROPS * 6), rainSeed = Float32Array.from({ length: DROPS * 3 }, Math.random);
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicNodeMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.45, depthWrite: false }));
rainLines.frustumCulled = false; rainLines.visible = false; scene.add(rainLines);
let rainT = 0, weather = 0, dayT = 0.3, dayMode = save.dayMode ?? 0;   // dayMode：0 自動日夜、1 一直白天、2 一直晚上
const smoothstep01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function updateRain(dt) {
  rainT += dt; weather += ((globalRain ? 1 : 0) - weather) * (1 - Math.exp(-dt * 1.5));
  gloom.value = weather;
  // 日夜：自動模式一天 6 分鐘（白天比較長），太陽繞一圈；晚上太陽變成藍藍的月光
  if (dayMode === 0) dayT = (dayT + dt / 360) % 1;
  // 四季：決定現在是哪一季，雪和冰慢慢積起來、慢慢融化；冬天結束的時候山上的雪融成水（一陣子全島像下小雨）
  if (seasonMode === 0) seasonT = (seasonT + dt / 90) % 4;
  const sIdx = seasonMode === 0 ? Math.floor(seasonT) : seasonMode - 1;
  if (sIdx !== lastSeason) {
    if (lastSeason === 3 && sIdx !== 3) { meltT = 18; toast('🌸 春天來了！雪和冰融化，河水會變多——小心村莊淹水', true); }
    else if (lastSeason >= 0) toast(['🌸 春天來了', '☀️ 夏天：水蒸發得快', '🍁 秋天：樹葉變黃變紅', '❄️ 冬天：下雪了，河和湖會結冰、水不會流'][sIdx], true);
    lastSeason = sIdx;
  }
  const winter = sIdx === 3 ? 1 : 0;
  season.snow.value += (winter - season.snow.value) * Math.min(1, dt * (winter ? 0.08 : 0.12));
  season.ice.value += ((winter && season.snow.value > 0.35 ? 1 : 0) - season.ice.value) * Math.min(1, dt * 0.15);
  autumnV += ((sIdx === 2 ? 1 : 0) - autumnV) * Math.min(1, dt * 0.2); season.autumn.value = autumnV;
  if (meltT > 0) meltT -= dt;
  const want = dayMode === 1 ? 0 : dayMode === 2 ? 1 : smoothstep01(0.62, 0.72, dayT) * (1 - smoothstep01(0.93, 1.0, dayT));
  night.value += (want - night.value) * Math.min(1, dt * (dayMode ? 1.5 : 0.6));
  const nv = night.value, ang = (dayT - 0.3) * Math.PI * 2;
  if (dayMode === 0) sun.position.set(Math.cos(ang) * N * 0.6, N * 0.6, Math.sin(ang) * N * 0.4);
  sun.color.setRGB(1 - nv * 0.45, 0.95 - nv * 0.3, 0.86 + nv * 0.1);
  sun.intensity = (2.6 - weather * 1.6) * (1 - nv * 0.9);
  hemi.intensity = 1.1 * (1 - nv * 0.8); hemi.color.setRGB(0.75 - nv * 0.35, 0.85 - nv * 0.35, 1);
  scene.environmentIntensity = 0.6 * (1 - nv * 0.85);
  renderer.toneMappingExposure = 0.95 - weather * 0.12;
  // 雨下在哪裡：全島下雨＝鏡頭看的地方附近；🌧️ 筆刷＝筆刷底下
  const half = (N - 1) / 2, br = brush && brush.mode === 3 ? brush : null;
  const n = br ? Math.min(DROPS, Math.round(br.r * br.r * 4)) : globalRain ? DROPS : 0;
  rainLines.visible = n > 0; rainLines.material.opacity = season.snow.value > 0.3 ? 0.9 : 0.45; if (!n) return;
  const cx = br ? br.x - half : cam.tx, cz = br ? br.y - half : cam.tz, R = br ? br.r : Math.min(cam.dist * 0.7, N * 0.6), top = 26;
  for (let k = 0; k < n; k++) {
    const a = rainSeed[k * 3] * 6.283, r = Math.sqrt(rainSeed[k * 3 + 1]) * R, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    const sn = season.snow.value > 0.3, sp = sn ? 5 : 38;
    const g = groundH(x, z), y = g + top - ((rainT * sp + rainSeed[k * 3 + 2] * top) % top), o = k * 6;
    const dx = sn ? Math.sin(rainT * 1.3 + k) * 0.8 : 0;   // 雪花會左右飄
    rainPos[o] = x + dx; rainPos[o + 1] = y; rainPos[o + 2] = z; rainPos[o + 3] = x + dx + (sn ? 0.12 : 0.15); rainPos[o + 4] = y + (sn ? 0.12 : 1.4); rainPos[o + 5] = z + (sn ? 0.12 : 0);
  }
  rainGeo.setDrawRange(0, n * 2); rainGeo.attributes.position.needsUpdate = true;
}
const vlabels = $('vlabels'), _vp = new THREE.Vector3();
function updateLabels() {
  const L = villages.list, half = (N - 1) / 2;
  while (vlabels.children.length < L.length) { const d = document.createElement('div'); d.className = 'vlabel'; vlabels.appendChild(d); }
  [...vlabels.children].forEach((el, k) => {
    const v = L[k]; if (!v) { el.style.display = 'none'; return; }
    const i = Math.round(v.y) * N + Math.round(v.x);
    _vp.set(v.x - half, (snap.H[i] || 0) + 3.5, v.y - half).project(camera);
    if (_vp.z > 1 || Math.abs(_vp.x) > 1.1 || Math.abs(_vp.y) > 1.1) { el.style.display = 'none'; return; }
    el.style.display = ''; el.style.left = ((_vp.x + 1) / 2 * innerWidth).toFixed(0) + 'px'; el.style.top = ((1 - _vp.y) / 2 * innerHeight).toFixed(0) + 'px';
    const txt = `${v.wet ? '🌊' : '🏘️'} ${v.name} ${v.pop}`; if (el.textContent !== txt) el.textContent = txt;
    el.className = 'vlabel' + (v.wet ? ' wet' : v.need ? ' dry' : '');
  });
}

// ---------------------------------------------------------------- 主迴圈
let reading = false, readT = 0, treeT = 0, simT = 0, last = performance.now();
const STEPS = WEBGPU ? 3 : 1, DT = 0.05;
function update(dt) {
  const n = STEPS * speed;
  // 堆山、挖地、火山、整平：速度用「每一秒真實時間」算（不管顯示卡一秒跑幾步、有沒有快轉，手感都一樣）
  const b = brush && brush.mode !== 3 ? { ...brush, amt: brush.amt * dt / (n * DT) } : brush;
  if (b && b.mode !== 3) { markTouched(b); dirty = true; if (b.mode === 5) noteVolcano(b); }
  for (let k = 0; k < n; k++) sim.step(DT, { rain: (globalRain ? 0.035 : 0) + (meltT > 0 ? 0.03 : 0), brush: b, freeze: season.ice.value });
  readT -= dt; treeT += dt; simT += dt * speed;
  saveT += dt; if (saveT > 15) { saveT = 0; if (villages.list.length) dirty = true; saveWorld(); }
  if (readT <= 0 && !reading) {
    readT = 0.5; reading = true;
    sim.read().then((s) => { snap = s; reading = false; villages.update(s, simT); simT = 0; while (villages.events.length) toast(villages.events.shift(), true); checkGoals(); drawMiniBase(s); trees.update(s.H, s.W, treeT, autumnV, season.snow.value); treeT = 0; }).catch(() => { reading = false; });
  }
  // 泉水標記跟著地面
  for (const m of springMarks.children) { const s = m.userData.s, i = Math.round(s.y) * N + Math.round(s.x); m.position.set(s.x - (N - 1) / 2, (snap.H[i] || 0) + (snap.W[i] || 0) + 0.4, s.y - (N - 1) / 2); }
  sound.update(brush && brush.mode === 3 ? 0.12 : globalRain ? 0.08 : 0);
  moveInput(dt); updateCamera(dt); drawMini(); updateRain(dt); updateLabels(); updateVolcanoes(dt);
}
function render() {
  if (OFF) { OFF.setSize(Math.round(innerWidth * renderer.getPixelRatio()), Math.round(innerHeight * renderer.getPixelRatio())); renderer.setRenderTarget(OFF); }
  pipeline.render();
  if (OFF) renderer.setRenderTarget(null);
}
function frame() { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; update(dt); render(); }

$('help').innerHTML = isTouch
  ? '選一個工具，用一根手指在島上畫：⛰️ 堆山、⛏️ 挖地、🌧️ 下雨、🌋 火山、🏘️ 蓋村莊…<br>兩根手指＝移動鏡頭（捏合縮放、轉一轉轉向、一起上下推改變角度）。右上小地圖點一下就飛過去。'
  : '選一個工具，在島上按住拖曳：⛰️ 堆山、⛏️ 挖地、🌧️ 下雨、🌋 火山、🏘️ 蓋村莊…<br>滾輪縮放、右鍵拖曳轉向、中鍵或空白鍵＋拖曳移動，也可以用 WASD／Q E。右上小地圖點一下就飛過去。';
dock(); renderGoals(); updateCamera(); drawMiniBase(snap); drawMini();

// ---------------------------------------------------------------- 看圖就會玩：❓ 圖解面板；第一次用手指玩時一步一步示範（存檔 taught＝看過了）
// 示範在島上的哪裡：畫面中間那一帶、看得到陸地的地方；high＝挑高的（泉水放在山上，水才會往下流）
function teachSpot(high, cx = 0.46) {
  const top = innerHeight * (innerHeight < 460 ? 0.46 : 0.42), bot = $('dock').getBoundingClientRect().top - 60; let best = null, bv = -1e9;
  for (let a = 0; a <= 6; a++) for (let b = 0; b <= 5; b++) {
    const x = innerWidth * (0.24 + a * 0.08), y = top + (bot - top) * b / 5, h = pick(x, y); if (!h) continue;
    const e = snap.H[Math.round(h.y) * N + Math.round(h.x)], v = (e > 1.5 ? 10 : -50) + (high ? e : 0) - (Math.abs(x - innerWidth * cx) + Math.abs(y - (top + bot) / 2)) / innerHeight * (high ? 6 : 30);
    if (v > bv) { bv = v; best = [x, y]; }
  }
  return best || [innerWidth / 2, (top + bot) / 2];
}
function teach() {
  let spot = [0, 0], n0 = 0, two = false;
  const btn = (k) => document.querySelector(`#dock [data-k="${k}"]`), mid = (k) => { const r = btn(k).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  // 先按工具鈕，選到了才換成在島上示範
  const at = (k) => () => (tool === k ? spot : mid(k)), marks = (k) => () => (tool === k ? [{ x: spot[0], y: spot[1], r: 34 }] : [btn(k)]);
  const hand = (k, onLand) => (g, H) => (tool === k ? onLand : tapHand)(g, H);
  const using = (k) => () => tool === k && !!brush && !!drag && drag.kind === 'tool';
  document.body.classList.add('teaching');
  Lesson.start({
    when: () => !guideOpen() && !document.hidden,
    end: () => { document.body.classList.remove('teaching'); save.taught = 1; persist(); if (two) resetView(); },   // 練習完放大縮小，回到看得到整座島
    steps: [
      { id: 'raise', label: '選堆山，按住島上拖一拖，地面會長高', pics: [pickBtn.raise, cell.raise], begin: () => { spot = teachSpot(); }, marks: marks('raise'), hands: [{ at: at('raise'), cell: hand('raise', dragHand()), size: 170 }], ok: using('raise'), hold: 0.7, release: true, max: 16 },
      { id: 'spring', label: '選泉水，在山上點一下，水會流到海裡', pics: [pickBtn.spring, cell.spring], begin: () => { spot = teachSpot(true); n0 = springs.length; }, marks: marks('spring'), hands: [{ at: at('spring'), cell: hand('spring', tapHand), size: 150 }], ok: () => springs.length > n0, max: 16 },
      { id: 'volcano', label: '選火山，按住不放，會長出一座火山', pics: [pickBtn.volcano, cell.volcano], begin: () => { spot = teachSpot(false, 0.68); }, marks: marks('volcano'), hands: [{ at: at('volcano'), cell: hand('volcano', holdHand), size: 160 }], ok: using('volcano'), hold: 1.2, release: true, max: 16 },
      { id: 'zoom', label: '兩根手指張開放大、合起來縮小', pics: [cell.zoom], begin: () => { two = false; }, marks: () => [], hands: [
        { size: 170, at: () => [innerWidth / 2 - 30 - 40 * pinchK(), innerHeight * 0.52 + 20 * pinchK()], cell: (g, H) => H.hand(40, 30, { press: 1, size: 0.8, a: 0.5 }) },
        { size: 170, at: () => [innerWidth / 2 + 30 + 40 * pinchK(), innerHeight * 0.52 - 20 * pinchK()], cell: (g, H) => H.hand(40, 30, { press: 1, size: 0.8 }) }],
        ok: () => { if (drag && drag.kind === 'two' && drag.mode) two = true; return two && !ptrs.size; }, max: 10 },
    ],
  });
}
const pinchK = () => 0.5 - 0.5 * Math.cos(performance.now() / 1200 * Math.PI);
$('howBtn').onclick = () => { Lesson.stop(); document.body.classList.remove('teaching'); openGuide({ title: '🏝️ 怎麼當造物主', rows: ROWS, replay: isTouch ? teach : null }); };
await step(0.8, '讀取你做好的島…');
if (loadWorld()) setTimeout(() => toast('🏝️ 你上次做好的島回來了'), 800);
await step(0.85, '暖機…');
sim.step(DT, { rain: 0 }); render();
await step(1, '好了！');
{ const el = $('loading'); el.style.opacity = 0; setTimeout(() => el.remove(), 600); }
if (isTouch && !save.taught && !params.has('paused')) setTimeout(teach, 700);
setTimeout(() => { $('help').style.opacity = 0; }, 12000);
if (!params.has('paused')) renderer.setAnimationLoop(frame);
window.__ready = true;

// ---------------------------------------------------------------- 測試掛勾
window.__terra = {
  teach, Lesson, save, get tool() { return tool; }, get springs() { return springs; },
  get sim() { return sim; }, get snap() { return snap; }, get world() { return world; }, cam, goal, WEBGPU, N, renderer, zoomAt, grabPan, planeAt,
  rain(v) { globalRain = v; },
  get villages() { return villages; }, season, setSeason(m) { seasonMode = m; }, get meltT() { return meltT; }, night, setDay(t, m) { dayT = t; dayMode = m; }, get volcs() { return volcs; }, puffs, sparks, updateVolcanoes, noteVolcano, saveWorld() { dirty = true; saveWorld(); }, loadWorld, updateRain, updateLabels, undo, pushUndo, setTool(k) { tool = k; dock(); }, useTool,
  spring(x, y) { springs.push({ x, y, r: 2.2, rate: 2.5 }); sim.setSprings(springs); refreshSpringMarks(); },
  brush(b) { brush = b; },
  async sim2(sec) { if (brush && brush.mode !== 3) markTouched(brush); if (brush && brush.mode === 5) noteVolcano(brush); for (let i = 0; i < sec * 20; i++) { sim.step(DT, { rain: globalRain ? 0.035 : 0, brush, freeze: season.ice.value }); if (i % 40 === 39) await new Promise((r) => setTimeout(r, 0)); } snap = await sim.read(); villages.update(snap, sec); checkGoals(); trees.update(snap.H, snap.W, sec, autumnV, season.snow.value); return GOALS.map((g) => [g.id, +(prog[g.id] || 0).toFixed(2), !!save.done[g.id]]); },
  async snapImg() {
    updateCamera();
    const rt = OFF || new THREE.RenderTarget(innerWidth, innerHeight);
    if (!OFF) { renderer.setRenderTarget(rt); pipeline.render(); renderer.setRenderTarget(null); } else render();
    const w = rt.width, h = rt.height, px = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, w, h);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const xx = c.getContext('2d'); xx.putImageData(new ImageData(new Uint8ClampedArray(px.buffer, px.byteOffset, w * h * 4), w, h), 0, 0);
    if (!WEBGPU) { xx.save(); xx.scale(1, -1); xx.drawImage(c, 0, -h); xx.restore(); }
    return c.toDataURL('image/jpeg', 0.85);
  },
};
