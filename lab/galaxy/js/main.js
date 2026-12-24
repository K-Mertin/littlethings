// 銀河建造師：渲染、兩種模式（星系沙盒／軌道任務）、操作、介面
import * as THREE from 'three';
import { pass, uniform } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { afterImage } from 'three/addons/tsl/display/AfterImageNode.js';
import { Stars } from './stars.js';
import { Orbits } from './orbits.js';
import { PRESETS, MISSIONS, INFO, INFO_ORDER } from './data.js';
import { Lesson, openGuide, guideOpen, tapHand, dragHand } from '../../kit/guide.js';
import { cell, pick, ROWS } from './howto.js';

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches;
const step = (k, m) => { $('loadBar').style.width = Math.round(k * 100) + '%'; if (m) $('loadMsg').textContent = m; };

const SAVE_KEY = 'mwLabGalaxy.v1';
const save = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch { return {}; } })();
save.stars = save.stars || {};
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { } };

// ---------------------------------------------------------------- 渲染器
const canvas = $('view');
const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, powerPreference: 'high-performance', forceWebGL: params.has('gl') });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
step(0.1, '啟動顯示卡…');
await renderer.init();
const WEBGPU = !!renderer.backend.isWebGPUBackend;
const HIGH = (params.get('q') || (WEBGPU && !isTouch ? 'high' : 'low')) === 'high';
const N = +(params.get('n') || (WEBGPU ? (HIGH ? 240000 : 90000) : 24000));
$('engine').textContent = (WEBGPU ? 'WebGPU · ' : '相容模式 · ') + Math.round(N / 10000) + ' 萬顆星';

const scene = new THREE.Scene();
scene.background = starfield();
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.5, 4000);

step(0.3, '準備星星…');
const stars = new Stars(scene, renderer, N);
const orbits = new Orbits(scene);

// ---------------------------------------------------------------- 後製：泛光＋（可選）拖尾
const pipeline = new THREE.RenderPipeline(renderer);
const scenePass = pass(scene, camera);
const trailK = uniform(0.86);
let trailsOn = save.trails ?? false;
function buildPipe() {
  const col = scenePass.getTextureNode();
  let out = col.add(bloom(col, HIGH ? 0.42 : 0.36, 0.35, 0.72));   // 泛光淡一點，星星才看得出一顆一顆
  if (trailsOn && mode === 'galaxy') out = afterImage(out, trailK);
  pipeline.outputNode = out; pipeline.needsUpdate = true;
}
const OFF = params.has('offscreen') ? new THREE.RenderTarget(1, 1) : null;

// ---------------------------------------------------------------- 狀態
let mode = 'galaxy', tool = 'look', speed = save.speed || 1, paused = false;
const cam = { yaw: 0.6, pitch: 0.85, dist: 160, target: new THREE.Vector3(), tgtSmooth: new THREE.Vector3(), idle: 0 };
let mission = null, tries = 0, missionIdx = 0;

// ---------------------------------------------------------------- 工具列
function dockGalaxy() {
  const d = $('dock'); d.innerHTML = '';
  const add = (html, title, on, fn, cls = 'db') => { const b = document.createElement('button'); b.className = cls + (on ? ' on' : ''); b.innerHTML = html; b.title = title; b.dataset.t = title; b.onclick = fn; d.appendChild(b); return b; };
  const sep = () => { const s = document.createElement('span'); s.className = 'sep'; d.appendChild(s); };
  PRESETS.forEach((p) => add(`<b>${p.icon}</b>${p.short || p.name}`, p.name, false, () => runPreset(p)));
  sep();
  for (const [id, ic, nm] of [['look', '👆', '轉視角'], ['galaxy', '🌀', '放星系'], ['hole', '🕳️', '放黑洞']]) add(`<b>${ic}</b>${nm}`, nm, tool === id, () => { tool = id; dockGalaxy(); if (id !== 'look' && !Lesson.on) toast(isTouch ? '在畫面上按住、拖一下決定方向和速度' : '在畫面上按住、拖一下決定方向和速度（右鍵拖曳轉視角）'); });
  sep();
  for (const s of [0.5, 1, 2, 4]) add(`<b>${s === 0.5 ? '½' : s}×</b>速度`, '時間速度', speed === s, () => { speed = s; save.speed = s; persist(); dockGalaxy(); });
  add(`<b>✨</b>拖尾`, '星星拖尾', trailsOn, () => { trailsOn = !trailsOn; save.trails = trailsOn; persist(); buildPipe(); dockGalaxy(); });
  add(`<b>${paused ? '▶️' : '⏸'}</b>${paused ? '繼續' : '暫停'}`, '暫停', false, () => { paused = !paused; dockGalaxy(); });
  add(`<b>🗑️</b>清空`, '清空', false, () => { stars.clear(); toast('清空了，用 🌀 放一個星系吧！'); });
}
function dockOrbit() {
  const d = $('dock'); d.innerHTML = '';
  for (const s of [1, 2, 4]) {
    const b = document.createElement('button'); b.className = 'db' + (speed === s ? ' on' : ''); b.innerHTML = `<b>${s}×</b>速度`;
    b.onclick = () => { speed = s; save.speed = s; persist(); dockOrbit(); }; d.appendChild(b);
  }
}

