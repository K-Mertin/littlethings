// 沙之實驗室的圖解：每一格是 100×100 的小畫布，用一粒一粒的小方塊畫（引擎在 ../../kit/how.js）。
import { pickCell } from '../../kit/guide.js';

const S = 3.4, rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return v - Math.floor(v); };   // 固定的亂數：每粒顏色不同但不會閃
const px = (g, x, y, cols) => { g.fillStyle = cols[Math.floor(rnd(Math.round(x / S), Math.round(y / S)) * cols.length)]; g.fillRect(x, y, S + 0.3, S + 0.3); };
const SAND = ['#f0c869', '#e6b955', '#d9a744', '#f7d886'], WATER = ['#3f8ef5', '#4a98fa', '#3a86ea'], LAVA = ['#ff7a1f', '#ff5a12', '#ffb02e'], STONE = ['#7d8594', '#6d7585', '#8d95a3'], WOOD = ['#8a5a32', '#7a4e2a', '#99683d'], LEAF = ['#4fb84a', '#3fa53c', '#66c95e'], WALL = ['#9aa4bd', '#858fa9'], ICE = ['#c8f0ff', '#aee4fb', '#dff7ff'], SEED = ['#b98a4a', '#a5763a'];
// 一塊區域填滿：inside(x, y) 為真的格子。每種材料先做一張一粒一粒的花紋，一列一列填（比一格一格畫省很多）
const tex = new Map();
function pattern(g, cols) {
  let c = tex.get(cols);
  if (!c) { c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { q.fillStyle = cols[Math.floor(rnd(x, y) * cols.length)]; q.fillRect(x * 4, y * 4, 4, 4); } tex.set(cols, c); }
  const p = g.createPattern(c, 'repeat'); p.setTransform(new DOMMatrix().scale(S / 4)); return p;
}
function fill(g, cols, x0, y0, x1, y1, inside) {
  g.fillStyle = pattern(g, cols); g.beginPath();
  for (let y = y0; y < y1; y += S) {
    if (!inside) { g.rect(x0, y, x1 - x0, S + 0.2); continue; }
    let from = null;
    for (let x = x0; x < x1 + S; x += S) { const on = x < x1 && inside(x, y); if (on && from == null) from = x; else if (!on && from != null) { g.rect(from, y, x - from, S + 0.2); from = null; } }
  }
  g.fill();
}
const back = (g, H) => { H.bg('#141d3c', '#26305c'); fill(g, WALL, 0, 92, 100, 100); };
// 從手指往下掉的顆粒
function fall(g, H, x, y0, y1, cols, w = 9) { for (let i = 0; i < 16; i++) { const k = ((H.still ? 0.3 : H.t * 1.5) + i * 0.618) % 1, y = y0 + (y1 - y0) * k * k; if (y < y1) px(g, x + (rnd(i, 3) - 0.5) * w, y, cols); } }
const pile = (g, cx, base, h, cols, slope = 0.75) => { if (h > 1) fill(g, cols, cx - h / slope, base - h, cx + h / slope, base, (x, y) => (base - y) < h - Math.abs(x + S / 2 - cx) * slope); };
const cup = (g, x0, y0, x1, y1) => { fill(g, WALL, x0, y0, x0 + S, y1); fill(g, WALL, x1 - S, y0, x1, y1); fill(g, WALL, x0, y1 - S, x1, y1); };
const flame = (g, x, y, s, t) => { for (let i = 0; i < 7; i++) { const k = (t * 1.8 + i * 0.37) % 1; g.fillStyle = ['#ffd23f', '#ff8a1f', '#ff4a12'][Math.floor(k * 3)]; g.globalAlpha = 1 - k * 0.7; const r = s * (1 - k) * 0.55 + 1; g.fillRect(x + (rnd(i, 8) - 0.5) * s - r / 2, y - k * s * 1.8, r, r); } g.globalAlpha = 1; };

