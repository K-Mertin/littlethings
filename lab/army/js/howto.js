// 萬軍對決的圖解：每一格是 100×100 的小畫布，從上面斜斜看草地上的小兵（引擎在 ../../kit/how.js）。藍色是我們、紅色是敵人。
import { pickCell } from '../../kit/guide.js';

const TAU = Math.PI * 2, BLUE = ['#3f7be8', '#2a55b0'], RED = ['#e0483f', '#9c2a26'], clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
function field(g, H) { H.bg('#86b35a', '#6f9c48'); g.fillStyle = 'rgba(50,90,30,.35)'; for (let i = 0; i < 18; i++) g.fillRect((i * 37) % 98, (i * 59) % 96, 2.4, 1.2); }
// 一個小兵：身體、頭、武器（sword 劍盾、bow 弓、spear 長槍、cav 騎馬）
function man(g, x, y, c, t, kind = 'sword', face = -1) {
  const b = Math.abs(Math.sin(t)) * 1.2; g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x, y + 4.6, kind === 'cav' ? 7 : 4, 1.6, 0, 0, TAU); g.fill(); y -= b;
  if (kind === 'cav') { g.fillStyle = '#7a4e2a'; g.beginPath(); g.ellipse(x, y + 1, 7, 3.6, 0, 0, TAU); g.fill(); g.fillRect(x - 5, y + 2, 1.7, 4); g.fillRect(x + 3.4, y + 2, 1.7, 4); g.beginPath(); g.ellipse(x + 7, y - 2.4, 2.8, 1.9, -0.7, 0, TAU); g.fill(); y -= 4.4; }
  g.fillStyle = c[0]; g.strokeStyle = c[1]; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x - 3, y + 4); g.lineTo(x - 2.2, y - 2); g.lineTo(x + 2.2, y - 2); g.lineTo(x + 3, y + 4); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#f2c79a'; g.beginPath(); g.arc(x, y - 3.8, 2.2, 0, TAU); g.fill(); g.fillStyle = '#b9c0cc'; g.beginPath(); g.arc(x, y - 4.5, 2.3, Math.PI, 0); g.fill();
  g.strokeStyle = kind === 'spear' ? '#7a5230' : '#eef2f8'; g.lineWidth = 1.1; g.beginPath(); if (kind === 'bow') { g.strokeStyle = '#6b431f'; g.arc(x + 2.6, y, 3.6, -1.2, 1.2); } else if (kind === 'spear') { g.moveTo(x + 3, y + 4); g.lineTo(x + 3, y + 10 * face); } else { g.moveTo(x + 3, y + 1); g.lineTo(x + 4.4, y + 6 * face); } g.stroke();
  if (kind === 'sword') { g.fillStyle = '#ffd86a'; g.strokeStyle = c[1]; g.lineWidth = 0.7; g.beginPath(); g.arc(x - 3, y + 1, 2.1, 0, TAU); g.fill(); g.stroke(); }
}
// 一隊：cols × rows 的方陣，走路時會動
function squad(g, x, y, c, t, o = {}) {
  const cols = o.cols || 4, rows = o.rows || 2, sx = o.kind === 'cav' ? 15 : 9; const n = Math.ceil(cols * rows * (o.left == null ? 1 : o.left));
  if (o.sel) { g.strokeStyle = '#ffe066'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(x, y + 2, cols * sx * 0.5 + 6, rows * 5 + 6, 0, 0, TAU); g.stroke(); }
  for (let i = 0; i < n; i++) man(g, x + ((i % cols) - (cols - 1) / 2) * sx, y + (Math.floor(i / cols) - (rows - 1) / 2) * 9, c, o.walk ? t * 11 + i : 0, o.kind, o.face);
}
const clash = (g, H, x, y) => { for (let i = 0; i < 4; i++) H.spark(x + Math.cos(i * 1.9 + Math.floor(H.t * 7)) * 13, y + Math.sin(i * 2.3 + Math.floor(H.t * 7)) * 6, 4 + (i % 2) * 2); };

