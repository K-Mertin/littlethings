// 千軍突圍 — 第七世界「海底王國」：場景、河豚、水母、螃蟹、章魚大王、大氣泡、海溝、漩渦、墨汁的畫法
// （2D 版本；3D 模型在 sea3d.js，烤好會換掉這裡的怪物、頭目、擺設。氣泡、漩渦、觸手一直是這裡畫的）
'use strict';

// ---------- 路邊裝飾 ----------
DECOR.coral = (g, W, H, v) => {
  const s = H / 100, cx = W / 2, col = [['#ff9ab0', '#e0486c'], ['#ffc06a', '#e8762a'], ['#d49aff', '#8a48d0']][v];
  g.fillStyle = 'rgba(8,50,80,.3)'; ell(g, cx, 97 * s, 40 * s, 5 * s); g.fill();
  g.lineCap = 'round';
  const br = (x, y, a, l, w) => {
    if (l < 7) { g.fillStyle = col[0]; ell(g, x, y, w * 0.8 * s, w * 0.8 * s); g.fill(); return; }
    const x2 = x + Math.cos(a) * l * s, y2 = y - Math.sin(a) * l * s;
    g.strokeStyle = lin(g, x - w * s, 0, x + w * s, 0, [col[0], col[1]]); g.lineWidth = w * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    br(x2, y2, a + 0.5, l * 0.68, w * 0.75); br(x2, y2, a - 0.45, l * 0.66, w * 0.75);
  };
  br(cx - 8 * s, 98 * s, 1.9, 24, 10); br(cx + 6 * s, 98 * s, 1.35, 28, 11); br(cx + 20 * s, 98 * s, 0.85, 18, 8);
};
DECOR.kelp = (g, W, H, v) => {
  const s = H / 100, cx = W / 2, col = [['#7fe08a', '#1f8a5a'], ['#b8e060', '#5a9a2a'], ['#5fe0c0', '#148070']][v];
  g.fillStyle = 'rgba(8,50,80,.3)'; ell(g, cx, 97 * s, 26 * s, 4 * s); g.fill();
  for (let i = 0; i < 5; i++) {
    const x = cx + (i - 2) * 9 * s, h = (62 + (i * 37 + v * 11) % 34) * s, w = 5 * s;
    g.fillStyle = lin(g, 0, 98 * s - h, 0, 98 * s, col);
    g.beginPath(); g.moveTo(x - w, 98 * s);
    for (let k = 1; k <= 6; k++) g.lineTo(x - w * (1 - k / 8) + Math.sin(k * 1.4 + i) * 5 * s, 98 * s - h * k / 6);
    for (let k = 6; k >= 0; k--) g.lineTo(x + w * (1 - k / 8) + Math.sin(k * 1.4 + i) * 5 * s, 98 * s - h * k / 6);
    g.closePath(); g.fill();
  }
};
DECOR.clam = (g, W, H, v) => {
  const s = H / 100, cx = W / 2, col = [['#f0d8ff', '#a87ad8'], ['#ffe6d0', '#e09a7a'], ['#d8f4ff', '#6aaad0']][v];
  g.fillStyle = 'rgba(8,50,80,.3)'; ell(g, cx, 96 * s, 48 * s, 6 * s); g.fill();
  const fan = (y, up) => { g.beginPath(); g.moveTo(cx - 44 * s, y); for (let i = 0; i <= 6; i++) { const a = Math.PI * (1 - i / 6); g.quadraticCurveTo(cx + Math.cos(a + 0.26) * 50 * s, y - up * Math.sin(a + 0.26) * 54 * s, cx + Math.cos(a) * 44 * s, y - up * Math.sin(a) * 44 * s); } g.closePath(); };
  g.fillStyle = lin(g, 0, 20 * s, 0, 70 * s, col); fan(66 * s, 1); g.fill();
  g.strokeStyle = 'rgba(80,40,110,.35)'; g.lineWidth = 2 * s; for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6; g.beginPath(); g.moveTo(cx, 66 * s); g.lineTo(cx + Math.cos(a) * 42 * s, 66 * s - Math.sin(a) * 42 * s); g.stroke(); }
  g.fillStyle = '#ff8ab0'; ell(g, cx, 68 * s, 40 * s, 10 * s); g.fill();
  g.fillStyle = radial(g, cx - 4 * s, 58 * s, 14 * s, '#ffffff', '#b8c8f0'); ell(g, cx, 61 * s, 11 * s, 11 * s); g.fill();
  g.fillStyle = lin(g, 0, 70 * s, 0, 96 * s, [col[0], col[1]]); g.beginPath(); g.moveTo(cx - 44 * s, 70 * s); g.quadraticCurveTo(cx, 82 * s, cx + 44 * s, 70 * s); g.quadraticCurveTo(cx + 34 * s, 98 * s, cx, 98 * s); g.quadraticCurveTo(cx - 34 * s, 98 * s, cx - 44 * s, 70 * s); g.fill();
};
DECOR.ruin = (g, W, H, v) => {
  const s = H / 100, cx = W / 2, top = [22, 44, 12][v];
  g.fillStyle = 'rgba(8,50,80,.3)'; ell(g, cx, 97 * s, 28 * s, 5 * s); g.fill();
  g.fillStyle = lin(g, cx - 15 * s, 0, cx + 15 * s, 0, ['#8fb8bc', '#e6f4ee', '#7a9ea6']); g.fillRect(cx - 13 * s, top * s, 26 * s, (90 - top) * s);
  g.fillStyle = 'rgba(40,90,110,.3)'; for (let i = -1; i <= 1; i++) g.fillRect(cx + i * 8 * s - 1.5 * s, top * s, 3 * s, (90 - top) * s);
  g.fillStyle = '#d8ece6'; rr(g, cx - 19 * s, 88 * s, 38 * s, 10 * s, 2 * s); g.fill();
  if (v !== 1) { rr(g, cx - 19 * s, (top - 6) * s, 38 * s, 9 * s, 3 * s); g.fill(); } else { g.beginPath(); g.moveTo(cx - 13 * s, top * s + 1); g.lineTo(cx - 6 * s, (top - 9) * s); g.lineTo(cx + 2 * s, (top - 3) * s); g.lineTo(cx + 9 * s, (top - 11) * s); g.lineTo(cx + 13 * s, top * s + 1); g.fill(); }
  g.fillStyle = '#4fb07a'; for (const [x, y, r] of [[-12, 70, 5], [10, 82, 7], [8, 40, 4]]) { if (y < top) continue; ell(g, cx + x * s, y * s, r * s, r * 0.6 * s); g.fill(); }
};
DECOR.wreck = (g, W, H, v) => {
  const s = H / 100, cx = W / 2, f = v === 1 ? -1 : 1;
  g.save(); g.translate(cx, 0); g.scale(f, 1);
  g.fillStyle = 'rgba(8,50,80,.35)'; ell(g, 0, 96 * s, 62 * s, 5 * s); g.fill();
  g.strokeStyle = '#6a4a32'; g.lineWidth = 5 * s; g.beginPath(); g.moveTo(-6 * s, 66 * s); g.lineTo(8 * s, 8 * s); g.moveTo(-18 * s, 30 * s); g.lineTo(30 * s, 38 * s); g.stroke();
  g.fillStyle = 'rgba(220,238,232,.8)'; poly(g, [-14 * s, 32 * s, 26 * s, 39 * s, 22 * s, 60 * s, 12 * s, 54 * s, 4 * s, 62 * s, -8 * s, 54 * s]); g.fill();
  g.fillStyle = lin(g, 0, 52 * s, 0, 96 * s, ['#a8764a', '#5a3a24']);
  g.beginPath(); g.moveTo(-62 * s, 46 * s); g.quadraticCurveTo(-40 * s, 66 * s, 0, 68 * s); g.lineTo(50 * s, 62 * s); g.lineTo(44 * s, 96 * s); g.lineTo(-34 * s, 96 * s); g.quadraticCurveTo(-54 * s, 80 * s, -62 * s, 46 * s); g.fill();
  g.strokeStyle = 'rgba(40,22,12,.5)'; g.lineWidth = 2 * s; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo((-52 + i * 5) * s, (70 + i * 9) * s); g.lineTo(46 * s, (71 + i * 8) * s); g.stroke(); }
  g.fillStyle = '#143a52'; poly(g, [6 * s, 78 * s, 20 * s, 72 * s, 30 * s, 82 * s, 24 * s, 94 * s, 8 * s, 92 * s]); g.fill();
  for (const x of [-34, -18]) { g.fillStyle = '#ffd98a'; ell(g, x * s, 80 * s, 4 * s, 4 * s); g.fill(); g.strokeStyle = '#d8a84a'; g.lineWidth = 1.5 * s; g.stroke(); }
  g.restore();
};
Object.assign(DECOR_SIZE, { coral: [2.2, 2.0], kelp: [1.8, 3.6], clam: [2.2, 1.7], ruin: [1.8, 3.6], wreck: [6.6, 5.0] });

