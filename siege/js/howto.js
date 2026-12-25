// 萬軍守城 — 圖解（給還不認字的孩子看怎麼玩；一排會動的小圖，引擎在 how.js）
// 每一格都是用遊戲自己的畫法（draw.js、defdraw.js、clashdraw.js…）畫一小塊戰場：先把鏡頭 R、遊戲狀態 G、路寬 ROAD 換成圖解用的，
// 畫完再換回來，所以 3D 模型烤好了就用 3D 的、還沒好就用平面的，跟真的畫面一樣。
'use strict';

// 畫的時候會動到的鏡頭欄位（畫完要還原）
const HOW_KEYS = ['g', 'W', 'H', 'dpr', 'q', 'u', 'camX', 'cc', 'ss', 'ch', 'F', 'cy', 'hy', 'k0', 'cx', 'zTop', 'noTex', 'bg', 'bgKey', 'bgPad', 'sun', 'vig', 'clS'];
// 小畫布的鏡頭：hw = 砲台那一排往左右各看得到幾公尺（越小東西越大）
const HOW_CAM = { th: 40, h: 10, d: 7.5, hw: 3.2, y0: 0.77, u: 0.5 };
const HOW_CLASH = { th: 32, h: 10, d: 8, hw: 3.9, y0: 0.8, u: 0.75 };   // 大軍對決：看得到整條戰線
const HOW_FAR = { hw: 3.6, h: 8, d: 8, th: 26, y0: 0.88 };   // 頭目和基地很高，看遠一點
function howCam(W, c) {
  const th = c.th * Math.PI / 180;
  R.W = R.H = W; R.dpr = W / 100; R.q = 1; R.u = c.u; R.camX = 0; R.noTex = true;
  R.cc = Math.cos(th); R.ss = Math.sin(th); R.ch = c.h; Z0 = c.d;
  const dep = c.d * R.cc + c.h * R.ss, ver = -c.h * R.cc + c.d * R.ss;
  R.F = 0.5 * W * dep / c.hw;
  R.cy = c.y0 * W + ver * R.F / dep; R.hy = R.cy - R.F * Math.tan(th); R.k0 = R.F / dep; R.cx = W / 2;
  R.zTop = zAtY(0);
}
// 畫一格：S = 要蓋過去的遊戲狀態（px 砲台位置、units 小兵、objs 東西…；clash: 1 是大軍對決），
// top(pt) 在上面加手勢（pt(x, z, h) → 100×100 座標）
let HOW_CG = null, HOW_VIG = null;
function howScene(g, H, S, top) {
  const keep = {}, keepG = G, keepZ = Z0, keepRoad = ROAD, rnd = Math.random, W = g.canvas.width, t = H.still ? 1.4 : H.t;
  const wx = [SCN.wx, SCN.wxTheme, SCN.lastT];
  for (const k of HOW_KEYS) keep[k] = R[k];
  g.save();
  if (H.still) Math.random = () => 0.5;      // 靜止圖每次都一樣
  try {
    if (S.clash) { if (!HOW_CG) HOW_CG = newClash(1, {}); G = Object.assign({}, HOW_CG, { t, camX: 0, fireAcc: 1, blobs: [], gates: [], ug: [] }, S); }
    else G = Object.assign({ mode: 'defense', st: 'play', t, px: 0, units: [], objs: [], parts: [], floats: [], fx: [], decals: [], fireAcc: 1, pow: 1, L: { theme: THEMES[0] }, castle: 1, castleMax: 1, base: { hp: 1, max: 1, hit: 0, rage: false } }, S);
    setRoad(S.clash ? CL_ROAD : 4.2);
    howCam(W, Object.assign({}, S.clash ? HOW_CLASH : HOW_CAM, S.cam)); R.g = g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (S.clash) {
      // 直接用遊戲的 renderClash；遠景、暗角、天氣先換成空的
      const th = G.L.theme; HOW_VIG = HOW_VIG || mkCanvas(1, 1);
      R.bg = R.vig = HOW_VIG; R.bgKey = th.id + R.W + 'x' + R.H; R.clS = null;
      SCN.wx = []; SCN.wxTheme = th.id + R.W;
      renderClash(G, t);
    } else howRender(g, G, t);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.setLineDash([]);
    g.setTransform(W / 100, 0, 0, W / 100, 0, 0);
    if (top) top((x, z, h) => { const q = P(x, z, h || 0), k = 100 / W; return [q.x * k, q.y * k, q.s * k]; });
  } finally { g.restore(); G = keepG; Z0 = keepZ; setRoad(keepRoad); Object.assign(R, keep); Math.random = rnd; [SCN.wx, SCN.wxTheme, SCN.lastT] = wx; }
}
// 簡化版的 renderDef()：只畫地面、機關、東西、小兵、砲台（不畫雲、天氣、路邊擺設，小小一格看不到又花時間）
function howRender(g, G, t) {
  const th = G.L.theme, items = [];
  drawGround(g, th, 0);
  for (const o of G.objs) if (o.t === 'lob') drawLobWarn(g, o, t); else if (o.t === 'dgap') drawGap(g, o, t); else if (o.t === 'boss') drawBossWarn(g, o, t);
  if (th.wet) for (const o of G.objs) drawSeaGround(g, o, t);
  const a = P(-ROAD, 0.2, 0), b = P(ROAD, 0.2, 0);
  g.strokeStyle = 'rgba(80,170,255,.75)'; g.lineWidth = Math.max(2, 0.12 * a.s);
  g.setLineDash([7 * R.dpr, 5 * R.dpr]); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.setLineDash([]);
  for (const e of G.fx) if (e.k === 'ring') drawRing(g, e);
  for (const o of G.objs) { items.push({ z: o.z, o }); if (th.wet) seaItems(items, o); }
  for (const e of G.fx) if (e.k !== 'ring') items.push({ z: e.z - 0.05, e });
  for (const u of G.units) items.push({ z: u.z, u });
  if (G.baseZ) items.push({ z: G.baseZ, base: 1 });
  items.push({ z: DEF_Z_CANNON, cannon: 1 });
  items.sort((p, q) => q.z - p.z);
  for (const it of items) {
    const o = it.o;
    if (it.u) drawUnit(g, it.u);
    else if (it.e) drawFxItem(g, it.e);
    else if (it.cannon) drawCannon(g, G, t);
    else if (it.sea) drawSeaItem(g, it, t);
    else if (it.base) howBase(g, it.z);
    else if (o.t === 'gate') drawGate(g, o, t);
    else if (o.t === 'en') drawEnemy(g, o);
    else if (o.t === 'lob') drawLob(g, o);
    else if (o.t === 'dwall') drawDefWall(g, o);
    else if (o.t === 'boss') { drawBoss(g, o, t); drawBossWeak(g, o, t); }
  }
  drawFloats(g, G);
}
// 敵方基地（真的那座在 46 公尺外，圖解裡搬近一點、縮小）
function howBase(g, z) {
  const b = G.base, spr = (b.hit > 0 ? ART.def.baseFlash : ART.def.base)[b.rage ? 1 : 0], p = P(0, z, 0);
  const w = 5.6 * p.s, h = w * spr.height / spr.width;
  g.drawImage(spr, p.x - w / 2, p.y - h * (1 - (spr.foot || 0)), w, h);
}