let tipT;
function tip(t, ms = 9000) { const el = $('tip'); el.textContent = t; el.classList.remove('hidden'); el.style.opacity = 1; clearTimeout(tipT); tipT = setTimeout(() => { el.style.opacity = 0; }, ms); }
let toastT;
function toast(t, ms = 2200) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), ms); }

// ---------------------------------------------------------------- 模式
function setMode(m) {
  mode = m; stopTeach();
  if (m === 'orbit') paused = false;   // 軌道任務沒有「繼續」鈕：在沙盒按了暫停再進來，不能一直停著
  for (const b of $('modeSeg').children) b.classList.toggle('on', b.dataset.v === m);
  stars.mesh.visible = stars.group.visible = stars.gas.visible = stars.dust.visible = m === 'galaxy';
  orbits.group.visible = m === 'orbit';
  $('mhud').classList.toggle('hidden', m !== 'orbit');
  $('tip').classList.toggle('hidden', m !== 'galaxy');
  buildPipe();
  if (m === 'galaxy') dockGalaxy(); else dockOrbit();
}
$('modeSeg').onclick = (e) => {
  const v = e.target.dataset && e.target.dataset.v; if (!v) return;
  if (v === 'orbit') showMissions(); else { closeAll(); setMode('galaxy'); }
};
function runPreset(p) {
  presetN++;
  stars.clear(); p.run(stars);
  cam.dist = p.cam.dist; cam.pitch = p.cam.pitch; cam.target.set(0, 0, 0); cam.tgtSmooth.set(0, 0, 0);
  tip(`${p.icon} ${p.name}：${p.tip}`);
}

