// 星塵彈幕的圖解：每一格是 100×100 的小畫布（引擎在 ../../kit/how.js）。
const TAU = Math.PI * 2;
function sky(g, H) { H.bg('#2a1248', '#0b0620'); g.fillStyle = '#fff'; for (let i = 0; i < 16; i++) { const y = (i * 37 + (H.still ? 0 : H.t * (20 + i % 3 * 12))) % 104; g.globalAlpha = 0.25 + (i % 4) * 0.15; g.fillRect((i * 61) % 100, y, 1.4, 1.4 + i % 3); } g.globalAlpha = 1; }
// 玩家的戰機（從上面看，機頭朝上），中間的白點就是會被打到的地方
function ship(g, x, y, o = {}) {
  g.save(); g.translate(x, y); g.scale(o.s || 1, o.s || 1); g.rotate(o.a || 0);
  g.fillStyle = '#ffb02e'; g.beginPath(); g.moveTo(-3, 9); g.lineTo(3, 9); g.lineTo(0, 15 + Math.random() * 3); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 1; g.lineJoin = 'round'; g.fillStyle = '#4b8dff'; g.beginPath(); g.moveTo(0, -3); g.lineTo(13, 8); g.lineTo(4, 7); g.lineTo(0, 10); g.lineTo(-4, 7); g.lineTo(-13, 8); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#dfe9ff'; g.beginPath(); g.moveTo(0, -13); g.quadraticCurveTo(5, -2, 3.4, 9); g.lineTo(-3.4, 9); g.quadraticCurveTo(-5, -2, 0, -13); g.fill(); g.stroke();
  if (o.dot !== false) { g.fillStyle = '#ff4fa3'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 2.5, 0, TAU); g.fill(); }
  g.restore();
}
const shots = (g, x, y, t) => { g.fillStyle = '#7ff0ff'; for (let i = 0; i < 5; i++) { const yy = y - 16 - ((t * 90 + i * 16) % 80); if (yy > -6) for (const s of [-3, 3]) g.fillRect(x + s - 1, yy, 2, 8); } };
const ball = (g, x, y, r = 4, c = '#ff5ab0') => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 0.5, 0, TAU); g.fill(); };
function foe(g, x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#ff5a4a'; g.strokeStyle = '#ffd0c8'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, 0, 13, 7, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ffd447'; g.beginPath(); g.arc(0, -1, 5, 0, TAU); g.fill(); g.fillStyle = '#4a1010'; for (const k of [-2, 2]) { g.beginPath(); g.arc(k, -1, 1.1, 0, TAU); g.fill(); } g.restore(); }
const boom = (g, x, y, k) => { if (k <= 0 || k >= 1) return; g.save(); g.globalAlpha = 1 - k; for (let i = 0; i < 10; i++) { const a = i * TAU / 10; g.fillStyle = i % 2 ? '#ffd447' : '#ff8a2a'; g.beginPath(); g.arc(x + Math.cos(a) * 22 * k, y + Math.sin(a) * 22 * k, 3.4 * (1 - k) + 1, 0, TAU); g.fill(); } g.restore(); };
const gem = (g, x, y, c) => { g.save(); g.shadowColor = c; g.shadowBlur = 7; g.fillStyle = c; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.restore(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(x - 2, y - 2, 1.9, 0, TAU); g.fill(); };

export const cell = {
  // 手指在下面拖，戰機在上面跟著走，自己一直開火
  move(g, H) {
    sky(g, H); const w = H.still ? 0.8 : Math.sin(H.p * TAU), x = 50 + w * 25; foe(g, 50 + Math.sin((H.still ? 0 : H.t) * 2) * 6, 12, 0.8);
    shots(g, x, 50, H.t); ship(g, x, 50, { a: H.still ? 0 : Math.cos(H.p * TAU) * 0.22 });
    g.strokeStyle = '#ffd23f'; g.setLineDash([1, 6]); g.lineCap = 'round'; g.lineWidth = 3; g.beginPath(); g.moveTo(25, 78); g.lineTo(75, 78); g.stroke(); g.setLineDash([]); H.hand(x, 77, { press: 1, size: 0.8 });
  },
  // 子彈打到白點才算中彈
  dodge(g, H) {
    sky(g, H); const p = H.still ? 0.55 : H.p, k = H.still ? 1 : H.k(0.2, 0.5), x = 50 - 24 * k;
    foe(g, 50, 8, 0.8); for (let i = 0; i < 3; i++) for (const s of [-1, 0, 1]) { const y = 14 + (p * 130 - i * 26); if (y > 12 && y < 106) ball(g, 50 + s * (y - 8) * 0.32, y); }
    ship(g, x, 74, { s: 1.35, a: k > 0 && k < 1 ? -0.3 : 0 }); if (k > 0.2 && k < 1 || H.still) H.arrow(48, 92, 28, 92, { width: 4, head: 9 }); if (p > 0.55 || H.still) H.ok(84, 84, 1, 10);
  },
  hit(g, H) { sky(g, H); const p = H.still ? 0.7 : H.p, y = Math.min(60, 8 + p * 95); foe(g, 50, 8, 0.8); if (p > 0.55 && Math.floor(p * 26) % 2 && !H.still) { /* 閃爍 */ } else ship(g, 50, 60, { s: 1.35 }); if (p < 0.55) ball(g, 50, y, 5); else { boom(g, 50, 60, H.still ? 0.45 : (p - 0.55) / 0.4); H.emoji('💔', 78, 38, 20); H.no(84, 84); } },
  items(g, H) {
    sky(g, H); const p = H.still ? 0.35 : H.p; if (p < 0.2) foe(g, 50, 16); boom(g, 50, 16, (p - 0.18) / 0.3);
    [[-22, '#ffd447', 1], [0, '#ff3b3b', 0], [22, '#38e07a', 0]].forEach(([dx, c, st], i) => { const k = Math.min(1, Math.max(0, (p - 0.2 - i * 0.04) / 0.5)); if (k <= 0 || k >= 1) return; const m = Math.max(0, (k - 0.6) / 0.4), x = 50 + dx * Math.min(1, k * 3) * (1 - m), y = 16 + 58 * k * k; if (st) H.star(x, y, 7); else gem(g, x, y, c); });
    const got = p > 0.7; if (got) { g.strokeStyle = 'rgba(255,212,71,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(50, 76, 16 + (p - 0.7) * 60, 0, TAU); g.stroke(); } if (got || H.still) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.fillStyle = '#7ff0ff'; g.fillRect(50 + s * 8 - 1, 52 - i * 17, 2.4, 9); }
    ship(g, 50, 76, { s: 1.1 });
  },
  bomb(g, H) {
    sky(g, H); const p = H.still ? 0.62 : H.p, k = Math.min(1, Math.max(0, (p - 0.38) / 0.35)), R = k * 90; foe(g, 34, 14, 0.8);
    for (let i = 0; i < 13; i++) { const x = 8 + (i * 29) % 74, y = 24 + (i * i * 13 + 5) % 46 + (H.still ? 0 : p * 8), d = Math.hypot(x - 40, y - 76); if (d > R) ball(g, x, y, 3.6, ['#ff5ab0', '#b06aff'][i % 2]); else if (p < 0.95) H.star(x, y, 4.5); }
    if (k > 0 && k < 1) { g.strokeStyle = `rgba(255,212,71,${1 - k * 0.7})`; g.lineWidth = 5; g.beginPath(); g.arc(40, 76, R, 0, TAU); g.stroke(); }
    ship(g, 40, 76); const on = p > 0.34 && p < 0.5; g.fillStyle = on ? '#ff5ab0' : 'rgba(255,90,176,.35)'; g.strokeStyle = '#ff5ab0'; g.lineWidth = 2; g.beginPath(); g.arc(80, 78, 13, 0, TAU); g.fill(); g.stroke(); H.emoji('💣', 80, 78, 15); if (!H.still) H.tap(82, 80, { size: 0.75, at: 0.36 }); else H.hand(82, 80, { press: 1, size: 0.75 });
  },
  slow(g, H) {
    sky(g, H); const x = 50 + (H.still ? 0 : Math.sin(H.p * TAU) * 9); for (const y of [14, 32, 50]) for (const s of [-1, 1]) for (const d of [17, 31, 45]) ball(g, 50 + s * d, y + (H.still ? 0 : (H.t * 9) % 18) - 4, 3.6);
    ship(g, x, 44); H.hand(x - 14, 78, { press: 1, size: 0.72, a: 0.3 }); H.hand(x + 14, 76, { press: 1, size: 0.72 });
  },
  boss(g, H) {
    sky(g, H); foe(g, 50, 26, 2.3); const hp = H.still ? 0.4 : 1 - H.k(0.1, 0.9); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(14, 5, 72, 5); g.fillStyle = '#ff5ab0'; g.fillRect(14, 5, 72 * hp, 5);
    const x = H.still ? 50 : 50 + Math.sin(H.p * TAU * 2) * 16; shots(g, x, 74, H.t); ship(g, x, 74); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5, d = 18 + ((H.still ? 0.4 : H.t * 0.9) % 1) * 44; ball(g, 50 + Math.cos(a) * d, 26 + Math.sin(a) * d, 3.4, '#b06aff'); }
  },
};
export const ROWS = [
  ['手指在哪裡拖都可以，戰機跟著走，自己會開火', [cell.move]],
  ['閃開子彈！只有中間的白點被打到才算', [cell.dodge, '|', cell.hit]],
  ['打倒敵人，撿 ⭐ 分數、🔴 火力變強、🟢 多一顆炸彈', [cell.items, '⭐']],
  ['好多子彈！按 💣，全部變成星星', [cell.bomb]],
  ['兩根手指一起拖，飛得很慢，好鑽過縫', [cell.slow]],
  ['最後打魔王，血條打光就過關', [cell.boss, '⭐']],
];