// ---- 演員 ----
const howP = H => H.still ? 0.62 : H.p;
// 一隊小兵（n 個排成幾列），big = 放大幾倍
function howSquad(x, z, n, t, o) {
  const out = [], cols = n > 2 ? 3 : n;
  for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), m = Math.min(cols, n - r * cols); out.push(Object.assign({ x: x + (i % cols - (m - 1) / 2) * 0.66, z: z - r * 0.8, ph: t * 12 + i * 1.7, v: i % 3, pop: 1.9, gates: 0 }, o)); }
  return out;
}
function howGate(x, z, k, v, o) { return Object.assign({ t: 'gate', id: 1, x, w: 1.35, z, k, v, fade: 0, bump: 0, pair: { used: false } }, o); }
function howEn(k, x, z, o) {
  const K = ENEMIES[k], big = o && o.big || 1.5;
  return Object.assign({ t: 'en', id: 1, k, art: K.art || k, x, z, hp: 1, max: 1, r: K.r * big, h: K.h * big, ph: z * 2, hit: 0, fly: K.fly }, o);
}
// 爆炸（q 0→1）
function howBoomFx(x, z, q, k) {
  if (q <= 0 || q >= 1) return [];
  const e = (o, a, b) => { const u = (q - a) / (b - a); return u > 0 && u < 1 ? Object.assign({ x, z, h: 0.6, t: u, life: 1 }, o) : null; };
  return [
    e({ k: 'ring', size: 3 * k, col: '255,220,150' }, 0, 0.6), e({ k: 'flash', size: 3.4 * k }, 0, 0.35),
    ...[[-0.6, 0.2], [0.6, 0.5], [0, 1.1], [-0.2, 0.3]].map(([dx, h], i) => e({ k: 'puff', spr: 'fire', x: x + dx * k, h: h * k, size: 1.7 * k, grow: 1.6, a: 1, add: 1 }, i * 0.05, 0.7)),
    ...[[-0.7, 0.9], [0.7, 1.2]].map(([dx, h]) => e({ k: 'puff', spr: 'smoke', x: x + dx * k, h: h * k, size: 1.7 * k, grow: 1.8, a: 0.6 }, 0.25, 1)),
  ].filter(Boolean);
}
function howDie(o, q) { return q > 0 && q < 1 ? [{ k: 'die', e: o.art, x: o.x, z: o.z, h: o.h, ph: 0, t: q, life: 1 }] : []; }
// 手指按著地上（砲台下面）左右拖
function howFinger(H, pt, x0, x1, a, b) {
  const p0 = pt(x0, -1.3), p1 = pt(x1, -1.3);
  H.drag([[p0[0], Math.min(86, p0[1])], [p1[0], Math.min(86, p1[1])]], { a, b, size: 0.8 });
}
const HOW_L = -1.5, HOW_RT = 1.5;