// ---------------------------------------------------------------- 看圖就會玩：❓ 圖解面板、第一次用手指玩的示範（../../kit/lesson.js）
// 沙盒（存檔 taught）：轉視角 → 💥 星系相撞 → 放一個星系；第一次進任務 1（存檔 taughtOrbit）：從行星往後拉、放開
let presetN = 0;
function stopTeach() { Lesson.stop(); document.body.classList.remove('teaching'); }
const quiet = () => !guideOpen() && !document.hidden && ['missionPick', 'result', 'info'].every((id) => $(id).classList.contains('hidden'));
function teach() {
  if (mode !== 'galaxy') setMode('galaxy');
  const btn = (t) => document.querySelector(`#dock [data-t="${t}"]`), show = (t) => () => btn(t).scrollIntoView({ block: 'nearest', inline: 'center' });
  const mid = (t) => { const r = btn(t).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const spot = () => [innerWidth / 2, innerHeight * (innerHeight < 460 ? 0.6 : 0.5)];
  let yaw = 0, n0 = 0, b0 = 0;
  document.body.classList.add('teaching');
  Lesson.start({
    when: () => mode === 'galaxy' && quiet(),
    end: () => { stopTeach(); save.taught = 1; persist(); tool = 'look'; dockGalaxy(); },
    steps: [
      { id: 'look', label: '拖一拖，從不同的方向看星系', pics: [cell.look], begin: () => { tool = 'look'; dockGalaxy(); yaw = cam.yaw; }, marks: () => [], hands: [{ size: 200, at: spot, cell: dragHand(28, 6) }], ok: () => { if (!drag) yaw = cam.yaw; return !!drag && drag.kind === 'look' && Math.abs(cam.yaw - yaw) > 0.25; }, max: 10 },
      { id: 'collide', label: '按這顆，讓兩個星系撞在一起', pics: [pick.collide, cell.collide], begin: () => { show('兩個星系相撞')(); n0 = presetN; }, marks: () => [btn('兩個星系相撞')], hands: [{ size: 150, at: () => mid('兩個星系相撞'), cell: tapHand }], ok: () => presetN > n0, max: 12 },
      { id: 'place', label: '選放星系，按住拖一下再放開', pics: [pick.place, cell.place], begin: () => { show('放星系')(); b0 = placedN; }, marks: () => (tool === 'galaxy' ? [] : [btn('放星系')]), hands: [{ size: 190, at: () => (tool === 'galaxy' ? spot() : mid('放星系')), cell: (g, H) => (tool === 'galaxy' ? dragHand(24, -12) : tapHand)(g, H) }], ok: () => placedN > b0, max: 16 },
    ],
  });
}
function teachOrbit() {
  // 照著拉到這裡剛好繞一圈：圓形軌道的速度 √(gm / r)，發射速度 = 拉的距離 × 0.32
  const p = orbits.p.clone(), len = Math.sqrt(mission.bodies[0].gm / p.length()) / 0.32, v = new THREE.Vector3();
  const scr = (z) => { v.set(p.x, 0, p.z + z).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
  const k = () => { const q = (performance.now() / 2400) % 1, u = Math.min(1, Math.max(0, (q - 0.15) / 0.45)); return u * u * (3 - 2 * u); };
  document.body.classList.add('teaching');
  Lesson.start({
    when: () => mode === 'orbit' && quiet(),
    end: () => { stopTeach(); save.taughtOrbit = 1; persist(); },
    steps: [{ id: 'sling', label: '按住行星往後拉、放開，像彈弓一樣', pics: [cell.sling], marks: () => { const [x, y] = scr(0), [x1, y1] = scr(len); return [{ x, y, r: 16 }, { x: x1, y: y1, r: 8 }]; },
      hands: [{ size: 170, at: () => scr(len * k()), cell: (g, H) => H.hand(40, 30, { press: 1, size: 0.85 }) }], ok: () => orbits.phase !== 'aim', max: 25 }],
  });
}
$('howBtn').onclick = () => { stopTeach(); openGuide({ title: '🌌 怎麼蓋星系', rows: ROWS, replay: isTouch ? () => { closeAll(); if (mode === 'orbit' && missionIdx === 0) { orbits.reset(); teachOrbit(); } else teach(); } : null }); };

// ---------------------------------------------------------------- 任務
function showMissions() {
  const L = $('missionList'); L.innerHTML = '';
  MISSIONS.forEach((m, i) => {
    const s = save.stars[m.id] || 0, b = document.createElement('button'); b.className = 'card';
    b.innerHTML = `<div class="h"><span>${m.icon}</span>${i + 1}. ${m.name}</div><p>${m.goal}</p><div class="st">${m.sandbox ? '自由玩' : '★'.repeat(s) + '☆'.repeat(3 - s)}</div>`;
    b.onclick = () => startMission(i); L.appendChild(b);
  });
  $('missionPick').classList.remove('hidden');
}
function startMission(i) {
  closeAll(); missionIdx = i; mission = MISSIONS[i]; tries = 0;
  setMode('orbit'); orbits.load(mission); oc.follow = null; oc.zt = oc.z = 1; oc.c.set(VIEW[mission.id][0], 0, VIEW[mission.id][1]);
  $('mTitle').textContent = `${mission.icon} 任務 ${i + 1}：${mission.name}`; $('mGoal').textContent = mission.goal;
  updMHud();
  if (isTouch && !save.taughtOrbit && i === 0) teachOrbit();
}
function updMHud() {
  $('mTries').textContent = mission && mission.sandbox ? `穩定繞了一圈以上的行星：${orbits.stable()} 顆${orbits.lost ? ` · 掉進太陽或飛走：${orbits.lost} 顆` : ''}`
    : mission && mission.multi ? `第 ${Math.min(orbits.k + 1, mission.multi.length)} / ${mission.multi.length} 顆 · 發射了 ${tries} 次` : `發射了 ${tries} 次`;
  $('mTime').textContent = mission && mission.time && orbits.phase === 'fly' ? `${Math.max(0, Math.ceil(mission.time - orbits.t))} 秒` : '';
}
$('mHint').onclick = () => toast(mission.hint, 6000);
$('mReset').onclick = () => { orbits.reset(); updMHud(); };
$('mList').onclick = showMissions;
$('rRetry').onclick = () => { closeAll(); orbits.reset(); updMHud(); };
$('rList').onclick = () => { closeAll(); showMissions(); };
$('rNext').onclick = () => startMission(Math.min(MISSIONS.length - 1, missionIdx + 1));
function finish(res) {
  const ok = !!res.win;
  $('rTitle').textContent = ok ? '任務成功！🎉' : '再試一次！';
  let s = 0;
  if (ok) { const tr = mission.multi ? Math.ceil(tries / mission.multi.length) : tries; s = tr <= 1 ? 3 : tr <= 3 ? 2 : 1; save.stars[mission.id] = Math.max(save.stars[mission.id] || 0, s); persist(); }
  $('rStars').textContent = ok ? '★'.repeat(s) + '☆'.repeat(3 - s) : '';
  $('rText').textContent = (ok ? res.win : res.lose) + (ok ? `（發射 ${tries} 次）` : '');
  const inf = INFO[mission.info];
  $('rInfo').innerHTML = `<div class="h"><span>${inf.e}</span>${inf.t}</div><p>${inf.d}</p>`;
  $('rInfo').classList.toggle('hidden', !ok);
  $('rNext').classList.toggle('hidden', !ok || missionIdx >= MISSIONS.length - 1);
  setTimeout(() => $('result').classList.remove('hidden'), ok ? 700 : 500);
}
function closeAll() { for (const id of ['missionPick', 'result', 'info']) $(id).classList.add('hidden'); }
document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => { closeAll(); if (b.closest('#missionPick')) setMode('galaxy'); }; });   // 這顆寫「回星系沙盒」：從任務裡打開清單時也要真的回去
$('infoBtn').onclick = () => {
  $('infoList').innerHTML = INFO_ORDER.map((k) => { const x = INFO[k]; return `<div class="card"><div class="h"><span>${x.e}</span>${x.t}</div><p>${x.d}</p></div>`; }).join('');
  $('info').classList.remove('hidden');
};

