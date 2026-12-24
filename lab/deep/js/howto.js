// 深海探險隊的圖解：每一格是 100×100 的小畫布，從旁邊看海裡（引擎在 ../../kit/how.js）。
const TAU = Math.PI * 2;
function sea(g, H, o = {}) {
  H.bg(o.dark ? '#06293d' : '#48c3dc', o.dark ? '#020c15' : '#0f6f97');
  if (!o.dark) { g.fillStyle = 'rgba(255,255,255,.1)'; for (const x of [12, 42, 72]) { g.beginPath(); g.moveTo(x, -4); g.lineTo(x + 14, -4); g.lineTo(x - 6, 90); g.lineTo(x - 30, 90); g.fill(); } }
  g.fillStyle = o.dark ? '#16303c' : '#e2cf95'; g.beginPath(); g.moveTo(-2, 102); g.lineTo(-2, 88); g.quadraticCurveTo(30, 80, 55, 88); g.quadraticCurveTo(80, 95, 102, 86); g.lineTo(102, 102); g.fill();
}
// 小潛艇：白色艇身、橘色頂、玻璃罩；f = 1 朝右、−1 朝左
function sub(g, x, y, o = {}) {
  g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale((o.f || 1) * (o.s || 1), o.s || 1);
  if (o.light) { const gr = g.createLinearGradient(12, 0, 66, 6); gr.addColorStop(0, 'rgba(255,244,180,.85)'); gr.addColorStop(1, 'rgba(255,244,180,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(13, 2); g.lineTo(70, -14); g.lineTo(70, 32); g.lineTo(13, 6); g.fill(); }
  g.strokeStyle = '#2a4252'; g.lineWidth = 1.6; g.lineJoin = 'round';
  g.fillStyle = '#5b6b78'; g.beginPath(); g.ellipse(-18, 0, 2.6, 7 * Math.abs(Math.cos((o.t || 0) * 18)) + 1, 0, 0, TAU); g.fill();
  g.fillStyle = '#ff9a2e'; g.beginPath(); g.moveTo(-7, -7); g.lineTo(-5, -14); g.lineTo(5, -14); g.lineTo(7, -7); g.fill(); g.stroke();
  g.fillStyle = '#fbfdff'; g.beginPath(); g.ellipse(0, 0, 17, 9.5, 0, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = '#ff9a2e'; g.fillRect(-14.5, 2.4, 25, 2.4);
  g.fillStyle = '#8fe4ff'; g.beginPath(); g.arc(10, -1, 6, 0, TAU); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(8, -3, 1.7, 0, TAU); g.fill();
  g.restore();
}
const bubbles = (g, x, y, t, n = 4) => { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.2; for (let i = 0; i < n; i++) { const k = (t * 0.8 + i / n) % 1; g.beginPath(); g.arc(x - k * 16 + Math.sin(i * 5) * 3, y - k * 14, 1.3 + k * 1.8, 0, TAU); g.stroke(); } };
function round(g, x, y, r, on, draw) { g.fillStyle = on ? 'rgba(255,212,71,.75)' : 'rgba(255,255,255,.22)'; g.strokeStyle = on ? '#ffd447' : 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); draw && draw(); }
const arr = (g, x, y, d, s = 5) => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - d * s); g.lineTo(x + s * 0.9, y + d * s * 0.6); g.lineTo(x - s * 0.9, y + d * s * 0.6); g.fill(); };
// 右上角的圓角按鈕
function chip(g, H, ic, x, y, on) { g.fillStyle = on ? '#ffd447' : 'rgba(4,24,36,.85)'; g.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.5)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x - 6, y - 11); g.arcTo(x + 12, y - 11, x + 12, y + 11, 6); g.arcTo(x + 12, y + 11, x - 12, y + 11, 6); g.arcTo(x - 12, y + 11, x - 12, y - 11, 6); g.arcTo(x - 12, y - 11, x + 12, y - 11, 6); g.closePath(); g.fill(); g.stroke(); H.emoji(ic, x, y + 1, 15); }