// ---------- 新怪物（正面，4 格） ----------
function drawPuffer2(g, W, H, f, big) {
  const u = H / 100, wag = [1, 0, -1, 0][f], r = big ? 36 : 27, cy = big ? 52 : 56;
  g.save(); g.translate(W / 2, 0); g.scale(u, u);
  // 刺
  g.fillStyle = big ? '#fff3c4' : '#e8a020';
  const n = big ? 20 : 14, L = big ? 13 : 6;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.1, c = Math.cos(a), s = Math.sin(a); poly(g, [c * (r - 2) - s * 4, cy + s * (r - 2) + c * 4, c * (r + L), cy + s * (r + L), c * (r - 2) + s * 4, cy + s * (r - 2) - c * 4]); g.fill(); }
  // 側鰭
  for (const sd of [-1, 1]) { g.fillStyle = lin(g, sd * r, 0, sd * (r + 18), 0, ['#ffb030', '#ff7a2a']); g.beginPath(); g.moveTo(sd * (r - 4), cy - 8); g.quadraticCurveTo(sd * (r + 20), cy - 14 + wag * 9, sd * (r + 15), cy + 4 + wag * 7); g.quadraticCurveTo(sd * (r + 6), cy + 12, sd * (r - 4), cy + 8); g.fill(); }
  g.fillStyle = rad(g, -r * 0.3, cy - r * 0.4, r * 1.3, '#ffe27a', '#f09a1c'); ell(g, 0, cy, r, r * 0.95); g.fill();
  g.fillStyle = '#fff6dc'; g.beginPath(); g.ellipse(0, cy + r * 0.38, r * 0.78, r * 0.52, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(190,100,10,.5)'; for (const [x, y] of [[-0.45, -0.66], [0, -0.78], [0.45, -0.66]]) { ell(g, x * r, cy + y * r, r * 0.12, r * 0.09); g.fill(); }
  eyes2(g, 0, cy - r * 0.14, r * 0.24, r * 0.4, big, '#2a1400');
  g.fillStyle = '#c2502a'; ell(g, 0, cy + r * 0.32, r * (big ? 0.2 : 0.13), r * (big ? 0.12 : 0.13)); g.fill();
  g.fillStyle = 'rgba(255,120,120,.5)'; for (const sd of [-1, 1]) { ell(g, sd * r * 0.62, cy + r * 0.18, r * 0.14, r * 0.09); g.fill(); }
  g.restore();
}
function drawJelly2(g, W, H, f) {
  const u = H / 100, sq = [1, 0.94, 0.88, 0.94][f];
  g.save(); g.translate(W / 2, 0); g.scale(u, u);
  g.lineCap = 'round';
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 8.5, w = Math.sin(f * 1.57 + i) * 5; g.strokeStyle = i % 2 ? '#ffc0f0' : '#d88aff'; g.lineWidth = i % 2 ? 5 : 3.4; g.beginPath(); g.moveTo(x, 50); g.bezierCurveTo(x + w, 64, x - w, 78, x + w, 92 - (i % 2) * 8); g.stroke(); }
  g.fillStyle = rad(g, -10, 24, 46, '#fff0ff', '#e060d8'); g.beginPath(); g.moveTo(-34 / sq, 52); g.bezierCurveTo(-38 / sq, 4 + (1 - sq) * 60, 38 / sq, 4 + (1 - sq) * 60, 34 / sq, 52);
  for (let i = 0; i < 5; i++) g.quadraticCurveTo((34 - i * 13.6 - 6.8) / sq, 61, (34 - (i + 1) * 13.6) / sq, 52); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-14, 24, 9, 5, -0.5, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,160,.7)'; for (const x of [-12, 0, 12]) { ell(g, x, 28 + Math.abs(x) * 0.2, 3, 3); g.fill(); }
  eyes2(g, 0, 42, 5, 9, false, '#4a1060');
  g.strokeStyle = '#7a2090'; g.lineWidth = 2; g.beginPath(); g.arc(0, 46, 4, 0.2, 2.9); g.stroke();
  g.restore();
}
function drawCrab2(g, W, H, f) {
  const u = H / 100, P4 = walkPh(f);
  g.save(); g.translate(W / 2, 0); g.scale(u, u); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const l = Math.max(0, Math.sin(P4.a + i * 2 + (sd > 0 ? 1.5 : 0))) * 9; g.strokeStyle = '#c23a1a'; g.lineWidth = 6; g.beginPath(); g.moveTo(sd * 26, 66); g.lineTo(sd * (44 + i * 8), 60 + i * 5 - l); g.lineTo(sd * (50 + i * 9), 92 - i * 2 - l); g.stroke(); }
  for (const sd of [-1, 1]) {
    const cy = 30 + sd * P4.s * 4;
    g.strokeStyle = '#d84a22'; g.lineWidth = 9; g.beginPath(); g.moveTo(sd * 30, 58); g.lineTo(sd * 50, 48); g.lineTo(sd * 52, cy + 8); g.stroke();
    g.fillStyle = rad(g, sd * 50, cy - 6, 20, '#ff9a6a', '#d23a1a');
    g.beginPath(); g.moveTo(sd * 40, cy + 8); g.quadraticCurveTo(sd * 34, cy - 18, sd * 52, cy - 24); g.lineTo(sd * 50, cy - 6); g.lineTo(sd * 62, cy - 20); g.quadraticCurveTo(sd * 72, cy - 2, sd * 60, cy + 10); g.closePath(); g.fill();
  }
  g.fillStyle = rad(g, -8, 56, 44, '#ff9464', '#d0361a'); g.beginPath(); g.ellipse(0, 66, 36, 23, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,230,190,.7)'; g.beginPath(); g.ellipse(0, 76, 24, 10, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,220,160,.8)'; for (const [x, y] of [[-18, 54], [0, 49], [18, 54]]) { ell(g, x, y, 3.4, 2.6); g.fill(); }
  g.strokeStyle = '#d23a1a'; g.lineWidth = 4; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 10, 50); g.lineTo(sd * 11, 36); g.stroke(); }
  eyes2(g, 0, 34, 7, 11, true, '#3a0c00');
  g.strokeStyle = '#7a1a08'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 64, 8, 0.3, 2.8); g.stroke();
  g.restore();
}