// ---------------------------------------------------------------- 指標：轉視角、放東西、拉彈弓
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2();
const ptrs = new Map();
let drag = null, placedN = 0;
const arrow = (() => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const l = new THREE.Line(g, new THREE.LineBasicNodeMaterial({ color: 0xffd447 })); l.visible = false; l.frustumCulled = false; scene.add(l); return l;
})();
function planeAt(e) {
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(plane, new THREE.Vector3());
}
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  cam.idle = 0;
  if (ptrs.size === 2) { drag = { kind: 'pinch', d0: pinchD(), dist0: cam.dist, z0: oc.zt }; arrow.visible = false; return; }
  const p = planeAt(e);
  if (mode === 'orbit') {
    if (ptrs.size === 2) return;
    if (orbits.phase === 'aim' && p && p.distanceTo(orbits.p) < (isTouch ? 9 : 6) * oc.z) { drag = { kind: 'sling' }; return; }
    drag = { kind: 'otap', x: e.clientX, y: e.clientY, p }; return;
  }
  if ((tool === 'galaxy' || tool === 'hole') && e.button === 0 && p) { drag = { kind: 'place', p0: p, p1: p.clone() }; return; }
  drag = { kind: 'look', x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointermove', (e) => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!drag) return;
  if (drag.kind === 'pinch') {
    if (ptrs.size === 2) { if (mode === 'orbit') oc.zt = Math.min(1, Math.max(0.2, drag.z0 * drag.d0 / Math.max(10, pinchD()))); else cam.dist = clampDist(drag.dist0 * drag.d0 / Math.max(10, pinchD())); }
    return;
  }
  if (drag.kind === 'otap') { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 12) drag.moved = true; return; }
  if (drag.kind === 'look') {
    cam.yaw -= (e.clientX - drag.x) * 0.005; cam.pitch = Math.min(1.5, Math.max(0.05, cam.pitch + (e.clientY - drag.y) * 0.004));
    drag.x = e.clientX; drag.y = e.clientY; return;
  }
  const p = planeAt(e); if (!p) return;
  if (drag.kind === 'place') {
    drag.p1 = p; const a = arrow.geometry.attributes.position;
    a.setXYZ(0, drag.p0.x, 0.2, drag.p0.z); a.setXYZ(1, p.x, 0.2, p.z); a.needsUpdate = true; arrow.visible = true;
  }
  if (drag.kind === 'sling') {
    const sp = orbits.aim(p.clone().sub(orbits.p).setY(0));
    const L = $('speedLbl'); L.classList.remove('hidden'); L.style.left = (e.clientX + 16) + 'px'; L.style.top = (e.clientY - 28) + 'px';
    L.textContent = `速度 ${sp.toFixed(1)}${sp >= mission.player.max - 0.01 ? '（最大）' : ''}`;
  }
});
const endPtr = (e) => {
  ptrs.delete(e.pointerId);
  if (!drag) return;
  if (drag.kind === 'place') {
    arrow.visible = false; placedN++;
    const v = drag.p1.clone().sub(drag.p0).multiplyScalar(0.08); if (v.length() > 7) v.setLength(7);
    const p0 = drag.p0.clone();
    if (tool === 'galaxy') {
      const n = new THREE.Vector3((Math.random() - 0.5) * 0.9, 1, (Math.random() - 0.5) * 0.9).normalize();
      stars.addGalaxy({ pos: p0, vel: v, normal: n, mass: 1600, radius: 28, slots: 1, arms: 2 + (Math.random() < 0.3 ? 1 : 0) });
      toast('🌀 放了一個星系');
    } else { stars.addBlackHole({ pos: p0, vel: v, mass: 1200 }); toast('🕳️ 放了一個黑洞'); }
  }
  if (drag.kind === 'otap' && !drag.moved && drag.p) focusAt(drag.p);
  if (drag.kind === 'sling') {
    $('speedLbl').classList.add('hidden');
    if (orbits.launch()) { tries++; updMHud(); }
  }
  drag = null;
};
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('wheel', (e) => {
  if (mode === 'galaxy') cam.dist = clampDist(cam.dist * Math.exp(e.deltaY * 0.001));
  else oc.zt = Math.min(1, Math.max(0.2, oc.zt * Math.exp(e.deltaY * 0.0015)));
}, { passive: true });
// 軌道任務的鏡頭：點一下天體＝拉近並跟著它（看得到表面、雲、太空站），點空白處＝回到全景；滾輪、兩指也可以縮放
const oc = { z: 1, zt: 1, follow: null, c: new THREE.Vector3() };
function focusAt(p) {
  const list = [...orbits.bodies.map((b) => ({ o: b.o, r: b.r, name: b.name })), { o: orbits.pObj, r: mission.player.r, name: mission.player.name || '你的' }];
  let best = null, bd = 1e9;
  for (const b of list) { const d = b.o.position.distanceTo(p) - b.r; if (d < bd) { bd = d; best = b; } }
  if (best && bd < 5 * oc.z + 2) { oc.follow = best.o; oc.zt = Math.max(0.2, Math.min(0.45, best.r * 0.12)); toast(`🔭 跟著看：${best.name}（點空白處回到全景）`); }
  else if (oc.follow || oc.zt < 1) { oc.follow = null; oc.zt = 1; toast('回到全景'); }
}
const pinchD = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
const clampDist = (d) => Math.min(700, Math.max(30, d));
addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); paused = !paused; if (mode === 'galaxy') dockGalaxy(); }
  if (mode === 'galaxy' && /^Digit[1-6]$/.test(e.code)) runPreset(PRESETS[+e.code.slice(5) - 1]);
  if (mode === 'orbit' && e.code === 'KeyR') { orbits.reset(); updMHud(); }
});