export const cell = {
  drive(g, H) {
    sea(g, H); const k = H.k(0.25, 0.85), x = H.still ? 56 : 24 + 48 * k, on = H.still || H.p > 0.18; bubbles(g, x - 20, 32, H.t); sub(g, x, 32, { t: H.t, s: 1.05 }); H.emoji('🪸', 88, 80, 14);
    round(g, 34, 76, 17, false); const ky = on ? 66 : 76; round(g, 34, ky, 7.5, true); H.hand(37, ky + 2, { press: on ? 1 : 0, size: 0.78 });
  },
  turn(g, H) {
    // 從後面看：搖桿往右推，潛艇往右彎
    H.bg('#48c3dc', '#0f6f97'); const w = H.still ? 1 : Math.sin(H.p * TAU); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(50, 56); g.quadraticCurveTo(50, 28, 50 + 30 * w, 12); g.stroke(); g.setLineDash([]);
    g.save(); g.translate(50, 38); g.rotate(w * 0.45); g.strokeStyle = '#2a4252'; g.lineWidth = 1.6; g.fillStyle = '#fbfdff'; g.beginPath(); g.ellipse(0, 0, 9, 16, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ff9a2e'; g.beginPath(); g.ellipse(0, 2, 5, 7, 0, 0, TAU); g.fill(); g.fillStyle = '#8fe4ff'; g.beginPath(); g.arc(0, -10, 5, 0, TAU); g.fill(); g.stroke(); g.restore();
    round(g, 50, 78, 16, false); round(g, 50 + w * 10, 78, 7.5, true); H.hand(53 + w * 10, 80, { press: 1, size: 0.75 });
  },
  updown(g, H) {
    sea(g, H); const w = H.still ? 0.4 : Math.sin(H.p * TAU), up = Math.cos(H.p * TAU) > 0; sub(g, 36, 46 - w * 22, { t: H.t, a: H.still ? 0 : (up ? -0.25 : 0.25) });
    round(g, 78, 32, 12, up, () => arr(g, 78, 32, 1, 7)); round(g, 78, 62, 12, !up, () => arr(g, 78, 62, -1, 7)); H.hand(81, (up ? 32 : 62) + 3, { press: 1, size: 0.78 });
  },
  look(g, H) {
    const w = H.still ? 0.7 : Math.sin(H.p * TAU); H.bg('#48c3dc', '#0f6f97'); g.save(); g.translate(-w * 26, 0); H.emoji('🐢', -8, 28, 24); H.emoji('🪸', 26, 70, 22); H.emoji('🐠', 66, 26, 18); H.emoji('🐙', 106, 50, 26); H.emoji('🌿', 88, 78, 20); g.restore();
    sub(g, 50, 50, { t: H.t, s: 0.8 }); g.strokeStyle = '#ffd23f'; g.setLineDash([1, 6]); g.lineCap = 'round'; g.lineWidth = 3; g.beginPath(); g.moveTo(26, 84); g.lineTo(74, 84); g.stroke(); g.setLineDash([]); H.hand(50 + w * 24, 80, { press: 1, size: 0.7 });
  },
  sonar(g, H) {
    sea(g, H); const p = H.still ? 0.7 : H.p, on = p > 0.3; sub(g, 24, 58, { t: H.t, s: 0.85 });
    if (on) { for (let i = 0; i < 3; i++) { const k = ((p - 0.3) * 1.7 + i / 3) % 1; g.strokeStyle = `rgba(160,245,255,${0.9 * (1 - k)})`; g.lineWidth = 2.4; g.beginPath(); g.arc(24, 58, 14 + k * 50, -0.9, 0.7); g.stroke(); } H.arrow(44, 54, 64, 46, { color: '#ffd23f', width: 5, head: 11 }); }
    g.globalAlpha = on ? 1 : 0.25; H.emoji('🐢', 82, 42, 24); g.globalAlpha = 1; chip(g, H, '📡', 28, 18, on && p < 0.55); if (!H.still && p < 0.62) H.tap(30, 22, { at: 0.28, size: 0.75 });
  },
  find(g, H) {
    sea(g, H); const k = H.k(0.05, 0.5), x = H.still ? 34 : 6 + 28 * k, got = H.still || H.p > 0.55; bubbles(g, x - 18, 56, H.t, 3); sub(g, x, 58, { t: H.t, s: 0.85 }); H.emoji('🐢', 74, 54 + (H.still ? 0 : Math.sin(H.t * 3) * 2), 28);
    if (got) { g.strokeStyle = '#ffd447'; g.lineWidth = 3; g.beginPath(); g.arc(74, 54, 19, 0, TAU); g.stroke(); const m = H.still ? 1 : Math.min(1, (H.p - 0.55) * 6); H.emoji('📖', 74, 18, 14 + 8 * m); H.ok(90, 14, m, 8); }
  },
  light(g, H) {
    const on = H.still || H.p > 0.38; sea(g, H, { dark: 1 }); sub(g, 24, 58, { t: H.t, s: 0.85, light: on }); g.globalAlpha = on ? 1 : 0.07; H.emoji('🐙', 78, 62, 26); g.globalAlpha = 1; chip(g, H, '💡', 34, 18, on); if (!H.still) H.tap(37, 22, { at: 0.36, size: 0.75 });
  },
  trash(g, H) {
    sea(g, H); const k = H.k(0.05, 0.5), x = H.still ? 40 : 6 + 44 * k, got = H.p > 0.45 && !H.still; sub(g, x, 62, { t: H.t, s: 0.85 }); if (!got) H.emoji('🥤', 66, 78, 20); else { const m = (H.p - 0.45) / 0.5; g.globalAlpha = Math.min(1, m * 5); H.emoji('🐚', 58, 48 - m * 26, 22); g.globalAlpha = 1; for (let i = 0; i < 4; i++) H.spark(58 + Math.cos(i * 1.6 + H.t * 2) * 17, 48 - m * 26 + Math.sin(i * 1.6 + H.t * 2) * 13, 4); }
    if (H.still) H.emoji('🐚', 70, 34, 20);
  },
  shop(g, H) {
    H.bg('#0d3a50', '#062230'); H.emoji('📖', 20, 20, 24); H.emoji('🐚', 48, 20, 15); H.emoji('🐚', 64, 20, 15); H.emoji('🐚', 80, 20, 15); const k = H.k(0.3, 0.6); sub(g, 46, 66, { t: H.t, s: 0.95 + 0.4 * k, light: k > 0.5 }); if (k > 0.5) { H.spark(18, 44, 6); H.spark(80, 44, 7); H.arrow(88, 92, 88, 62, { color: '#3fcf8e', width: 5, head: 11 }); }
  },
};
export const ROWS = [
  ['搖桿往上推就前進，左右推就轉彎', [cell.drive, cell.turn]],
  ['按住 ⬆️ 往上浮，按住 ⬇️ 往下潛', [cell.updown]],
  ['拖一拖畫面，看看四周', [cell.look]],
  ['按 📡 聲納，箭頭會指出還沒找到的動物', [cell.sonar, cell.find]],
  ['靠近動物，就記進 📖 圖鑑', [cell.find, '⭐']],
  ['深的地方很暗，打開 💡 才找得到', [cell.light]],
  ['撿垃圾、找動物會得到 🐚，在 📖 裡把潛水艇變厲害', [cell.trash, cell.shop]],
];