// ---------- 建立圖 ----------
function buildSea() {
  const S = ART.scene;
  const weed = mk(64, 48, g => { for (let i = 0; i < 7; i++) { const x = 12 + i * 7, h = 18 + (i * 13) % 18; g.strokeStyle = ['#2fb07a', '#6fe0a0', '#1f8a6a'][i % 3]; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 47); g.bezierCurveTo(x + 5, 47 - h * 0.4, x - 5, 47 - h * 0.7, x + 3, 47 - h); g.stroke(); } });
  const star = mk(48, 32, g => { g.translate(24, 20); g.scale(1, 0.6); g.fillStyle = rad(g, 0, 0, 18, '#ffb46a', '#e8602a'); g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.57, r = i % 2 ? 7 : 18; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.fillStyle = 'rgba(255,240,200,.8)'; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - 1.57; ell(g, Math.cos(a) * 8, Math.sin(a) * 8, 1.7, 1.7); g.fill(); } });
  const shell = mk(48, 32, g => { for (const [x, y, r, c] of [[15, 20, 10, '#ffd0e0'], [34, 24, 7, '#fff0d0']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + r * 0.6); g.arc(x, y, r, Math.PI * 0.95, Math.PI * 2.05); g.closePath(); g.fill(); g.strokeStyle = 'rgba(160,80,110,.45)'; g.lineWidth = 1.4; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x, y + r * 0.6); g.lineTo(x + k * r * 0.38, y - r * 0.8 + Math.abs(k) * r * 0.2); g.stroke(); } } });
  const sand = mk(64, 32, g => { g.fillStyle = rad(g, 30, 22, 28, '#6ec4c4', '#2f8a98'); g.beginPath(); g.ellipse(32, 31, 29, 12, 0, Math.PI, 0); g.fill(); });
  S.detail.sea = [weed, star, shell, sand, weed];
  S.post.sea = mk(32, 96, g => { g.fillStyle = lin(g, 8, 0, 24, 0, ['#c85a78', '#ffb0b8', '#a8405e']); rr(g, 11, 14, 10, 82, 4); g.fill(); g.fillStyle = rad(g, 13, 9, 11, '#ffffff', '#a8d0ea'); ell(g, 16, 11, 9, 9); g.fill(); });
  S.rail.sea = ['#d87a8c', '#ffd8cc'];

  const enemy = (fn, w, h, ol) => {
    const fr = [0, 1, 2, 3].map(f => outlined(mk(w, h, (g, W, H) => fn(g, W, H, f)), ol, 2.6));
    return { fr, fl: fr.map(flashOf) };
  };
  ART.puffer = enemy((g, W, H, f) => drawPuffer2(g, W, H, f, false), 170, 150, 'rgba(70,30,0,.92)');
  ART.puffbig = enemy((g, W, H, f) => drawPuffer2(g, W, H, f, true), 210, 190, 'rgba(70,20,0,.92)');
  ART.jelly = enemy(drawJelly2, 150, 180, 'rgba(60,10,90,.85)');
  ART.crab = enemy(drawCrab2, 220, 140, 'rgba(70,10,0,.92)');

  // 氣泡（大的包住部隊、小的當頭盔和特效）
  const bub = (n, rim) => mk(n, n, g => {
    const c = n / 2, r = n * 0.48;
    const b = g.createRadialGradient(c, c, r * 0.35, c, c, r);
    b.addColorStop(0, 'rgba(190,250,255,.04)'); b.addColorStop(0.72, 'rgba(170,240,255,.16)'); b.addColorStop(0.93, `rgba(225,252,255,${rim})`); b.addColorStop(1, 'rgba(255,255,255,.95)');
    g.fillStyle = b; ell(g, c, c, r, r); g.fill();
    // 彩虹邊
    g.lineWidth = n * 0.028; g.lineCap = 'round';
    for (const [a0, a1, col] of [[0.2, 1.2, 'rgba(255,170,230,.75)'], [1.3, 2.3, 'rgba(255,245,160,.65)'], [2.4, 3.3, 'rgba(150,255,210,.65)']]) { g.strokeStyle = col; g.beginPath(); g.arc(c, c, r * 0.9, a0, a1); g.stroke(); }
    // 反光
    g.fillStyle = 'rgba(255,255,255,.92)'; g.save(); g.translate(c - r * 0.42, c - r * 0.5); g.rotate(-0.7); ell(g, 0, 0, r * 0.26, r * 0.12); g.fill(); g.restore();
    ell(g, c - r * 0.68, c - r * 0.14, r * 0.07, r * 0.07); g.fill(); ell(g, c + r * 0.5, c + r * 0.52, r * 0.07, r * 0.05); g.fill();
  });
  ART.bubble = bub(256, 0.5); ART.bubS = bub(48, 0.4);
  // 泡泡頭盔：幾乎全透明，只有一圈邊和反光，才看得到士兵藍色的頭盔
  ART.helm = mk(48, 48, g => { g.fillStyle = 'rgba(200,250,255,.07)'; ell(g, 24, 24, 21, 21); g.fill(); g.strokeStyle = 'rgba(215,250,255,.6)'; g.lineWidth = 2; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.arc(24, 24, 15.5, 3.5, 4.4); g.stroke(); });

  // 漩渦（從上面看；轉的時候整張轉）
  ART.whirl = mk(256, 256, g => {
    g.translate(128, 128);
    const b = g.createRadialGradient(0, 0, 10, 0, 0, 124);
    b.addColorStop(0, 'rgba(4,20,52,1)'); b.addColorStop(0.3, 'rgba(10,52,104,.95)'); b.addColorStop(0.7, 'rgba(40,150,200,.7)'); b.addColorStop(1, 'rgba(140,240,255,0)');
    g.fillStyle = b; ell(g, 0, 0, 124, 124); g.fill();
    g.lineCap = 'round';
    for (let arm = 0; arm < 4; arm++) for (const [w, col, off] of [[13, 'rgba(110,220,245,.75)', 0], [5, 'rgba(255,255,255,.95)', 0.1]]) {
      g.strokeStyle = col;
      for (let k = 0; k < 18; k++) { const a0 = arm * 1.571 + off + k * 0.2, r0 = 116 - k * 5.8, r1 = 116 - (k + 1) * 5.8; g.lineWidth = w * (1 - k / 22); g.beginPath(); g.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0); g.lineTo(Math.cos(a0 + 0.2) * r1, Math.sin(a0 + 0.2) * r1); g.stroke(); }
    }
    g.fillStyle = 'rgba(2,10,30,.95)'; ell(g, 0, 0, 14, 14); g.fill();
  });
  // 海溝：上緣是岩壁、下面黑黑的深海，有微微的光
  ART.trench = mk(512, 96, g => {
    g.fillStyle = lin(g, 0, 0, 0, 96, ['#0e3c60', '#04142e', '#020a1c']); g.fillRect(0, 0, 512, 96);
    const r = rng(37);
    for (let i = 0; i < 26; i++) { const x = r() * 512, w = 16 + r() * 34, h = 12 + r() * 26; g.fillStyle = ['#2f7088', '#235a74', '#3c8096'][i % 3]; poly(g, [x - w / 2, 0, x + w / 2, 0, x + w * 0.2, h, x - w * 0.3, h * 0.7]); g.fill(); }
    for (let i = 0; i < 34; i++) { g.fillStyle = `rgba(120,240,255,${0.25 + r() * 0.5})`; const q = 1 + r() * 2; ell(g, r() * 512, 40 + r() * 50, q, q); g.fill(); }
  });
  // 觸手的一節（亮面在左上）
  ART.tent = ['#ff9ec4', '#ff7a6a'].map((c, i) => mk(64, 64, g => { g.fillStyle = rad(g, 23, 20, 40, c, i ? '#a01030' : '#a82468'); ell(g, 32, 32, 30, 30); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(22, 17, 9, 5, -0.6, 0, 7); g.fill(); }));
  // 水底晃動的光紋
  // （格點上下左右都接得起來，拼在一起看不到接縫）
  ART.caustic = mk(256, 256, g => {
    const r = rng(5), N = 4, C = 256 / N, off = []; g.lineCap = 'round';
    for (let i = 0; i < N * N; i++) off.push([(r() - 0.5) * C * 0.7, (r() - 0.5) * C * 0.7]);
    const at = (x, y) => { const o = off[((y + N) % N) * N + (x + N) % N]; return [x * C + o[0], y * C + o[1]]; };
    for (const [w, al] of [[9, 0.12], [3.5, 0.4]]) {
      g.strokeStyle = `rgba(200,255,250,${al})`; g.lineWidth = w;
      for (let y = -1; y <= N; y++) for (let x = -1; x <= N; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const p = at(x, y), q = at(x + dx, y + dy); g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo((p[0] + q[0]) / 2 + 12, (p[1] + q[1]) / 2 - 12, q[0], q[1]); g.stroke(); }
    }
  });
  // 噴在畫面上的墨汁
  ART.inkBlot = [0, 1, 2].map(v => mk(256, 256, g => {
    const r = rng(v * 17 + 3); g.translate(128, 128);
    g.fillStyle = rad(g, -20, -24, 120, '#4a3a86', '#120c30');
    g.beginPath(); const n = 16; let px, py;
    for (let i = 0; i <= n; i++) { const a = i / n * 6.283, R0 = (i % n) % 2 ? 60 + ((i * 29 + v * 7) % 13) : 84 + ((i % n) * 37 + v * 11) % 22; const x = Math.cos(a) * R0, y = Math.sin(a) * R0; if (!i) g.moveTo(x, y); else g.quadraticCurveTo(px * 1.02, py * 1.02, (px + x) / 2, (py + y) / 2); px = x; py = y; }
    g.closePath(); g.fill();
    for (let i = 0; i < 9; i++) { const a = r() * 6.283, d = 92 + r() * 26, q = 4 + r() * 9; ell(g, Math.cos(a) * d, Math.sin(a) * d, q, q); g.fill(); }
    g.fillStyle = 'rgba(190,180,255,.45)'; g.beginPath(); g.ellipse(-30, -38, 22, 9, -0.6, 0, 7); g.fill();
  }));

  const H = ART.haz;
  H.proj.ink = mk(64, 64, g => { g.fillStyle = rad(g, 24, 22, 34, '#7a68c8', '#140c34'); ell(g, 32, 32, 25, 24); g.fill(); for (const [x, y, q] of [[8, 14, 5], [57, 20, 4], [50, 56, 5]]) { ell(g, x, y, q, q); g.fill(); } g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(23, 21, 7, 4, -0.6, 0, 7); g.fill(); });
  H.projCol.ink = '150,110,255';
}