export const cell = {
  sand(g, H) { back(g, H); const k = H.k(0.1, 0.95), x = 50 + (H.still ? 0 : Math.sin(H.t * 4) * 5); fall(g, H, x, 26, 92 - 34 * k, SAND); pile(g, 50, 92, 36 * k, SAND); H.hand(x, 22, { press: 1, size: 0.85 }); },
  water(g, H) { back(g, H); const k = H.k(0.15, 0.95), x = 46; cup(g, 14, 50, 82, 94); fall(g, H, x, 26, 90 - 32 * k, WATER); fill(g, WATER, 17.4, 90 - 32 * k, 78, 90, (q, y) => y > 90 - 32 * k + (H.still ? 0 : Math.sin(q * 0.2 + H.t * 6))); H.hand(x, 22, { press: 1, size: 0.85 }); },
  stone(g, H) {
    back(g, H); cup(g, 10, 60, 90, 94); const k = H.still ? 0.6 : H.k(0.3, 0.9), top = 70; fill(g, LAVA, 13.4, top, 86, 90, (x, y) => !((y - top) < 20 * k - Math.abs(x - 50) * 0.35)); fill(g, STONE, 13.4, top, 86, 90, (x, y) => (y - top) < 20 * k - Math.abs(x - 50) * 0.35);
    if (H.still || H.p > 0.12) { fall(g, H, 50, 26, top, WATER); g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const q = (H.t * 0.9 + i / 5) % 1; g.globalAlpha = 0.35 * (1 - q) * Math.min(1, k * 4); g.beginPath(); g.arc(50 + (i - 2) * 13, top - q * 30, 4 + q * 5, 0, 7); g.fill(); } g.globalAlpha = 1; } H.hand(50, 22, { press: 1, size: 0.8 });
  },
  grow(g, H) {
    back(g, H); const k = H.still ? 1 : H.k(0.3, 0.9); fill(g, SAND, 0, 84, 100, 92); for (const [x, h] of [[24, 34], [50, 48], [76, 38]]) { px(g, x, 81, SEED); px(g, x + S, 81, SEED); const n = h * k; for (let y = 0; y < n; y += S) { px(g, x + Math.sin(y * 0.16 + x) * 3, 81 - y, LEAF); if (y > 8 && Math.round(y / S) % 4 === 0) { px(g, x - 5, 81 - y, LEAF); px(g, x + 6, 80 - y, LEAF); } } if (k > 0.8) { const y = 81 - n; g.fillStyle = ['#ff7ab8', '#ffd23f', '#b58aff'][Math.round(x / 26) % 3]; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.fillRect(x + dx * 4.4 - 1, y + dy * 4.4 - 2, 5.4, 5.4); g.fillStyle = '#fff6c0'; g.fillRect(x - 0.6, y - 1.8, 4.6, 4.6); } }
    if (H.p < 0.62 && !H.still) { const x = 26 + 48 * H.k(0.05, 0.55); fall(g, H, x, 22, 80, WATER, 14); H.hand(x, 18, { press: 1, size: 0.75 }); }
  },
  burn(g, H) { back(g, H); const k = H.still ? 0.3 : H.k(0.35, 1); fill(g, WOOD, 26, 52 + 40 * k * 0.9, 76, 92, (x) => x > 26 + 14 * k); fill(g, WOOD, 20, 44, 82, 52, () => k < 0.12); if (H.p > 0.25 || H.still) for (const x of [32, 46, 60, 72]) flame(g, x, 54 + 36 * k, 20, H.t + x); H.hand(30, 46, { press: H.p > 0.2 ? 1 : 0, size: 0.85, alpha: H.p > 0.6 ? 0.35 : 1 }); H.emoji('🔥', 24, 30, H.p < 0.5 || H.still ? 20 : 1); },
  ice(g, H) { back(g, H); cup(g, 12, 52, 88, 94); const k = H.still ? 0.65 : H.k(0.2, 0.9); fill(g, WATER, 15.4, 62, 84, 90); fill(g, ICE, 15.4, 62, 84, 90, (x) => Math.abs(x - 50) < 36 * k + rnd(x, 1) * 5); fall(g, H, 50, 26, 62, ICE); H.hand(50, 22, { press: 1, size: 0.8 }); },
  erase(g, H) { back(g, H); const x = H.still ? 62 : 14 + 68 * H.k(0.15, 0.8); fill(g, WALL, 10, 58, 92, 72, (q) => q > x); H.emoji('🧽', x, 65, 24); H.hand(x + 6, 70, { press: 1, size: 0.8 }); },
  // 關卡：畫一道石牆，水就順著流進杯子
  level(g, H) {
    back(g, H); const k = H.k(0.12, 0.42), w = H.still ? 1 : H.k(0.45, 0.95), line = (x) => 42 + (x - 14) * 0.42; H.emoji('🚰', 22, 16, 20); cup(g, 66, 66, 94, 94);
    fill(g, WALL, 12, 40, 12 + 54 * k, 76, (x, y) => Math.abs(y - line(x)) < 3.4);
    if (H.still || w > 0) { fall(g, H, 24, 26, line(24) - 4, WATER, 4); for (let i = 0; i < 14; i++) { const q = (H.t * 0.8 + i / 14) % 1; if (q < w * 2) px(g, 24 + 44 * q, line(24 + 44 * q) - 6 - rnd(i, 2) * 3, WATER); } fill(g, WATER, 69.4, 90 - 20 * w, 90, 90); } else fall(g, H, 24, 26, 90, WATER, 4);
    if (H.p < 0.46 && !H.still) H.hand(12 + 54 * k, line(12 + 54 * k), { press: 1, size: 0.8 }); if (H.still || w > 0.9) H.star(80, 48, 12);
  },
};
export const pick = { sand: pickCell(['🏖️', '💧', '🌋'], 0), water: pickCell(['🏖️', '💧', '🌋']), seed: pickCell(['🌋', '🌱', '🛢️']), fire: pickCell(['🛢️', '🔥', '🧊']), ice: pickCell(['🔥', '🧊', '🪵']), erase: pickCell(['🕳️', '🧽'], 1), wall: pickCell(['🪵', '🧱', '🚰']) };
export const ROWS = [
  ['選沙子，按住畫面倒下去，堆成小山', [pick.sand, cell.sand]],
  ['水會往低的地方流，用牆圍起來就變水池', [pick.water, cell.water]],
  ['撒種子，再澆水，會長大開花', [pick.seed, cell.grow]],
  ['水倒在岩漿上，變成石頭', [pick.water, cell.stone]],
  ['火會燒掉木頭、油和植物', [pick.fire, cell.burn]],
  ['冰塊讓水結冰', [pick.ice, cell.ice]],
  ['畫錯了？用橡皮擦擦掉', [pick.erase, cell.erase]],
  ['「關卡」：畫一道石牆，讓水流進杯子就過關', [pick.wall, cell.level, '⭐']],
];