// ---------------------------------------------------------------- 鏡頭
const VIEW = { orbit: [0, 0, 95], moon: [0, 0, 100], comet: [-22, 18, 170], assist: [8, 0, 160], binary: [0, 0, 120], ellipse: [-8, 0, 140], dock: [0, 0, 110], escape: [0, 0, 150], system: [0, 0, 110], sandbox: [0, 0, 175] };
function updateCamera(dt) {
  if (mode === 'galaxy') {
    // 跟著重天體的質心（慢慢移過去），沒人操作時慢慢自轉
    const bs = stars.bodies;
    if (bs.length) {
      const c = new THREE.Vector3(); let m = 0;
      for (const b of bs) if (b.pos.length() < 400) { c.addScaledVector(b.pos, b.m); m += b.m; }
      if (m) cam.target.copy(c.divideScalar(m));
    }
    cam.tgtSmooth.lerp(cam.target, Math.min(1, dt * 0.8));
    cam.idle += dt; if (cam.idle > 6 && !paused) cam.yaw += dt * 0.03;
    const cp = Math.cos(cam.pitch);
    camera.position.set(cam.tgtSmooth.x + Math.sin(cam.yaw) * cp * cam.dist, cam.tgtSmooth.y + Math.sin(cam.pitch) * cam.dist, cam.tgtSmooth.z + Math.cos(cam.yaw) * cp * cam.dist);
    camera.up.set(0, 1, 0); camera.lookAt(cam.tgtSmooth);
  } else {
    const [cx, cz, H0] = VIEW[mission.id];
    oc.z += (oc.zt - oc.z) * Math.min(1, dt * 4);
    const want = oc.follow ? oc.follow.position : new THREE.Vector3(cx, 0, cz);
    oc.c.lerp(want, oc.zt < 0.99 || oc.follow ? Math.min(1, dt * 5) : Math.min(1, dt * 3));
    const H = H0 * Math.max(1, 1.25 / camera.aspect) * oc.z;
    // 拉近時鏡頭稍微斜一點，看得出球是圓的
    const tilt = (1 - oc.z) * 0.22;
    camera.position.set(oc.c.x, H, oc.c.z + H * tilt); camera.up.set(0, 0, -1); camera.lookAt(oc.c.x, 0, oc.c.z);
  }
}