// ---------- 遠景：深藍的海、珊瑚礁、沉船的影子 ----------
function bgSea(g, CW, hy, r) {
  // 水面透下來的光
  g.fillStyle = radial(g, CW * 0.45, 0, hy * 1.1, 'rgba(235,255,250,.85)', 'rgba(150,245,250,0)', 0, 0); ell(g, CW * 0.45, 0, hy * 1.6, hy * 0.9); g.fill();
  // 遠方的魚群
  g.fillStyle = 'rgba(12,70,120,.55)';
  for (let i = 0; i < 26; i++) { const x = CW * 0.7 + (r() - 0.5) * hy * 1.6, y = hy * (0.36 + (r() - 0.5) * 0.24), s = hy * (0.016 + r() * 0.012); ell(g, x, y, s * 1.8, s * 0.8); g.fill(); poly(g, [x + s * 1.5, y, x + s * 2.8, y - s, x + s * 2.8, y + s]); g.fill(); }
  // 一層一層的珊瑚礁
  for (const [col, amp, n] of [['rgba(28,116,164,.8)', 0.5, 9], ['rgba(20,92,140,.95)', 0.34, 11]]) {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, hy + 2);
    for (let i = 0; i <= n; i++) { const x = i / n * CW, y = hy - hy * amp * (0.25 + r() * 0.75); g.quadraticCurveTo(x - CW / n * 0.75, y - hy * 0.05, x, y); }
    g.lineTo(CW, hy + 2); g.closePath(); g.fill();
    for (let i = 0; i < 7; i++) { const x = r() * CW, h = hy * amp * (0.7 + r() * 0.6); g.beginPath(); g.moveTo(x - hy * 0.02, hy); g.quadraticCurveTo(x + hy * 0.05, hy - h * 0.5, x, hy - h); g.quadraticCurveTo(x + hy * 0.08, hy - h * 0.5, x + hy * 0.03, hy); g.fill(); }
  }
  // 沉船的影子
  const wx = CW * 0.24, w = hy * 0.55; g.fillStyle = 'rgba(12,64,104,.95)';
  poly(g, [wx - w, hy * 0.62, wx + w * 0.7, hy * 0.78, wx + w * 0.6, hy + 2, wx - w * 0.6, hy + 2]); g.fill();
  g.strokeStyle = 'rgba(12,64,104,.95)'; g.lineWidth = Math.max(1.5, hy * 0.025); g.beginPath(); g.moveTo(wx - w * 0.2, hy * 0.74); g.lineTo(wx + w * 0.05, hy * 0.24); g.moveTo(wx - w * 0.4, hy * 0.4); g.lineTo(wx + w * 0.4, hy * 0.5); g.stroke();
}

