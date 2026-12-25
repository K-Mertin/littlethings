// 萬軍守城（複製自千軍突圍 rush/js/sea.js）— 海底王國：場景、河豚、水母、螃蟹、章魚大王的畫法，
// 加上守城用的機關：海溝和大氣泡、漩渦、墨汁、壓下來的觸手（邏輯在 defense.js 的「海底的機關」）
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
      const M = clamp(Math.ceil(R.W / 2 / w), 2, 5);   // 橫拿、平板看得到比較寬
      for (let m = -M; m < M; m++) { const X = R.cx + (m * SP + sw - R.camX) * sm; if (X > R.W || X + w < 0) continue; g.drawImage(ART.caustic, 0, v0 * 256, 256, (v1 - v0) * 256, X, pb.y, w + 0.5, h + 0.5); }
    }
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}
function drawTrench(g, o, t) {
  const z0 = Math.max(o.z, -Z0 + 0.6), z1 = o.z + o.len;
  if (z1 <= z0 || o.z > ZSPAWN) return;
  const X = Math.max(ROAD + 9, R.W * 0.55 / P(0, z1, 0).s + 1), N = Math.round(X * 1.5), a = P(-X, z0, 0), b = P(-X, z1, 0), a2 = P(X, z0, 0), b2 = P(X, z1, 0);
  // 鋸齒邊
  const edge = (z, i) => 0.16 * Math.sin(i * 2.3 + o.id) + 0.1 * Math.sin(i * 5.1);
  g.save();
  g.beginPath();
  for (let i = 0; i <= N; i++) { const x = -X + i / N * X * 2, p = P(x, Math.max(-Z0 + 0.6, z1 + edge(z1, i)), 0); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }
  for (let i = N; i >= 0; i--) { const x = -X + i / N * X * 2, p = P(x, Math.max(-Z0 + 0.6, z0 + edge(z0, i + 7)), 0); g.lineTo(p.x, p.y); }
  g.closePath(); g.clip();
  g.drawImage(ART.trench, Math.min(a.x, b.x), b.y - 0.3 * b.s, Math.max(a2.x, b2.x) - Math.min(a.x, b.x), a.y - b.y + 0.6 * a.s);
  g.fillStyle = `rgba(80,220,255,${0.1 + 0.05 * Math.sin(t * 2)})`; g.fillRect(Math.min(a.x, b.x), b.y, Math.max(a2.x, b2.x) - Math.min(a.x, b.x), a.y - b.y);
  g.restore();
  // 亮亮的岩邊：遠的那邊細、近的這邊粗；快掉下去時變紅
  for (const [z, off, w] of [[z1, 0, 0.1], [o.z, 7, 0.17]]) {
    if (z < -Z0 + 0.9) continue;
    g.beginPath(); for (let i = 0; i <= N; i++) { const x = -X + i / N * X * 2, p = P(x, z + edge(z, i + off), 0); i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); }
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
}// ---------- 守城的機關 ----------
// 往前的箭頭（一串，越往前越亮）
function seaChev(g, x, z, s, a, col) {
  const p = P(x, z, 0.05), l = P(x - s, z - s * 0.9, 0.05), q = P(x + s, z - s * 0.9, 0.05), m = P(x, z - s * 0.35, 0.05);
  g.fillStyle = `rgba(${col},${a})`; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.lineTo(m.x, m.y); g.lineTo(l.x, l.y); g.closePath(); g.fill();
}
// 畫在地上的：海溝＋碼頭、漩渦、墨汁、觸手的預告
function drawSeaGround(g, o, t) {
  if (o.t === 'dtrench') {
    drawTrench(g, o, t);
    for (const b of o.docks) {
      const z = o.z - 1.1, m = P(b.x, z, 0), a = P(b.x, z - SEA.dockW, 0), c = P(b.x, z + SEA.dockW * 0.8, 0), rx = SEA.dockW * m.s, ry = (a.y - c.y) / 2, y = (a.y + c.y) / 2;
      // 碼頭：現在可以搭的亮起來，快開船的時候閃
      g.fillStyle = b.on ? 'rgba(120,255,240,.32)' : 'rgba(10,50,80,.28)'; ell(g, m.x, y, rx, ry); g.fill();
      g.strokeStyle = b.on ? (b.soon && Math.sin(t * 22) > 0 ? '#ffe066' : '#d8fff8') : 'rgba(190,230,240,.45)'; g.lineWidth = Math.max(1.5, 0.08 * m.s);
      g.setLineDash(b.on ? [] : [0.25 * m.s, 0.2 * m.s]); ell(g, m.x, y, rx, ry); g.stroke(); g.setLineDash([]);
      if (b.on) for (let i = 0; i < 4; i++) { const q = (t * 1.1 + i / 4) % 1; seaChev(g, b.x, o.z + 0.4 + q * (o.len + 0.5), 0.42, 0.95 * Math.sin(q * Math.PI), '255,240,150'); }
    }
  } else if (o.t === 'dwhirl') {
    const k = o.warn > 0 ? 0.3 + 0.35 * (1 - o.warn / SEA.whirlWarn) : Math.min(1, o.life / 0.5, 0.65 + (SEA.whirlLife - o.life) * 1.6);
    if (o.warn > 0) {
      // 預告：外圈一閃一閃，中間的漩渦慢慢變大
      const m = P(o.x, o.z, 0), a = P(o.x, o.z - o.r, 0), c = P(o.x, o.z + o.r, 0), rx = o.r * m.s, ry = (a.y - c.y) / 2;
      g.fillStyle = `rgba(20,60,150,${0.25 + 0.12 * Math.sin(t * 14)})`; ell(g, m.x, (a.y + c.y) / 2, rx, ry); g.fill();
      g.setLineDash([0.35 * m.s, 0.25 * m.s]); g.lineDashOffset = -t * m.s; g.strokeStyle = `rgba(255,255,255,${0.7 + 0.3 * Math.sin(t * 14)})`; g.lineWidth = Math.max(2, 0.1 * m.s); ell(g, m.x, (a.y + c.y) / 2, rx, ry); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
    }
    g.globalAlpha = o.warn > 0 ? 0.75 : 1; drawWhirlGround(g, { x: o.x, z: o.z, r: o.r * 0.69 * k }, t); g.globalAlpha = 1;
  } else if (o.t === 'pool') drawInkPool(g, o, t);
  else if (o.t === 'boss' && o.tent) drawTentWarn(g, o, t);
}
// 立起來的（一起照遠近排）：氣泡在小兵前面、墨汁的泡沫蓋住小兵的腳、觸手在最上面
function seaItems(items, o) {
  if (o.t === 'dtrench') for (const b of o.docks) { if (b.on || b.fly || b.hint) items.push({ z: o.z - 2.1 + b.q * (o.len + 2.4), sea: b, tr: o }); }
  else if (o.t === 'pool' && o.ink) for (const i of [0.3, -0.35, -0.9]) items.push({ z: o.z + i * o.r, sea: o, k: i });
  else if (o.t === 'boss' && o.tent) items.push({ z: (o.tent.t > 0 ? o.tent.z1 || SEA.tentZ1 : o.tent.z0 || SEA.tentZ0) - 0.5, sea: o });
}
function drawSeaItem(g, it, t) {
  const o = it.sea;
  if (it.tr) drawDock(g, o, it.tr, t);
  else if (o.t === 'pool') {
    // 黏黏的墨泡
    const al = clamp(o.life / 0.6, 0, 1);
    for (let i = 0; i < 5; i++) { const x = o.x + (i - 2 + it.k * 0.6) * o.r * 0.4, q = (t * 0.6 + i * 0.31 + it.k) % 1; if (Math.hypot((x - o.x) / o.r, it.k) > 0.95) continue; const p = P(x, it.z, 0.08 + 0.1 * Math.sin(q * 3.1)), r = 0.3 * Math.sin(q * 3.1) * p.s; g.globalAlpha = 0.85 * al; g.drawImage(ART.haz.proj.ink, p.x - r, p.y - r * 0.8, r * 2, r * 1.6); }
    g.globalAlpha = 1;
  } else drawTentacle(g, o, t);
}
// 碼頭上的大氣泡（長出來 → 等人 → 快開船會抖 → 飛過海溝）
function drawDock(g, b, o, t) {
  const cz = o.z - 1.1 + b.q * (o.len + 2.4);
  if (b.hint) { for (let i = 0; i < 6; i++) { const q = (t * 1.3 + i / 6) % 1, p = P(b.x + Math.sin(i * 2.4) * 0.7, cz + Math.cos(i * 2.4) * 0.5, q * 1.4), s = 0.2 * p.s; g.globalAlpha = 1 - q; g.drawImage(ART.bubS, p.x - s, p.y - s, s * 2, s * 2); } g.globalAlpha = 1; return; }
  const e = b.grow < 1 ? b.grow * (1 + 0.25 * Math.sin(b.grow * 3.1)) : 1, r = 1.45 * e * (1 + 0.03 * Math.sin(t * 5 + b.x)) * (b.soon ? 1 + 0.04 * Math.sin(t * 34) : 1);
  const up = b.fly ? 0.5 + 0.8 * Math.sin(b.q * Math.PI) : 0.1, p = P(b.x, cz, r * 0.72 + up), g0 = P(b.x, cz, 0), s = r * p.s;
  drawShadow(g, g0.x, g0.y, r * 1.8 * g0.s);
  g.drawImage(ART.bubble, p.x - s, p.y - s, s * 2, s * 2);
  if (b.soon && Math.sin(t * 22) > 0) { g.strokeStyle = 'rgba(255,230,110,.95)'; g.lineWidth = Math.max(2, 0.1 * p.s); ell(g, p.x, p.y, s * 0.97, s * 0.97); g.stroke(); }
}
// 觸手要壓的半邊：地上越來越紅；另外半邊有箭頭叫你過去
function drawTentWarn(g, b, t) {
  const tn = b.tent, z0 = tn.z0 || SEA.tentZ0, z1 = tn.z1 || SEA.tentZ1;
  if (tn.t <= 0) return;
  const k = 1 - tn.t / tn.T;
  g.fillStyle = `rgba(255,45,65,${0.36 + k * 0.28 + 0.08 * Math.sin(t * 20)})`; quadW(g, tn.x - SEA.tentW, z0, tn.x + SEA.tentW, z1); g.fill();
  g.strokeStyle = 'rgba(255,190,215,.95)'; g.lineWidth = Math.max(2, 0.08 * P(0, z0, 0).s); g.stroke();
  const near = tn.z0 ? 1.4 : 3.2;
  for (const z of [near, near + 3.4]) for (let i = 0; i < 3; i++) {
    const x = -tn.side * (0.1 + i * 1.15), p = P(x, z, 0.05), s = 0.62 * p.s, d = -tn.side, q = 0.5 + 0.5 * Math.sin(t * 10 - i * 1.3);
    g.fillStyle = `rgba(200,255,215,${0.35 + 0.6 * q})`; g.strokeStyle = 'rgba(10,70,60,.6)'; g.lineWidth = Math.max(1, 0.05 * p.s);
    g.beginPath(); g.moveTo(p.x + d * s, p.y); g.lineTo(p.x - d * s * 0.5, p.y - s * 0.8); g.lineTo(p.x - d * s * 0.05, p.y); g.lineTo(p.x - d * s * 0.5, p.y + s * 0.8); g.closePath(); g.stroke(); g.fill();
  }
}
// 觸手：從頭目腳邊鑽出來，舉高 → 打下來壓著 → 縮回去。一節一節的球疊起來
function drawTentacle(g, b, t) {
  const tn = b.tent; if (!tn) return;
  const z0 = (tn.z1 || SEA.tentZ1) - 0.6, L = z0 - (tn.z0 || SEA.tentZ0) - 0.6, big = L > 10 ? 1.35 : 0.85, lx = tn.x;
  const rise = tn.t > 0 ? clamp((tn.T - tn.t) / 0.45, 0, 1) : 1, flat = tn.t > 0 ? 0 : Math.min(1, (1.7 - tn.down) / 0.13), out = tn.t <= 0 && tn.down < 0 ? clamp(-tn.down / 0.35, 0, 1) : 0;
  const img = ART.tent[b.phase > 1 ? 1 : 0], ink = b.phase > 1 ? '#560818' : '#541038', n = L > 10 ? 40 : 24, h0 = P(lx, z0, 0);
  g.fillStyle = 'rgba(6,22,44,.8)'; ell(g, h0.x, h0.y, 1.25 * big * h0.s * rise * (1 - out), 0.6 * big * h0.s * rise * (1 - out)); g.fill();
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n * (1 - out), sway = Math.sin(t * 5 + lx + u * 3.4);
    const ax = lx + sway * 0.7 * u, ah = (Math.sin(u * 2.3) * 5 + u * 1.6) * rise * big * 0.85, az = z0 - 0.3 - u * u * 2.4 * rise;
    const bx = lx + Math.sin(u * 9 + lx) * 0.22 * u, bz = z0 - L * u, bh = 0.4 * (1 - u * 0.45) + (1 - flat) * 0.5;
    const p = P(lerp(ax, bx, flat), lerp(az, bz, flat), lerp(ah, bh, flat));
    pts.push([p.x, p.y, lerp(0.86, 0.36, u) * big * (0.35 + 0.65 * rise) * p.s]);
  }
  if (flat >= 1) { g.fillStyle = 'rgba(4,20,40,.35)'; quadW(g, lx - big, z0 - L + 0.4, lx + big, z0); g.fill(); }
  g.fillStyle = ink; for (const [x, y, r] of pts) { ell(g, x, y, r * 1.12, r * 1.12); g.fill(); }
  for (const [x, y, r] of pts) g.drawImage(img, x - r, y - r, r * 2, r * 2);
  // 吸盤
  for (let i = 3; i < pts.length; i += 2) { const [x, y, r] = pts[i], sx = flat > 0.5 ? r * 0.62 : r * 0.3; for (const sd of [-1, 1]) { g.fillStyle = '#ffe2ee'; ell(g, x + sd * sx, y + r * 0.2, r * 0.23, r * 0.2); g.fill(); g.fillStyle = '#d2588e'; ell(g, x + sd * sx, y + r * 0.2, r * 0.11, r * 0.09); g.fill(); } }
}
// 海底的小兵戴一頂泡泡頭盔：跟小兵的圖先合成一張存起來，一次畫一張就好
const SEA_HELM = new WeakMap();
function seaHelm(spr) {
  let c = SEA_HELM.get(spr);
  if (!c) {
    c = mk(spr.width, spr.height, g => { g.drawImage(spr, 0, 0); const H = spr.height * (1 - (spr.foot || 0)), q = H * 0.62; g.drawImage(ART.helm, spr.width / 2 - q / 2, -q * 0.02, q, q); });
    c.wh = spr.wh; c.foot = spr.foot; SEA_HELM.set(spr, c);
  }
  return c;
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
Object.assign(ENEMY_COL, { puffer: '#ffc83a', jelly: '#ff9aee', crab: '#ff6a3a' });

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
