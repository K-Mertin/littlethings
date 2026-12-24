// 燼燈 · 圖解的每一格：用遊戲自己的畫法（render.js 借出來的 EM.withCtx）在 100×100 的小畫布上演一遍「按哪一顆、會怎樣」。
// 上面 72 是小場景（磚塊、主角、蟲子、篝火都和遊戲裡一樣），下面 28 是要按的鍵和一隻按著它的手。
// 按鍵照現在的裝置畫：觸控是畫面上那幾顆圓鈕、鍵盤是鍵帽、手把是圓鈕（EM.KEYCAP）。
// EM.howGrid()：「操作說明」上面的一格一格；EM.howStrip(名字)：對話框裡的一排（一開始、拿到新能力）。
(() => {
'use strict';
const EM = window.EM;
const { T, TL } = EM;
const FLOOR = 60;          // 地板上緣在小畫布的 y
const lerp = (a, b, k) => a + (b - a) * k;
const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;

// 場景：Z＝放大倍率；fn(d, x) 裡用「場景座標」畫（腳底 y = 0，x 從左邊 0 開始，一磚 32）
const Z = 1.12;           // 要跳高的格子用小一點的倍率（o.z），頭才不會跑出去
function scene(g, H, fn, o = {}) {
  EM.withCtx(g, d => {
    const A = EM.AREAS[o.area || 'A'];
    if (o.area === 'S') { H.bg('#1a2350', '#8f86b8'); g.fillStyle = '#fdf2cf'; g.beginPath(); g.arc(o.moon || 80, 17, 9, 0, 7); g.fill(); } else H.bg('#141d38', '#2b3a66');
    g.save(); g.beginPath(); g.rect(0, 0, 100, 72); g.clip();
    g.fillStyle = 'rgba(8,10,22,.35)'; if (o.area !== 'S') for (const x of [18, 66]) { g.fillRect(x, 14, 7, 60); g.beginPath(); g.arc(x + 14, 16, 14, Math.PI, 0); g.lineTo(x + 28, 72); g.lineTo(x + 21, 72); g.lineTo(x + 21, 20); g.arc(x + 14, 20, 7, 0, Math.PI, true); g.fill(); }
    const z = o.z || Z; g.translate(0, FLOOR); g.scale(z, z);
    const t = H.still ? 1.2 : H.t;
    // 地板：map 是「哪幾格有磚」（一格 32），預設全部都有
    const map = o.map || [1, 1, 1], solid = i => map[i] !== 0;
    for (let i = -1; i < 5; i++) { const m = map[i] == null ? 1 : map[i]; if (!m) continue; g.drawImage(d.tile(o.area || 'A', TL.ROCK, 2 | (solid(i - 1) ? 4 : 0) | (solid(i + 1) ? 8 : 0), i & 1), i * T - 4, -4, T + 8, T + 8); }
    fn(d, t);
    g.restore();
    // 下面放按鍵的一條
    g.fillStyle = '#0b0912'; g.fillRect(0, 72, 100, 28); g.fillStyle = 'rgba(255,226,168,.3)'; g.fillRect(0, 72, 100, 1);
  });
}
// 主角：身邊有一圈燈光，深色的斗篷才看得清楚
function me(g, d, t, x, y, o = {}) {
  const gl = g.createRadialGradient(x, y - 14, 2, x, y - 14, 34); gl.addColorStop(0, 'rgba(255,190,100,.5)'); gl.addColorStop(1, 'rgba(255,170,80,0)');
  g.fillStyle = gl; g.fillRect(x - 34, y - 48, 68, 68);
  d.player(Object.assign({ x, y, vx: 0, face: 1, grounded: true, anim: t, land: 0, atkT: 0, atkDir: 'side', healT: 0, inv: 0, hazardT: 0, dead: false }, o), t);
}
// 手按著一顆鍵：a～b 之間按下去；ring：長按時外面有一圈慢慢畫滿
function hold(g, H, k, x, a, b, o = {}) {
  const y = 86, on = H.still || (H.p > a && H.p < b);
  EM.withCtx(g, d => d.cap(k, x, y, o.r || 11, on));
  if (o.ring) { g.save(); g.strokeStyle = '#ffd27a'; g.lineWidth = 2.6; g.beginPath(); g.arc(x, y, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (H.still ? 0.75 : cl((H.p - a) / (b - a)))); g.stroke(); g.restore(); }
  if (o.noHand) return;
  const near = H.still ? 1 : cl(Math.min((H.p - a + 0.14) / 0.14, (b + 0.16 - H.p) / 0.14));
  if (near > 0) H.hand(x + 5 + (1 - near) * 8, y + 3 + (1 - near) * 10, { press: on ? 1 : 0, size: 0.72, alpha: near });
}
const cap = (g, k, x, on, r = 11) => EM.withCtx(g, d => d.cap(k, x, 86, r, on));

// ───────── 每一格 ─────────
const P = {
  walk(g, H) {
    const k = H.still ? 0.62 : H.k(0.14, 0.84), mv = !H.still && H.p > 0.14 && H.p < 0.84;
    scene(g, H, (d, t) => { me(g, d, t, lerp(16, 74, k), 0, { vx: mv ? 220 : 0 }); });
    if (H.still) H.arrow(16, 30, 60, 30, { color: '#ffb84a' });
    cap(g, 'left', 32, false); hold(g, H, 'right', 66, 0.14, 0.84);
  },
  jump(g, H) {          // 跳上一塊高台：按久一點跳得高
    const q = H.still ? 0.5 : cl((H.p - 0.24) / 0.42), up = q > 0 && q < 1;
    const y = -(4 * 26 * q * (1 - q) + 32 * q);
    scene(g, H, (d, t) => {
      for (let i = 2; i < 4; i++) g.drawImage(d.tile('A', TL.ROCK, 2 | (i > 2 ? 4 : 0) | 8, i), i * T + 8 - 4, -T - 4, T + 8, T + 8);
      me(g, d, t, lerp(34, 92, q), y, { grounded: !up, vx: up ? 200 : 0 });
    }, { z: 0.8 });
    if (H.still) H.arrow(16, 34, 40, 10, { color: '#ffb84a' });
    hold(g, H, 'jump', 50, 0.22, 0.5);
  },
  slash(g, H) {         // 砍蟲子，左上的燼變多
    const at = 0.36, s = H.still ? 0.5 : cl((H.p - at) / 0.12), dead = !H.still && H.p > at + 0.08;
    scene(g, H, (d, t) => {
      if (!dead) d.enemy({ type: 'crawler', x: 60, y: -20, w: 26, h: 20, t, face: -1, flash: 0, st: '', ph: 0 }, t);
      me(g, d, t, 34, 0, { atkT: s > 0 && s < 1 ? 0.2 * (1 - s) : 0 });
    });
    if (dead) for (let i = 0; i < 6; i++) { const a = i * 1.05, r = 4 + H.k(at + 0.08, at + 0.3) * 18; H.spark(81 + Math.cos(a) * r, 48 + Math.sin(a) * r, 5, 1 - H.k(at + 0.15, at + 0.4)); }
    flask(g, 15, 15, H.still ? 0.7 : 0.35 + 0.4 * H.k(at + 0.2, at + 0.45), 10);
    hold(g, H, 'attack', 50, at - 0.04, at + 0.12);
  },
  dash(g, H) {          // 衝過一個刺坑
    const k = H.still ? 0.55 : H.k(0.36, 0.52), on = H.still || (H.p > 0.36 && H.p < 0.52);
    scene(g, H, (d, t) => {
      g.fillStyle = '#c8c2d8'; g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(32 + i * 8, 16); g.lineTo(36 + i * 8, 1); g.lineTo(40 + i * 8, 16); } g.fill();
      const x = lerp(18, 77, k);
      if (on) for (let i = 1; i < 5; i++) { g.globalAlpha = 0.45 - i * 0.09; g.fillStyle = '#9fb0ff'; g.beginPath(); g.ellipse(x - i * 9, -17, 8, 13, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
      me(g, d, t, x, on ? -4 : 0, { grounded: !on, vx: on ? 220 : 0 });
    }, { map: [1, 0, 1] });
    hold(g, H, 'dash', 50, 0.32, 0.5);
  },
  heal(g, H) {          // 長按：燼變少、生命多一格
    const a = 0.2, b = 0.74, k = H.still ? 0.75 : cl((H.p - a) / (b - a)), full = !H.still && H.p > b;
    scene(g, H, (d, t) => { me(g, d, t, 45, 0, { healT: k > 0 && k < 1 ? 0.9 * k : 0 }); });
    flask(g, 15, 15, full ? 0.25 : 0.75, 10);
    EM.withCtx(g, d => { for (let i = 0; i < 3; i++) d.hp(38 + i * 19, 14, i < 2 || full, i === 2 && full ? 1 + 0.35 * (1 - cl((H.p - b) / 0.15)) : 1); });
    if (full) H.spark(76, 14, 12, 1 - cl((H.p - b) / 0.2));
    hold(g, H, 'heal', 50, a, b, { ring: true, r: 10 });
  },
  rest(g, H) {          // 走到篝火旁按上：火變大、生命補滿
    const x = H.still ? 38 : lerp(8, 38, H.k(0.02, 0.3)), lit = H.still || H.p > 0.5;
    scene(g, H, (d, t) => {
      const gl = g.createRadialGradient(64, -16, 2, 64, -16, lit ? 44 : 26); gl.addColorStop(0, 'rgba(255,160,70,.55)'); gl.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = gl; g.fillRect(18, -60, 92, 92);
      d.fire({ x: 64, y: 0 }, lit, t); me(g, d, t, x, 0, { vx: !H.still && H.p < 0.3 ? 200 : 0 });
    });
    EM.withCtx(g, d => { for (let i = 0; i < 4; i++) d.hp(20 + i * 20, 13, H.still || i < 1 || H.p > 0.52 + i * 0.05); });
    hold(g, H, 'up', 50, 0.44, 0.6);
  },
  travel(g, H) { mapPic(g, H, true); hold(g, H, 'up', 50, 0.16, 0.32); },
  map(g, H) { mapPic(g, H, false); hold(g, H, 'map', 50, 0.16, 0.32, { r: 11 }); },
  wall(g, H) {          // 兩面牆中間蹬來蹬去往上
    const n = 3, q = H.still ? 0.6 : cl((H.p - 0.12) / 0.72) * n, i = Math.min(n - 1, Math.floor(q)), f = q - i;
    const L = 40, R = 94, x = i % 2 ? lerp(R, L, f) : lerp(L, R, f), y = 14 - i * 16 - (16 * f + 14 * f * (1 - f));
    scene(g, H, (d, t) => {
      for (let r = -3; r < 1; r++) { g.drawImage(d.tile('B', TL.ROCK, 1 | 2 | 4, r & 1), 0 - 4, r * T - 4, T + 8, T + 8); g.drawImage(d.tile('B', TL.ROCK, 1 | 2 | 8, r & 1), 102 - 4, r * T - 4, T + 8, T + 8); }
      me(g, d, t, x, y, { grounded: false, face: i % 2 ? -1 : 1, vx: (i % 2 ? -1 : 1) * 200 });
    }, { map: [0, 0, 0, 0, 0], z: 0.75 });
    taps(g, H, 'jump', 50, [0.12, 0.36, 0.6]);
  },
  double(g, H) {        // 跳起來，在空中再按一次
    const q = H.still ? 0.62 : cl((H.p - 0.14) / 0.66);
    const y = q <= 0 || q >= 1 ? 0 : q < 0.45 ? -24 * Math.sin(q / 0.45 * Math.PI * 0.62) : -(22.3 * (1 - ((q - 0.45) / 0.55) ** 2) + 26 * Math.sin((q - 0.45) / 0.55 * Math.PI));
    scene(g, H, (d, t) => {
      if (q > 0.45 && q < 0.7) { g.strokeStyle = 'rgba(255,210,122,.9)'; g.lineWidth = 2; g.beginPath(); g.ellipse(lerp(20, 104, 0.45), -20, 5 + (q - 0.45) * 40, 2 + (q - 0.45) * 10, 0, 0, 7); g.stroke(); }
      me(g, d, t, lerp(20, 104, q), y, { grounded: y === 0, vx: 200 });
    }, { z: 0.75 });
    taps(g, H, 'jump', 50, [0.14, 0.14 + 0.66 * 0.45]);
  },
  glide(g, H) {         // 從高台跳出去，一直按著跳：慢慢飄過刺坑
    const q = H.still ? 0.5 : cl((H.p - 0.12) / 0.72), up = q > 0 && q < 1;
    const y = q < 0.16 ? -44 - 12 * Math.sin(q / 0.16 * Math.PI / 2) : -56 * (1 - (q - 0.16) / 0.84);
    scene(g, H, (d, t) => {
      g.fillStyle = '#c8c2d8'; g.beginPath(); for (let i = 0; i < 8; i++) { g.moveTo(32 + i * 8, 16); g.lineTo(36 + i * 8, 1); g.lineTo(40 + i * 8, 16); } g.fill();
      for (let r = 0; r < 2; r++) g.drawImage(d.tile('S', TL.ROCK, (r ? 1 : 0) | 2 | 4, r), 0 - 4, -44 + r * T - 4, T + 8, T + 8);
      me(g, d, t, lerp(16, 126, q), y, { grounded: !up, glide: up && q > 0.14, vx: up ? 200 : 0 });
    }, { area: 'S', map: [1, 0, 0, 1], z: 0.63 });
    hold(g, H, 'jump', 50, 0.12, 0.84, { ring: true, r: 10 });
  },
  updraft(g, H) {       // 在往上吹的風裡按著跳：被風帶上去，拿到上面的東西
    const q = H.still ? 0.55 : H.k(0.2, 0.74), up = q > 0;
    scene(g, H, (d, t) => {
      d.wind({ kind: 'up', soft: true, x: 38, y: -92, w: 58, h: 92, v: 90, period: 0 }, t + 3);
      for (const [x, y] of [[104, -48], [128, -48]]) g.drawImage(d.tile('S', TL.GLASS, x > 100 ? 4 : 8, 0), x - 4, y - 4, T + 8, T + 8);
      if (H.still || H.p < 0.84) { g.save(); g.translate(128, -60); g.scale(1.5, 1.5); d.item(0, 0, 'moon'); g.restore(); }
      const k2 = H.still ? 0 : H.k(0.74, 0.86); me(g, d, t, lerp(66, 118, k2), k2 > 0 ? lerp(-56, -48, k2) : -56 * q, { grounded: !up || k2 >= 1, glide: up && k2 < 1 });
    }, { area: 'S', map: [1, 1, 1, 1, 1, 1], z: 0.63, moon: 16 });
    if (!H.still && H.p > 0.84) H.spark(78, 18, 9, 1 - H.k(0.86, 1));
    hold(g, H, 'jump', 50, 0.16, 0.78, { ring: true, r: 10 });
  },
  moon(g, H) {          // 生命全滿時砍：射出月牙
    const at = 0.34, s = H.still ? 0.5 : cl((H.p - at) / 0.12), f = H.still ? 0.5 : cl((H.p - at) / 0.26), dead = !H.still && f >= 1;
    scene(g, H, (d, t) => {
      if (!dead) d.enemy({ type: 'crawler', x: 92, y: -20, w: 26, h: 20, t, face: -1, flash: 0, st: '', ph: 0 }, t);
      if (f > 0 && f < 1) d.blade({ x: lerp(40, 94, f), y: -16, vx: 1, vy: 0, t: 0 });
      me(g, d, t, 22, 0, { atkT: s > 0 && s < 1 ? 0.2 * (1 - s) : 0 });
    }, { area: 'S', map: [1, 1, 1, 1], z: 0.85 });
    if (dead) for (let i = 0; i < 6; i++) { const a = i * 1.05, r = 4 + H.k(at + 0.26, at + 0.5) * 16; H.spark(88 + Math.cos(a) * r, 50 + Math.sin(a) * r, 5, 1 - H.k(at + 0.36, at + 0.6)); }
    EM.withCtx(g, d => { for (let i = 0; i < 3; i++) d.hp(16 + i * 17, 13, true); });
    hold(g, H, 'attack', 50, at - 0.04, at + 0.12);
  },
};
// 連按幾下（每個時間點按一下）
function taps(g, H, k, x, ats) {
  const y = 86, on = H.still || ats.some(a => H.p >= a && H.p < a + 0.09);
  EM.withCtx(g, d => d.cap(k, x, y, 11, on));
  const near = H.still ? 1 : cl(Math.min((H.p - ats[0] + 0.14) / 0.14, (ats[ats.length - 1] + 0.24 - H.p) / 0.12));
  if (near > 0) H.hand(x + 5 + (1 - near) * 8, y + 3 + (1 - near) * 10 + (on ? 0 : 3), { press: on ? 1 : 0, size: 0.72, alpha: near });
  // 右邊的點：要按幾下
  for (let i = 0; i < ats.length; i++) { g.fillStyle = H.still || H.p >= ats[i] ? '#ffb84a' : 'rgba(242,230,208,.3)'; g.beginPath(); g.arc(12 + i * 9, y, 3, 0, 7); g.fill(); }
}
// 左上角的燼（和 HUD 的圓一樣）
function flask(g, x, y, k, r) {
  g.save(); g.fillStyle = 'rgba(10,8,18,.8)'; g.beginPath(); g.arc(x, y, r + 1.5, 0, 7); g.fill();
  g.beginPath(); g.arc(x, y, r - 0.5, 0, 7); g.clip(); const lg = g.createLinearGradient(0, y + r, 0, y - r); lg.addColorStop(0, '#ff8a3a'); lg.addColorStop(1, '#ffe2a8'); g.fillStyle = lg; g.fillRect(x - r, y + r - 2 * r * k, r * 2, 2 * r * k); g.restore();
  g.strokeStyle = 'rgba(255,226,168,.85)'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
}
// 地圖／篝火傳送：先是站著的樣子，按下去變成地圖
function mapPic(g, H, travel) {
  const open = H.still || H.p > 0.3;
  if (!open) { scene(g, H, (d, t) => { if (travel) d.fire({ x: 64, y: 0 }, true, t); me(g, d, t, travel ? 38 : 45, 0); }); return; }
  scene(g, H, () => {});
  EM.withCtx(g, d => {
    g.fillStyle = 'rgba(6,5,12,.96)'; g.fillRect(0, 0, 100, 72);
    const box = (x, y, w, h, area, here) => { const c = EM.AREAS[area].glow; g.fillStyle = `rgba(${c},${here ? 0.4 : 0.18})`; g.strokeStyle = `rgba(${c},.8)`; g.lineWidth = 1.3; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); };
    const t = H.still ? 0 : H.t;
    box(8, 8, 22, 18, 'A', !travel || H.p < 0.72); box(30, 8, 34, 18, 'A'); box(64, 8, 26, 18, 'A'); box(38, 26, 26, 18, 'B'); box(64, 26, 26, 36, 'B', travel && H.p >= 0.72);
    d.mapFlame(20, 21, true, 1.1); d.mapFlame(80, 53, true, 1.1);
    if (!travel) { d.mapItem(51, 35, 'life'); d.mapBoss(77, 17, false); d.mapYou(13, 19, t); return; }
    // 選另一個篝火：圈圈從這個跳到那個，人就過去了
    const far = H.still || H.p > 0.5, x = far ? 80 : 20, y = far ? 49 : 17;
    g.strokeStyle = '#ffe2a8'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 9 + Math.sin(t * 6), 0, 7); g.stroke();
    const k = H.k(0.6, 0.76); d.mapYou(H.still ? 20 : lerp(13, 72, k), H.still ? 21 : lerp(19, 55, k), t);
    if (H.still) H.arrow(28, 24, 68, 46, { color: '#ffb84a' });
  });
}

// ───────── 放在哪裡 ─────────
const GRID = [
  ['walk', '走路'], ['jump', '跳'], ['slash', '砍'], ['dash', '衝刺'],
  ['heal', '長按回復'], ['rest', '篝火休息'], ['travel', '再按一次：傳送'], ['map', '看地圖'],
];
// 拿到的能力也放進「操作說明」，忘記怎麼用可以回來看
const GOT = [['wall', '蹬牆跳'], ['double', '二段跳'], ['glide', '按住：滑翔']];
const got = () => { const s = document.body.classList.contains('playing') && EM.G ? EM.G.save : EM.loadSave(); return s ? [...GOT.filter(([k]) => s.abil[k]), ...(s.items.filter(id => id.startsWith('moon_')).length >= 3 ? [['moon', '滿血：月牙']] : [])] : []; };
EM.howGrid = () => [...GRID, ...got()].map(([k, name]) => { const f = document.createElement('figure'), c = document.createElement('figcaption'); c.textContent = name; f.append(HowStrip.make([P[k]], '圖解：' + name), c); return f; });
EM.HOW = {
  start: [['walk', 'jump', 'slash'], '圖解：走路、跳、砍'],
  dash: [['dash'], '圖解：按衝刺飛過刺坑'], wall: [['wall'], '圖解：在兩面牆中間一直按跳，往上爬'], double: [['double'], '圖解：在空中再按一次跳'],
  glide: [['glide', 'updraft'], '圖解：在空中一直按著跳會慢慢飄，遇到往上吹的風會飛上去'], moon: [['moon'], '圖解：生命全滿時，砍會射出月牙'],
};
EM.howStrip = name => { const h = EM.HOW[name]; return HowStrip.make(h[0].map(k => P[k]).flatMap((f, i) => i ? ['|', f] : [f]), h[1]); };
EM.HOWPICS = P;   // 測試用
})();
