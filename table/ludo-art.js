// 飛行棋的畫：四位小飛行員、小飛機、棋盤（棋盤座標以正中央為 0、一格大小為 1）。
// 顏色 0 狐狸（紅）、1 小雞（黃）、2 企鵝（藍）、3 青蛙（綠）。全部用 canvas 畫，沒有圖檔。
(function (root) {
  'use strict';
  const L = root.LudoLogic;
  const COL = ['#f43f5e', '#f59e0b', '#3b82f6', '#10b981'], DARK = ['#be123c', '#b45309', '#1d4ed8', '#047857'], SOFT = ['#ffe4e8', '#fff0cc', '#dcebff', '#d3f7e7'];
  const TILE = ['#ff8fa3', '#ffc95c', '#83b6ff', '#5fdcb0'];
  const NAME = ['狐狸', '小雞', '企鵝', '青蛙'], CN = ['紅', '黃', '藍', '綠'];
  const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

  // ---- 飛行員的臉：以 (0,0) 為中心、半徑約 1 ----
  function eyes(g, dx, y, r, happy) {
    g.fillStyle = '#2b2340'; g.strokeStyle = '#2b2340'; g.lineWidth = r * 0.7; g.lineCap = 'round';
    for (const s of [-1, 1]) {
      if (happy) { g.beginPath(); g.arc(s * dx, y + r * 0.5, r * 1.1, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); continue; }
      circ(g, s * dx, y, r); g.fill(); g.fillStyle = '#fff'; circ(g, s * dx - r * 0.3, y - r * 0.35, r * 0.36); g.fill(); g.fillStyle = '#2b2340';
    }
  }
  const cheeks = (g, dx, y) => { g.fillStyle = 'rgba(255,110,130,.38)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * dx, y, 0.17, 0.11, 0, 0, 7); g.fill(); } };
  function goggles(g, y) {   // 推到額頭上的飛行眼鏡
    g.strokeStyle = '#7c4a2d'; g.lineWidth = 0.15; g.beginPath(); g.moveTo(-0.86, y + 0.12); g.quadraticCurveTo(0, y - 0.16, 0.86, y + 0.12); g.stroke();
    for (const s of [-1, 1]) { g.fillStyle = '#bfeaff'; g.strokeStyle = '#7c4a2d'; g.lineWidth = 0.09; g.beginPath(); g.ellipse(s * 0.29, y, 0.26, 0.2, s * 0.08, 0, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(s * 0.29 - 0.08, y - 0.06, 0.08, 0.045, -0.5, 0, 7); g.fill(); }
  }
  function head(g, c, happy) {
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    if (c === 0) {            // 狐狸
      for (const s of [-1, 1]) {
        g.fillStyle = '#f2793f'; g.beginPath(); g.moveTo(s * 0.2, -0.72); g.quadraticCurveTo(s * 0.62, -1.5, s * 0.92, -1.28); g.quadraticCurveTo(s * 1.08, -0.8, s * 0.9, -0.2); g.closePath(); g.fill();
        g.fillStyle = '#5b3328'; g.beginPath(); g.moveTo(s * 0.62, -1.1); g.quadraticCurveTo(s * 0.8, -1.33, s * 0.92, -1.28); g.quadraticCurveTo(s * 1.0, -1.1, s * 0.98, -0.88); g.closePath(); g.fill();
      }
      g.fillStyle = '#f2793f'; g.beginPath(); g.ellipse(0, 0, 1, 0.92, 0, 0, 7); g.fill();
      g.fillStyle = '#fff5ea'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0.12); g.quadraticCurveTo(s * 0.55, -0.02, s * 0.95, 0.28); g.quadraticCurveTo(s * 0.7, 0.92, 0, 0.92); g.closePath(); g.fill(); }
      eyes(g, 0.42, 0.06, 0.13, happy); cheeks(g, 0.64, 0.4);
      g.fillStyle = '#2b2340'; g.beginPath(); g.ellipse(0, 0.3, 0.13, 0.1, 0, 0, 7); g.fill();
      g.strokeStyle = '#2b2340'; g.lineWidth = 0.07; g.beginPath(); g.moveTo(-0.2, 0.5); g.quadraticCurveTo(-0.1, 0.62, 0, 0.5); g.quadraticCurveTo(0.1, 0.62, 0.2, 0.5); g.stroke();
      goggles(g, -0.5);
    } else if (c === 1) {     // 小雞
      g.strokeStyle = '#f0a500'; g.lineWidth = 0.16; for (const a of [-0.45, 0, 0.45]) { g.beginPath(); g.moveTo(0, -0.85); g.quadraticCurveTo(a * 0.4, -1.15, a, -1.3 + Math.abs(a) * 0.3); g.stroke(); }
      g.fillStyle = '#ffdc52'; circ(g, 0, 0, 0.98); g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(0, 0.55, 0.6, 0.34, 0, 0, 7); g.fill();
      eyes(g, 0.42, 0.02, 0.14, happy); cheeks(g, 0.66, 0.32);
      g.fillStyle = '#ff8a1f'; g.beginPath(); g.moveTo(-0.24, 0.2); g.quadraticCurveTo(0, 0.02, 0.24, 0.2); g.quadraticCurveTo(0, 0.56, -0.24, 0.2); g.fill();
      g.strokeStyle = '#d96a00'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(-0.2, 0.22); g.quadraticCurveTo(0, 0.31, 0.2, 0.22); g.stroke();
      goggles(g, -0.52);
    } else if (c === 2) {     // 企鵝
      g.fillStyle = '#33508f'; circ(g, 0, 0, 0.98); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-0.38, 0.12, 0.48, 0.52, 0, 0, 7); g.ellipse(0.38, 0.12, 0.48, 0.52, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 0.45, 0.66, 0.42, 0, 0, 7); g.fill();
      eyes(g, 0.38, 0.08, 0.14, happy); cheeks(g, 0.6, 0.4);
      g.fillStyle = '#ffa31a'; g.beginPath(); g.moveTo(-0.2, 0.28); g.quadraticCurveTo(0, 0.16, 0.2, 0.28); g.quadraticCurveTo(0, 0.6, -0.2, 0.28); g.fill();
      goggles(g, -0.56);
    } else {                  // 青蛙
      g.fillStyle = '#58c97e'; for (const s of [-1, 1]) { circ(g, s * 0.52, -0.74, 0.42); g.fill(); }
      g.beginPath(); g.ellipse(0, 0.06, 1.02, 0.86, 0, 0, 7); g.fill();
      g.fillStyle = '#dff7cf'; g.beginPath(); g.ellipse(0, 0.5, 0.68, 0.36, 0, 0, 7); g.fill();
      for (const s of [-1, 1]) { g.fillStyle = '#fff'; circ(g, s * 0.52, -0.76, 0.29); g.fill(); }
      eyes(g, 0.5, -0.74, 0.15, happy); cheeks(g, 0.7, 0.22);
      g.strokeStyle = '#1f6b43'; g.lineWidth = 0.09; g.beginPath(); g.moveTo(-0.46, 0.16); g.quadraticCurveTo(0, 0.6, 0.46, 0.16); g.stroke();
      g.fillStyle = '#1f6b43'; for (const s of [-1, 1]) { circ(g, s * 0.12, -0.1, 0.04); g.fill(); }
    }
    g.restore();
  }
  /** 小飛機（正面看，飛行員坐在上面）：中心 (0,0)，寬約 3.8、高約 3。o.spin 螺旋槳角度、o.happy 開心 */
  function plane(g, c, o = {}) {
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    const wing = s => {
      const w = () => { g.beginPath(); g.moveTo(s * 0.3, 0.12); g.quadraticCurveTo(s * 1.2, -0.12, s * 1.72, -0.1); g.quadraticCurveTo(s * 2.0, 0.2, s * 1.74, 0.52); g.quadraticCurveTo(s * 1.1, 0.84, s * 0.3, 1); g.closePath(); };
      g.fillStyle = COL[c]; w(); g.fill();
      g.save(); w(); g.clip(); g.fillStyle = '#fff'; g.fillRect(s > 0 ? 1.18 : -1.42, -0.4, 0.24, 1.6); g.fillStyle = DARK[c]; g.globalAlpha = 0.22; g.fillRect(-2, 0.5, 4, 0.7); g.restore();
      g.strokeStyle = '#fff'; g.lineWidth = 0.12; w(); g.stroke();
    };
    wing(-1); wing(1);
    g.save(); g.translate(0, -0.48); g.scale(0.86, 0.86); head(g, c, o.happy); g.restore();
    // 機身：圓鼻子蓋在飛行員前面
    const nose = () => { g.beginPath(); g.moveTo(-0.84, 0.36); g.quadraticCurveTo(0, 0.1, 0.84, 0.36); g.quadraticCurveTo(0.92, 1.42, 0, 1.44); g.quadraticCurveTo(-0.92, 1.42, -0.84, 0.36); g.closePath(); };
    g.fillStyle = COL[c]; nose(); g.fill(); g.save(); nose(); g.clip(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(-0.35, 0.5, 0.42, 0.2, -0.2, 0, 7); g.fill(); g.restore();
    g.strokeStyle = '#fff'; g.lineWidth = 0.12; nose(); g.stroke();
    g.save(); g.translate(0, 0.9); g.rotate(o.spin || 0.5); g.fillStyle = '#fff'; g.strokeStyle = 'rgba(43,35,64,.4)'; g.lineWidth = 0.05; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.42, 0, 0.44, 0.13, 0, 0, 7); g.fill(); g.stroke(); } g.restore();
    g.fillStyle = '#ffd34d'; g.strokeStyle = '#fff'; g.lineWidth = 0.07; circ(g, 0, 0.9, 0.2); g.fill(); g.stroke();
    g.restore();
  }
  function star(g, x, y, r) {
    g.save(); g.translate(x, y); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.5 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath();
    g.fillStyle = '#ffd034'; g.strokeStyle = '#fff'; g.lineWidth = r * 0.22; g.lineJoin = 'round'; g.stroke(); g.fill(); g.strokeStyle = '#e59a00'; g.lineWidth = r * 0.07; g.stroke(); g.restore();
  }
  /** 骰子的一面（給圖解、對話框用；畫面上那顆是 CSS 3D） */
  const PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  function die(g, x, y, s, n, rot) {
    g.save(); g.translate(x, y); g.rotate(rot || 0); g.fillStyle = '#fff'; g.strokeStyle = '#cbd5e1'; g.lineWidth = s * 0.05; rr(g, -s / 2, -s / 2, s, s, s * 0.22); g.fill(); g.stroke();
    g.fillStyle = n === 1 || n === 4 ? '#f43f5e' : '#1f2937'; for (const [a, b] of PIP[n]) { circ(g, a * s * 0.26, b * s * 0.26, s * (n === 1 ? 0.15 : 0.095)); g.fill(); } g.restore();
  }

  // ---- 棋盤的位置 ----
  const R = 1.5, H = 6.5 + R * (1 - Math.PI / 4), h = H - R;       // 外圈是圓角方形，邊長剛好讓 52 格間隔都是 1
  const turn = (x, y, q) => { for (q = ((q % 4) + 4) % 4; q--;) [x, y] = [-y, x]; return [x, y]; };   // 順時針轉 q 個 90 度
  function side(t) {                                                // 下邊：從右往左走，t＝0 在正中間；回傳 [x, y, 角度]
    if (Math.abs(t) <= h) return [-t, H, 0];
    const s = t < 0 ? 1 : -1, a = (Math.abs(t) - h) / R; return [s * (h + R * Math.sin(a)), h + R * Math.cos(a), -s * a];
  }
  function ring(i) { const s = i - 49 + 6.5, q = Math.floor(s / 13), [x, y, a] = side(s - q * 13 - 6.5), p = turn(x, y, q); return { x: p[0], y: p[1], a: a + q * Math.PI / 2 }; }
  const xy = (x, y, c) => { const p = turn(x, y, c); return { x: p[0], y: p[1], a: c * Math.PI / 2 }; };
  const lane = (c, s) => xy(0, H - (s - L.LAST) * 1.03, c);
  const pad = c => xy(-3, 4.72, c);
  function slot(c, k, n) {                                          // 機庫裡的位子（飛機不跟著棋盤轉，所以用畫面的上下左右排）
    const m = xy(-2.98, 2.98, c), horiz = c % 2 === 0;
    // 停機坪在下／左／上／右邊，位子往反方向挪一點
    const p = pad(c), dx = Math.sign(Math.round(m.x - p.x)) * 0.5, dy = Math.sign(Math.round(m.y - p.y)) * 0.5;
    if (n === 2) return horiz ? { x: m.x + (k ? 1.08 : -1.08), y: m.y + dy } : { x: m.x + dx, y: m.y + (k ? 1.08 : -1.08) };
    return horiz ? { x: m.x + (k % 2 ? 1.04 : -1.04), y: m.y + dy + (k < 2 ? -0.85 : 0.85) } : { x: m.x + dx + (k % 2 ? 0.85 : -0.85), y: m.y + (k < 2 ? -1.04 : 1.04) };
  }
  /** 第 c 色第 k 架在第 s 步的位置 */
  function pos(c, k, s, n) {
    if (s === L.HOME || s === L.GOAL) return slot(c, k, n);
    if (s === L.PAD) return pad(c);
    return s <= L.LAST ? ring(L.outer(c, s)) : lane(c, s);
  }
  // 飛行捷徑：從第 18 格貼著對面那一邊的裡側飛到第 30 格（三次貝茲曲線）
  function flyPath(c, t) {
    const a = ring(L.outer(c, L.FLY_FROM)), b = ring(L.outer(c, L.FLY_TO)), p = xy(3.6, 5.42, c + 2), q = xy(-3.6, 5.42, c + 2), u = 1 - t;
    const f = m => u * u * u * a[m] + 3 * u * u * t * p[m] + 3 * u * t * t * q[m] + t * t * t * b[m]; return { x: f('x'), y: f('y') };
  }

  // ---- 棋盤底圖（座標已經縮放好，一格＝1）----
  const cloud = (g, x, y, s) => { g.beginPath(); g.arc(x - 0.7 * s, y, 0.42 * s, 0, 7); g.arc(x, y - 0.22 * s, 0.58 * s, 0, 7); g.arc(x + 0.7 * s, y, 0.42 * s, 0, 7); g.rect(x - 0.7 * s, y, 1.4 * s, 0.42 * s); g.fill(); };
  const chevron = (g, s) => { g.beginPath(); g.moveTo(-s, s * 0.45); g.lineTo(0, -s * 0.55); g.lineTo(s, s * 0.45); g.stroke(); };
  function board(g, G) {
    const E = H + 0.62;
    let gr = g.createLinearGradient(0, -E, 0, E); gr.addColorStop(0, '#cfeaff'); gr.addColorStop(1, '#eaf7ff');
    g.fillStyle = gr; rr(g, -E, -E, E * 2, E * 2, 1.9); g.fill();
    g.fillStyle = 'rgba(255,255,255,.75)'; for (const [x, y, s] of [[-0.9, -2.2, 0.5], [1.1, 2.4, 0.5], [2.2, -1, 0.42], [-2.3, 1.05, 0.42]]) cloud(g, x, y, s);
    // 跑道外圈底色
    g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 1.08; rr(g, -H, -H, H * 2, H * 2, R); g.stroke();
    // 四個機庫
    for (let c = 0; c < 4; c++) {
      const on = !!G.seats[c], m = xy(-2.98, 2.98, c), w = 4.5;
      g.fillStyle = on ? SOFT[c] : 'rgba(255,255,255,.45)'; rr(g, m.x - w / 2, m.y - w / 2, w, w, 1); g.fill();
      if (!on) { g.fillStyle = 'rgba(255,255,255,.85)'; cloud(g, m.x, m.y + 0.1, 1.5); continue; }
      g.strokeStyle = TILE[c]; g.lineWidth = 0.1; g.stroke();
      for (let k = 0; k < G.opt.n; k++) { const p = slot(c, k, G.opt.n), r = G.opt.n === 2 ? 0.98 : 0.8; g.fillStyle = 'rgba(255,255,255,.92)'; circ(g, p.x, p.y, r); g.fill(); g.strokeStyle = TILE[c]; g.lineWidth = 0.07; g.setLineDash([0.2, 0.16]); g.stroke(); g.setLineDash([]); }
      // 停機坪和往外圈的小路
      const p = pad(c), s = ring(L.outer(c, 1)); g.strokeStyle = COL[c]; g.lineWidth = 0.14; g.setLineDash([0.02, 0.26]); g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(s.x, s.y); g.stroke(); g.setLineDash([]);
      g.fillStyle = COL[c]; circ(g, p.x, p.y, 0.56); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 0.1; circ(g, p.x, p.y, 0.44); g.stroke();
      g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(s.y - p.y, s.x - p.x) + Math.PI / 2); g.lineWidth = 0.13; g.lineCap = 'round'; g.translate(0, 0.02); chevron(g, 0.22); g.restore();
    }
    // 飛行捷徑
    for (let c = 0; c < 4; c++) {
      g.strokeStyle = '#fff'; g.lineWidth = 0.3; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 40; i++) { const p = flyPath(c, i / 40); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); } g.stroke();
      g.strokeStyle = COL[c]; g.lineWidth = 0.13; g.setLineDash([0.26, 0.24]); g.stroke(); g.setLineDash([]);
    }
    // 終點跑道
    for (let c = 0; c < 4; c++) for (let s = 51; s <= 55; s++) {
      const p = lane(c, s); g.save(); g.translate(p.x, p.y); g.rotate(p.a);
      g.fillStyle = '#fff'; rr(g, -0.51, -0.51, 1.02, 1.02, 0.24); g.fill(); g.fillStyle = COL[c]; rr(g, -0.45, -0.45, 0.9, 0.9, 0.2); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 0.12; g.lineCap = 'round'; chevron(g, 0.2); g.restore();
    }
    // 外圈 52 格
    for (let i = 0; i < L.RING; i++) {
      const p = ring(i), c = L.colorOf(i); g.save(); g.translate(p.x, p.y); g.rotate(p.a);
      g.fillStyle = TILE[c]; rr(g, -0.455, -0.455, 0.91, 0.91, 0.24); g.fill();
      g.fillStyle = 'rgba(255,255,255,.88)'; circ(g, 0, 0, 0.31); g.fill();
      if (i === L.outer(c, L.LAST)) { g.fillStyle = COL[c]; rr(g, -0.455, -0.455, 0.91, 0.91, 0.24); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 0.13; g.lineCap = 'round'; chevron(g, 0.2); }   // 轉進終點跑道
      g.restore();
      if (i === L.outer(c, L.FLY_FROM)) {                                    // 捷徑口：小飛機標誌
        g.fillStyle = COL[c]; circ(g, p.x, p.y, 0.4); g.fill(); const q = flyPath(c, 0.06); g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(q.y - p.y, q.x - p.x)); g.fillStyle = '#fff';
        g.beginPath(); g.moveTo(0.3, 0); g.quadraticCurveTo(0.2, -0.07, 0.07, -0.07); g.lineTo(-0.07, -0.29); g.lineTo(-0.15, -0.29); g.lineTo(-0.09, -0.06); g.lineTo(-0.2, -0.05); g.lineTo(-0.27, -0.14); g.lineTo(-0.31, -0.14); g.lineTo(-0.28, 0); g.lineTo(-0.31, 0.14); g.lineTo(-0.27, 0.14); g.lineTo(-0.2, 0.05); g.lineTo(-0.09, 0.06); g.lineTo(-0.15, 0.29); g.lineTo(-0.07, 0.29); g.lineTo(0.07, 0.07); g.quadraticCurveTo(0.2, 0.07, 0.3, 0); g.fill(); g.restore();
      }
    }
    // 中間的終點
    g.fillStyle = '#fff'; circ(g, 0, 0, 1.3); g.fill();
    for (let c = 0; c < 4; c++) { g.fillStyle = COL[c]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1.18, Math.PI / 4 + c * Math.PI / 2, Math.PI * 3 / 4 + c * Math.PI / 2); g.closePath(); g.fill(); }
    g.fillStyle = '#fff'; circ(g, 0, 0, 0.8); g.fill(); star(g, 0, 0.03, 0.62);
  }
  root.LudoArt = { COL, DARK, SOFT, TILE, NAME, CN, H, EDGE: H + 0.62, head, plane, star, die, PIP, board, ring, pos, pad, flyPath, circ, rr };
})(window);