// ---------------------------------------------------------------- 主迴圈
let last = performance.now();
function update(dt) {
  if (mode === 'galaxy') { if (!paused) stars.step(dt * 2 * speed, speed >= 2 ? 3 : 2); }
  else if (mission) {
    if (!paused) {
      const res = orbits.update(dt * 3 * speed);
      if (res) finish(res);
    }
    updMHud();
  }
  updateCamera(dt);
}
function render() {
  if (OFF) { OFF.setSize(Math.round(innerWidth * renderer.getPixelRatio()), Math.round(innerHeight * renderer.getPixelRatio())); renderer.setRenderTarget(OFF); }
  pipeline.render();
  if (OFF) renderer.setRenderTarget(null);
}
function frame() { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; update(dt); render(); }
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight, false); });

step(0.7, '捏一個星系…');
setMode('galaxy');
runPreset(PRESETS[0]);
update(0.016);
try { await renderer.compileAsync(scene, camera); } catch { }
step(1, '完成');
$('loading').style.opacity = 0; setTimeout(() => $('loading').classList.add('hidden'), 600);
if (!params.has('paused')) renderer.setAnimationLoop(frame);
tip(`${PRESETS[0].icon} ${PRESETS[0].name}：${PRESETS[0].tip} 下面的按鈕可以換場景，或用 🌀 自己放星系。`, 12000);
if (isTouch && !save.taught && !params.has('paused')) setTimeout(teach, 900);