// ---------- 地上的東西 ----------
// 光紋：貼在地上慢慢晃
function drawCaustics(g, t, dist) {
  if (R.noTex || window.NOTEX) return;
  g.globalCompositeOperation = 'lighter';
  const SP = 9, sw = Math.sin(t * 0.7) * 0.5, al = 0.34 + 0.08 * Math.sin(t * 1.3);
  for (let k = Math.floor((dist - Z0) / SP) - 1; k <= Math.floor((dist + 46) / SP); k++) {
    const z = k * SP - dist + Math.sin(t * 0.5) * 0.3, z0 = Math.max(z, -Z0 + 1), f = clamp(1.2 - z / 46, 0, 1);
    if (z + SP < -Z0 + 1.5) continue;
    // 每一塊再切成幾條，遠近縮放才對得起來（近的切細一點）
    const N = z < 6 ? 8 : z < 20 ? 4 : 2;
    for (let i = 0; i < N; i++) {
      const a = Math.max(z + SP * i / N, z0), b = z + SP * (i + 1) / N; if (b - a < 0.05) continue;
      const pa = P(0, a, 0), pb = P(0, b, 0), sm = (pa.s + pb.s) / 2, w = SP * sm, h = pa.y - pb.y, v1 = 1 - (a - z) / SP, v0 = 1 - (b - z) / SP;
      if (h < 0.5) continue;
      g.globalAlpha = al * f;
      for (let m = -2; m <= 1; m++) { const X = R.cx + (m * SP + sw - R.camX) * sm; if (X > R.W || X + w < 0) continue; g.drawImage(ART.caustic, 0, v0 * 256, 256, (v1 - v0) * 256, X, pb.y, w + 0.5, h + 0.5); }
    }
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}
function drawTrench(g, o, t) {
  const z0 = Math.max(o.z, -Z0 + 0.6), z1 = o.z + o.len;
  if (z1 <= z0 || o.z > ZSPAWN) return;
  const X = ROAD + 9, a = P(-X, z0, 0), b = P(-X, z1, 0), a2 = P(X, z0, 0), b2 = P(X, z1, 0);
  // 鋸齒邊
  const edge = (z, i) => 0.16 * Math.sin(i * 2.3 + o.id) + 0.1 * Math.sin(i * 5.1);
  g.save();
  g.beginPath();
  for (let i = 0; i <= 20; i++) { const x = -X + i / 20 * X * 2, p = P(x, Math.max(-Z0 + 0.6, z1 + edge(z1, i)), 0); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }
  for (let i = 20; i >= 0; i--) { const x = -X + i / 20 * X * 2, p = P(x, Math.max(-Z0 + 0.6, z0 + edge(z0, i + 7)), 0); g.lineTo(p.x, p.y); }
  g.closePath(); g.clip();
  g.drawImage(ART.trench, Math.min(a.x, b.x), b.y - 0.3 * b.s, Math.max(a2.x, b2.x) - Math.min(a.x, b.x), a.y - b.y + 0.6 * a.s);
  g.fillStyle = `rgba(80,220,255,${0.1 + 0.05 * Math.sin(t * 2)})`; g.fillRect(Math.min(a.x, b.x), b.y, Math.max(a2.x, b2.x) - Math.min(a.x, b.x), a.y - b.y);
  g.restore();
  // 亮亮的岩邊：遠的那邊細、近的這邊粗；快掉下去時變紅
  for (const [z, off, w] of [[z1, 0, 0.1], [o.z, 7, 0.17]]) {
    if (z < -Z0 + 0.9) continue;
    g.beginPath(); for (let i = 0; i <= 20; i++) { const x = -X + i / 20 * X * 2, p = P(x, z + edge(z, i + off), 0); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }
    const s = P(0, z, 0).s; g.lineJoin = 'round';
    g.strokeStyle = '#0a2c48'; g.lineWidth = Math.max(3, w * 1.9 * s); g.stroke();
    g.strokeStyle = o.burn ? '#ff7a5a' : '#ffe08a'; g.lineWidth = Math.max(1.5, w * 0.8 * s); g.stroke();
  }
  // 從裡面冒上來的小氣泡
  for (let i = 0; i < 9; i++) {
    const q = (t * 0.45 + i * 0.37) % 1, x = ((i * 53 + o.id * 7) % 84) / 10 - 4.2, z = o.z + 0.5 + (i * 17 % 10) / 10 * (o.len - 1);
    if (z < -Z0 + 1) continue;
    const p = P(x + Math.sin(t * 2 + i) * 0.15, z, q * 2.6 - 0.5), s = (0.16 + (i % 3) * 0.08) * p.s; g.globalAlpha = 0.9 * (1 - q); g.drawImage(ART.bubS, p.x - s, p.y - s, s * 2, s * 2);
  }
  g.globalAlpha = 1;
}
function drawWhirlGround(g, o, t) {
  if (o.z > ZSPAWN || o.z < -Z0 + 2.4) return;
  const rad = o.r * 1.75, m = P(o.x, o.z, 0), a = P(o.x, o.z - rad, 0), b = P(o.x, o.z + rad, 0);
  const rx = rad * m.s, ry = Math.max(3, (a.y - b.y) / 2);
  g.save(); g.translate(m.x, (a.y + b.y) / 2); g.scale(1, ry / rx);
  // 往裡面收的圈圈：看得出來會吸
  for (let i = 0; i < 3; i++) { const q = 1 - (t * 0.8 + i / 3) % 1; g.strokeStyle = `rgba(200,250,255,${0.6 * (1 - q) + 0.08})`; g.lineWidth = rx * 0.04; ell(g, 0, 0, rx * (0.8 + q * 0.75), rx * (0.8 + q * 0.75)); g.stroke(); }
  g.rotate(t * 3.6); g.drawImage(ART.whirl, -rx, -rx, rx * 2, rx * 2);
  g.restore();
}
function drawInkPool(g, o, t) {
  if (o.z < -Z0 + 0.8) return;
  const m = P(o.x, o.z, 0), a = P(o.x, o.z - o.r, 0), b = P(o.x, o.z + o.r, 0), al = clamp(o.life / 0.6, 0, 1), w = o.r * 1.25 * m.s, h = Math.max(3, (a.y - b.y) * 0.62);
  g.globalAlpha = 0.9 * al; g.drawImage(ART.inkBlot[o.id % 3], m.x - w, (a.y + b.y) / 2 - h, w * 2, h * 2); g.globalAlpha = 1;
}
// 章魚大王要壓的兩條路（舉高時地上越來越亮；沒被壓的那條有白色箭頭）
function drawTentWarn(g, b, t) {
  const tn = b.tent; if (!tn || tn.t <= 0) return;
  const z0 = Math.max(-Z0 + 0.6, -2.2), z1 = Math.min(b.z - 0.5, 8.5), k = 1 - tn.t / tn.T;
  for (const lx of tn.lanes) {
    const a = P(lx, z0, 0);
    g.fillStyle = `rgba(255,70,130,${0.16 + k * 0.32 + 0.08 * Math.sin(t * 20)})`; quadW(g, lx - 1.25, z0, lx + 1.25, z1); g.fill();
    g.strokeStyle = 'rgba(255,190,215,.95)'; g.lineWidth = Math.max(2, 0.06 * a.s); quadW(g, lx - 1.25, z0, lx + 1.25, z1); g.stroke();
  }
  for (let i = 0; i < 3; i++) { const z = 1 + i * 1.9, p = P(tn.safe, z, 0.05), s = 0.5 * p.s, q = 0.5 + 0.5 * Math.sin(t * 9 - i * 1.2); g.fillStyle = `rgba(210,255,225,${0.35 + 0.55 * q})`; g.beginPath(); g.moveTo(p.x, p.y + s * 0.5); g.lineTo(p.x - s, p.y - s * 0.3); g.lineTo(p.x + s, p.y - s * 0.3); g.closePath(); g.fill(); }
}

// ---------- 立起來的東西 ----------
// 觸手：從地底鑽出來，舉高 → 打下來壓著 → 縮回去。一節一節的球疊起來
function drawTentacles(g, b, t) {
  const tn = b.tent; if (!tn) return;
  const z0 = Math.min(b.z - 0.8, 8.5), L = z0 + 2.4;
  const rise = tn.t > 0 ? Math.min(1, (tn.T - tn.t) / 0.45) : 1, flat = tn.t > 0 ? 0 : Math.min(1, (1.7 - tn.down) / 0.13), out = tn.down < 0 && tn.t <= 0 ? clamp(-tn.down / 0.35, 0, 1) : 0;
  const img = ART.tent[b.phase > 1 ? 1 : 0], ink = b.phase > 1 ? '#560818' : '#541038', n = 24;
  for (const lx of tn.lanes) {
    const h0 = P(lx, z0, 0);
    // 洞口
    g.fillStyle = 'rgba(6,22,44,.8)'; ell(g, h0.x, h0.y, 1.15 * h0.s * rise * (1 - out), 0.45 * h0.s * rise * (1 - out)); g.fill();
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n * (1 - out), sway = Math.sin(t * 5 + lx + u * 3.4);
      const ax = lx + sway * 0.55 * u, ah = (Math.sin(u * 2.3) * 3.5 + u * 0.8) * rise, az = z0 - 0.3 - u * u * 1.6 * rise;
      const bx = lx + Math.sin(u * 7 + lx) * 0.18 * u, bz = z0 - L * u, bh = 0.38 * (1 - u * 0.45) + (1 - flat) * 0.4;
      const p = P(lerp(ax, bx, flat), Math.max(-Z0 + 1, lerp(az, bz, flat)), lerp(ah, bh, flat));
      pts.push([p.x, p.y, lerp(0.8, 0.3, u) * (0.35 + 0.65 * rise) * p.s, u]);
    }
    if (flat >= 1) { g.fillStyle = 'rgba(4,20,40,.35)'; quadW(g, lx - 0.95, z0 - L + 0.4, lx + 0.95, z0); g.fill(); }
    g.fillStyle = ink; for (const [x, y, r] of pts) { ell(g, x, y, r * 1.13, r * 1.13); g.fill(); }
    for (const [x, y, r] of pts) g.drawImage(img, x - r, y - r, r * 2, r * 2);
    // 吸盤
    for (let i = 3; i < pts.length; i += 2) { const [x, y, r] = pts[i]; const sx = flat > 0.5 ? r * 0.62 : r * 0.3; for (const sd of flat > 0.5 ? [-1, 1] : [-1, 1]) { g.fillStyle = '#ffe2ee'; ell(g, x + sd * sx, y + r * 0.2, r * 0.23, r * 0.2); g.fill(); g.fillStyle = '#d2588e'; ell(g, x + sd * sx, y + r * 0.2, r * 0.11, r * 0.09); g.fill(); } }
  }
}
function drawBubbleObj(g, o, t) {
  const r = o.r * (1 + 0.03 * Math.sin(t * 4 + o.id)), p = P(o.x, o.z, r * 0.95 + 0.12 * Math.sin(t * 2.2 + o.id)), s0 = P(o.x, o.z, 0), s = r * p.s;
  if (p.y + s < 0 || p.y - s > R.H) return;
  drawShadow(g, s0.x, s0.y, o.r * 2 * s0.s);
  // 裡面有往上的箭頭：搭上去會浮起來
  const b = 0.18 * Math.sin(t * 5) * s;
  g.fillStyle = 'rgba(255,255,255,.92)'; g.strokeStyle = 'rgba(10,80,130,.75)'; g.lineWidth = Math.max(1.5, s * 0.08); g.lineJoin = 'round';
  g.beginPath(); g.moveTo(p.x, p.y - s * 0.46 - b * 0.4); g.lineTo(p.x + s * 0.4, p.y + s * 0.02 - b * 0.4); g.lineTo(p.x + s * 0.16, p.y + s * 0.02 - b * 0.4); g.lineTo(p.x + s * 0.16, p.y + s * 0.44 - b * 0.4); g.lineTo(p.x - s * 0.16, p.y + s * 0.44 - b * 0.4); g.lineTo(p.x - s * 0.16, p.y + s * 0.02 - b * 0.4); g.lineTo(p.x - s * 0.4, p.y + s * 0.02 - b * 0.4); g.closePath(); g.stroke(); g.fill();
  g.drawImage(ART.bubble, p.x - s, p.y - s, s * 2, s * 2);
}
// 部隊浮在氣泡裡
function drawFloatBubble(g, G, t) {
  if (!(G.fh > 0.1) || !G.float) return;
  const cr = crowdR(), c = P(G.px, 0, G.fh + 0.55), a = P(G.px, -cr.rz, G.fh), b = P(G.px, cr.rz, G.fh + 1.1);
  const wob = 0.025 * Math.sin(t * 6), rx = (cr.rx + 0.45) * c.s * (1 + wob), ry = Math.max(rx * 0.72, (a.y - b.y) / 2 + 0.5 * c.s) * (1 - wob);
  g.globalAlpha = G.float.t < 0.7 ? (Math.sin(t * 26) > 0 ? 1 : 0.45) : 1;   // 快破掉的時候閃
  g.drawImage(ART.bubble, c.x - rx, (a.y + b.y) / 2 - ry, rx * 2, ry * 2);
  g.globalAlpha = 1;
}

