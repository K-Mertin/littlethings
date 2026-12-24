// 造物主之島的圖解：每一格是 100×100 的小畫布，從旁邊看島（引擎在 ../../kit/how.js）。
import { pickCell } from '../../kit/guide.js';

const SEA = 70, bump = (x, c, w) => Math.exp(-((x - c) ** 2) / (w * w));
// 島的側面：hill／pit = [中心, 寬, 高]；回傳每個 x 的地面 y
const ground = (o = {}) => (x) => {
  let y = SEA + 12 - 24 * Math.min(1, Math.max(0, Math.sin((x + 2) / 104 * Math.PI)) * 1.7);
  if (o.hill) y -= o.hill[2] * bump(x, o.hill[0], o.hill[1]);
  if (o.pit) y += o.pit[2] * bump(x, o.pit[0], o.pit[1]);
  if (o.cone) { const d = Math.abs(x - o.cone[0]) / o.cone[1]; if (d < 1) y -= o.cone[2] * (1 - d) - (d < 0.2 ? o.cone[2] * (0.2 - d) * 1.9 : 0); }
  return y;
};
const tint = (y, rock) => (rock && y < 46 ? '#3f393c' : y > SEA - 4 ? '#ecd796' : y > 40 ? '#6db84a' : y > 31 ? '#8d8a80' : '#fff');
function scene(g, H, f, o = {}) {
  H.bg(o.dark ? '#7e93a8' : '#8fcdf2', o.dark ? '#c3ced6' : '#e4f6ff');
  g.fillStyle = '#3a95cf'; g.fillRect(0, SEA, 100, 100 - SEA);
  g.fillStyle = o.rock ? '#5b4a44' : '#a97f4d'; g.beginPath(); g.moveTo(-2, 102); for (let x = -2; x <= 102; x += 2) g.lineTo(x, f(x)); g.lineTo(102, 102); g.closePath(); g.fill();
  for (let x = -2; x <= 102; x += 2) { const y = f(x); g.fillStyle = tint(y, o.rock); g.fillRect(x - 1, y, 2.3, y > SEA - 3 ? 5 : 9); }   // 表面那一層：沙、草、岩石、雪
  g.beginPath(); for (let x = -2; x <= 102; x += 2) g.lineTo(x, f(x));
  g.strokeStyle = 'rgba(40,60,40,.35)'; g.lineWidth = 1.4; g.stroke();
  g.fillStyle = 'rgba(58,149,207,.82)'; g.beginPath();   // 海水蓋在低的地方
  for (let x = -2; x <= 102; x += 2) { const y = f(x); if (y > SEA) g.rect(x - 1, SEA, 2.2, y - SEA + 0.5); } g.fill();
  if (o.trees) for (const x of o.trees) H.emoji('🌳', x, f(x) - 5, 12);
}
const up = (g, x, y) => { g.fillStyle = '#ffd23f'; g.strokeStyle = 'rgba(60,40,0,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 7, y + 1); g.lineTo(x + 2.6, y + 1); g.lineTo(x + 2.6, y + 8); g.lineTo(x - 2.6, y + 8); g.lineTo(x - 2.6, y + 1); g.lineTo(x - 7, y + 1); g.closePath(); g.fill(); g.stroke(); };
const drops = (g, x, y0, y1, w, t) => { g.strokeStyle = 'rgba(60,130,220,.9)'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 9; i++) { const k = (t * 1.6 + i * 0.62) % 1, xx = x - w / 2 + (i * 37 % 100) / 100 * w, y = y0 + (y1 - y0) * k; g.moveTo(xx, y); g.lineTo(xx - 1, y + 5); } g.stroke(); };
// 水沿著地面流：從 x0 流到 x1（k = 流到哪裡了）
const stream = (g, f, x0, x1, k, t) => { if (k <= 0) return; g.lineCap = 'round'; g.lineJoin = 'round'; for (const [w, c, d] of [[7, '#2f86c9', 0], [3, '#a8e2ff', 1]]) { g.strokeStyle = c; g.lineWidth = w; if (d) { g.setLineDash([5, 7]); g.lineDashOffset = -t * 40 * Math.sign(x1 - x0); } g.beginPath(); for (let i = 0; i <= 24; i++) { const x = x0 + (x1 - x0) * k * i / 24; g.lineTo(x, Math.min(f(x), SEA) - 1); } g.stroke(); } g.setLineDash([]); };