export const cell = {
  select(g, H) { field(g, H); const on = H.still || H.p > 0.36; squad(g, 30, 34, BLUE, 0, { cols: 3 }); squad(g, 62, 62, BLUE, 0, { cols: 4, sel: on }); H.tap(64, 66, { at: 0.34, size: 0.8 }); },
  move(g, H) { field(g, H); const k = H.still ? 0.55 : H.k(0.36, 0.92), y = 80 - 46 * k; if (H.still || H.p > 0.3) { g.strokeStyle = '#ffe066'; g.lineWidth = 2; g.setLineDash([4, 3]); g.strokeRect(29, 24, 42, 20); g.setLineDash([]); } squad(g, 50, y, BLUE, H.t, { sel: 1, walk: k > 0 && k < 1 }); if (H.p < 0.62 || H.still) H.tap(52, 34, { at: 0.28, size: 0.8 }); },
  line(g, H) { field(g, H); const k = H.k(0.12, 0.5), m = H.still ? 1 : H.k(0.56, 0.85); const pos = [[34, 82, 18], [50, 82, 50], [66, 82, 82]]; pos.forEach(([x0, y0, x1]) => squad(g, x0 + (x1 - x0) * m, y0 - 32 * m, BLUE, H.t, { cols: 3, rows: 1, walk: m > 0 && m < 1 })); g.strokeStyle = '#ffe066'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(12, 38); g.lineTo(12 + 76 * k, 38); g.stroke(); if (H.p < 0.56 || H.still) H.hand(12 + 76 * k, 39, { press: 1, size: 0.75 }); },
  fight(g, H) { field(g, H); const k = H.still ? 1 : H.k(0.05, 0.5), after = H.still ? 0.3 : clamp((H.p - 0.5) / 0.45); squad(g, 50, 22 + 18 * k, RED, H.t, { walk: 1, face: 1, left: 1 - after * 0.9 }); squad(g, 50, 84 - 25 * k, BLUE, H.t + 1, { walk: 1, left: 1 - after * 0.2 }); if (k >= 1) clash(g, H, 50, 49); },
  bow(g, H) { field(g, H); squad(g, 50, 84, BLUE, 0, { kind: 'bow' }); const hit = H.still ? 0.4 : clamp((H.p - 0.5) / 0.4); squad(g, 50, 22, RED, H.t, { kind: 'cav', cols: 3, rows: 1, face: 1, left: 1 - hit * 0.7 }); g.strokeStyle = '#fff6d8'; g.lineWidth = 1.6; for (let i = 0; i < 5; i++) { const q = ((H.still ? 0.45 : H.t * 0.9) + i * 0.11) % 1, x = 34 + i * 8, y = 78 - 52 * q, a = Math.sin(q * Math.PI) * 5; g.beginPath(); g.moveTo(x, y - a); g.lineTo(x, y - a - 7); g.stroke(); } },
  spear(g, H) { field(g, H); const k = H.k(0.05, 0.5), stop = H.still || k >= 1; squad(g, 50, 74, BLUE, 0, { kind: 'spear', cols: 5 }); squad(g, 50, 10 + 38 * k, RED, H.t, { kind: 'cav', cols: 3, rows: 1, walk: !stop, face: 1, left: stop ? 0.4 : 1 }); if (stop) { clash(g, H, 50, 56); H.ok(86, 14); } },
  pan(g, H) { const w = H.still ? 0.6 : Math.sin(H.p * TAU); field(g, H); g.save(); g.translate(w * 18, 0); H.emoji('🌲', 18, 24, 18); H.emoji('🌲', 86, 40, 16); squad(g, 50, 40, BLUE, 0, { cols: 3 }); g.restore(); H.hand(50 + w * 18, 72, { press: 1, size: 0.8 }); },
  zoom(g, H) { field(g, H); const k = H.still ? 1 : 0.5 - 0.5 * Math.cos(H.p * TAU), s = 0.6 + 0.65 * k; g.save(); g.translate(50, 36); g.scale(s, s); squad(g, 0, 0, BLUE, 0); g.restore(); const d = 9 + 21 * k; H.hand(50 - d, 62 + d * 0.4, { press: 1, size: 0.7, a: 0.5 }); H.hand(50 + d, 62 - d * 0.4, { press: 1, size: 0.7 }); },
};
export const pick = { all: pickCell(['👥', '⚔️', '🏹'], 0), go: pickCell(['📏', '📯']), charge: pickCell(['📏', '🚩', '✋']), line: pickCell(['🐎', '📏', '📯']) };
export const ROWS = [
  ['點一隊藍色的士兵，或按 👥 全部都選', [cell.select, pick.all]],
  ['再點地上，他們就走過去', [cell.move]],
  ['準備好了，按 📯 開戰', [pick.go, cell.fight]],
  ['打到一半按 🚩，大家往前衝', [pick.charge, '⭐']],
  ['按 📏，在地上拖一條線，隊伍排成一排', [pick.line, cell.line]],
  ['長槍兵擋住騎兵，弓箭手站遠遠地射', [cell.spear, '|', cell.bow]],
  ['一根手指移動畫面，兩根手指放大縮小', [cell.pan, '|', cell.zoom]],
];