// ---------- 最上面一層：光線、弱點記號、墨汁 ----------
function drawSeaTop(g, G, t) {
  for (const b of G.objs) {
    if (b.t !== 'boss' || b.dead || !(b.weak > 0)) continue;
    const p = P(b.x, b.z, b.h * 0.98), s = P(b.x, b.z, 0).s, y = p.y - s * (0.55 + 0.25 * Math.abs(Math.sin(t * 7)));
    // 頭上轉圈圈的星星＋往下指的黃色箭頭＝趁現在打這裡
    for (let i = 0; i < 4; i++) { const a = t * 4 + i * 1.571, sx = p.x + Math.cos(a) * 1.3 * s, sy = p.y + s * 0.35 + Math.sin(a) * 0.35 * s, q = 0.24 * s; g.fillStyle = '#ffe65a'; g.beginPath(); for (let k = 0; k < 10; k++) { const an = k / 10 * 6.283 - 1.57, r = k % 2 ? q * 0.45 : q; g.lineTo(sx + Math.cos(an) * r, sy + Math.sin(an) * r); } g.closePath(); g.fill(); }
    const w = 0.62 * s; g.fillStyle = '#ffd52e'; g.strokeStyle = '#7a3a00'; g.lineWidth = Math.max(2, 0.11 * s); g.lineJoin = 'round';
    g.beginPath(); g.moveTo(p.x, y); g.lineTo(p.x - w, y - w * 0.95); g.lineTo(p.x - w * 0.4, y - w * 0.95); g.lineTo(p.x - w * 0.4, y - w * 1.75); g.lineTo(p.x + w * 0.4, y - w * 1.75); g.lineTo(p.x + w * 0.4, y - w * 0.95); g.lineTo(p.x + w, y - w * 0.95); g.closePath(); g.stroke(); g.fill();
  }
  const ik = G.ink;
  if (ik) {
    const r = rng(ik.seed * 7 + 1), age = ik.T - ik.t, fade = clamp(ik.t / 1.1, 0, 1), port = R.H > R.W, base = Math.min(R.W * (port ? 0.62 : 0.34), R.H * 0.5);
    for (let i = 0; i < 5; i++) {
      const x = R.W * (0.12 + 0.76 * ((i * 0.41 + r() * 0.2) % 1)), y = R.H * (0.16 + r() * 0.34), k = clamp((age - i * 0.07) / 0.14, 0, 1), s = base * (0.7 + r() * 0.5) * (0.4 + 0.6 * k);
      if (k <= 0) continue;
      g.globalAlpha = 0.93 * fade; g.drawImage(ART.inkBlot[i % 3], x - s / 2, y - s / 2 + age * R.H * 0.015, s, s * (1 + age * 0.06));
    }
    g.globalAlpha = 1;
  }
}
// 從水面照下來的光線（一整張先畫好，慢慢左右晃）
function drawRays(g, t) {
  if (!R.rays || R.rays.H !== R.H || R.rays.W !== R.W) {
    const w = Math.ceil(R.W * 0.65), h = Math.ceil(R.H / 2), c = mkCanvas(w, h), k = c.getContext('2d'), r = rng(8);
    for (let i = 0; i < 7; i++) {
      const x = w * (i + 0.3 + r() * 0.5) / 7, w0 = w * (0.02 + r() * 0.03), w1 = w0 * 3.4, dx = -h * 0.28, len = h * (0.6 + r() * 0.4);
      const gr = k.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, `rgba(200,255,250,${0.15 + r() * 0.1})`); gr.addColorStop(1, 'rgba(160,250,255,0)');
      k.fillStyle = gr; k.beginPath(); k.moveTo(x - w0, 0); k.lineTo(x + w0, 0); k.lineTo(x + dx + w1, len); k.lineTo(x + dx - w1, len); k.closePath(); k.fill();
    }
    R.rays = { c, W: R.W, H: R.H };
  }
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7 + 0.2 * Math.sin(t * 0.8);
  g.drawImage(R.rays.c, -R.W * 0.12 + Math.sin(t * 0.35) * R.W * 0.05, 0, R.W * 1.24, R.H);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