export const cell = {
  raise(g, H) {
    const k = H.k(0.2, 0.8), f = ground({ hill: [48, 24, 36 * k] }); scene(g, H, f, { trees: [18, 82] });
    if (!H.still && H.p > 0.15 && H.p < 0.85) { up(g, 26, 30 + Math.sin(H.t * 9) * 2); up(g, 76, 30 + Math.sin(H.t * 9) * 2); }
    H.hand(48 + (H.still ? 0 : Math.sin(H.t * 5) * 7), f(48) + 1, { press: H.still || H.p > 0.15 ? 1 : 0, size: 0.9 });
  },
  dig(g, H) {
    const k = H.k(0.2, 0.75), f = ground({ pit: [40, 17, 34 * k] }); scene(g, H, f, { trees: [76, 88] });
    H.hand(40 + (H.still ? 0 : Math.sin(H.t * 5) * 6), Math.min(f(40), SEA + 6), { press: H.still || H.p > 0.15 ? 1 : 0, size: 0.9 });
  },
  rain(g, H) {
    const x = H.still ? 50 : 34 + 32 * H.k(0.15, 0.8), f = ground({ hill: [22, 16, 20], pit: [58, 13, 17] }); scene(g, H, f, { dark: 1 });
    const w = H.k(0.25, 0.9); if (w > 0) { g.fillStyle = '#3f9fe0'; g.beginPath(); const lv = f(58) - 15 * w; for (let q = 40; q <= 76; q += 2) if (f(q) > lv) g.rect(q - 1, lv, 2.2, f(q) - lv); g.fill(); }
    H.emoji('🌧️', x, 20, 30); drops(g, x, 32, 52, 26, H.t); H.hand(x + 4, 24, { press: 1, size: 0.75 });
  },
  spring(g, H) {
    const f = ground({ hill: [32, 20, 26] }), hit = H.still || H.p > 0.3; scene(g, H, f, { trees: [66] });
    stream(g, f, 32, 97, H.k(0.32, 0.8), H.t); if (hit) H.emoji('💧', 32, f(32) - 6, 16); H.tap(32, f(32) + 1, { at: 0.26, size: 0.85 });
  },
  volcano(g, H) {
    const k = H.k(0.12, 0.6), f = ground({ cone: [48, 34, 40 * k] }); scene(g, H, f, { rock: k > 0.3 });
    if (k > 0.7) { const a = H.still ? 1 : H.k(0.5, 0.7), top = f(48); g.strokeStyle = '#ff6a1f'; g.lineWidth = 4 * a; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(48 + s * 6, f(48 + s * 7)); g.lineTo(48 + s * (6 + 14 * a), f(48 + s * (6 + 14 * a))); g.stroke(); } g.fillStyle = '#ffb02e'; g.beginPath(); g.ellipse(48, top, 6, 3, 0, 0, 7); g.fill(); for (let i = 0; i < 5; i++) { const q = ((H.still ? 0.4 : H.t) * 1.1 + i / 5) % 1; g.fillStyle = `rgba(70,64,70,${0.5 * (1 - q) * a})`; g.beginPath(); g.arc(48 + Math.sin(i * 9) * 5 * q, top - 4 - q * 22, 3 + q * 6, 0, 7); g.fill(); g.fillStyle = `rgba(255,120,30,${(1 - q) * a})`; g.beginPath(); g.arc(48 + Math.sin(i * 5) * 22 * q, top - 26 * q + 40 * q * q, 1.8, 0, 7); g.fill(); } }
    H.hand(56, 72, { press: 1, size: 0.9 });
  },
  village(g, H) {
    const f = ground({ hill: [20, 16, 24] }); scene(g, H, f); stream(g, f, 20, 60, 1, H.t); g.fillStyle = '#3f9fe0'; g.beginPath(); g.ellipse(56, f(56), 9, 3.4, 0, 0, 7); g.fill();
    [[76, 18, 0.3], [88, 13, 0.5], [68, 12, 0.65], [82, 11, 0.8]].forEach(([x, s, t]) => { const a = H.still ? 1 : Math.min(1, Math.max(0, (H.p - t) * 9)); if (a > 0) H.emoji('🏠', x, f(x) - s * 0.34 * a, s * a); });
    if (H.p < 0.62 || H.still) H.tap(76, f(76), { at: 0.26, size: 0.8 });
  },
  zoom(g, H) {
    const k = H.still ? 1 : 0.5 - 0.5 * Math.cos(H.p * Math.PI * 2), s = 0.55 + 0.6 * k; H.bg('#2d7fb8', '#3a95cf');
    g.save(); g.translate(50, 44); g.scale(s, s); g.fillStyle = '#ecd796'; g.beginPath(); g.ellipse(0, 0, 40, 32, 0.2, 0, 7); g.fill(); g.fillStyle = '#74bd4c'; g.beginPath(); g.ellipse(0, -1, 34, 26, 0.2, 0, 7); g.fill(); g.fillStyle = '#8d8a72'; g.beginPath(); g.moveTo(-14, 6); g.lineTo(-2, -18); g.lineTo(12, 6); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-6, -10); g.lineTo(-2, -18); g.lineTo(3, -10); g.fill(); g.restore();
    const d = 9 + 21 * k; H.hand(50 - d, 48 + d * 0.5, { press: 1, size: 0.7, a: 0.5 }); H.hand(50 + d, 48 - d * 0.5, { press: 1, size: 0.7 });
  },
  pan(g, H) {
    const x = H.still ? 12 : -18 + 36 * H.k(0.2, 0.7); H.bg('#2d7fb8', '#3a95cf');
    g.save(); g.translate(50 + x, 42); g.fillStyle = '#ecd796'; g.beginPath(); g.ellipse(0, 0, 32, 24, 0, 0, 7); g.fill(); g.fillStyle = '#74bd4c'; g.beginPath(); g.ellipse(0, -1, 27, 19, 0, 0, 7); g.fill(); g.restore();
    H.emoji('🌳', 40 + x, 38, 13); H.emoji('🌳', 58 + x, 42, 13); H.hand(50 + x, 52, { press: 1, size: 0.85 });
  },
};
export const pick = { rain: pickCell(['⛏️', '🌧️', '💧']), raise: pickCell(['✋', '⛰️', '⛏️']), dig: pickCell(['⛰️', '⛏️', '🌧️']), spring: pickCell(['🌧️', '💧', '🧹']), volcano: pickCell(['🧹', '🌋', '🏘️']), village: pickCell(['🌋', '🏘️', '☀️']), look: pickCell(['✋', '⛰️', '⛏️'], 0) };
export const ROWS = [
  ['按住島上拖一拖，地面長高變成山', [pick.raise, cell.raise]],
  ['挖深一點，海水就流進來', [pick.dig, cell.dig]],
  ['山上點一下放泉水，水會自己流到海裡', [pick.spring, cell.spring]],
  ['下大雨，低的地方積成湖', [pick.rain, cell.rain]],
  ['按住不放，長出噴火的火山', [pick.volcano, cell.volcano]],
  ['在河邊、湖邊蓋村莊，房子會變多', [pick.village, cell.village]],
  ['兩根手指：張開放大，合起來縮小', [cell.zoom]],
  ['✋ 拖著地圖走', [pick.look, cell.pan]],
];