// 背景：程式畫的星空（等距長方投影貼圖）
function starfield() {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#04030b'; x.fillRect(0, 0, W, H);
  // 淡淡的銀河帶
  const g = x.createLinearGradient(0, H * 0.35, 0, H * 0.65);
  g.addColorStop(0, 'rgba(60,40,110,0)'); g.addColorStop(0.5, 'rgba(70,55,120,0.22)'); g.addColorStop(1, 'rgba(60,40,110,0)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // 彩色星雲：一團一團疊起來，比較像照片裡的雲氣
  for (let i = 0; i < 22; i++) {
    const cx = Math.random() * W, cy = H * (0.25 + Math.random() * 0.5), r = 50 + Math.random() * 200;
    const hue = [275, 215, 330, 190, 20][i % 5];
    for (let k = 0; k < 14; k++) {
      const ox = cx + (Math.random() - 0.5) * r * 1.6, oy = cy + (Math.random() - 0.5) * r * 0.7, rr = r * (0.15 + Math.random() * 0.4);
      const h2 = hue + (Math.random() - 0.5) * 40;
      for (const sx of [ox, ox - W, ox + W]) {   // 左右邊界要接得起來（不然貼成球會有一條線）
        const rg = x.createRadialGradient(sx, oy, 0, sx, oy, rr);
        rg.addColorStop(0, `hsla(${h2},55%,45%,0.04)`); rg.addColorStop(1, `hsla(${h2},75%,30%,0)`);
        x.fillStyle = rg; x.fillRect(sx - rr, oy - rr, rr * 2, rr * 2);
      }
    }
  }
  // 銀河帶：中間密密麻麻的小星星
  for (let i = 0; i < 9000; i++) {
    const y = H * 0.5 + (Math.random() + Math.random() + Math.random() - 1.5) * H * 0.12;
    x.fillStyle = `rgba(230,225,255,${0.12 + Math.random() * 0.3})`; x.fillRect(Math.random() * W, y, 1, 1);
  }
  // 星星：大部分很暗很小，少數亮的；最亮的幾顆有望遠鏡照片那種十字繞射光芒
  const tint = [[255, 200, 160], [255, 240, 220], [220, 230, 255], [170, 200, 255], [255, 170, 140]];
  for (let i = 0; i < 14000; i++) {
    const s = Math.random() ** 6 * 1.2 + 0.2, a = 0.15 + Math.random() ** 2 * 0.75, c = tint[Math.floor(Math.random() * tint.length)];
    x.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    x.beginPath(); x.arc(Math.random() * W, Math.random() * H, s, 0, Math.PI * 2); x.fill();
  }
  for (let i = 0; i < 26; i++) {
    const px = Math.random() * W, py = H * (0.15 + Math.random() * 0.7), c = tint[i % tint.length], L = 8 + Math.random() * 16;
    const rg = x.createRadialGradient(px, py, 0, px, py, 5);
    rg.addColorStop(0, `rgba(255,255,255,1)`); rg.addColorStop(0.4, `rgba(${c[0]},${c[1]},${c[2]},0.8)`); rg.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
    x.fillStyle = rg; x.fillRect(px - 5, py - 5, 10, 10);
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const lg = x.createLinearGradient(px - dx * L, py - dy * L, px + dx * L, py + dy * L);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, `rgba(${c[0]},${c[1]},${c[2]},0.75)`); lg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = lg; x.fillRect(px - dx * L - dy * 0.6, py - dy * L - dx * 0.6, dx * 2 * L + dy * 1.2, dy * 2 * L + dx * 1.2);
    }
  }
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 自動測試用
window.__gal = { Lesson, save, oc, focusAt: (x, z) => focusAt(new THREE.Vector3(x, 0, z)), orbitsObj: () => orbits,
  stars, orbits, renderer, cam, WEBGPU, HIGH, N, MISSIONS, PRESETS,
  get mode() { return mode; }, runPreset: (i) => runPreset(PRESETS[i]), startMission, setMode,
  sim(sec) { for (let i = 0; i < sec * 30; i++) update(1 / 30); },
  async snap(sec = 0) {
    renderer.setAnimationLoop(null);
    await renderer.backend.device?.queue.onSubmittedWorkDone?.();
    if (sec) this.sim(sec); else update(1 / 30);
    const rt = OFF || new THREE.RenderTarget(Math.round(innerWidth), Math.round(innerHeight));
    if (!OFF) { renderer.setRenderTarget(rt); pipeline.render(); renderer.setRenderTarget(null); } else render();
    const w = rt.width, h = rt.height, px = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, w, h);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const xx = c.getContext('2d'); xx.putImageData(new ImageData(new Uint8ClampedArray(px.buffer, px.byteOffset, w * h * 4), w, h), 0, 0);
    if (!WEBGPU) { xx.save(); xx.scale(1, -1); xx.drawImage(c, 0, -h); xx.restore(); }
    if (!params.has('paused')) renderer.setAnimationLoop(frame);
    return c.toDataURL('image/jpeg', 0.85);
  },
  // 任務測試：用某個速度發射，跑到結束
  tryLaunch(vx, vz, maxSec = 80) {
    orbits.reset(); const v = new THREE.Vector3(vx, 0, vz); orbits.aim(v.clone().multiplyScalar(-1 / 0.32)); orbits.launch(); tries++;
    let res = null; for (let i = 0; i < maxSec * 30 && !res; i++) res = orbits.update(1 / 30 * 3);
    return { res, info: orbits.info() };
  },
};
window.__ready = true;
