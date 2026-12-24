// 銀河建造師的圖解：每一格是 100×100 的小畫布（引擎在 ../../kit/how.js）。
import { pickCell } from '../../kit/guide.js';

const TAU = Math.PI * 2, R = (i, k = 1) => { const v = Math.sin(i * 91.7 + k * 47.3) * 43758.5; return v - Math.floor(v); };
function sky(g, H) { H.bg('#0a0718', '#1a1038'); g.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { g.globalAlpha = 0.2 + R(i, 3) * 0.5; g.fillRect(R(i) * 100, R(i, 2) * 100, 1.2, 1.2); } g.globalAlpha = 1; }
// 兩條旋臂的小星系；tilt = 從旁邊看的扁度、pull = 往 [x, y] 被吸過去的程度
function spiral(g, x, y, r, a, o = {}) {
  const c = o.col || ['#ffd9a0', '#9fc2ff', '#ff9fd0'], n = o.n || 90, tl = o.tilt == null ? 0.6 : o.tilt; g.save(); g.translate(x, y);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.5); gr.addColorStop(0, 'rgba(255,235,190,.95)'); gr.addColorStop(1, 'rgba(255,210,140,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, r * 0.5, r * 0.5 * Math.max(tl, 0.35), 0, 0, TAU); g.fill();
  for (let i = 0; i < n; i++) { const k = i / n, d = r * (0.12 + 0.88 * k), an = a + (i % 2) * Math.PI + k * 4.2 + (R(i, 5) - 0.5) * 0.7; let px = Math.cos(an) * d, py = Math.sin(an) * d * tl; if (o.pull) { const q = o.pull[2] * k; px += (o.pull[0] - x - px) * q; py += (o.pull[1] - y - py) * q; } g.fillStyle = c[k < 0.3 ? 0 : 1 + i % 2]; g.fillRect(px - 0.9, py - 0.9, 1.9, 1.9); }
  g.restore();
}
const sun = (g, x, y, r) => { const gr = g.createRadialGradient(x, y, r * 0.3, x, y, r * 2.4); gr.addColorStop(0, 'rgba(255,200,90,.9)'); gr.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.4, 0, TAU); g.fill(); g.fillStyle = '#ffcc55'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const planet = (g, x, y, r = 5) => { g.fillStyle = '#5aa8ff'; g.strokeStyle = '#d5e8ff'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#6fd07a'; g.beginPath(); g.arc(x - 1.4, y - 1, r * 0.42, 0, TAU); g.fill(); };
const trail = (g, x, y, r, a0, a1) => { g.strokeStyle = 'rgba(130,190,255,.75)'; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, r, Math.min(a0, a1), Math.max(a0, a1)); g.stroke(); };
// 往後拉、放開：回傳現在拉多長（0–1）和放開了沒
const sling = (g, H, x, y, len) => { const pull = H.still ? 1 : H.k(0.08, 0.3), gone = !H.still && H.p > 0.38; if (!gone) { g.strokeStyle = '#ffd23f'; g.lineWidth = 2.5; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + len * pull); g.stroke(); g.setLineDash([]); if (pull > 0.3) H.arrow(x, y - 7, x, y - 7 - 16 * pull * len / 24, { color: '#ffd23f', width: 3.5, head: 8 }); } return { pull, gone }; };

