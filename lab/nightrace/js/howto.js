// 夜雨賽車的圖解：每一格是 100×100 的小畫布，從正上方看下雨的夜路（引擎在 ../../kit/how.js；畫法和 racing/howto.js 同一套）。
const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// 三次貝茲曲線連成的車道中線：取樣成點
function path(...segs) { const o = []; for (const [a, b, c, d] of segs) for (let i = o.length ? 1 : 0; i <= 24; i++) { const t = i / 24, u = 1 - t, f = (k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]; o.push([f(0), f(1)]); } return o; }
const at = (P, k) => { const f = clamp(k, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), t = f - i, [x0, y0] = P[i], [x1, y1] = P[i + 1]; return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, a: Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2 }; };
const line = (g, P) => { g.beginPath(); for (const [x, y] of P) g.lineTo(x, y); };
function city(g) { g.fillStyle = '#171128'; g.fillRect(0, 0, 100, 100); for (let i = 0; i < 26; i++) { g.fillStyle = ['#ffcf8a', '#ff4fd8', '#3fe0ff', '#ffcf8a'][i % 4]; g.globalAlpha = 0.35; g.fillRect((i * 37) % 97, (i * 53) % 98, 3, 2.4); } g.globalAlpha = 1; }
function road(g, P) {
  g.save(); g.lineJoin = 'round'; line(g, P); g.lineWidth = 42; g.strokeStyle = '#ff4fd8'; g.stroke(); line(g, P); g.lineWidth = 39; g.strokeStyle = '#3fe0ff'; g.setLineDash([16, 16]); g.stroke(); g.setLineDash([]);
  line(g, P); g.lineWidth = 35; g.strokeStyle = '#3a3f55'; g.stroke(); line(g, P); g.lineWidth = 1.8; g.setLineDash([8, 8]); g.strokeStyle = 'rgba(255,255,255,.6)'; g.stroke(); g.restore();
}
const rain = (g, H) => { g.strokeStyle = 'rgba(190,220,255,.4)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 16; i++) { const y = ((H.still ? 0.4 : H.t * 1.6) + i * 0.618) % 1 * 112 - 6, x = (i * 43) % 100; g.moveTo(x, y); g.lineTo(x - 1.6, y + 7); } g.stroke(); };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
// 玩家的黃車（車頭朝上），兩道車燈
function car(g, x, y, a, o = {}) {
  g.save(); g.translate(x, y); g.rotate(a);
  if (!o.rival) { const gr = g.createLinearGradient(0, -12, 0, -46); gr.addColorStop(0, 'rgba(255,240,180,.6)'); gr.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-6, -11); g.lineTo(-15, -46); g.lineTo(15, -46); g.lineTo(6, -11); g.fill(); }
  g.fillStyle = '#0c0d16'; for (const [wx, wy, st] of [[-8, -7.5, 1], [8, -7.5, 1], [-8, 7.5, 0], [8, 7.5, 0]]) { g.save(); g.translate(wx, wy); g.rotate(st ? (o.steer || 0) * 0.5 : 0); rr(g, -2, -3.6, 4, 7.2, 1.5); g.fill(); g.restore(); }
  g.fillStyle = o.rival ? '#ff4d5e' : '#ffd23f'; g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1.2; rr(g, -7.6, -13, 15.2, 26, 5.5); g.fill(); g.stroke(); g.fillStyle = '#1d2540'; rr(g, -5.4, -5.5, 10.8, 12.5, 3); g.fill(); g.fillStyle = o.rival ? '#ff7a86' : '#ffe27a'; rr(g, -4.6, -1.5, 9.2, 6, 2); g.fill();
  g.fillStyle = '#fff'; g.fillRect(-6, -12.6, 3, 2); g.fillRect(3, -12.6, 3, 2); g.save(); if (o.brake) { g.shadowColor = '#ff2020'; g.shadowBlur = 9; } g.fillStyle = o.brake ? '#ff2a2a' : '#a01830'; g.fillRect(-7, 11.6, 5, o.brake ? 3.4 : 2); g.fillRect(2, 11.6, 5, o.brake ? 3.4 : 2); g.restore();
  g.restore();
}
// 和畫面上一樣的圓按鈕
function btn(g, H, x, y, r, on, ic) {
  g.fillStyle = on ? '#ff4fd8' : 'rgba(20,14,36,.8)'; g.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.65)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#fff';
  if (ic === '◀' || ic === '▶') { const d = ic === '◀' ? -1 : 1; g.beginPath(); g.moveTo(x + d * r * 0.55, y); g.lineTo(x - d * r * 0.35, y - r * 0.5); g.lineTo(x - d * r * 0.35, y + r * 0.5); g.fill(); }
  else if (ic === '↯') { g.font = `900 ${r * 1.3}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('↯', x, y + 1); }
  else H.emoji(ic, x, y + 0.5, r * 1.15);
}
const spray = (g, x, y, a, t) => { g.save(); g.fillStyle = '#bfe4ff'; for (let i = 0; i < 9; i++) { const f = (t * 3 + i / 9) % 1, s = i % 2 ? 1 : -1, d = 9 + f * 17, w = s * (6 + f * 7); g.globalAlpha = 0.9 * (1 - f); g.beginPath(); g.arc(x - Math.sin(a) * d + Math.cos(a) * w, y + Math.cos(a) * d + Math.sin(a) * w, 2.2 * (1 - f) + 0.6, 0, TAU); g.fill(); } g.restore(); };
const puddle = (g, x, y, s = 1) => { g.fillStyle = 'rgba(120,190,255,.75)'; g.beginPath(); g.ellipse(x, y, 11 * s, 7 * s, 0.3, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(x - 3 * s, y - 2 * s, 3.4 * s, 1.4 * s, 0.3, 0, TAU); g.fill(); };

const UP = path([[42, 118], [42, 80], [42, 30], [42, -18]]);
const ESS = path([[62, 112], [62, 82], [27, 84], [29, 56]], [[29, 56], [31, 26], [72, 32], [68, -12]]);
const BEND = path([[30, 114], [30, 66], [32, 32], [112, 32]]);
const HAIR = path([[28, 114], [28, 52], [26, 24], [50, 24]], [[50, 24], [74, 24], [72, 52], [72, 114]]);
export const cell = {
  // 按住 ⏫ 才會走
  gas(g, H) {
    city(g); road(g, UP); const on = H.still || H.p > 0.25, k = H.still ? 0.4 : clamp((H.p - 0.25) / 0.7, 0, 1), y = 78 - 110 * k * k; if (on) spray(g, 42, y, 0, H.t); car(g, 42, y, 0); rain(g, H);
    btn(g, H, 80, 76, 14, on, '⏫'); H.hand(83, 79, { press: on ? 1 : 0, size: 0.8 });
  },
  steer(g, H) {
    city(g); road(g, ESS); const k = H.still ? 0.3 : clamp((H.p - 0.04) / 0.9, 0, 1), q = at(ESS, k), n = at(ESS, k + 0.09), st = clamp((n.a - q.a) * 4, -1, 1), L = st < -0.12, R = st > 0.12;
    car(g, q.x, q.y, q.a, { steer: st }); rain(g, H); btn(g, H, 16, 86, 10.5, L, '◀'); btn(g, H, 42, 86, 10.5, R, '▶'); if (L || R) H.hand(L ? 18 : 44, 88, { press: 1, size: 0.65 });
  },
  brake(g, H) {
    city(g); road(g, HAIR); const p = H.still ? 0.36 : H.p, k = p < 0.25 ? p * 1.05 : p < 0.6 ? 0.2625 + (p - 0.25) * 0.42 : 0.41 + (p - 0.6) * 1.2, on = p > 0.22 && p < 0.6, q = at(HAIR, k);
    car(g, q.x, q.y, q.a, { brake: on }); rain(g, H); btn(g, H, 50, 74, 13, on, '⏬'); H.hand(53, 77, { press: on ? 1 : 0, size: 0.75 });
  },
  drift(g, H) {
    city(g); road(g, BEND); const k = H.still ? 0.58 : clamp(H.p / 0.95, 0, 1) * 0.92, q = at(BEND, k), sl = clamp((k - 0.16) / 0.2, 0, 1), on = k > 0.16;
    if (on) { g.save(); g.strokeStyle = 'rgba(210,235,255,.55)'; g.lineWidth = 3; for (const s of [-6, 6]) { g.beginPath(); for (let i = 0; i <= 12; i++) { const p = at(BEND, 0.16 + (k - 0.16) * i / 12); g.lineTo(p.x + Math.cos(p.a) * s, p.y + Math.sin(p.a) * s); } g.stroke(); } g.restore(); }
    const a = q.a + sl * 0.5; if (on) spray(g, q.x, q.y, a, H.still ? 0.3 : H.t); car(g, q.x, q.y, a, { steer: on ? -0.8 : 0 }); rain(g, H); btn(g, H, 72, 76, 14, on, '↯'); H.hand(75, 79, { press: on ? 1 : 0, size: 0.78 });
  },
  // 壓到水窪會打滑；繞過去就好
  slip(g, H) { city(g); road(g, UP); puddle(g, 42, 44, 1.2); const k = H.still ? 0.55 : clamp(H.p / 0.95, 0, 1), y = 100 - 100 * k, wob = y < 52 ? Math.sin(y * 0.5) * 0.7 : 0; if (y < 56) spray(g, 42, y, 0, H.t); car(g, 42 + wob * 9, y, wob); if (H.still || k > 0.55) H.no(84, 16); },
  round(g, H) { city(g); road(g, UP); puddle(g, 36, 44, 1); const k = H.still ? 0.55 : clamp(H.p / 0.95, 0, 1), y = 100 - 100 * k, b = Math.exp(-((y - 46) ** 2) / 520); car(g, 40 + b * 12, y, (y > 46 ? 1 : -1) * b * 0.5 * Math.min(1, Math.abs(y - 46) / 12)); if (H.still || k > 0.55) H.ok(84, 16); },
  win(g, H) {
    city(g); road(g, UP); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { g.fillStyle = (i + r) % 2 ? '#fff' : '#14161f'; g.fillRect(24.6 + i * 5.8, 24 + r * 4, 5.8, 4); }
    const k = H.still ? 0.7 : H.k(0, 0.75); car(g, 34, 104 - 62 * k, 0, { rival: 1 }); car(g, 52, 118 - 108 * k, 0); if (H.still || k > 0.8) H.emoji('🏆', 82, 24, 24);
  },
};
export const ROWS = [
  ['右手按住 ⏫，車子往前跑', [cell.gas]],
  ['左手按 ◀ ▶ 轉彎', [cell.steer]],
  ['快到彎道，先按 ⏬ 慢下來', [cell.brake]],
  ['轉彎時按 ↯，車尾甩過去', [cell.drift]],
  ['水窪會打滑，繞過去', [cell.slip, '|', cell.round]],
  ['超過別的車，第一個到終點', [cell.win, '⭐']],
];
