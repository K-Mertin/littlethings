// 燼燈 · 結局畫面：把燈放進爐心，火靜下來，光從王座一路往外，把整個地下世界照亮。
// 前半是爐心的房間（主角、磚塊、鎖鏈、齒輪都是 render.js 借出來的畫法），後半是照著真正的地圖縮小畫的整座城。
// 每一格都只由時間 t 算出來（沒有累積的狀態），所以「減少動態」時直接拿 STILL 那一刻當靜止圖。
//   EM.finale.start()  開始（重新鋪一次地圖，打破的牆、開過的門都照現在的樣子）
//   EM.finale.step(dt) 往前走；回傳 true＝演完了
//   EM.finale.draw()   畫在主畫布上；EM.finale.rest(dt) 結局文字出來以後，燈慢慢暗下去
(() => {
'use strict';
const EM = window.EM;
const { T, TL } = EM;
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const TAU = Math.PI * 2;
const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
const ease = v => { v = cl(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, k) => a + (b - a) * k;
const rand = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// 時間表（秒）
const WALK = 2.3, LIFT = 2.9, IN = 4.5, CALM = 6.1, CITY = 6.3, WIDE = 11.6, END = 16.4;
const STILL = 15.4, STILL_FOR = 7;
const Q = 8, M = 52, MB = 14;   // 整座城的底圖：一磚畫成 8px，左右各多 52 磚、下面多 14 磚的岩石
const HX = 138, HY = 107;    // 爐心在世界裡的位置（磚）：T1 的王座
let f = null;                // { t, still, map, fires, souls, owl, dim, cue }

// ───────────── 爐心 ─────────────
// 一團火：calm 0＝狂亂的紅火，1＝安靜的金色。結局裡的大爐心和王座上的小爐心都用這個
function heart(g, x, y, r, calm, t) {
  const beat = Math.pow(Math.max(0, Math.sin(t * lerp(7, 2.2, calm))), 6) * lerp(0.1, 0.05, calm);
  r *= 1 + beat;
  const c = (a, b) => a.map((v, i) => Math.round(lerp(v, b[i], calm))).join(',');
  const wild = 1 - calm * 0.82;
  g.save(); g.translate(x, y);
  const hg = g.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 3.2);
  hg.addColorStop(0, `rgba(${c([255, 90, 30], [255, 214, 140])},.5)`); hg.addColorStop(1, `rgba(${c([255, 50, 20], [255, 190, 110])},0)`);
  g.fillStyle = hg; g.beginPath(); g.arc(0, 0, r * 3.2, 0, TAU); g.fill();
  for (const [k, col, sp] of [[1, c([170, 28, 16], [236, 150, 70]), 1], [0.76, c([255, 96, 30], [255, 200, 110]), 1.4], [0.5, c([255, 190, 80], [255, 236, 180]), 1.9], [0.27, c([255, 240, 190], [255, 252, 236]), 2.3]]) {
    const fg = g.createRadialGradient(0, r * k * 0.25, r * k * 0.2, 0, 0, r * k * lerp(1.7, 1.15, calm));
    fg.addColorStop(0, `rgb(${col})`); fg.addColorStop(0.55, `rgb(${col})`); fg.addColorStop(1, `rgba(${col},${lerp(0.75, 0.15, calm)})`);
    g.fillStyle = fg; g.beginPath();
    for (let i = 0; i <= 72; i++) {
      const a = i / 72 * TAU, up = Math.max(0, -Math.sin(a));
      const n = Math.sin(a * 5 + t * 5.3 * sp) * 0.5 + Math.sin(a * 9 - t * 7.1 * sp) * 0.3 + Math.sin(a * 3 + t * 3.1) * 0.2;
      const rr = r * k * (1 + wild * (0.13 * n + up * (0.34 + 0.2 * Math.sin(a * 6 + t * 8 * sp))) + calm * up * up * 0.22);
      g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    g.closePath(); g.fill();
  }
  g.restore();
}
EM.drawHeart = heart;

// ───────────── 前半：爐心的房間 ─────────────
// 座標：地板 y = 0，畫面中間 x = 0，一磚 32
function chamber(t) {
  const { VW, VH, S } = EM.view(), s = S * cv.width / innerWidth;
  const calm = ease((t - IN) / (CALM - IN)), hx = 66, hy = -138, zoom = 1 + ease((t - LIFT) / (CITY + 0.6 - LIFT)) * 0.22;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const bg = ctx.createLinearGradient(0, 0, 0, cv.height); bg.addColorStop(0, '#0a0508'); bg.addColorStop(0.6, '#22100f'); bg.addColorStop(1, '#0c0608');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, cv.width, cv.height);
  const floorY = VH > VW ? VH * 0.66 : VH - 100;
  ctx.setTransform(s, 0, 0, s, VW / 2 * s, floorY * s);
  ctx.translate(hx, hy); ctx.scale(zoom, zoom); ctx.translate(-hx, -hy);
  const half = VW / 2 + 60, top = -floorY - 40;
  // 牆上一排拱、大齒輪
  ctx.fillStyle = '#160b0d';
  for (let x = -Math.ceil(half / 150) * 150; x < half; x += 150) { ctx.fillRect(x, -300, 24, 300); ctx.beginPath(); ctx.arc(x + 87, -300, 63, Math.PI, 0); ctx.lineTo(x + 174, -300); ctx.lineTo(x + 174, -390); ctx.lineTo(x, -390); ctx.lineTo(x, -300); ctx.fill(); }
  EM.withCtx(ctx, d => {
    d.decor({ kind: 'gear', x: hx - 172, y: -262 }, t, 'D'); d.decor({ kind: 'gear', x: hx + 171, y: -240 }, t, 'D');
    // 吊著爐心的鎖鏈
    for (const x of [-57, 57]) for (let y = -116; y > top; y -= 118) { ctx.save(); ctx.translate(hx + x, y); d.decor({ kind: 'chain', x: 0, y: 0 }, Math.sin(t * 0.9 + x) * 0.18, 'D'); ctx.restore(); }
    // 地板
    const n = Math.ceil(half / T) + 1, deep = Math.ceil((VH - floorY) / T) + 2;
    for (let i = -n; i <= n; i++) for (let r = 0; r < deep; r++) ctx.drawImage(d.tile('D', TL.ROCK, r ? 15 : 14, Math.floor(rand(i, r + 3) * 3)), i * T - 4, r * T - 4, T + 8, T + 8);
  });
  // 爐座：下面的石台、兩邊抱著火的鐵臂
  const sg = ctx.createLinearGradient(0, -62, 0, 0); sg.addColorStop(0, '#4a2a20'); sg.addColorStop(1, '#24141a');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(hx - 62, 0); ctx.lineTo(hx - 40, -30); ctx.lineTo(hx - 30, -62); ctx.lineTo(hx + 30, -62); ctx.lineTo(hx + 40, -30); ctx.lineTo(hx + 62, 0); ctx.fill();
  ctx.fillStyle = `rgba(255,${Math.round(lerp(110, 200, calm))},${Math.round(lerp(50, 120, calm))},.55)`; ctx.fillRect(hx - 30, -64, 60, 2.5); ctx.fillRect(hx - 40, -31, 80, 1.5);
  heart(ctx, hx, hy, 50, calm, t);
  ctx.strokeStyle = '#140b0e'; ctx.lineCap = 'round';
  for (const q of [-1, 1]) {
    ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(hx + q * 24, -62); ctx.bezierCurveTo(hx + q * 76, -84, hx + q * 86, -178, hx + q * 58, -212); ctx.stroke();
    ctx.lineWidth = 4; for (const [a, b] of [[62, -112], [66, -160]]) { ctx.beginPath(); ctx.moveTo(hx + q * a, b); ctx.lineTo(hx + q * (a - 19), b + 5); ctx.stroke(); }
  }
  // 火星：火還狂的時候亂噴，靜下來以後慢慢往上飄
  for (let i = 0; i < 40; i++) {
    const life = 1.1 + rand(i, 1) * 1.2, q = ((t + rand(i, 2) * 9) % life) / life, a = rand(i, 3) * TAU, sp = lerp(150, 46, calm);
    ctx.globalAlpha = (1 - q) * 0.9; ctx.fillStyle = i % 3 ? '#ffb45a' : '#ffe2a0';
    ctx.beginPath(); ctx.arc(hx + Math.cos(a) * (44 + q * sp * (1 - calm * 0.6)), hy + Math.sin(a) * 40 - q * sp * 1.1, 1.8, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // 主角提著燈走進來，把燈往上送
  const k = ease(t / WALK), px = lerp(-half * 0.92, -46, 1 - (1 - k) * (1 - k)), walking = t < WALK - 0.12;
  const P = { x: px, y: 0, face: 1, vx: walking ? 150 : 0, grounded: true, anim: t * 0.9, land: 0, atkT: 0, healT: 0, inv: 0, hazardT: 0, dead: false, glide: false, noLamp: t >= LIFT };
  EM.withCtx(ctx, d => d.player(P, t));
  if (t >= LIFT && t < IN) {
    const u = ease((t - LIFT) / (IN - LIFT)), lx = lerp(px - 9, hx, u), ly = lerp(-11, hy, u) - Math.sin(u * Math.PI) * 46;
    const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 40); lg.addColorStop(0, '#fff8dc'); lg.addColorStop(0.16, '#ffcf72'); lg.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, ly, 40, 0, TAU); ctx.fill();
    for (let i = 1; i < 9; i++) { const v = Math.max(0, u - i * 0.025); ctx.globalAlpha = 0.5 - i * 0.05; ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(lerp(px - 9, hx, v), lerp(-11, hy, v) - Math.sin(v * Math.PI) * 46, 4 - i * 0.35, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  // 燈放進去：一圈一圈的光往外走
  for (let i = 0; i < 3; i++) { const q = (t - IN - i * 0.42) / 1.5; if (q <= 0 || q >= 1) continue; ctx.strokeStyle = `rgba(255,232,180,${(1 - q) * 0.7})`; ctx.lineWidth = 7 * (1 - q) + 1; ctx.beginPath(); ctx.arc(hx, hy, 50 + q * 420, 0, TAU); ctx.stroke(); }
  // 光和暗：角落本來很黑，火靜下來以後變成暖暖的
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const vx = cv.width / 2 + hx * s, vy = (floorY + hy) * s, far = Math.hypot(cv.width, cv.height) * 0.62;
  const vg = ctx.createRadialGradient(vx, vy, far * 0.16, vx, vy, far); vg.addColorStop(0, 'rgba(4,2,6,0)'); vg.addColorStop(1, `rgba(4,2,6,${lerp(0.86, 0.5, calm)})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, cv.width, cv.height);
  const fl = t > IN ? Math.max(0, 1 - (t - IN) / 0.9) * 0.6 : 0;
  if (fl > 0) { ctx.globalCompositeOperation = 'lighter'; const wg = ctx.createRadialGradient(vx, vy, 0, vx, vy, far * 1.3); wg.addColorStop(0, `rgba(255,226,160,${fl * 1.4})`); wg.addColorStop(0.35, `rgba(255,190,110,${fl * 0.8})`); wg.addColorStop(1, `rgba(255,150,70,${fl * 0.15})`); ctx.fillStyle = wg; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalCompositeOperation = 'source-over'; }
  const dark = 1 - cl(t / 0.8);
  if (dark > 0) { ctx.fillStyle = `rgba(5,4,10,${dark})`; ctx.fillRect(0, 0, cv.width, cv.height); }
}

// ───────────── 後半：整座城 ─────────────
// 把真正的地圖縮小畫一次（房間的天空、磚塊、水、岩漿、裝飾），之後每一格只要貼這張圖
function buildMap() {
  const Wd = EM.G.W, c = document.createElement('canvas'); c.width = (Wd.W + M * 2) * Q; c.height = (Wd.H + MB) * Q;
  const g = c.getContext('2d'), k = Q / T;
  g.fillStyle = '#0b0a12'; g.fillRect(0, 0, c.width, c.height); g.translate(M * Q, 0);
  for (const R of Wd.rooms) {
    const A = EM.AREAS[R.area], y0 = R.y * Q, h = R.h * Q, gr = g.createLinearGradient(0, y0, 0, y0 + h);
    if (R.outdoor) g.clearRect(R.x * Q, y0, R.w * Q, h);          // 露天的房間：直接看到外面的天空
    gr.addColorStop(0, R.outdoor ? 'rgba(56,70,127,0)' : A.sky[1]); gr.addColorStop(1, `rgba(${A.glow.map(v => Math.round(v * 0.42)).join(',')},${R.outdoor ? 0.75 : 1})`);
    g.fillStyle = gr; g.fillRect(R.x * Q, y0, R.w * Q, h);
  }
  EM.withCtx(g, d => {
    for (const R of Wd.rooms) {
      g.save(); g.beginPath(); g.rect(R.x * Q, R.y * Q, R.w * Q, R.h * Q); g.clip(); g.scale(k, k);
      for (const e of Wd.decor) if (e.room === R.idx && e.kind !== 'throne') d.decor(e, 1.3, R.area);
      g.restore();
    }
    g.save(); g.scale(k, k);
    for (let r = 0; r < Wd.H + MB; r++) for (let q = -M; q < Wd.W + M; q++) {
      const inn = q >= 0 && q < Wd.W && r < Wd.H, tt = inn ? Wd.grid[r * Wd.W + q] : TL.ROCK, ra = inn ? Wd.roomOf[r * Wd.W + q] : -1, ar = ra >= 0 ? Wd.rooms[ra].area : 'A', x = q * T, y = r * T;
      if (tt === TL.ROCK || tt === TL.BREAK || tt === TL.PLAT || tt === TL.SHROOM || tt === TL.CRUMB || tt === TL.GLASS) g.drawImage(d.tile(ar, tt, tt === TL.ROCK || tt === TL.BREAK ? d.mask(q, r) : 0, (rand(q, r) * 3) | 0), x - 4, y - 4, T + 8, T + 8);
      else if (tt === TL.WATER) { g.fillStyle = 'rgba(70,150,235,.6)'; g.fillRect(x, y, T + 1, T + 1); }
      else if (tt === TL.LAVA) { g.fillStyle = '#ff8a34'; g.fillRect(x, y + 6, T + 1, T - 5); }
      else if (tt === TL.SPIKE) { g.fillStyle = 'rgba(200,194,216,.7)'; g.beginPath(); g.moveTo(x, y + T); g.lineTo(x + 8, y + 10); g.lineTo(x + 16, y + T); g.lineTo(x + 24, y + 10); g.lineTo(x + T, y + T); g.fill(); }
    }
    g.restore();
  });
  return c;
}
const front = t => { const k = cl((t - CITY - 0.3) / 6.2); return 6 + Math.pow(k, 1.35) * 200; };   // 光走到離爐心幾磚遠
const reach = (x, y) => { const k = cl((Math.hypot(x - HX, y - HY) - 6) / 200); return CITY + 0.3 + Math.pow(k, 1 / 1.35) * 6.2; };   // 反過來：光什麼時候照到這裡

// 拉到最遠時：一磚幾 px、畫面中間對到第幾磚、地面上看得到幾磚高的天空
function wide() {
  const Wd = EM.G.W, w = cv.width, h = cv.height, fit = Math.min(w / (Wd.W + 6), h / (Wd.H + 34)), midY = Wd.H + (h > w ? MB : 4) - h / 2 / fit;
  return { fit, midY, sky: h / 2 / fit - midY };
}
function city(t, a) {
  const Wd = EM.G.W, w = cv.width, h = cv.height, dim = f.dim;
  // 鏡頭：從王座拉遠到看得見整座城；地面上留一片天空
  const { fit, midY } = wide(), u = ease((t - CITY) / (WIDE - CITY)), z = lerp(fit * 3.4, fit, u);
  const cx = lerp(HX, Wd.W / 2, u), cy = Math.min(lerp(HY - 8, midY, u), Wd.H + MB - h / 2 / z), X = x => w / 2 + (x - cx) * z, Y = y => h / 2 + (y - cy) * z;
  const lit = front(t), sky = cl((lit - 90) / 80) * (1 - dim * 0.45);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a;
  const sg = ctx.createLinearGradient(0, 0, 0, Math.max(1, Y(0)));
  sg.addColorStop(0, '#04050d'); sg.addColorStop(1, `rgb(${Math.round(lerp(14, 58, sky))},${Math.round(lerp(14, 52, sky))},${Math.round(lerp(26, 88, sky))})`);
  ctx.fillStyle = sg; ctx.fillRect(0, 0, w, h);
  const gy = Y(0);
  if (gy > 0) {
    for (let i = 0; i < 70; i++) { ctx.globalAlpha = a * sky * (0.3 + 0.6 * rand(i, 81)) * (0.75 + 0.25 * Math.sin(t * (1 + rand(i, 82)) + i)); ctx.fillStyle = '#fff6dc'; const q = (0.8 + rand(i, 83)) * cv.width / innerWidth * 0.9; ctx.fillRect(rand(i, 84) * w, rand(i, 85) * gy * 0.95, q, q); }
    ctx.globalAlpha = a;
    // 打倒過望月者：灰散了，看得到月亮
    if (f.owl) {
      const mx = X(118), my = Math.max(Y(-24), 9 * z), mr = 6 * z, mg = ctx.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 4);
      mg.addColorStop(0, `rgba(255,244,214,${0.45 * sky})`); mg.addColorStop(1, 'rgba(255,244,214,0)'); ctx.fillStyle = mg; ctx.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
      ctx.fillStyle = `rgba(250,240,210,${0.15 + 0.85 * sky})`; ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fill();
    }
    // 地面上的灰燼城：尖塔的剪影，光到了窗子就亮
    for (let i = 0; i < 40; i++) {
      const x = -56 + i * 4.6 + rand(i, 61) * 2, bw = 3.2 + rand(i, 62) * 3, bh = 5 + rand(i, 63) * 15; if (x + bw > 119) continue;
      ctx.fillStyle = `rgb(${Math.round(lerp(9, 24, sky))},${Math.round(lerp(9, 22, sky))},${Math.round(lerp(16, 42, sky))})`;
      ctx.fillRect(X(x), Y(-bh), bw * z, (bh + 1) * z); ctx.beginPath(); ctx.moveTo(X(x - 0.4), Y(-bh)); ctx.lineTo(X(x + bw / 2), Y(-bh - 3 - rand(i, 64) * 4)); ctx.lineTo(X(x + bw + 0.4), Y(-bh)); ctx.fill();
      const on = cl((t - reach(x, -6) - rand(i, 65)) / 0.6) * (1 - dim * 0.85); if (on > 0) { ctx.fillStyle = `rgba(255,206,120,${on})`; for (let q = 0; q < 3; q++) if (rand(i, 66 + q) > 0.35) ctx.fillRect(X(x + bw * (0.25 + 0.4 * (q % 2))), Y(-bh + 1.6 + q * 2.2), 0.7 * z, 1.1 * z); }
    }
  }
  // 地底
  ctx.fillStyle = '#0d111c'; if (X(-M) > 0) { ctx.fillRect(0, gy, X(-M) + 1, h); ctx.fillRect(X(Wd.W + M) - 1, gy, w, h); } ctx.fillRect(0, Y(Wd.H + MB) - 1, w, h);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(f.map, X(-M), gy, (Wd.W + M * 2) * z, (Wd.H + MB) * z);
  // 還沒被照到的地方是黑的：一個跟著光變大的洞
  const px = X(HX), py = Y(HY), r1 = (lit + 16) * z, r0 = Math.max(0, lit - 26) * z, dk = 0.93, back = dim * 0.62;
  const dg = ctx.createRadialGradient(px, py, r0, px, py, r1);
  dg.addColorStop(0, `rgba(3,2,8,${back})`); dg.addColorStop(0.55, `rgba(3,2,8,${lerp(back, dk, 0.35)})`); dg.addColorStop(1, `rgba(3,2,8,${dk})`);
  ctx.fillStyle = dg; ctx.fillRect(0, gy, w, h - gy);
  ctx.globalCompositeOperation = 'lighter';
  const edge = Math.max(0, 1 - lit / 190);                         // 光的前緣有一圈暖色
  if (edge > 0) { const eg = ctx.createRadialGradient(px, py, r0, px, py, r1); eg.addColorStop(0, 'rgba(255,170,80,0)'); eg.addColorStop(0.45, `rgba(255,170,80,${0.34 * edge})`); eg.addColorStop(1, 'rgba(255,140,60,0)'); ctx.fillStyle = eg; ctx.fillRect(0, gy, w, h - gy); }
  const glow = (x, y, r, col, al) => { const q = ctx.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${al})`); q.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = q; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  glow(px, py, 46 * z, '255,186,96', 0.5 * (1 - dim * 0.5));
  // 篝火一個一個亮起來
  for (const b of f.fires) {
    const q = t - reach(b.x, b.y); if (q <= 0) continue;
    const pop = q < 0.5 ? 1 + Math.sin(q / 0.5 * Math.PI) * 0.9 : 1, on = cl(q / 0.25) * (1 - dim * 0.45);
    glow(X(b.x), Y(b.y), 11 * z * pop * (1 + 0.05 * Math.sin(t * 7 + b.x)), '255,176,84', 0.8 * on); glow(X(b.x), Y(b.y), 3 * z * pop, '255,244,206', on);
  }
  // 王送進爐心的靈魂：從每個房間飄出來，一路升到天上變成星星
  for (const o of f.souls) {
    const q = t - o.at; if (q <= 0) continue;
    const up = ease(q / o.life), x = o.x + Math.sin(t * 0.9 + o.ph) * 1.6 * (1 - up) + (o.sx - o.x) * up, y = lerp(o.y, o.sy, up), al = cl(q / 0.6) * (0.75 + 0.25 * Math.sin(t * 3 + o.ph));
    glow(X(x), Y(y), Math.max(5, 2.4 * z), '255,226,160', 0.75 * al); ctx.fillStyle = `rgba(255,250,228,${al})`; const d = Math.max(1.2, 0.36 * z); ctx.beginPath(); ctx.arc(X(x), Y(y), d, 0, TAU); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  heart(ctx, px, py, 3.4 * z, 1, t);
  ctx.globalAlpha = 1;
}

// ───────────── 對外 ─────────────
const CUES = [[IN, 'lampin'], [IN + 0.9, 'heart'], [CALM, 'heart'], [CITY + 0.9, 'bloom'], [WIDE, 'souls']];
EM.finale = {
  get on() { return !!f; }, get t() { return f ? f.t : 0; }, set t(v) { if (f) f.t = v; }, get still() { return !!(f && f.still); },
  END,
  start() {
    const Wd = EM.G.W, air = [];
    for (let r = 0; r < Wd.H; r += 2) for (let c = 0; c < Wd.W; c += 3) if (Wd.grid[r * Wd.W + c] === TL.AIR) air.push([c, r]);
    const souls = [], high = Math.min(120, wide().sky);
    for (let i = 0; i < 96; i++) { const [x, y] = air[Math.floor(rand(i, 11) * air.length)]; souls.push({ x, y, at: Math.min(reach(x, y) + 0.4 + rand(i, 12) * 1.4, END - 3.4), life: 3.6 + rand(i, 13) * 2.2, sx: x + (rand(i, 14) - 0.5) * 50, sy: -8 - rand(i, 15) * (high - 11), ph: rand(i, 16) * TAU }); }
    f = { t: 0, map: buildMap(), still: reduceMotion(), wait: 0, dim: 0, cue: 0, souls, owl: EM.G.save.bosses.includes('owl'), fires: Wd.benches.map(b => ({ x: b.x / T, y: b.y / T - 0.6 })) };
    if (f.still) { f.t = STILL; f.cue = CUES.length; EM.sfx('bloom'); }
  },
  step(dt) {
    if (!f) return true;
    if (f.still) { f.wait += dt; return f.wait > STILL_FOR; }
    f.t += dt;
    while (f.cue < CUES.length && f.t >= CUES[f.cue][0]) EM.sfx(CUES[f.cue++][1]);
    return f.t >= END;
  },
  skip() { if (f && f.t < STILL) f.t = STILL; },     // 跳過：直接到整座城都亮了的樣子
  rest(dt) { if (!f) return; if (f.still) f.dim = 1; else { f.t += dt; f.dim = Math.min(1, f.dim + dt / 4); } },
  draw() {
    if (!f) return;
    if (f.t < CITY + 0.8) chamber(f.t);
    if (f.t >= CITY) city(f.t, cl((f.t - CITY) / 0.8));
  },
  stop() { f = null; },
};
})();