export const cell = {
  look(g, H) { sky(g, H); const w = H.still ? 0.4 : Math.sin(H.p * TAU); spiral(g, 50, 42, 36, (H.still ? 0 : H.t * 0.4) + w * 0.9, { tilt: 0.55 + w * 0.4 }); g.strokeStyle = '#ffd23f'; g.setLineDash([1, 6]); g.lineCap = 'round'; g.lineWidth = 3; g.beginPath(); g.moveTo(26, 74); g.lineTo(74, 88); g.stroke(); g.setLineDash([]); H.hand(50 + w * 24, 80 + w * 7, { press: 1, size: 0.72 }); },
  collide(g, H) { sky(g, H); const k = H.still ? 0.6 : H.k(0.05, 0.75), d = 30 * (1 - k); const x0 = 50 - d, x1 = 50 + d; spiral(g, x0, 50 - d * 0.25, 22, H.t * 1.4, { n: 60, pull: [x1, 60, k * 0.35] }); spiral(g, x1, 50 + d * 0.25, 22, -H.t * 1.4, { n: 60, pull: [x0, 36, k * 0.35], col: ['#ffe9c0', '#ff9f7a', '#ffc36b'] }); if (k > 0.75) for (let i = 0; i < 5; i++) H.spark(50 + Math.cos(i * 1.3 + H.t) * 20, 50 + Math.sin(i * 1.3 + H.t) * 15, 5); },
  place(g, H) { sky(g, H); const k = H.k(0.15, 0.5), rel = H.still || H.p > 0.56, m = H.still ? 0 : Math.max(0, (H.p - 0.56) / 0.44), x = 28 + m * 34, y = 60 - m * 22; if (rel) spiral(g, x, y, 24, H.t * 1.5, { n: 70 }); if (!rel || H.still) { H.arrow(28, 60, 28 + 30 * k, 60 - 19 * k, { color: '#ffd23f', width: 4, head: 9 }); H.hand(28 + 30 * k, 60 - 19 * k, { press: 1, size: 0.8 }); } },
  hole(g, H) { sky(g, H); const k = H.still ? 0.45 : H.k(0.05, 0.95), x = 88 - 40 * k; spiral(g, 40, 50, 34, H.t * 1.1, { pull: [x, 46, k * 0.8] }); g.fillStyle = '#000'; g.strokeStyle = '#ffb35a'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, 46, 9, 9, 0, 0, TAU); g.fill(); g.stroke(); g.strokeStyle = 'rgba(255,200,120,.6)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, 46, 17, 5, -0.3, 0, TAU); g.stroke(); },
  zoom(g, H) { sky(g, H); const k = H.still ? 1 : 0.5 - 0.5 * Math.cos(H.p * TAU); spiral(g, 50, 42, 18 + 24 * k, 0.4, {}); const d = 9 + 21 * k; H.hand(50 - d, 52 + d * 0.5, { press: 1, size: 0.7, a: 0.5 }); H.hand(50 + d, 52 - d * 0.5, { press: 1, size: 0.7 }); },
  // 往旁邊丟，剛剛好：繞太陽一圈
  sling(g, H) { sky(g, H); sun(g, 42, 42, 8); const s = sling(g, H, 76, 42, 26), a = s.gone ? -((H.p - 0.38) / 0.58) * TAU : 0; if (s.gone) { trail(g, 42, 42, 34, a, 0); planet(g, 42 + Math.cos(a) * 34, 42 + Math.sin(a) * 34); if (H.p > 0.9) H.ok(86, 86); } else { planet(g, 76, 42); H.hand(76, 42 + 26 * s.pull, { press: 1, size: 0.8 }); } if (H.still) { trail(g, 42, 42, 34, -5, 0); H.ok(14, 86); } },
  slow(g, H) { sky(g, H); sun(g, 34, 46, 8); const s = sling(g, H, 78, 46, 9), k = s.gone ? Math.min(1, (H.p - 0.38) / 0.4) : 0; if (k < 1) planet(g, 78 - 44 * k * k, 46 - Math.sin(k * 3) * 9); else H.emoji('💥', 34, 46, 26); if (!s.gone) H.hand(78, 46 + 9 * s.pull, { press: 1, size: 0.75 }); if (k >= 1 || H.still) H.no(84, 84); },
  fast(g, H) { sky(g, H); sun(g, 34, 56, 8); const s = sling(g, H, 72, 52, 40), k = s.gone ? Math.min(1, (H.p - 0.38) / 0.35) : 0; if (k > 0) { g.strokeStyle = 'rgba(130,190,255,.75)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(72, 52); g.quadraticCurveTo(70, 20, 72 - 14 * k, 52 - 70 * k); g.stroke(); } if (k < 1) planet(g, 72 - 14 * k * k, 52 - 70 * k); if (!s.gone) H.hand(72, 52 + 40 * s.pull, { press: 1, size: 0.75 }); if (k >= 1 || H.still) H.no(84, 16); },
};
export const pick = { collide: pickCell(['🌀', '💥', '🍽️']), place: pickCell(['👆', '🌀', '🕳️']), hole: pickCell(['🌀', '🕳️']) };
export const ROWS = [
  ['拖一拖，從不同的方向看星系', [cell.look]],
  ['換場景：讓兩個星系撞在一起', [pick.collide, cell.collide]],
  ['選 🌀，按住拖一下再放開，星系就往那邊飛', [pick.place, cell.place]],
  ['選 🕳️ 放黑洞，把星星吸過去', [pick.hole, cell.hole]],
  ['兩根手指：張開放大，合起來縮小', [cell.zoom]],
  ['軌道任務：從行星往後拉、放開，像彈弓一樣', [cell.sling, '⭐']],
  ['拉太短會掉進太陽，拉太長會飛走', [cell.slow, '|', cell.fast]],
];
