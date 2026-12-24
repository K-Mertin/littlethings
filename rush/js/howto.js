// 千軍突圍 — 圖解（給還不認字的孩子看怎麼玩；一排會動的小圖，引擎在 how.js）
// 每一格都是用遊戲自己的畫法（draw.js、drawhaz.js…）畫一條小跑道：先把鏡頭 R、遊戲狀態 G 換成圖解用的，畫完再換回來，
// 所以 3D 模型烤好了就用 3D 的、還沒好就用平面的，跟真的畫面一樣。
'use strict';

// 畫的時候會動到的鏡頭欄位（畫完要還原）
const HOW_KEYS = ['g', 'W', 'H', 'dpr', 'q', 'u', 'camX', 'cc', 'ss', 'ch', 'F', 'cy', 'hy', 'k0', 'cx', 'zTop', 'noTex'];
// 小畫布的鏡頭：hw = 部隊那一排往左右各看得到幾公尺（越小東西越大）
const HOW_CAM = { th: 30, h: 6.5, d: 7, hw: 2.95, y0: 0.74 };   // 低一點，門和怪物才會整個在格子裡；下面留給手
function howCam(W, c) {
  const th = c.th * Math.PI / 180;
  R.W = R.H = W; R.dpr = W / 100; R.q = 1; R.u = 0.5; R.camX = c.x || 0; R.noTex = true;
  R.cc = Math.cos(th); R.ss = Math.sin(th); R.ch = c.h; Z0 = c.d;
  const dep = c.d * R.cc + c.h * R.ss, ver = -c.h * R.cc + c.d * R.ss;
  R.F = 0.5 * W * dep / c.hw;
  R.cy = c.y0 * W + ver * R.F / dep; R.hy = R.cy - R.F * Math.tan(th); R.k0 = R.F / dep; R.cx = W / 2;
  R.zTop = zAtY(0);
}
// 畫一格：S = 要蓋過去的遊戲狀態（N 人數、num 要不要顯示人數牌、px 部隊位置、objs 東西…），top(pt) 在上面加手勢（pt(x, z, h) → 100×100 座標）
function howScene(g, H, S, top) {
  const keep = {}, keepG = G, keepZ = Z0, rnd = Math.random, W = g.canvas.width, t = H.still ? 1.4 : H.t;
  for (const k of HOW_KEYS) keep[k] = R[k];
  g.save();
  if (H.still) Math.random = () => 0.5;      // 靜止圖每次都一樣
  try {
    howCam(W, Object.assign({}, HOW_CAM, S.cam)); R.g = g;
    G = Object.assign({ st: 'play', t, dist: 0, scroll: true, px: 0, N: 5, wid: 'rifle', sold: null, objs: [], bullets: [], parts: [], floats: [], fx: [], decals: [], demo: S.N == null || !S.num, spec: null, buff: null, badgeBump: 0, badgeRed: 0, L: { theme: THEMES[0] } }, S);
    if (!G.sold) G.sold = howSquad(G.N, t, S.fire);
    g.setTransform(1, 0, 0, 1, 0, 0);
    howRender(g, G, t);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.setLineDash([]);
    g.setTransform(W / 100, 0, 0, W / 100, 0, 0);
    if (top) top((x, z, h) => { const q = P(x, z, h || 0), k = 100 / W; return [q.x * k, q.y * k, q.s * k]; });
  } finally { g.restore(); G = keepG; Z0 = keepZ; Object.assign(R, keep); Math.random = rnd; }
}
// 簡化版的 render()：只畫地面、機關、東西、部隊（不畫雲、天氣、路邊擺設，小小一格看不到又花時間）
function howRender(g, G, t) {
  const th = G.L.theme, items = [];
  drawGround(g, th, G.dist);
  drawHazGround(g, G, t);
  for (const e of G.fx) if (e.k === 'ring') drawRing(g, e);
  for (const o of G.objs) if (o.t !== 'spike') items.push({ z: o.t === 'lob' ? o.z - 0.3 : o.z, o });
  for (const e of G.fx) if (e.k !== 'ring') items.push({ z: e.z - 0.05, e });
  for (const o of G.objs) if (o.t === 'boss' && o.tent) items.push({ z: -0.05, tent: o });
  items.push({ z: 0.001, crowd: 1 });
  items.sort((a, b) => b.z - a.z);
  for (const it of items) {
    const o = it.o;
    if (it.crowd) drawCrowd(g, G, t);
    else if (it.tent) drawTentacles(g, it.tent, t);
    else if (it.e) drawFxItem(g, it.e);
    else if (o.t === 'gate') drawGate(g, o, t);
    else if (o.t === 'en') drawEnemy(g, o);
    else if (o.t === 'bar') drawBarrelObj(g, o, t);
    else if (o.t === 'boss') drawBoss(g, o, t);
    else if (o.t === 'wall') drawWall(g, o, t);
    else if (o.t === 'crate') drawCrate(g, o, t);
    else if (o.t === 'saw') drawSaw(g, o);
    else if (o.t === 'lob') drawLob(g, o);
    else if (o.t === 'geyser') drawGeyserPlume(g, o, t);
    else if (o.t === 'bubble') drawBubbleObj(g, o, t);
  }
  drawLobWarnTop(g, G, t);
  drawSkyTop(g, G, t);
  drawSeaTop(g, G, t);
  drawBullets(g, G);
  drawFloats(g, G);
}