// ---- 1. 拖砲台，讓小兵穿過 ×2 ----
const HOW_GZ = 2.6;      // 門擺近一點，過了門的小兵才看得清楚
const howFly = p => p < 0.62 ? 0.2 + p / 0.62 * 6.4 : 6.6 + (p - 0.62) * 1.2;      // 小兵往前跑，最後慢下來給人看清楚
const howPass = z => z > HOW_GZ ? { bump: clamp(1 - (z - HOW_GZ), 0, 1), fade: clamp((z - HOW_GZ) / 2, 0, 0.55) } : { bump: 0 };   // 過了門，門變淡一點，才看得到後面的小兵
function howDragCannon(g, H) {
  const p = howP(H), px = lerp(1.6, HOW_L, H.k(0.12, 0.5));
  howScene(g, H, { px, fireAcc: p > 0.6 ? (p - 0.6) * 2 : 1, objs: [howGate(HOW_L, HOW_GZ, 'mul', 2)], units: p > 0.6 ? howSquad(HOW_L, H.still ? 1.4 : 0.2 + (p - 0.6) * 5.5, 3, H.t) : [] }, pt => howFinger(H, pt, 1.6, HOW_L, 0.12, 0.5));
}
function howDouble(g, H) {
  const p = howP(H), z = howFly(p), on = z > HOW_GZ;
  howScene(g, H, { px: HOW_L, objs: [howGate(HOW_L, HOW_GZ, 'mul', 2, howPass(z))], units: howSquad(HOW_L, z, on ? 6 : 3, H.t) }, () => H.ok(86, 15, (p - 0.6) * 5));
}
// ---- 2. ✕ 門 ----
function howKill(ok) {
  return (g, H) => {
    const p = howP(H), px = ok ? HOW_L : HOW_RT, z = howFly(p), on = z > HOW_GZ;
    howScene(g, H, {
      px, objs: [howGate(HOW_L, HOW_GZ, 'add', 3, ok ? howPass(z) : null), howGate(HOW_RT, HOW_GZ, 'kill', 0, { id: 2 })], units: on && !ok ? [] : howSquad(px, z, on ? 6 : 3, H.t),
      fx: on && !ok ? howBoomFx(px, HOW_GZ, H.still ? 0.3 : (z - HOW_GZ) / 4.4, 0.7) : [],
    }, () => (ok ? H.ok : H.no)(86, 15, (p - 0.6) * 5));
  };
}
// ---- 3. 怪物從兩邊來，移過去擋 ----
function howBlock(side) {
  return (g, H) => {
    const p = howP(H), px = lerp(-side * 1.4, side * 1.5, H.k(0.1, 0.42)), meet = 0.66;
    const mz = 8.5 - Math.min(p, meet) * 7, uz = 0 + clamp((Math.min(p, meet) - 0.4) / (meet - 0.4), 0, 1) * 3.3, q = (p - meet) / 0.2;
    const es = [howEn('grunt', side * 1.5 - 0.5, mz), howEn('grunt', side * 1.5 + 0.55, mz + 0.8, { id: 2 })];
    const dead = !H.still && p > meet;
    howScene(g, H, { px, objs: dead ? [] : es, fireAcc: p > 0.4 && p < 0.55 ? (p - 0.4) * 2 : 1, units: p > 0.4 && !dead ? howSquad(side * 1.5, uz, 3, H.t) : [], fx: dead ? [...es.flatMap(e => howDie(e, q)), ...howBoomFx(side * 1.5, 3.6, q * 0.7, 0.6)] : [] },
      pt => { howFinger(H, pt, -side * 1.4, side * 1.5, 0.1, 0.42); H.ok(86, 15, (p - 0.72) * 5); });
  };
}
function howLeak(g, H) {
  const p = howP(H), T = 0.6, z = Math.max(0, 6 - p / T * 6), hit = p > T;
  howScene(g, H, { px: -1.6, objs: hit && !H.still ? [] : [howEn('grunt', 1.2, z), howEn('grunt', 2.2, z + 0.6, { id: 2 })], fx: hit ? howBoomFx(1.6, 0.4, H.still ? 0.3 : (p - T) / 0.4, 0.7) : [] }, () => {
    // 城的血條被扣掉一截（跟玩的時候左下角一樣）
    const k = hit ? 0.55 : 0.85;
    g.fillStyle = 'rgba(10,14,24,.75)'; rr(g, 6, 84, 56, 13, 5); g.fill();
    g.fillStyle = hit ? '#ffb03a' : '#33d17a'; rr(g, 20, 87.5, 39 * k, 6, 3); g.fill();
    H.emoji('🏰', 13, 91, 9);
    if (hit) { const u = H.still ? 0.4 : (p - T) / 0.4; g.globalAlpha = clamp(2 - u * 2, 0, 1); g.font = '900 15px "Noto Sans TC",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText('−1', 72, 88 - u * 8); g.fillStyle = '#ff6b6b'; g.fillText('−1', 72, 88 - u * 8); g.globalAlpha = 1; }
    H.no(86, 15, (p - 0.66) * 5);
  });
}
// ---- 4. 強化卡 ----
function howCards(g, H) {
  const at = 0.45, on = H.still || H.p > at, list = ['rate', 'squad', 'giant'];
  howScene(g, H, { px: 0, objs: [howEn('grunt', -1.6, 7.5), howEn('grunt', 1.8, 8, { id: 2 })], units: howSquad(0, 5, 3, 0) }, () => {
    g.fillStyle = 'rgba(6,12,26,.55)'; g.fillRect(0, 0, 100, 100);
    list.forEach((k, i) => {
      const x = 5 + i * 31, y = 20 - (on && i === 1 ? 5 : 0);
      g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, x, y + 3, 28, 44, 6); g.fill();
      g.fillStyle = lin(g, 0, y, 0, y + 44, on && i === 1 ? ['#4f95ff', '#2a5fc0'] : ['#2a4f9a', '#18306a']); rr(g, x, y, 28, 44, 6); g.fill();
      g.strokeStyle = on && i === 1 ? '#ffd34d' : '#7fb6ff'; g.lineWidth = on && i === 1 ? 2.6 : 1.4; g.stroke();
      H.emoji(DCARDS[k].ico, x + 14, y + 22, 18);
    });
    H.tap(52, 60, { at, size: 0.85 });
  });
}
function howBigger(g, H) {
  const p = howP(H), us = [];
  for (let k = 0; k < 3; k++) { const z = 0.2 + ((p * 1.2 + k / 3) % 1) * 9.5; us.push(...howSquad(0, z, 4, H.t).map((u, i) => (i === 3 ? Object.assign(u, { x: 0 }) : u))); }
  howScene(g, H, { px: 0, fireAcc: (p * 4.5) % 1, units: us }, () => H.ok(86, 15, (p - 0.4) * 4));
}
// ---- 5. 大兵 ----
function howRoundBtn(g, H, txt, k, press) {      // 右下角那顆能量按鈕（跟 #giantBtn 一樣）
  const x = 74, y = 66, r = 18;
  g.save(); g.translate(x, y); if (press) g.scale(0.92, 0.92);
  g.fillStyle = 'rgba(255,255,255,.25)'; ell(g, 0, 0, r, r); g.fill();
  g.fillStyle = '#ffd34d'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); g.fill();
  g.fillStyle = k >= 1 ? lin(g, 0, -14, 0, 14, ['#ffd76a', '#e09a10']) : 'rgba(20,30,60,.92)'; ell(g, 0, 0, 14.6, 14.6); g.fill();
  g.fillStyle = k >= 1 ? '#4a2a00' : '#fff'; g.font = '900 10px "Noto Sans TC",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 0.5);
  g.restore();
}
function howGiantTap(g, H) {
  const at = 0.62;
  howScene(g, H, { px: -0.8, units: howSquad(-0.8, 0.5 + howP(H) * 7, 3, H.t) }, () => { howRoundBtn(g, H, '大兵', H.still ? 1 : Math.min(1, H.p / 0.42), !H.still && H.p > at && H.p < at + 0.12); H.tap(80, 77, { at, size: 0.8 }); });
}
function howGiantGo(g, H) {
  const p = howP(H), T = 0.62, hit = p > T, z = 0.3 + Math.min(p, T) / T * 5.6;
  howScene(g, H, { px: -0.8, cam: HOW_FAR, baseZ: 8.2, base: { hp: 1, max: 1, hit: hit && Math.floor(H.t * 12) % 2 ? 1 : 0, rage: false }, units: [{ giant: 1, x: 0, z, ph: H.t * 8, v: 0, hp: 24, pop: 0, gates: 0 }], fx: hit ? howBoomFx(0, 7, H.still ? 0.3 : (p - T) / 0.38, 1.2) : [] }, () => H.ok(86, 15, (p - 0.7) * 5));
}
// ---- 6. 紅圈、斷橋、強化門 ----
function howShell(g, H) {
  const p = howP(H), T = 0.6, land = !H.still && p > T, q = H.still ? 0.75 : Math.min(1, p / T), px = lerp(1.4, -1.5, H.k(0.1, 0.4)), us = [];
  for (let k = 0; k < 2; k++) us.push(...howSquad(lerp(1.4, -1.5, p > 0.4 ? 1 : 0), p > 0.4 ? 0.2 + (p - 0.4) * 10 - k * 2.6 : -9, 3, H.t));
  howScene(g, H, { px, units: us.filter(u => u.z > -0.3), objs: land ? [] : [{ t: 'lob', id: 1, kind: 'missile', x: 1.4, z: lerp(12, 3.4, q), h: (1 - q) * 5 + 6 * q * (1 - q), tx: 1.4, tz: 3.4, T: 1, age: q, rad: 1.4 }], fx: land ? howBoomFx(1.4, 3.4, (p - T) / 0.38, 1) : [] },
    pt => { howFinger(H, pt, 1.4, -1.5, 0.1, 0.4); H.ok(86, 15, (p - 0.7) * 5); });
}
function howGap(g, H) {
  const p = howP(H), px = lerp(-1.4, 1.5, H.k(0.1, 0.4)), z = 0.2 + (p - 0.4) * 11;
  howScene(g, H, { px, L: { theme: THEMES[5] }, objs: [{ t: 'dgap', id: 1, sky: 1, z: 3, len: 2.6, bridges: [{ x: 1.5, w: 1.3 }] }], units: p > 0.4 ? howSquad(1.5, z, 4, H.t) : [] }, pt => { howFinger(H, pt, -1.4, 1.5, 0.1, 0.4); H.ok(86, 15, (p - 0.75) * 5); });
}
function howPow(g, H) {
  const p = howP(H), z = howFly(p), on = z > HOW_GZ;
  howScene(g, H, { px: 0, objs: [howGate(0, HOW_GZ, 'pow', 2, Object.assign({ w: 1.6 }, howPass(z)))], units: howSquad(0, z, 3, H.t, on ? { pw: 1 } : null) }, () => H.ok(86, 15, (p - 0.6) * 5));
}
// ---- 7. 頭目的弱點 ----
function howWeak(ok) {
  return (g, H) => {
    const p = howP(H), px = ok ? lerp(1.4, -1.7, H.k(0.08, 0.36)) : 1.7, v = ok ? 'bow' : 'ham';
    const k = ok ? clamp((p - 0.36) / 0.3, 0, 1) : clamp(p / 0.6, 0, 1), z = 0.2 + k * 6, on = z > 1.8, hit = k >= 1;
    const boss = { t: 'boss', id: 1, k: 'golem', x: 0, z: 8, r: 1.8, h: BOSSES.golem.h * 0.62, hp: 1, max: 1, phase: 1, hit: ok && hit && Math.floor(H.t * 12) % 2 ? 1 : 0, ph: H.t * 3, intro: 0, dead: 0, atk: 0, weak: 'bow', swapT: 9, stun: ok && hit ? 1 : 0 };
    howScene(g, H, { px, cam: HOW_FAR, objs: [howGate(-1.7, 1.8, 'cls', 'bow', { w: 1.4 }), howGate(1.7, 1.8, 'cls', 'ham', { w: 1.4, id: 2 }), boss], units: (ok ? p > 0.36 : true) && !hit ? howSquad(lerp(px, 0, clamp((z - 2.6) / 4, 0, 1)), z, 4, H.t, on ? { c: v } : null) : [], fx: ok && hit ? howBoomFx(0, 6.8, H.still ? 0.3 : (p - 0.66) / 0.34, 1.2) : hit ? [{ k: 'puff', spr: 'dust', x: 0, z: 7, h: 0.6, size: 1.6, grow: 1.6, a: 0.8, t: clamp((p - 0.6) / 0.3, 0, 1), life: 1 }] : [] },
      pt => { if (ok) howFinger(H, pt, 1.4, -1.7, 0.08, 0.36); (ok ? H.ok : H.no)(86, 15, (p - 0.7) * 5); });
  };
}
// ---- 8. 無盡：打爆一座換下一座 ----
function howBaseDown(g, H) {
  const p = howP(H), T = 0.45, boom = p > T;
  howScene(g, H, { px: 0, cam: HOW_FAR, baseZ: boom && !H.still && p > T + 0.12 ? 0 : 8.2, base: { hp: 1, max: 1, hit: !boom && Math.floor(H.t * 10) % 2 ? 1 : 0, rage: true }, units: boom ? [] : howSquad(0, 0.5 + p * 12, 6, H.t), fx: boom ? [-1.4, 0, 1.4].flatMap(x => howBoomFx(x, 7.6, H.still ? 0.3 : (p - T) / 0.5, 1.2)) : [] });
}
function howBaseNext(g, H) {
  const p = howP(H);
  howScene(g, H, { px: 0, cam: HOW_FAR, L: { theme: THEMES[1] }, baseZ: 8.2, objs: [howEn('grunt', -1.3, 6.4 - p * 2), howEn('brute', 1.2, 6.8 - p * 2, { id: 2, big: 1 })], units: howSquad(0, 0.2 + (p * 1.4 % 1) * 4, 3, H.t) });
}
// ---- 9. 海底：大氣泡、漩渦、墨汁、觸手 ----
const HOW_SEA = () => ({ theme: THEMES[6] });
const HOW_SEACAM = { hw: 3.5, th: 44, h: 12, d: 8, y0: 0.86 };   // 海溝、漩渦在前面一點，鏡頭拉高拉遠
// 對準大氣泡 → 小兵進去 → 飛過海溝；另一邊沒有氣泡，會掉下去
function howBubble(ok) {
  return (g, H) => {
    const p = howP(H), X = 1.6, z = 3.6, px = ok ? lerp(-X, X, H.k(0.06, 0.28)) : -X, dock = (x, o) => Object.assign({ x, on: false, fly: false, grow: 1, q: 0 }, o);
    const T0 = 0.52, q = clamp((p - T0) / 0.3, 0, 1), fly = ok && q > 0 && q < 1, done = ok && q >= 1;
    const tr = { t: 'dtrench', id: 3, x: 0, z, len: 2.4, ph: 0, docks: [dock(-X), dock(X, { on: !fly && !done, fly, q })] };
    const cz = z - 1.1 + q * 4.8, w = clamp((p - 0.28) / 0.2, 0, 1), uz = 0.2 + w * (cz - 0.2 + (ok ? 0 : 1.5));
    const us = ok ? p > 0.28 ? howSquad(X, (w < 1 ? uz : cz + (done ? (p - T0 - 0.3) * 8 : 0)) + 0.35, 4, H.t, { fh: fly ? 0.7 + 0.8 * Math.sin(q * Math.PI) : w >= 1 && !done ? 0.35 : 0, pop: 1.1 }) : [] : p < 0.62 ? howSquad(-X, 0.2 + p / 0.62 * 4, 3, H.t) : [];
    howScene(g, H, { px, cam: HOW_SEACAM, L: HOW_SEA(), objs: [tr], units: us, fx: !ok && p >= 0.62 ? howBoomFx(-X, z + 1, H.still ? 0.3 : (p - 0.62) / 0.38, 0.45).filter(e => e.k === 'ring') : [] }, pt => { if (ok) howFinger(H, pt, -X, X, 0.06, 0.28); (ok ? H.ok : H.no)(86, 15, (p - (ok ? 0.78 : 0.62)) * 5); });
  };
}
function howWhirl(g, H) {
  const p = howP(H), X = 1.3, z = 3.6, us = [];
  for (let k = 0; k < 4; k++) { const q = (p * 1.6 + k / 4) % 1; if (q < 0.5) us.push(...howSquad(X, q / 0.5 * 2.4, 1, H.t)); else { const u = (q - 0.5) * 2, a = u * 7 - 1.57, r = 1.4 * (1 - u); us.push(...howSquad(X + Math.cos(a) * r, z + Math.sin(a) * r, 1, H.t, { pop: lerp(1.9, -1.75, u) })); } }
  howScene(g, H, { px: X, cam: HOW_SEACAM, L: HOW_SEA(), objs: [{ t: 'dwhirl', id: 1, x: X, z, r: 1.7, warn: 0, life: 2 }], units: us, fireAcc: (p * 6) % 1 }, () => H.no(86, 15, (p - 0.35) * 5));
}
function howInk(g, H) {
  const p = howP(H), X = 1.3, z = 3.6, T = 0.32, land = p > T, q = Math.min(1, p / T);
  const uz = k => { const v = p * 13 - k * 2.2; return v < 2.4 ? v : 2.4 + (v - 2.4) * 0.22; }, us = [];
  for (let k = 0; k < 4; k++) if (uz(k) > -0.4) us.push(...howSquad(X, uz(k), 2, land && uz(k) > 2.4 ? H.t * 0.3 : H.t, { pop: 1.1 }));
  howScene(g, H, { px: X, cam: HOW_SEACAM, L: HOW_SEA(), objs: land || H.still ? [{ t: 'pool', ink: 1, id: 1, x: X, z, r: 2.1, life: 5 }] : [{ t: 'lob', id: 1, kind: 'ink', x: X, z: lerp(12, z, q), h: (1 - q) * 5 + 6 * q * (1 - q), tx: X, tz: z, T: 1, age: q, rad: 2.1 }], units: us }, () => H.no(86, 15, (p - 0.5) * 5));
}
// 觸手要壓下來：從紅色那半邊換到有箭頭的那半邊
function howTent(g, H) {
  const p = howP(H), px = lerp(1.7, -1.7, H.k(0.12, 0.42)), T = 0.6, us = [];
  const tent = { side: 1, x: 2.1, t: H.still ? 0.4 : Math.max(0, (T - p) / T * 1.6), T: 1.6, down: 1.7 - Math.max(0, p - T) * 2.4, z0: 2, z1: 8.5 };
  for (let k = 0; k < 2; k++) { const z = (p - 0.42) * 14 - k * 2.4; if (z > 0) us.push(...howSquad(-1.7, z, 3, H.t)); }
  const boss = { t: 'boss', id: 1, k: 'kraken', x: 0, z: 9.6, r: 1.8, h: BOSSES.kraken.h * 0.7, hp: 1, max: 1, phase: 1, hit: 0, ph: H.t * 3, intro: 0, dead: 0, atk: p < T ? 0.24 : 0, weak: 'bow', swapT: 9, stun: 0, tent };
  howScene(g, H, { px, cam: HOW_FAR, L: HOW_SEA(), objs: [boss], units: us }, pt => { howFinger(H, pt, 1.7, -1.7, 0.12, 0.42); H.ok(86, 15, (p - 0.68) * 5); });
}
// ---- 10. 大軍對決 ----
// 戰線位置 f：每一路都一樣；兩邊的人數決定藍色有多厚
function howFront(f, b) { return { f: new Array(CL_NC).fill(f), b: new Array(CL_NC).fill(b), r: new Array(CL_NC).fill(40) }; }
function howTile(k, v, x, z, o) { return Object.assign({ t: 'gate', id: 1, k, v, x, w: CL_CORW + 0.2, z, fade: 0, bump: 0, look: k === 'add' ? 'wpn' : undefined }, o); }
const HOW_MID = (v, o) => Object.assign({ t: 'gate', id: 9, k: 'add', v, x: 0, w: 1.3, z: 3.2, fade: 0, bump: 0, look: 'spec' }, o);
const howBlob = (x, z, n, t, o) => Object.assign({ x, z, n, lane: 0, col: 3, ph: t * 12, pop: 1.4 }, o);
function howLineUp(g, H) {
  const p = howP(H), f = lerp(7, 11.5, H.k(0.15, 0.85)), bl = [];
  for (let k = 0; k < 2; k++) { const z = -0.4 + ((p * 1.6 + k / 2) % 1) * (f + 0.3); bl.push(howBlob(0, z, z > 3.2 ? 12 : 3, H.t)); }
  howScene(g, H, Object.assign({ clash: 1, px: 0, fireAcc: (p * 4.8) % 1, mid: HOW_MID(9), blobs: bl }, howFront(f, 60)), pt => { const a = pt(-2.6, f - 2.6), b = pt(-2.6, f + 1.4); H.arrow(a[0], a[1], b[0], b[1], { color: '#ffe066', width: 5, head: 10 }); H.ok(86, 15, (p - 0.5) * 4); });
}
function howLineDown(g, H) {
  const p = howP(H), f = lerp(7.5, 0.9, H.k(0.15, 0.75));
  howScene(g, H, Object.assign({ clash: 1, px: 0, mid: HOW_MID(9), flash: !H.still && p > 0.75 ? 0.6 * (Math.floor(H.t * 8) % 2) : 0 }, howFront(f, 4)), pt => { const a = pt(-2.4, f + 5), b = pt(-2.4, f + 1); H.arrow(a[0], a[1], b[0], b[1], { color: '#fff', width: 5, head: 10 }); H.no(86, 15, (p - 0.6) * 4); });
}
function howCorridor(go) {
  return (g, H) => {
    const p = howP(H), f = 11, S = -CL_COR, tiles = [howTile('add', 5, S, 4), howTile('add', 7, S, 6.2), howTile('add', 9, S, 8.4)];
    const px = go ? S : lerp(0, S, H.k(0.12, 0.55)), bl = [];
    let ff = f;
    if (go) {
      const z = 1 + Math.min(1, p / 0.6) * (f - 1);
      const n = 3 + (z > 4 ? 5 : 0) + (z > 6.2 ? 7 : 0) + (z > 8.4 ? 9 : 0);
      if (z < f) bl.push(howBlob(S, z, n, H.t, { lane: -1, col: 0, pop: 1.4 }));
      ff = f + 2.2 * H.k(0.6, 0.95);
    }
    howScene(g, H, Object.assign({ clash: 1, cam: { hw: 3.7 }, camX: -2.3, px, fireAcc: 1, mid: HOW_MID(9, { z: -90 }), gates: tiles, blobs: bl }, howFront(ff, 40)), pt => { if (!go) howFinger(H, pt, 0, S, 0.12, 0.55); else H.ok(86, 15, (p - 0.65) * 5); });
  };
}
function howUnit(u) {
  return (g, H) => {
    const p = howP(H), T = 0.55, k = Math.min(1, p / T), f0 = 8, z = -0.2 + k * (f0 - (u === 'arch' ? 1.6 : 0.3)), on = z > 3.4, done = k >= 1, q = clamp((p - T) / 0.35, 0, 1);
    const fr = howFront(u === 'cav' ? f0 + 2.6 * (H.still ? 1 : ease01(q)) : f0, 40), ar = new Array(CL_NC).fill(0), sh = new Array(CL_NC).fill(0), fx = [];
    if (u === 'arch' && done) { ar[2] = ar[3] = ar[4] = 12; for (let i = 0; i < 9; i++) fx.push({ k: 'carrow', x0: (i - 4) * 0.45, z0: f0 - 1.2, h0: 0.8, x1: (i - 4) * 0.7, z1: f0 + 3.5, h1: 0.2, arc: 1.6, z: f0, t: H.still ? 0.4 : ((p - T) * 4 + i * 0.19) % 1, life: 1 }); }
    if (u === 'shield' && done) for (let c = 1; c < 6; c++) sh[c] = 5;
    if (u === 'cav' && done) fx.push(...howBoomFx(0, fr.f[3], H.still ? 0.3 : q * 0.9, 1.4));
    howScene(g, H, Object.assign({ clash: 1, cam: { hw: 3.2 }, px: 0, mid: HOW_MID(9, { k: 'unit', u, v: 9, z: -90 }), ug: [howTile('unit', 0, 0, 3.4, { u, w: 1, bump: on ? clamp(1 - (z - 3.4) / 2, 0, 1) : 0 })], blobs: done ? [] : [howBlob(0, z, on ? 12 : 3, H.t, on ? { u } : null)], ar, sh, fx }, fr), () => H.ok(86, 15, (p - 0.65) * 5));
  };
}
const ease01 = v => v * v * (3 - 2 * v);
function howChargeTap(g, H) {
  const at = 0.6;
  howScene(g, H, Object.assign({ clash: 1, px: 0, mid: HOW_MID(9) }, howFront(7, 40)), () => { howRoundBtn(g, H, '衝鋒', H.still ? 1 : Math.min(1, H.p / 0.42), !H.still && H.p > at && H.p < at + 0.12); H.tap(80, 77, { at, size: 0.8 }); });
}
function howChargeGo(g, H) {
  const p = howP(H), f = lerp(7, 12, H.k(0.1, 0.8));
  howScene(g, H, Object.assign({ clash: 1, px: 0, charge: 3, mid: HOW_MID(9) }, howFront(f, 130)), pt => { for (const x of [-2.4, 0, 2.4]) { const a = pt(x, f - 3), b = pt(x, f + 1); H.arrow(a[0], a[1], b[0], b[1], { color: '#ffe066', width: 4, head: 9 }); } H.ok(86, 15, (p - 0.55) * 4); });
}