// 氣泡破掉、冒出來的小氣泡
FX.pop = (x, z, h, k) => {
  FX.add({ k: 'ring', x, z, life: 0.35, size: 2.4 * k, col: '210,250,255' });
  for (let i = 0; i < 12 * k; i++) FX.add({ k: 'puff', spr: 'bubS', x: x + FX.rnd(-1.4, 1.4) * k, z: z + FX.rnd(-0.6, 0.6), h: h + FX.rnd(-0.6, 1), life: FX.rnd(0.45, 0.95), size: FX.rnd(0.25, 0.6), grow: 1.25, rise: FX.rnd(1.2, 2.6), a: 1 });
};
FX.swallow = e => { for (let i = 0; i < 4; i++) FX.add({ k: 'puff', spr: 'bubS', x: e.x + FX.rnd(-0.4, 0.4), z: e.z, h: FX.rnd(0.1, 0.8), life: 0.6, size: 0.4, grow: 1.2, rise: 1.8, a: 1 }); };
Object.assign(ENEMY_COL, { eagle: '#a8784a', bomber: '#ff6a5a', puffer: '#ffc83a', jelly: '#ff9aee', crab: '#ff6a3a' });

// ---------- 頭目：章魚大王（2D 備用）----------
BOSS_DRAW.kraken = function (g, a) {
  const B = a.bob, c0 = a.rage ? '#ff8a7a' : '#ff9ac0', c1 = a.rage ? '#a81230' : '#b03070';
  const arm = (pts, w) => { for (let i = 0; i < pts.length; i++) { const q = i / (pts.length - 1), r = w * (1 - q * 0.68); g.fillStyle = radial(g, pts[i][0], pts[i][1], r, c0, c1); ell(g, pts[i][0], pts[i][1], r, r); g.fill(); if (i % 2 && q > 0.15) { g.fillStyle = '#ffe2ee'; ell(g, pts[i][0], pts[i][1] + r * 0.25, r * 0.34, r * 0.28); g.fill(); } } };
  const curve = (x0, y0, x1, y1, x2, y2) => { const o = []; for (let i = 0; i <= 13; i++) { const t = i / 13; o.push([(1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * x1 + t * t * x2, (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * y1 + t * t * y2]); } return o; };
  // 地上的觸手
  for (const sd of [-1, 1]) { const w = Math.sin(a.ph * 2 + sd) * 0.15; arm(curve(sd * 0.7, -0.9, sd * 2.0, -0.2 + w, sd * 2.9, -0.9 - w), 0.42); arm(curve(sd * 0.5, -0.7, sd * 1.2, 0.1, sd * 2.0, -0.12 + w), 0.4); }
  // 舉起來的兩隻
  for (const sd of [-1, 1]) arm(a.raise ? curve(sd * 1.1, -1.4, sd * 2.7, -2.6, sd * 1.9, -5.4) : curve(sd * 1.1, -1.4, sd * 2.7, -1.8 + a.ap * 1.2, sd * (2.4 - a.ap), -3.1 + a.ap * 2.9 + B), 0.44);
  // 身體、頭
  g.fillStyle = radial(g, -0.4, -1.6 + B, 1.7, c0, c1); ell(g, 0, -1.25 + B, 1.45, 1.1); g.fill();
  g.fillStyle = radial(g, -0.5, -3.5 + B, 2.3, '#ffd0de', c1); ell(g, 0, -3.0 + B, 1.62, 1.72); g.fill();
  g.fillStyle = 'rgba(255,255,255,.3)'; for (const [x, y, r] of [[-0.9, -3.6, 0.2], [0.95, -3.4, 0.24], [0.7, -4.0, 0.14], [-0.6, -4.1, 0.13]]) { ell(g, x, y + B, r, r * 0.8); g.fill(); }
  // 皇冠
  g.fillStyle = lin(g, -0.7, 0, 0.7, 0, ['#ffb020', '#fff0a0', '#f0a010']); poly(g, [-0.72, -4.5 + B, -0.8, -5.25 + B, -0.38, -4.92 + B, 0, -5.45 + B, 0.38, -4.92 + B, 0.8, -5.25 + B, 0.72, -4.5 + B]); g.fill();
  g.fillStyle = '#3fd0ff'; ell(g, 0, -4.78 + B, 0.13, 0.13); g.fill();
  for (const sd of [-1, 1]) {
    g.fillStyle = '#fff'; ell(g, sd * 0.62, -2.75 + B, 0.42, 0.46); g.fill();
    g.fillStyle = a.rage ? '#ff2040' : '#2a1040'; ell(g, sd * 0.58, -2.66 + B, 0.2, 0.25); g.fill();
    g.fillStyle = '#fff'; ell(g, sd * 0.58 - 0.08, -2.78 + B, 0.07, 0.07); g.fill();
    g.strokeStyle = '#5a1040'; g.lineWidth = 0.13; g.lineCap = 'round'; g.beginPath(); g.moveTo(sd * 1.05, -3.42 + B); g.lineTo(sd * 0.3, -3.16 + B); g.stroke();
  }
  g.fillStyle = '#5a1040'; ell(g, 0, -1.95 + B, 0.28 + a.ap * 0.12, 0.16 + a.ap * 0.2); g.fill();
};