// ---- 演員 ----
const HOW_BIG = 1.4;      // 圖解裡的士兵站開一點、畫大一點
function howSquad(n, t, fire) {
  const S = [];
  for (let i = 0; i < visCount(n); i++) S.push({ x: FORM[i].x * HOW_BIG, z: FORM[i].z * HOW_BIG, ph: t * 11 + i * 1.7, pop: 0.55, fl: fire && (Math.floor(t * 9) + i) % 3 === 0 ? 1 : 0 });
  return S;
}
function howGate(x, z, k, v, o) { return Object.assign({ t: 'gate', id: 1, x, w: 1.4, z, k, v, fade: 0, bump: 0, pair: { used: false } }, o); }
function howPair(z, a, b) { return [howGate(-1.5, z, a[0], a[1]), howGate(1.5, z, b[0], b[1], { id: 2 })]; }
function howEn(k, x, z, o) {
  const K = ENEMIES[k], big = o && o.big || 1.5;
  return Object.assign({ t: 'en', id: 1, k, art: K.art || k, x, z, hp: 1, max: 1, r: K.r * big, h: K.h * big, ph: G ? G.t * 6 : 0, hit: 0, fly: K.fly }, o);
}
// 一排排往前飛的子彈：xs = 從哪幾個 x 射，飛到 zEnd 就不見
function howShots(t, xs, zEnd, wid, slope) {
  const out = [], sp = 3.4, v = wid === 'laser' ? 20 : 15;
  xs.forEach((x, i) => { for (let z = 0.6 + (t * v + i * 1.3) % sp; z < zEnd; z += sp) { const sl = slope ? slope[i] : 0; out.push({ x: x + sl * z, z, vx: sl * BULLET_V, vz: BULLET_V, wid: wid || 'rifle' }); } });
  return out;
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
function howDie(o, q) { return q > 0 && q < 1 ? [{ k: 'die', e: o.art, x: o.x, z: o.z, h: o.h, ph: 0, t: q, life: 1 }, { k: 'coin', x: o.x, z: o.z, h: o.h * 0.6 + q * 1.2, t: q, life: 1 }] : []; }
// 手指按著地上（部隊下面）左右拖
function howFinger(H, pt, x0, x1, a, b) {
  const p0 = pt(x0, -0.35), p1 = pt(x1, -0.35);
  H.drag([[p0[0], p0[1]], [p1[0], p1[1]]], { a, b, size: 0.85 });
}
const HOW_L = -1.5, HOW_RT = 1.5;     // 左邊、右邊的位置（門的中間）
const howP = H => H.still ? 0.62 : H.p;

// ---- 1. 拖曳、穿過門 ----
function howDragTo(g, H) {
  const px = lerp(1.3, HOW_L, H.k(0.15, 0.62)), d = howP(H) * 3;
  howScene(g, H, { px, N: 5, num: 1, dist: d, objs: howPair(8.4 - d, ['add', 5], ['add', -3]) }, pt => howFinger(H, pt, 1.3, HOW_L, 0.15, 0.62));
}
function howThrough(px, v, good) {
  return (g, H) => {
    const p = howP(H), z = 5.4 - p * 11, on = z < 0, objs = howPair(z, ['add', 5], ['add', -3]);
    objs.forEach((o, i) => { o.fade = on && (i === 0) === good ? clamp(-z / 1.5, 0, 1) : 0; });
    howScene(g, H, { px, num: 1, N: on ? 5 + v : 5, dist: 3 + p * 11, objs, badgeBump: on && good ? clamp(1 + z / 2, 0, 1) : 0, badgeRed: on && !good ? 1 : 0 });
    (good ? H.ok : H.no)(86, 15, (p - 0.55) * 4);
  };
}
// ---- 2. 打門，數字變大 ----
function howGateUp(v0, v1, last) {
  return (g, H) => {
    const k = H.still ? 1 : clamp((H.p - 0.12) / 0.66, 0, 1), f = k * (v1 - v0), v = Math.round(v0 + f);
    howScene(g, H, { N: 5, fire: 1, dist: H.t * 1.2, objs: [howGate(0, 5.6, 'add', v, { w: 1.7, bump: H.still || k >= 1 ? 0 : 1 - (f % 1) })], bullets: howShots(H.t, [-0.5, 0, 0.5], 5.4) }, () => {
      if (last) H.ok(86, 15, (H.p - 0.8) * 5);
    });
  };
}
// ---- 3. 站到怪物正前方才打得到 ----
function howAim(hit) {
  return (g, H) => {
    const p = howP(H), mv = hit ? H.k(0.08, 0.36) : 0, px = lerp(1.3, HOW_L, mv), aim = hit && (H.still || p > 0.36);
    const e = howEn('grunt', HOW_L, 6.8 - (hit ? 0 : p * 5.2), { hit: aim && p < 0.66 && Math.floor(H.t * 12) % 2 ? 1 : 0 });
    const dead = hit && !H.still && p > 0.66, fx = dead ? howDie(e, (p - 0.66) / 0.18) : [];
    howScene(g, H, { px, N: 5, fire: 1, dist: H.t * 2, objs: dead ? [] : [e], fx, bullets: howShots(H.t, [px - 0.45, px, px + 0.45], aim && !dead ? 6 : 12) }, pt => {
      if (hit) howFinger(H, pt, 1.3, HOW_L, 0.08, 0.36);
      (hit ? H.ok : H.no)(86, 15, hit ? (p - 0.66) * 5 : (p - 0.4) * 4);
    });
  };
}
// ---- 4. 黃門換武器、綠門火力升級 ----
// wid：原本的槍；after：穿過門以後變成怎樣（兵種、護罩…）；en：前面有沒有怪物
function howTakeGate(k, v, wid, after, en) {
  return (g, H) => {
    const p = H.still ? (after ? 0.8 : 0.3) : H.p, z = 6.6 - p * 13, on = z < 0;
    const objs = z > -3 ? [howGate(0, z, k, v, { w: 1.7, fade: on ? clamp(-z / 1.5, 0, 1) : 0 })] : [], fx = [];
    if (en) [[-1.3, 0], [1.2, 0.08]].forEach(([x, d]) => { const o = howEn('runner', x, 9 - (p + d - 0.45) * 15); if (p < 0.45) return; if (o.z > 1.5) objs.push(o); else { o.z = 1.5; fx.push(...howDie(o, (p + d - 0.95) / 0.2)); } });
    howScene(g, H, Object.assign({ N: 5, fire: !en, wid, dist: p * 13, objs, fx, bullets: en ? [] : on && k === 'lv' ? howShots(H.t, [-0.8, -0.4, 0, 0.4, 0.8], 12, wid) : howShots(H.t, [-0.4, 0.4], z > 1 ? z : 12, wid) }, on ? after : null), () => { if (after) H.ok(86, 15, (p - 0.72) * 5); });
  };
}
function howNewGun(g, H) {
  const en = [[-1.5, 6.6], [0, 7.4], [1.5, 6.6]].map(([x, z], i) => howEn('grunt', x, z - howP(H), { big: 1.25, hit: Math.floor(H.t * 10 + i) % 2 }));
  howScene(g, H, { N: 5, fire: 1, wid: 'shotgun', dist: H.t * 2, objs: en, bullets: howShots(H.t, [-0.3, 0, 0.3, 0, 0], 6, 'shotgun', [-0.16, 0, 0.16, -0.08, 0.08]) });
}
// ---- 5. 油桶 ----
function howBarrel(boom) {
  return (g, H) => {
    const p = howP(H), pos = [[-1.5, 5.6], [1.5, 5.6], [0, 7.6]], q = boom ? (H.still ? 0.3 : (p - 0.05) / 0.75) : 0;
    const en = pos.map(([x, z]) => howEn('grunt', x, z, { big: 1.3 }));
    const gone = boom && q > 0;
    howScene(g, H, {
      N: 5, fire: !gone, dist: 0, scroll: false,
      objs: gone ? [] : [...en, { t: 'bar', id: 1, x: 0, z: 5, hit: !boom && Math.floor(H.t * 10) % 2 ? 1 : 0 }],
      fx: gone ? [...en.flatMap(e => howDie(e, q / 0.6)), ...howBoomFx(0, 5.3, q, 1.5)] : [],
      bullets: gone ? [] : howShots(H.t, [-0.3, 0.3], 4.6),
    }, () => { if (boom) H.ok(86, 15, (p - 0.55) * 4); });
  };
}
// ---- 6. 箱子和牆：打破拿獎勵 ----
function howCrateHit(g, H) {
  const p = howP(H), open = !H.still && p > 0.62, q = (p - 0.62) / 0.3;
  howScene(g, H, {
    num: open, N: open ? 13 : 5, fire: !open, objs: open ? [] : [{ t: 'crate', id: 1, x: 0, z: 4, hp: 1 - p, max: 1, rw: { k: 'add', v: 8 }, hit: Math.floor(H.t * 10) % 2 }],
    fx: open ? [...howBoomFx(0, 4, q, 0.8), ...(q < 1 ? [{ k: 'coin', x: 0, z: 4, h: 1 + q * 2, t: q, life: 1 }] : [])] : [], bullets: open ? [] : howShots(H.t, [-0.4, 0, 0.4], 3.7), badgeBump: open ? clamp(1 - q, 0, 1) : 0,
  }, () => H.ok(86, 15, (p - 0.66) * 5));
}
function howWallHit(g, H) {
  const p = howP(H), open = !H.still && p > 0.7, z = 7 - (open ? 0 : p);
  howScene(g, H, {
    num: open, N: open ? 17 : 5, fire: !open, objs: open ? [] : [{ t: 'wall', id: 1, x: 0, z, hp: Math.max(1, 60 * (1 - p / 0.72)), max: 60, rw: { k: 'add', v: 12 }, hit: Math.floor(H.t * 10) % 2 ? 1 : 0 }],
    fx: open ? [-1.8, 0, 1.8].flatMap(x => howBoomFx(x, 6.3, (p - 0.7) / 0.28, 0.9)) : [], bullets: open ? [] : howShots(H.t, [-0.5, 0, 0.5], z - 0.3), badgeBump: open ? clamp(1 - (p - 0.7) * 5, 0, 1) : 0,
  }, () => H.ok(86, 15, (p - 0.74) * 5));
}
// ---- 7. 陷阱：刀鋸、尖刺只能閃 ----
function howSaw(g, H) {
  const p = howP(H), z = 7.5 - p * 9, px = lerp(-1.2, 1.7, H.k(0.12, 0.42));
  howScene(g, H, { px, N: 5, dist: p * 9, objs: [{ t: 'saw', id: 1, cx: -1.4, amp: 0.7, x: -1.4 + 0.7 * Math.sin(H.t * 4), z, r: 0.8, spin: H.t * 14 }] }, pt => { howFinger(H, pt, -1.2, 1.7, 0.12, 0.42); H.ok(86, 15, (p - 0.75) * 5); });
}
function howSpikes(g, H) {
  const p = howP(H), z = 6.5 - p * 9.5, px = lerp(1.2, -1.7, H.k(0.12, 0.42));
  howScene(g, H, { px, N: 5, dist: p * 9.5, L: { theme: THEMES[2] }, objs: [{ t: 'spike', id: 1, x0: 0, x1: 3.6, x: 1.8, z, len: 2.6, per: 9, ph: 0, up: Math.floor(H.t / 0.6) % 2 === 0 || H.still, warn: true }] }, pt => { howFinger(H, pt, 1.2, -1.7, 0.12, 0.42); H.ok(86, 15, (p - 0.75) * 5); });
}
function howSpikeHurt(g, H) {
  const p = H.still ? 0.9 : H.p, z = 4.5 - p * 5.5, on = z < 0.2;
  howScene(g, H, { px: 1.4, num: 1, N: on ? 2 : 5, dist: p * 5.5, L: { theme: THEMES[2] }, badgeRed: on ? 1 : 0, objs: [{ t: 'spike', id: 1, x0: 0, x1: 3.6, x: 1.8, z, len: 2.6, per: 9, ph: 0, up: true, warn: true }] }, () => H.no(86, 15, (p - 0.75) * 5));
}
// ---- 8. 岩漿走石橋、斷橋走木板 ----
function howBridge(sky, ok) {
  return (g, H) => {
    const p = H.still ? 0.8 : H.p, z = 6.6 - p * 9, side = sky ? 1 : -1, bx = side * 1.6, px = ok ? lerp(-side * 1.2, bx, H.k(0.1, 0.4)) : -side * 1.2;
    const over = z < 0.4, fall = !ok && over;
    howScene(g, H, { px, num: 1, N: fall ? 2 : 5, dist: p * 9, badgeRed: fall ? 1 : 0, L: { theme: THEMES[sky ? 5 : 4] }, objs: [{ t: 'lava', id: 1, sky: sky ? 1 : 0, z, len: 3, bridges: [{ x: bx, w: 1.25 }] }] }, pt => {
      if (ok) howFinger(H, pt, -side * 1.2, bx, 0.1, 0.4);
      (ok ? H.ok : H.no)(86, 15, (p - 0.75) * 5);
    });
  };
}
// ---- 9. 火口、雷、強風 ----
function howGeyser(g, H) {
  const p = howP(H), er = H.still || p > 0.5, px = lerp(-1.2, 1.7, H.k(0.12, 0.42));
  howScene(g, H, { px, N: 5, dist: p * 2, L: { theme: THEMES[4] }, objs: [{ t: 'geyser', id: 1, x: -1.4, z: 2.4 - p * 2, r: 1.15, warn: !er, erupt: er }] }, pt => { howFinger(H, pt, -1.2, 1.7, 0.12, 0.42); H.ok(86, 15, (p - 0.6) * 5); });
}
function howBolt(g, H) {
  const p = howP(H), hit = H.still || p > 0.55, px = lerp(1.2, -1.7, H.k(0.1, 0.42));
  howScene(g, H, { px, N: 5, L: { theme: THEMES[5] }, objs: [{ t: 'bolt', id: 1, x: 1.4, z: 0.6, r: 1.3, warn: hit ? 0 : 1.25 * (1 - p / 0.55), flash: hit ? Math.max(0, 0.28 - (H.still ? 0 : (p - 0.55) * 0.9)) : 0 }] }, pt => { howFinger(H, pt, 1.2, -1.7, 0.1, 0.42); H.ok(86, 15, (p - 0.65) * 5); });
}
function howWind(g, H) {
  const p = howP(H), k = H.k(0.45, 0.75), px = H.still ? -0.4 : lerp(H.k(0.1, 0.42) * 1.7, -0.6, k);
  howScene(g, H, { px, N: 5, dist: H.t * 2, L: { theme: THEMES[5] }, gust: { dir: 1, warn: H.still || p < 0.12 ? 1 : 0 } }, pt => { howFinger(H, pt, 1.7, -1.2, 0.45, 0.75); H.ok(86, 15, (p - 0.78) * 5); });
}
// ---- 海底：搭大氣泡飛過海溝、漩渦、章魚大王 ----
function howBubble(ok) {
  return (g, H) => {
    const p = H.still ? 0.72 : H.p, d = p * 15, bz = 4.6 - d, tz = 9.2 - d, bx = -1.1, px = ok ? lerp(1.2, bx, H.k(0.06, 0.27)) : 1.2;
    const up = ok && bz < 0.4, fh = up ? 1.6 * clamp((0.4 - bz) / 1.6, 0, 1) * clamp((tz + 5.4) / 1.2, 0, 1) : 0, fall = !ok && tz < 0.6;
    const objs = [{ t: 'trench', id: 1, z: tz, len: 3, burn: fall }];
    if (!up) objs.push({ t: 'bubble', id: 2, x: bx, z: bz, r: 1.05 });
    howScene(g, H, { px, num: 1, N: fall ? 2 : 5, dist: d, badgeRed: fall ? 1 : 0, L: { theme: THEMES[6] }, fh, float: fh > 0 ? { t: 2 } : null, objs, cam: { hw: 3.3, h: 7.4, d: 8 } }, pt => {
      if (ok) howFinger(H, pt, 1.2, bx, 0.06, 0.27);
      (ok ? H.ok : H.no)(86, 15, (p - 0.7) * 5);
    });
  };
}
function howWhirl(g, H) {
  const p = howP(H), px = H.still ? 1.6 : lerp(lerp(0.9, -0.1, H.k(0.05, 0.3)), 1.9, H.k(0.34, 0.6)), z = 4.6 - p * 5.5;
  const e = howEn('grunt', lerp(0.6, -1.5, clamp(p / 0.4, 0, 1)), z + lerp(2.6, 0.2, clamp(p / 0.45, 0, 1)), { big: 1.2 }), gone = !H.still && p > 0.5;
  howScene(g, H, { px, N: 5, dist: p * 5.5, L: { theme: THEMES[6] }, objs: [{ t: 'whirl', id: 1, x: -1.5, z, r: 1.2 }, ...(gone || H.still ? [] : [e])], fx: gone ? howDie(e, (p - 0.5) / 0.2) : [] }, pt => { howFinger(H, pt, -0.1, 1.9, 0.34, 0.6); H.ok(86, 15, (p - 0.75) * 5); });
}
const howKraken = o => howBossObj(Object.assign({ k: 'kraken', z: 7.4 }, o));
function howTent(g, H) {
  const p = howP(H), T = 0.58, down = H.still || p > T, px = lerp(-1.3, 2.3, H.k(0.14, 0.42));
  const tn = { lanes: [-2.6, 0], safe: 2.6, T: 1.5, t: down ? 0 : 1.5 * (1 - p / T), down: down ? 1.7 - (H.still ? 0.4 : (p - T) * 2.4) : 0 };
  howScene(g, H, { px, N: 4, scroll: false, cam: Object.assign({}, HOW_FAR, { hw: 4.1 }), L: { theme: THEMES[6] }, objs: [howKraken({ ph: H.t * 3, tent: tn, atk: 0, weak: down ? 1 : 0 })] }, pt => { howFinger(H, pt, -1.3, 2.3, 0.14, 0.42); H.ok(86, 15, (p - 0.7) * 5); });
}
function howWeak(g, H) {
  const p = howP(H), tn = { lanes: [-2.6, 0], safe: 2.6, T: 1.5, t: 0, down: 1.2 };
  howScene(g, H, { px: 2.3, N: 4, fire: 1, scroll: false, cam: Object.assign({}, HOW_FAR, { hw: 4.1 }), L: { theme: THEMES[6] }, objs: [howKraken({ x: 1, ph: H.t * 3, tent: tn, weak: 1, hit: Math.floor(H.t * 10) % 2 })], bullets: howShots(H.t, [1.8, 2.3, 2.8], 6.4, 'rifle', [-0.1, -0.1, -0.1]) }, () => {
    const k = H.still ? 0.4 : clamp(1 - p * 0.8, 0, 1);   // 血掉得很快
    g.fillStyle = 'rgba(10,10,20,.72)'; rr(g, 16, 88, 68, 9, 3.5); g.fill();
    g.fillStyle = '#ff4f7a'; rr(g, 17.5, 89.5, Math.max(4, 65 * k), 6, 2.5); g.fill();
  });
}
// ---- 10. 紅圈、頭目重擊 ----
function howBombDodge(g, H) {
  const p = howP(H), T = 0.62, q = H.still ? 0.75 : Math.min(1, p / T), px = lerp(1.2, -1.6, H.k(0.12, 0.42)), land = !H.still && p > T;
  howScene(g, H, {
    px, N: 5, scroll: false, objs: land ? [] : [{ t: 'lob', id: 1, kind: 'bomb', x: 1.3, z: lerp(9, 0.3, q), h: 0.4 + 6 * q * (1 - q) + (1 - q) * 1.2, tx: 1.3, tz: 0.3, T: 1, age: q, rad: 1.3 }],
    fx: land ? howBoomFx(1.3, 0.3, (p - T) / 0.36, 0.9) : [],
  }, pt => { howFinger(H, pt, 1.2, -1.6, 0.12, 0.42); H.ok(86, 15, (p - 0.7) * 5); });
}
function howBossObj(o) { const B = BOSSES[o.k || 'golem']; return Object.assign({ t: 'boss', id: 1, k: 'golem', x: 0, z: 8, r: B.r, h: B.h * 0.76, hp: 1, max: 1, phase: 1, hit: 0, ph: 0, intro: 0, dead: 0, atk: 0 }, o); }
const HOW_FAR = { hw: 3.5, h: 8, d: 8, th: 26, y0: 0.83 };   // 頭目很高，看遠一點
function howSlam(g, H) {
  const p = howP(H), T = 0.62, hit = !H.still && p > T, px = lerp(1.1, -1.9, H.k(0.12, 0.42));
  const b = howBossObj({ x: 0.7, ph: H.t * 3, strike: hit ? null : { x: 1.2, t: 1.05 * (1 - Math.min(1, p / T)) }, atk: hit ? Math.max(0, 0.35 - (p - T) * 1.2) : p > 0.45 ? 0.3 : 0 });
  howScene(g, H, { px, N: 5, scroll: false, cam: HOW_FAR, objs: [b], fx: hit ? [0.5, 3, 5.5].flatMap(z => howBoomFx(1.2, z, (p - T) / 0.36, 0.7)) : [] }, pt => { howFinger(H, pt, 1.1, -1.9, 0.12, 0.42); H.ok(86, 15, (p - 0.7) * 5); });
}
function howBossFight(g, H) {
  const p = howP(H), dead = !H.still && p > 0.7;
  const b = howBossObj({ ph: H.t * 3, hit: Math.floor(H.t * 10) % 2 && !dead ? 1 : 0, dead: dead ? 1 : 0, deadAt: 0.7 * 2.4 });
  howScene(g, H, { N: 30, fire: !dead, scroll: false, cam: HOW_FAR, objs: [b], bullets: dead ? [] : howShots(H.t, [-1.2, -0.6, 0, 0.6, 1.2], 7.6), fx: dead ? howBoomFx(0, 8, (p - 0.7) / 0.3, 2) : [] }, () => {
    // 頭目的血一直掉
    const k = H.still ? 0.35 : clamp(1 - p / 0.7, 0, 1);
    g.fillStyle = 'rgba(10,10,20,.72)'; rr(g, 16, 88, 68, 9, 3.5); g.fill();
    if (k > 0) { g.fillStyle = '#ff4f7a'; rr(g, 17.5, 89.5, Math.max(4, 65 * k), 6, 2.5); g.fill(); }
  });
}
// 哪一段說明放哪一排圖解（help 頁上 data-how 的位置）
const HOW_STRIPS = {
  gate: [[howDragTo, howThrough(HOW_L, 5, true), '|', howThrough(HOW_RT, -3, false)], '圖解：手指左右拖曳，帶部隊穿過藍色的加號門，人變多；穿過紅色的減號門，人變少'],
  shoot: [[howGateUp(-2, 1), howGateUp(1, 7, true)], '圖解：對著門開槍，數字會一直變大，紅色的門會變成藍色'],
  aim: [[howAim(false), '|', howAim(true)], '圖解：站在旁邊打不到怪物；移到怪物正前方才打得到'],
  gun: [[howTakeGate('wpn', 'shotgun', 'rifle'), howNewGun, '|', howTakeGate('lv', 1, 'shotgun', { wid: 'shotgun' })], '圖解：穿過黃色的門換武器，穿過綠色的門讓火力升級'],
  barrel: [[howBarrel(false), howBarrel(true)], '圖解：對著油桶開槍，油桶爆炸，旁邊的怪物一起炸飛'],
  crate: [[howCrateHit, '|', howWallHit], '圖解：把箱子和牆打破，就拿到上面寫的獎勵'],
  trap: [[howSaw, '|', howSpikes, '|', howSpikeHurt], '圖解：刀鋸和尖刺打不壞，移到旁邊閃開；踩到會少兵'],
  bridge: [[howBridge(false, true), '|', howBridge(true, true), '|', howBridge(false, false)], '圖解：岩漿要走石橋，斷橋要走木板橋，沒走在橋上會少兵'],
  sky: [[howGeyser, '|', howBolt, '|', howWind], '圖解：火口冒煙就要噴火，藍圈會被雷劈，都要快移開；強風吹過來要往反方向拉'],
  bubble: [[howBubble(true), '|', howBubble(false), '|', howWhirl], '圖解：碰到大氣泡，部隊會浮起來飛過海溝；沒搭到會掉下去少兵；漩渦會吸人，要往旁邊拉，怪物會被捲走'],
  kraken: [[howTent, howWeak], '圖解：章魚大王用觸手壓住兩條路，站到沒有觸手的那一條；觸手趴著的時候頭上有黃色箭頭，趁機打它'],
  dodge: [[howBombDodge, '|', howSlam], '圖解：紅圈和紅色長條是要被打到的地方，快移到旁邊'],
  boss: [[howBossFight, '⭐'], '圖解：人越多越快打倒頭目，打倒就過關'],
  spec: [[howTakeGate('spec', 'medic', 'rifle', { spec: { medic: 3, mortar: 0, guard: 0 } }), '|', howTakeGate('buff', 'shield', 'rifle', { buff: { shield: 5, fury: 0 } }, true)], '圖解：紫色的門加入特別的士兵，粉紅色的門給你幾秒鐘的無敵護罩'],
};
// 第一次玩：畫面下面一隻手左右拖（格子的底是透明的，手在部隊下面，不會擋到門）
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