// 哪一段說明放哪一排圖解（help 頁上 data-how 的位置）
const HOW_STRIPS = {
  gate: [[howDragCannon, howDouble], '圖解：手指左右拖曳砲台，讓小兵穿過乘二的門，人變兩倍'],
  kill: [[howKill(false), '|', howKill(true)], '圖解：小兵走進紅色叉叉門會消失，要走旁邊的門'],
  block: [[howBlock(-1), howBlock(1), '|', howLeak], '圖解：怪物從左邊來就移到左邊，從右邊來就移到右邊，用小兵擋住；沒擋到，城會扣血'],
  card: [[howCards, howBigger], '圖解：停下來的時候選一張強化卡，砲台就變強'],
  giant: [[howGiantTap, howGiantGo], '圖解：右下角的能量滿了，按大兵，金色的大兵會去打基地'],
  tricks: [[howShell, '|', howGap, '|', howPow], '圖解：紅圈要炸下來，快移開；雲海只能走木板橋；黃色的門讓小兵變金色、兩倍強'],
  boss: [[howWeak(true), '|', howWeak(false)], '圖解：頭目頭上的圖示是它的弱點，從一樣圖示的門射過去，打得最痛'],
  endless: [[howBaseDown, howBaseNext], '圖解：打爆一座基地，就換下一座'],
  sea: [[howBubble(true), '|', howWhirl, '|', howTent], '圖解：對準大氣泡，小兵坐著飛過海溝；漩渦會把小兵捲走；觸手要壓下來，換到有箭頭的那一邊'],
  // 第 25–27 關開場的牌子上也放一排（startStage）
  sea1: [[howBubble(true), '|', howBubble(false)], '圖解：對準大氣泡，小兵坐著飛過海溝；沒有氣泡的那邊會掉下去'],
  sea2: [[howWhirl, '|', howInk], '圖解：漩渦會把小兵捲走；墨汁黏黏的，小兵變很慢'],
  sea3: [[howTent], '圖解：觸手要壓下來，換到有箭頭的那一邊'],
  line: [[howLineUp, '|', howLineDown], '圖解：藍軍人多，戰線往前推；紅軍推到城牆就會扣血'],
  lane: [[howCorridor(false), howCorridor(true)], '圖解：把砲台拖到旁邊的走廊，小兵一路穿過很多門，變成一大隊去推戰線'],
  unit: [[howUnit('arch'), '|', howUnit('cav'), '|', howUnit('shield')], '圖解：弓箭門的小兵在後面一直射箭，馬的門變騎兵撞倒一片，盾牌門變盾兵頂住'],
  charge: [[howChargeTap, howChargeGo], '圖解：右下角的能量滿了，按衝鋒，全軍往前衝'],
};
// 第一次玩：畫面下面一隻手左右拖（格子的底是透明的，手在砲台下面，不會擋到門）
function howDragHint(g, H) {
  const x = H.still ? 50 : 50 - Math.sin(H.p * Math.PI * 2) * 25, y = 57;
  g.save(); g.fillStyle = 'rgba(10,20,44,.5)'; rr(g, 6, y - 11, 88, 22, 11); g.fill(); g.restore();
  H.arrow(34, y, 15, y, { color: '#ffe066', width: 5, head: 10 }); H.arrow(66, y, 85, y, { color: '#ffe066', width: 5, head: 10 });
  H.hand(x, y - 4, { press: 1, size: 1.15, a: -0.15 });
}
if (window.HowStrip) {
  for (const el of document.querySelectorAll('[data-how]')) { const h = HOW_STRIPS[el.dataset.how]; if (h) { const st = HowStrip.make(h[0], h[1]); st.dataset.how = el.dataset.how; el.replaceWith(st); } }
  const dh = document.querySelector('#dragHint'); if (dh) dh.appendChild(HowStrip.make([howDragHint], '用手指左右拖曳'));
}
