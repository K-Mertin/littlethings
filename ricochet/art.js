// 反彈神射手：美術（全部用 Canvas 2D 程式畫，沒有圖片素材）
// - scene()：把地板、外框、牆、海綿、鏡子預先畫到一張離屏畫布（每關／縮放改變時畫一次）
// - backdrop()：場地外面的背景（草地、雪地、工廠、城堡）
// - hero() / enemy() / barrel() …：每一格都要畫、會動的東西
// 座標都是「世界座標」（場地 800×560）。直式螢幕時場地轉了 90°，角色和臉用 upright() 轉回正的。
(function (root) {
  'use strict';
  const C = root.RicoCore.C;
  const TAU = Math.PI * 2;
  let ctx = null, portrait = false;
  const Art = {};
  Art.use = (c, p) => { ctx = c; portrait = p; };

  // 固定種子的亂數：同一關每次畫出來都一樣
  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const lerp = (a, b, k) => a + (b - a) * k;
  function shade(hex, k) {       // k>0 變亮、k<0 變暗
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (k >= 0) { r = lerp(r, 255, k); g = lerp(g, 255, k); b = lerp(b, 255, k); } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  Art.rr = rr;
  function upright(x, y, fn) { ctx.save(); ctx.translate(x, y); if (portrait) ctx.rotate(Math.PI / 2); fn(); ctx.restore(); }
  Art.upright = upright;
  // 世界方向向量 → 正立的本地座標方向
  function localDir(vx, vy) { return portrait ? [vy, -vx] : [vx, vy]; }
  Art.localDir = localDir;

  // ── 主題 ──
  const THEMES = {
    camp: { name: '訓練營', bg: '#86c35d', bg2: '#6fae49', floor: 'wood', wall: '#9a95a8', wallDark: '#4b4560', frame: '#8a5a32', soft: '#9b6bff' },
    ice: { name: '冰晶洞', bg: '#cfe9f7', bg2: '#b4dcf1', floor: 'ice', wall: '#8fd0f0', wallDark: '#3c7fa8', frame: '#e9f6ff', soft: '#9b6bff' },
    factory: { name: '機關工廠', bg: '#59616e', bg2: '#4b525d', floor: 'metal', wall: '#6f7d8c', wallDark: '#2c333d', frame: '#3b434e', soft: '#9b6bff' },
    pirate: { name: '海盜船', bg: '#2f8fd0', bg2: '#1f6fb0', floor: 'deck', wall: '#b07a45', wallDark: '#5a3b22', frame: '#7a4a24', soft: '#9b6bff' },
    sea: { name: '海底', bg: '#1e6fa8', bg2: '#0f4a7a', floor: 'sand', wall: '#e8846a', wallDark: '#9a3f3a', frame: '#8a6a4a', soft: '#9b6bff' },
    jungle: { name: '叢林', bg: '#2f7d3a', bg2: '#1f5e2a', floor: 'grass', wall: '#8b8f74', wallDark: '#3d4a2c', frame: '#c9a54a', soft: '#9b6bff' },
    space: { name: '太空站', bg: '#0e0b2a', bg2: '#1a1240', floor: 'panel', wall: '#d8dde6', wallDark: '#5a6478', frame: '#c9d0da', soft: '#9b6bff' },
    castle: { name: '魔王城堡', bg: '#2d2340', bg2: '#251c36', floor: 'stone', wall: '#5d5674', wallDark: '#211b30', frame: '#4a4260', soft: '#9b6bff' },
    volcano: { name: '火山', bg: '#4a1d14', bg2: '#1f0c08', floor: 'basalt', wall: '#5b4b49', wallDark: '#1e1412', frame: '#2b211f', soft: '#9b6bff' },
  };
  Art.THEMES = THEMES;

  // ── 場地外面的背景 ──
  Art.backdrop = function (key, w, h, dpr, seed) {
    const T = THEMES[key] || THEMES.camp;
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
    const c = cv.getContext('2d'); c.scale(dpr, dpr);
    const R = rng(seed || 7);
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, T.bg); g.addColorStop(1, T.bg2);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const n = Math.round(w * h / 2600);
    if (key === 'camp') {
      for (let i = 0; i < n; i++) {           // 草
        const x = R() * w, y = R() * h, s = 3 + R() * 5;
        c.strokeStyle = R() < 0.5 ? 'rgba(40,110,30,.35)' : 'rgba(190,240,140,.35)'; c.lineWidth = 1.6; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x, y); c.lineTo(x - s * 0.4, y - s); c.moveTo(x, y); c.lineTo(x + s * 0.1, y - s * 1.2); c.moveTo(x, y); c.lineTo(x + s * 0.5, y - s * 0.9); c.stroke();
      }
      for (let i = 0; i < n / 14; i++) {      // 小花
        const x = R() * w, y = R() * h; c.fillStyle = ['#fff', '#ffe066', '#ff9ec4'][i % 3];
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, 2, 0, TAU); c.fill(); }
        c.fillStyle = '#f5a623'; c.beginPath(); c.arc(x, y, 1.6, 0, TAU); c.fill();
      }
    } else if (key === 'ice') {
      for (let i = 0; i < n / 2; i++) {
        const x = R() * w, y = R() * h, s = 1 + R() * 2.5; c.fillStyle = `rgba(255,255,255,${0.4 + R() * 0.5})`; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill();
      }
      for (let i = 0; i < n / 20; i++) { const x = R() * w, y = R() * h; flake(c, x, y, 5 + R() * 6); }
    } else if (key === 'factory') {
      c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1;
      for (let x = 0; x < w; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      for (let y = 0; y < h; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      for (let i = 0; i < 6; i++) {            // 管線
        const y = R() * h, t = 10 + R() * 10; c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, y + 3, w, t);
        const pg = c.createLinearGradient(0, y, 0, y + t); pg.addColorStop(0, '#8b96a3'); pg.addColorStop(0.5, '#c2cad3'); pg.addColorStop(1, '#6c7682');
        c.fillStyle = pg; c.fillRect(0, y, w, t);
        for (let x = R() * 120; x < w; x += 140 + R() * 120) { c.fillStyle = '#56606b'; c.fillRect(x, y - 3, 10, t + 6); }
      }
    } else if (key === 'pirate') {
      for (let y = 10; y < h; y += 26) {
        c.strokeStyle = `rgba(255,255,255,${0.12 + R() * 0.2})`; c.lineWidth = 2;
        c.beginPath(); const ph = R() * 50;
        for (let x = -20; x < w + 20; x += 8) { const yy = y + Math.sin((x + ph) / 22) * 4; x === -20 ? c.moveTo(x, yy) : c.lineTo(x, yy); }
        c.stroke();
      }
      for (let i = 0; i < n / 10; i++) { const x = R() * w, y = R() * h; c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(x, y, 6 + R() * 8, 2, 0, 0, TAU); c.fill(); }
    } else if (key === 'sea') {
      for (let k = 0; k < 7; k++) {            // 光柱
        const x = R() * w; c.fillStyle = 'rgba(200,240,255,.06)'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 60, 0); c.lineTo(x + 160, h); c.lineTo(x + 40, h); c.closePath(); c.fill();
      }
      for (let i = 0; i < n / 3; i++) { const x = R() * w, y = R() * h, r = 1 + R() * 4; c.strokeStyle = `rgba(220,245,255,${0.25 + R() * 0.4})`; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
      for (let i = 0; i < n / 30; i++) {       // 小魚
        const x = R() * w, y = R() * h, sz = 5 + R() * 6, col = ['#ffb347', '#ffd34d', '#7fd6ff', '#ff8fb0'][i % 4];
        c.fillStyle = col; c.beginPath(); c.ellipse(x, y, sz, sz * 0.55, 0, 0, TAU); c.fill();
        c.beginPath(); c.moveTo(x - sz * 0.8, y); c.lineTo(x - sz * 1.6, y - sz * 0.6); c.lineTo(x - sz * 1.6, y + sz * 0.6); c.closePath(); c.fill();
      }
    } else if (key === 'jungle') {
      for (let i = 0; i < n / 2; i++) {        // 大葉子
        const x = R() * w, y = R() * h, sz = 14 + R() * 26, a = R() * TAU;
        c.save(); c.translate(x, y); c.rotate(a);
        c.fillStyle = ['#3f9a47', '#2f8a3d', '#4fae52', '#276f31'][Math.floor(R() * 4)];
        c.beginPath(); c.moveTo(0, -sz); c.quadraticCurveTo(sz * 0.7, 0, 0, sz); c.quadraticCurveTo(-sz * 0.7, 0, 0, -sz); c.fill();
        c.strokeStyle = 'rgba(0,40,0,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -sz); c.lineTo(0, sz); c.stroke();
        c.restore();
      }
      for (let i = 0; i < n / 25; i++) { const x = R() * w, y = R() * h; c.fillStyle = ['#ff6b9a', '#ffd34d', '#ff8a3d'][i % 3]; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.4, 0, TAU); c.fill(); } }
    } else if (key === 'space') {
      for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = R() * 1.4 + 0.2; c.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
      const pg = c.createRadialGradient(w * 0.88, h * 0.2, 5, w * 0.88, h * 0.2, 90); pg.addColorStop(0, '#ffb36b'); pg.addColorStop(0.7, '#d9643a'); pg.addColorStop(1, 'rgba(217,100,58,0)');
      c.fillStyle = pg; c.beginPath(); c.arc(w * 0.88, h * 0.2, 90, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,220,170,.55)'; c.lineWidth = 4; c.beginPath(); c.ellipse(w * 0.88, h * 0.2, 120, 22, -0.3, 0, TAU); c.stroke();
      const ng = c.createRadialGradient(w * 0.15, h * 0.8, 10, w * 0.15, h * 0.8, 260); ng.addColorStop(0, 'rgba(130,80,255,.35)'); ng.addColorStop(1, 'rgba(130,80,255,0)');
      c.fillStyle = ng; c.fillRect(0, 0, w, h);
    } else if (key === 'castle') {
      for (let i = 0; i < n / 3; i++) { const x = R() * w, y = R() * h; c.fillStyle = `rgba(255,240,200,${0.15 + R() * 0.5})`; c.beginPath(); c.arc(x, y, R() * 1.4 + 0.3, 0, TAU); c.fill(); }
    } else if (key === 'volcano') {
      const lg = c.createLinearGradient(0, h * 0.55, 0, h); lg.addColorStop(0, 'rgba(255,90,30,0)'); lg.addColorStop(1, 'rgba(255,90,30,.35)');   // 底下岩漿的紅光
      c.fillStyle = lg; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 5; k++) {            // 遠方的火山
        const x = R() * w, bw = 140 + R() * 160, bh = 70 + R() * 90, y = h * (0.25 + R() * 0.6);
        c.fillStyle = 'rgba(25,10,8,.45)'; c.beginPath(); c.moveTo(x - bw, y + bh * 0.3); c.lineTo(x - bw * 0.15, y - bh); c.lineTo(x + bw * 0.15, y - bh); c.lineTo(x + bw, y + bh * 0.3); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,120,40,.5)'; c.beginPath(); c.ellipse(x, y - bh, bw * 0.15, 4, 0, 0, TAU); c.fill();
      }
      for (let i = 0; i < n / 2; i++) {        // 火星
        const x = R() * w, y = R() * h, r = 0.6 + R() * 1.8; c.fillStyle = `rgba(255,${120 + Math.floor(R() * 110)},60,${0.35 + R() * 0.55})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      }
    }
    return cv;
  };
  function flake(c, x, y, s) {
    c.save(); c.translate(x, y); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.4; c.lineCap = 'round';
    for (let k = 0; k < 6; k++) { c.rotate(TAU / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s); c.moveTo(0, -s * 0.55); c.lineTo(s * 0.25, -s * 0.8); c.moveTo(0, -s * 0.55); c.lineTo(-s * 0.25, -s * 0.8); c.stroke(); }
    c.restore();
  }

  // ── 場地（離屏畫布）──
  const M = 30;      // 外框寬度（畫在場地外圍）
  Art.MARGIN = M;
  Art.scene = function (def, world, key, res, seed) {
    const T = THEMES[key] || THEMES.camp;
    const cv = document.createElement('canvas');
    cv.width = Math.round((C.W + M * 2) * res); cv.height = Math.round((C.H + M * 2) * res);
    const c = cv.getContext('2d'); c.scale(res, res); c.translate(M, M);
    const R = rng(seed || 1);
    // 地板
    c.save(); c.beginPath(); c.rect(0, 0, C.W, C.H); c.clip();
    FLOORS[T.floor](c, R);
    // 四周內側陰影
    const vg = c.createRadialGradient(C.W / 2, C.H / 2, C.H * 0.35, C.W / 2, C.H / 2, C.W * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.22)'); c.fillStyle = vg; c.fillRect(0, 0, C.W, C.H);
    // 牆、海綿、鏡子的影子
    c.fillStyle = 'rgba(20,10,30,.28)';
    for (const p of world.polys) { c.save(); c.translate(7, 9); path(c, p.pts); c.fill(); c.restore(); }
    c.restore();
    frame(c, T, def.softBorder || {}, R, key);
    for (const v of world.vines || []) vine(c, v);
    for (const p of world.polys) {
      if (p.kind === 'wall') WALLS[key](c, box(p.pts), T, R);
      else if (p.kind === 'soft') (p.lava ? lavaPool : sponge)(c, box(p.pts), R);
      else if (p.kind === 'mirror') mirror(c, p.pts);
    }
    return cv;
  };
  // 圖解用：只畫場地的一小塊（win = [x, y, 邊長] 的正方形，世界座標），地板、牆、海綿、岩漿、鏡子、藤蔓，預先畫成一張小畫布
  Art.patch = function (def, world, key, win, px, seed) {
    const T = THEMES[key] || THEMES.camp, [wx, wy, ws] = win, k = px / ws;
    const cv = document.createElement('canvas'); cv.width = px; cv.height = px;
    const c = cv.getContext('2d'); c.scale(k, k); c.translate(-wx, -wy);
    const R = rng(seed || 1);
    c.save(); c.beginPath(); c.rect(wx, wy, ws, ws); c.clip();
    FLOORS[T.floor](c, R);
    c.fillStyle = 'rgba(20,10,30,.28)';
    for (const p of world.polys) { c.save(); c.translate(7, 9); path(c, p.pts); c.fill(); c.restore(); }
    for (const v of world.vines || []) vine(c, v);
    for (const p of world.polys) {
      if (p.kind === 'wall') WALLS[key](c, box(p.pts), T, R);
      else if (p.kind === 'soft') (p.lava ? lavaPool : sponge)(c, box(p.pts), R);
      else if (p.kind === 'mirror') mirror(c, p.pts);
    }
    c.restore();
    return cv;
  };
  function path(c, P) { c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]); c.closePath(); }
  function box(P) { const xs = P.map(p => p[0]), ys = P.map(p => p[1]); const x = Math.min(...xs), y = Math.min(...ys); return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]; }

  const FLOORS = {
    wood(c, R) {
      const rowH = 40;
      for (let y = 0; y < C.H; y += rowH) {
        let x = -R() * 200;
        while (x < C.W) {
          const L = 140 + R() * 160, base = ['#dcae74', '#d4a368', '#e3b77f', '#cf9d62'][Math.floor(R() * 4)];
          const g = c.createLinearGradient(0, y, 0, y + rowH); g.addColorStop(0, shade(base, 0.08)); g.addColorStop(1, shade(base, -0.06));
          c.fillStyle = g; c.fillRect(x, y, L, rowH);
          c.strokeStyle = 'rgba(110,60,20,.13)'; c.lineWidth = 1.2;          // 木紋
          for (let k = 0; k < 4; k++) {
            const yy = y + 6 + R() * (rowH - 12), amp = 1 + R() * 2.5, ph = R() * 6;
            c.beginPath(); for (let xx = x; xx <= x + L; xx += 10) { const v = yy + Math.sin(xx / 30 + ph) * amp; xx === x ? c.moveTo(xx, v) : c.lineTo(xx, v); } c.stroke();
          }
          if (R() < 0.35) { const kx = x + 20 + R() * (L - 40), ky = y + 10 + R() * (rowH - 20); c.strokeStyle = 'rgba(110,60,20,.25)'; c.beginPath(); c.ellipse(kx, ky, 7, 3.5, 0, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(kx, ky, 3, 1.5, 0, 0, TAU); c.stroke(); }
          c.fillStyle = 'rgba(80,40,10,.45)'; c.fillRect(x + L - 1.5, y, 2, rowH);   // 接縫
          c.fillStyle = 'rgba(70,45,25,.55)';                                     // 釘子
          for (const nx of [x + 8, x + L - 9]) for (const ny of [y + 9, y + rowH - 9]) { c.beginPath(); c.arc(nx, ny, 1.6, 0, TAU); c.fill(); }
          x += L;
        }
        c.fillStyle = 'rgba(80,40,10,.4)'; c.fillRect(0, y + rowH - 1.5, C.W, 2);
      }
    },
    sand(c, R) {
      const g = c.createLinearGradient(0, 0, 0, C.H); g.addColorStop(0, '#f2dfa8'); g.addColorStop(1, '#e6cd8e'); c.fillStyle = g; c.fillRect(0, 0, C.W, C.H);
      c.strokeStyle = 'rgba(190,150,80,.28)'; c.lineWidth = 2;        // 沙紋
      for (let y = 10; y < C.H; y += 22) { c.beginPath(); const ph = R() * 40; for (let x = 0; x <= C.W; x += 10) { const v = y + Math.sin((x + ph) / 28) * 4; x ? c.lineTo(x, v) : c.moveTo(x, v); } c.stroke(); }
      for (let i = 0; i < 22; i++) {           // 貝殼、海星
        const x = R() * C.W, y = R() * C.H;
        if (i % 2) { c.fillStyle = 'rgba(255,140,110,.6)'; c.save(); c.translate(x, y); c.rotate(R() * 6); for (let k = 0; k < 5; k++) { c.rotate(TAU / 5); c.beginPath(); c.ellipse(0, -6, 2.5, 6, 0, 0, TAU); c.fill(); } c.restore(); }
        else { c.fillStyle = 'rgba(255,240,230,.75)'; c.beginPath(); c.arc(x, y, 5, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = 'rgba(200,160,140,.7)'; c.lineWidth = 1; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + k * 2.2, y - 4.5); c.stroke(); } }
      }
      for (let i = 0; i < 14; i++) {           // 海草
        const x = R() * C.W, y = R() * C.H, hh = 18 + R() * 22;
        c.strokeStyle = 'rgba(60,150,90,.55)'; c.lineWidth = 3; c.lineCap = 'round';
        for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(x + k * 4, y); c.quadraticCurveTo(x + k * 4 + 8, y - hh / 2, x + k * 4, y - hh); c.stroke(); }
      }
      const cg = c.createRadialGradient(C.W / 2, C.H / 2, 60, C.W / 2, C.H / 2, 460); cg.addColorStop(0, 'rgba(120,200,255,.08)'); cg.addColorStop(1, 'rgba(20,80,140,.22)');
      c.fillStyle = cg; c.fillRect(0, 0, C.W, C.H);
    },
    grass(c, R) {
      const g = c.createLinearGradient(0, 0, 0, C.H); g.addColorStop(0, '#7cbf55'); g.addColorStop(1, '#69ad47'); c.fillStyle = g; c.fillRect(0, 0, C.W, C.H);
      // 泥土小路
      c.strokeStyle = 'rgba(170,120,60,.55)'; c.lineWidth = 70; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-40, 380 + R() * 120); c.bezierCurveTo(250, 200 + R() * 200, 520, 450 - R() * 200, 840, 150 + R() * 250); c.stroke();
      for (let i = 0; i < 900; i++) {          // 草
        const x = R() * C.W, y = R() * C.H, s2 = 3 + R() * 5;
        c.strokeStyle = R() < 0.5 ? 'rgba(40,110,30,.4)' : 'rgba(170,230,120,.4)'; c.lineWidth = 1.5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x, y); c.lineTo(x - s2 * 0.4, y - s2); c.moveTo(x, y); c.lineTo(x + s2 * 0.4, y - s2); c.stroke();
      }
      for (let i = 0; i < 40; i++) {           // 落葉
        const x = R() * C.W, y = R() * C.H, a = R() * TAU; c.save(); c.translate(x, y); c.rotate(a);
        c.fillStyle = ['rgba(200,160,60,.6)', 'rgba(150,190,70,.6)', 'rgba(210,110,50,.5)'][i % 3]; c.beginPath(); c.ellipse(0, 0, 7, 3.5, 0, 0, TAU); c.fill(); c.restore();
      }
      for (let i = 0; i < 12; i++) { const x = R() * C.W, y = R() * C.H; c.fillStyle = 'rgba(0,0,0,.08)'; c.beginPath(); c.ellipse(x, y, 30 + R() * 40, 18 + R() * 20, R() * 3, 0, TAU); c.fill(); }   // 樹蔭
    },
    panel(c, R) {
      const s = 80;
      for (let y = 0; y < C.H; y += s) for (let x = 0; x < C.W; x += s) {
        const b = ['#2c3350', '#29304b', '#303858'][Math.floor(R() * 3)];
        const g = c.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, shade(b, 0.12)); g.addColorStop(1, shade(b, -0.1));
        c.fillStyle = g; c.fillRect(x, y, s, s);
        c.strokeStyle = '#151a2e'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, s - 2, s - 2);
        c.strokeStyle = 'rgba(90,200,255,.25)'; c.lineWidth = 1.5; c.strokeRect(x + 6, y + 6, s - 12, s - 12);
        if (R() < 0.25) { c.fillStyle = 'rgba(90,200,255,.55)'; c.fillRect(x + s / 2 - 10, y + s - 12, 20, 3); }
        if (R() < 0.12) { c.fillStyle = ['#ff6b6b', '#6bffb0', '#ffd36b'][Math.floor(R() * 3)]; c.beginPath(); c.arc(x + 14, y + 14, 2.5, 0, TAU); c.fill(); }
      }
      const gl = c.createRadialGradient(C.W / 2, C.H / 2, 40, C.W / 2, C.H / 2, 420); gl.addColorStop(0, 'rgba(90,200,255,.12)'); gl.addColorStop(1, 'rgba(90,200,255,0)');
      c.fillStyle = gl; c.fillRect(0, 0, C.W, C.H);
    },
    deck(c, R) {
      const pw = 46;
      for (let x = 0; x < C.W; x += pw) {
        let y = -R() * 300;
        while (y < C.H) {
          const L = 180 + R() * 220, base = ['#b98552', '#ad7a48', '#c08d5a', '#a87444'][Math.floor(R() * 4)];
          const g = c.createLinearGradient(x, 0, x + pw, 0); g.addColorStop(0, shade(base, 0.08)); g.addColorStop(1, shade(base, -0.08));
          c.fillStyle = g; c.fillRect(x, y, pw, L);
          c.strokeStyle = 'rgba(70,40,15,.16)'; c.lineWidth = 1.2;
          for (let k = 0; k < 3; k++) { const xx = x + 8 + R() * (pw - 16), ph = R() * 6; c.beginPath(); for (let yy = y; yy <= y + L; yy += 12) { const v = xx + Math.sin(yy / 34 + ph) * 2; yy === y ? c.moveTo(v, yy) : c.lineTo(v, yy); } c.stroke(); }
          c.fillStyle = '#2b1d12'; c.fillRect(x, y + L - 2, pw, 3);
          c.fillStyle = 'rgba(40,30,20,.6)'; for (const ny of [y + 8, y + L - 10]) for (const nx of [x + 10, x + pw - 10]) { c.beginPath(); c.arc(nx, ny, 1.8, 0, TAU); c.fill(); }
          y += L;
        }
        c.fillStyle = '#2b1d12'; c.fillRect(x + pw - 2, 0, 3, C.H);    // 船縫（焦油）
      }
      // 繩圈和水桶印
      for (let k = 0; k < 2; k++) { const x = 100 + R() * 600, y = 80 + R() * 400; c.strokeStyle = 'rgba(200,160,90,.35)'; c.lineWidth = 3; for (let r = 8; r < 26; r += 5) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); } }
    },
    ice(c, R) {
      const s = 80;
      for (let y = 0; y < C.H; y += s) for (let x = 0; x < C.W; x += s) {
        const g = c.createLinearGradient(x, y, x + s, y + s); const b = ['#e6f6ff', '#dbf1fd', '#eefaff'][Math.floor(R() * 3)];
        g.addColorStop(0, shade(b.length ? b : '#e6f6ff', 0.2)); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x, y, s, s);
        c.strokeStyle = 'rgba(120,180,220,.35)'; c.lineWidth = 1.5; c.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
        if (R() < 0.3) {          // 裂痕
          c.strokeStyle = 'rgba(140,190,225,.5)'; c.lineWidth = 1; c.beginPath(); let px = x + R() * s, py = y + R() * s; c.moveTo(px, py);
          for (let k = 0; k < 4; k++) { px += (R() - 0.5) * 30; py += (R() - 0.5) * 30; c.lineTo(px, py); } c.stroke();
        }
        if (R() < 0.4) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 10, y + 16); c.lineTo(x + 26, y + 8); c.stroke(); }
      }
      for (let i = 0; i < 40; i++) { const x = R() * C.W, y = R() * C.H; c.fillStyle = 'rgba(255,255,255,.8)'; star4(c, x, y, 2 + R() * 3); }
    },
    metal(c, R) {
      const s = 100;
      for (let y = 0; y < C.H; y += s) for (let x = 0; x < C.W; x += s) {
        const b = ['#a3adb8', '#9aa5b1', '#aab4be'][Math.floor(R() * 3)];
        const g = c.createLinearGradient(x, y, x, y + s); g.addColorStop(0, shade(b, 0.1)); g.addColorStop(1, shade(b, -0.08));
        c.fillStyle = g; c.fillRect(x, y, s, s);
        c.fillStyle = 'rgba(255,255,255,.08)';                  // 止滑紋
        for (let yy = y + 8; yy < y + s - 4; yy += 14) for (let xx = x + 8 + ((yy / 14) % 2) * 7; xx < x + s - 4; xx += 14) { c.save(); c.translate(xx, yy); c.rotate(0.6); c.fillRect(-4, -1.2, 8, 2.4); c.restore(); }
        c.strokeStyle = 'rgba(40,50,60,.5)'; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, s - 2, s - 2);
        c.fillStyle = '#6e7883';
        for (const [rx, ry] of [[x + 9, y + 9], [x + s - 9, y + 9], [x + 9, y + s - 9], [x + s - 9, y + s - 9]]) { c.beginPath(); c.arc(rx, ry, 3, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(rx - 1, ry - 1, 1, 0, TAU); c.fill(); c.fillStyle = '#6e7883'; }
        if (R() < 0.15) { c.fillStyle = 'rgba(30,30,40,.12)'; c.beginPath(); c.ellipse(x + R() * s, y + R() * s, 14 + R() * 14, 8 + R() * 8, R() * 3, 0, TAU); c.fill(); }
      }
      // 黃黑警示線
      c.save(); c.globalAlpha = 0.5; hazard(c, 0, C.H - 14, C.W, 14); hazard(c, 0, 0, C.W, 10); c.restore();
    },
    basalt(c, R) {
      c.fillStyle = '#2a1d1b'; c.fillRect(0, 0, C.W, C.H);
      const s = 58, rh = s * 0.87;
      for (let row = -1, y = -rh / 2; y < C.H + rh; y += rh, row++) for (let x = (row % 2 ? s / 2 : 0) - s; x < C.W + s; x += s) {
        const b = ['#4a3a37', '#433432', '#52413d', '#3d2f2d'][Math.floor(R() * 4)];
        const g = c.createLinearGradient(x, y - s / 2, x, y + s / 2); g.addColorStop(0, shade(b, 0.12)); g.addColorStop(1, shade(b, -0.12));
        c.fillStyle = g; c.beginPath();
        for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + Math.PI / 6, r = s * 0.5 - 3; k ? c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
        c.closePath(); c.fill();
      }
      // 發亮的岩漿裂縫
      for (let k = 0; k < 9; k++) {
        let x = R() * C.W, y = R() * C.H; const pts = [[x, y]];
        for (let q = 0; q < 6; q++) { x += (R() - 0.5) * 70; y += (R() - 0.5) * 70; pts.push([x, y]); }
        for (const [lw, col] of [[9, 'rgba(255,90,30,.18)'], [3.5, 'rgba(255,120,40,.75)'], [1.4, 'rgba(255,230,140,.9)']]) {
          c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
          c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
        }
      }
      for (let i = 0; i < 60; i++) { const x = R() * C.W, y = R() * C.H; c.fillStyle = 'rgba(20,10,8,.35)'; c.beginPath(); c.arc(x, y, 2 + R() * 5, 0, TAU); c.fill(); }
      const cg = c.createRadialGradient(C.W / 2, C.H / 2, 80, C.W / 2, C.H / 2, 480); cg.addColorStop(0, 'rgba(255,120,50,.06)'); cg.addColorStop(1, 'rgba(255,80,30,.16)');
      c.fillStyle = cg; c.fillRect(0, 0, C.W, C.H);
    },
    stone(c, R) {
      const s = 70;
      c.fillStyle = '#3c3550'; c.fillRect(0, 0, C.W, C.H);
      for (let y = 0; y < C.H; y += s) for (let x = ((y / s) % 2) * -35; x < C.W; x += s) {
        const b = ['#6b6681', '#625d78', '#736e89', '#5d5872'][Math.floor(R() * 4)];
        const g = c.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, shade(b, 0.1)); g.addColorStop(1, shade(b, -0.12));
        c.fillStyle = g; rr(c, x + 2, y + 2, s - 4, s - 4, 6); c.fill();
        if (R() < 0.25) { c.fillStyle = 'rgba(90,150,80,.35)'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + 6 + R() * 14, y + s - 8 - R() * 10, 2 + R() * 3, 0, TAU); c.fill(); } }
        if (R() < 0.3) { c.strokeStyle = 'rgba(30,25,45,.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + R() * s, y + 4); c.lineTo(x + R() * s, y + s / 2); c.lineTo(x + R() * s, y + s - 4); c.stroke(); }
      }
      // 火把的暖光
      for (const [x, y] of [[0, 0], [C.W, 0], [0, C.H], [C.W, C.H], [C.W / 2, 0], [C.W / 2, C.H]]) {
        const g = c.createRadialGradient(x, y, 10, x, y, 230); g.addColorStop(0, 'rgba(255,170,80,.28)'); g.addColorStop(1, 'rgba(255,170,80,0)');
        c.fillStyle = g; c.fillRect(0, 0, C.W, C.H);
      }
    },
  };
  function star4(c, x, y, s) { c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.3, y - s * 0.3); c.lineTo(x + s, y); c.lineTo(x + s * 0.3, y + s * 0.3); c.lineTo(x, y + s); c.lineTo(x - s * 0.3, y + s * 0.3); c.lineTo(x - s, y); c.lineTo(x - s * 0.3, y - s * 0.3); c.closePath(); c.fill(); }
  function hazard(c, x, y, w, h) {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#f2c230'; c.fillRect(x, y, w, h); c.fillStyle = '#2b2b2b';
    for (let k = x - h * 2; k < x + w + h; k += h * 2) { c.beginPath(); c.moveTo(k, y + h); c.lineTo(k + h, y); c.lineTo(k + h * 2, y); c.lineTo(k + h, y + h); c.closePath(); c.fill(); }
    c.restore();
  }

  // 外框（畫在場地外圍 M 像素寬）
  function frame(c, T, soft, R, key) {
    const W = C.W, H = C.H;
    const sides = [['top', -M, -M, W + M * 2, M], ['bottom', -M, H, W + M * 2, M], ['left', -M, -M, M, H + M * 2], ['right', W, -M, M, H + M * 2]];
    for (const [name, x, y, w, h] of sides) {
      if (key === 'camp') {
        const horiz = w > h;
        const g = horiz ? c.createLinearGradient(0, y, 0, y + h) : c.createLinearGradient(x, 0, x + w, 0);
        g.addColorStop(0, '#a8703f'); g.addColorStop(0.5, '#8a5a32'); g.addColorStop(1, '#6d4425');
        c.fillStyle = g; c.fillRect(x, y, w, h);
        c.strokeStyle = 'rgba(60,30,10,.35)'; c.lineWidth = 1.2;
        for (let k = 0; k < 3; k++) { c.beginPath(); if (horiz) { const yy = y + 6 + k * 8; c.moveTo(x, yy); c.lineTo(x + w, yy + 1); } else { const xx = x + 6 + k * 8; c.moveTo(xx, y); c.lineTo(xx + 1, y + h); } c.stroke(); }
      } else if (key === 'sea') {
        c.fillStyle = '#7a6048'; c.fillRect(x, y, w, h);
        c.fillStyle = '#a08060'; if (w > h) for (let k = x; k < x + w; k += 40) c.fillRect(k + 2, y + 4, 36, h - 8); else for (let k = y; k < y + h; k += 40) c.fillRect(x + 4, k + 2, w - 8, 36);
        c.fillStyle = 'rgba(80,160,120,.6)'; for (let k = 0; k < (w + h) / 30; k++) { c.beginPath(); c.arc(x + R() * w, y + R() * h, 3 + R() * 4, 0, TAU); c.fill(); }
      } else if (key === 'jungle') {
        c.fillStyle = '#6b8a3a'; c.fillRect(x, y, w, h);
        const horiz = w > h, n2 = Math.ceil((horiz ? w : h) / 22);
        for (let k = 0; k < n2; k++) {           // 竹子
          const bx = horiz ? x + k * 22 : x + 3, by = horiz ? y + 3 : y + k * 22, bw = horiz ? 20 : w - 6, bh = horiz ? h - 6 : 20;
          const g = horiz ? c.createLinearGradient(bx, 0, bx + bw, 0) : c.createLinearGradient(0, by, 0, by + bh);
          g.addColorStop(0, '#c9b45a'); g.addColorStop(0.5, '#e8d683'); g.addColorStop(1, '#a8923e');
          c.fillStyle = g; c.fillRect(bx, by, bw, bh);
          c.fillStyle = '#8a7530'; if (horiz) c.fillRect(bx, by + bh * 0.45, bw, 2); else c.fillRect(bx + bw * 0.45, by, 2, bh);
        }
      } else if (key === 'space') {
        const g = w > h ? c.createLinearGradient(0, y, 0, y + h) : c.createLinearGradient(x, 0, x + w, 0);
        g.addColorStop(0, '#e6ebf2'); g.addColorStop(1, '#8e98aa'); c.fillStyle = g; c.fillRect(x, y, w, h);
        c.fillStyle = '#5ac8ff';
        if (w > h) for (let k = x + 30; k < x + w; k += 70) c.fillRect(k, y + h / 2 - 2, 26, 4);
        else for (let k = y + 30; k < y + h; k += 70) c.fillRect(x + w / 2 - 2, k, 4, 26);
      } else if (key === 'pirate') {
        c.fillStyle = '#6d4425'; c.fillRect(x, y, w, h);
        c.fillStyle = '#8a5a32'; if (w > h) c.fillRect(x, y + 4, w, h - 14); else c.fillRect(x + 4, y, w - 14, h);
        c.fillStyle = '#ffd34d';
        if (w > h) for (let k = x + 20; k < x + w; k += 60) { c.beginPath(); c.arc(k, y + h / 2 - 2, 3, 0, TAU); c.fill(); }
        else for (let k = y + 20; k < y + h; k += 60) { c.beginPath(); c.arc(x + w / 2 - 2, k, 3, 0, TAU); c.fill(); }
        c.strokeStyle = '#d9b47a'; c.lineWidth = 3; c.setLineDash([6, 4]);       // 繩子
        c.beginPath(); if (w > h) { c.moveTo(x, y + h - 5); c.lineTo(x + w, y + h - 5); } else { c.moveTo(x + w - 5, y); c.lineTo(x + w - 5, y + h); } c.stroke(); c.setLineDash([]);
      } else if (key === 'ice') {
        c.fillStyle = '#f4fbff'; c.fillRect(x, y, w, h);
        c.fillStyle = '#d6ecf8'; for (let k = 0; k < (w + h) / 18; k++) { const px = x + R() * w, py = y + R() * h; c.beginPath(); c.arc(px, py, 4 + R() * 8, 0, TAU); c.fill(); }
      } else if (key === 'volcano') {
        c.fillStyle = '#2b211f'; c.fillRect(x, y, w, h);
        for (let k = 0; k < (w + h) / 16; k++) {    // 粗粗的火山石
          const px = x + R() * w, py = y + R() * h, r = 6 + R() * 9;
          c.fillStyle = ['#3d302d', '#4a3a37', '#352927'][k % 3]; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill();
        }
        c.strokeStyle = 'rgba(255,110,40,.7)'; c.lineWidth = 2.5;   // 石縫的岩漿
        if (w > h) { c.beginPath(); for (let k = x; k <= x + w; k += 20) c.lineTo(k, y + h / 2 + Math.sin(k / 23) * 5); c.stroke(); }
        else { c.beginPath(); for (let k = y; k <= y + h; k += 20) c.lineTo(x + w / 2 + Math.sin(k / 23) * 5, k); c.stroke(); }
      } else if (key === 'factory') {
        c.fillStyle = '#39414b'; c.fillRect(x, y, w, h); hazard(c, x + (w > h ? 0 : 8), y + (w > h ? 8 : 0), w > h ? w : 14, w > h ? 14 : h);
      } else {
        c.fillStyle = '#4a4260'; c.fillRect(x, y, w, h);
        c.strokeStyle = 'rgba(20,15,30,.6)'; c.lineWidth = 2;
        if (w > h) for (let k = x; k < x + w; k += 34) { c.strokeRect(k, y + 2, 34, h / 2 - 2); c.strokeRect(k + 17, y + h / 2, 34, h / 2 - 2); }
        else for (let k = y; k < y + h; k += 34) { c.strokeRect(x + 2, k, w / 2 - 2, 34); c.strokeRect(x + w / 2, k + 17, w / 2 - 2, 34); }
      }
      if (soft[name]) {          // 海綿邊：紫色軟墊
        const t = 12, sx = name === 'right' ? W : name === 'left' ? -t : 0, sy = name === 'bottom' ? H : name === 'top' ? -t : 0;
        const sw = w > h ? W : t, sh = w > h ? t : H;
        sponge(c, [sx, sy, sw, sh], R, true);
      }
    }
    // 角柱
    for (const [x, y] of [[-M, -M], [W, -M], [-M, H], [W, H]]) {
      if (key === 'camp') { c.fillStyle = '#6d4425'; rr(c, x - 2, y - 2, M + 4, M + 4, 6); c.fill(); c.fillStyle = '#a8703f'; rr(c, x + 4, y + 4, M - 8, M - 8, 4); c.fill(); }
      else if (key === 'castle') { c.fillStyle = '#3a3350'; c.fillRect(x - 3, y - 3, M + 6, M + 6); c.fillStyle = '#5d5674'; c.fillRect(x + 3, y + 3, M - 6, M - 6); }
      else if (key === 'factory') { c.fillStyle = '#2c333d'; c.fillRect(x, y, M, M); c.fillStyle = '#8b96a3'; c.beginPath(); c.arc(x + M / 2, y + M / 2, 6, 0, TAU); c.fill(); }
    }
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.strokeRect(-1, -1, W + 2, H + 2);
  }

  const WALLS = {
    camp(c, b, T, R) { bricks(c, b, R, ['#a29db0', '#948fa4', '#aaa5b8', '#8b869c'], '#4b4560', true); },
    ice(c, b, T, R) {
      const [x, y, w, h] = b;
      const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#6fb8e4'); g.addColorStop(0.5, '#3b88c0'); g.addColorStop(1, '#245f93');
      c.fillStyle = g; rr(c, x, y, w, h, 6); c.fill(); c.lineWidth = 3; c.strokeStyle = '#173f66'; c.stroke();
      c.save(); rr(c, x, y, w, h, 6); c.clip();
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2;
      for (let k = 0; k < (w + h) / 30; k++) { const px = x + R() * w, py = y + R() * h; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 8 + R() * 10, py - 8 - R() * 10); c.stroke(); }
      c.restore();
      c.fillStyle = '#fbfeff';                // 頂上的雪
      c.beginPath(); c.moveTo(x - 2, y + 6); for (let xx = x; xx <= x + w; xx += 10) c.quadraticCurveTo(xx + 5, y - 5 - R() * 3, xx + 10, y + 2); c.lineTo(x + w + 2, y + 8); c.lineTo(x - 2, y + 8); c.closePath(); c.fill();
    },
    factory(c, b, T, R) {
      const [x, y, w, h] = b;
      const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#8795a4'); g.addColorStop(1, '#55616e');
      c.fillStyle = g; c.fillRect(x, y, w, h); c.lineWidth = 3; c.strokeStyle = '#2c333d'; c.strokeRect(x, y, w, h);
      c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x + 2, y + 2, w - 4, 3);
      if (w > 26 && h > 26) { const t = Math.min(10, Math.min(w, h) / 4); if (w >= h) hazard(c, x + 4, y + h / 2 - t / 2, w - 8, t); else hazard(c, x + w / 2 - t / 2, y + 4, t, h - 8); }
      c.fillStyle = '#3b444f';
      for (const [rx, ry] of [[x + 6, y + 6], [x + w - 6, y + 6], [x + 6, y + h - 6], [x + w - 6, y + h - 6]]) { c.beginPath(); c.arc(rx, ry, 2.5, 0, TAU); c.fill(); }
    },
    pirate(c, b, T, R) {
      const [x, y, w, h] = b, cs = Math.max(28, Math.min(46, Math.min(w, h)));
      const nx = Math.max(1, Math.round(w / cs)), ny = Math.max(1, Math.round(h / cs)), cw = w / nx, ch = h / ny;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const bx = x + i * cw, by = y + j * ch, base = ['#c08a52', '#b47e48', '#c99660'][Math.floor(R() * 3)];
        c.fillStyle = base; c.fillRect(bx, by, cw, ch);
        c.strokeStyle = '#6d4425'; c.lineWidth = 2.5; c.strokeRect(bx + 1.5, by + 1.5, cw - 3, ch - 3);
        c.strokeStyle = 'rgba(109,68,37,.8)'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(bx + 4, by + 4); c.lineTo(bx + cw - 4, by + ch - 4); c.moveTo(bx + cw - 4, by + 4); c.lineTo(bx + 4, by + ch - 4); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(bx + 2, by + 2, cw - 4, 3);
      }
      c.lineWidth = 3; c.strokeStyle = '#4a2a12'; c.strokeRect(x, y, w, h);
    },
    sea(c, b, T, R) {
      const [x, y, w, h] = b;
      const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#f6a08a'); g.addColorStop(1, '#d9685a');
      c.fillStyle = g; rr(c, x, y, w, h, 10); c.fill(); c.lineWidth = 3; c.strokeStyle = '#9a3f3a'; c.stroke();
      c.save(); rr(c, x, y, w, h, 10); c.clip();
      for (let k = 0; k < (w * h) / 220; k++) { const px = x + R() * w, py = y + R() * h; c.fillStyle = R() < 0.5 ? 'rgba(255,220,200,.5)' : 'rgba(150,50,50,.3)'; c.beginPath(); c.arc(px, py, 1.5 + R() * 3, 0, TAU); c.fill(); }
      c.restore();
      for (let k = 0; k < Math.max(1, (w + h) / 70); k++) {   // 珊瑚枝
        const px = x + 6 + R() * (w - 12), py = y + 2; c.strokeStyle = ['#ff7aa8', '#ffb347', '#b58cff'][k % 3]; c.lineWidth = 3.5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(px, py + 4); c.lineTo(px, py - 10); c.moveTo(px, py - 4); c.lineTo(px - 6, py - 12); c.moveTo(px, py - 6); c.lineTo(px + 6, py - 13); c.stroke();
      }
    },
    jungle(c, b, T, R) {
      bricks(c, b, R, ['#9aa07e', '#8c926f', '#a5aa88', '#858b6a'], '#3d4a2c', true);
      const [x, y, w, h] = b;                     // 爬藤
      c.strokeStyle = '#3f8a3a'; c.lineWidth = 3;
      for (let k = 0; k < Math.max(1, (w + h) / 90); k++) {
        const sx = x + R() * w; c.beginPath(); c.moveTo(sx, y); let yy = y;
        while (yy < y + Math.min(h, 40 + R() * h)) { yy += 10; c.lineTo(sx + Math.sin(yy / 8) * 4, yy); } c.stroke();
        c.fillStyle = '#5cbf4e'; for (let q = y + 8; q < yy; q += 14) { c.beginPath(); c.ellipse(sx + Math.sin(q / 8) * 4 + 4, q, 5, 3, 0.6, 0, TAU); c.fill(); }
      }
    },
    space(c, b, T, R) {
      const [x, y, w, h] = b;
      const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#f1f4f8'); g.addColorStop(1, '#aeb7c6');
      c.fillStyle = g; rr(c, x, y, w, h, 6); c.fill(); c.lineWidth = 3; c.strokeStyle = '#5a6478'; c.stroke();
      c.save(); rr(c, x, y, w, h, 6); c.clip();
      c.strokeStyle = 'rgba(90,100,120,.4)'; c.lineWidth = 1.5;
      if (w >= h) for (let k = x + 40; k < x + w; k += 40) { c.beginPath(); c.moveTo(k, y); c.lineTo(k, y + h); c.stroke(); }
      else for (let k = y + 40; k < y + h; k += 40) { c.beginPath(); c.moveTo(x, k); c.lineTo(x + w, k); c.stroke(); }
      c.fillStyle = '#5ac8ff'; if (w >= h) c.fillRect(x + 6, y + h / 2 - 1.5, w - 12, 3); else c.fillRect(x + w / 2 - 1.5, y + 6, 3, h - 12);
      c.restore();
    },
    volcano(c, b, T, R) {
      bricks(c, b, R, ['#5b4b49', '#524341', '#625250', '#4a3c3a'], '#1e1412', false);
      const [x, y, w, h] = b;                   // 磚縫裡透出岩漿的光
      c.save(); rr(c, x, y, w, h, 4); c.clip();
      c.strokeStyle = 'rgba(255,110,40,.8)'; c.lineWidth = 2; c.lineCap = 'round';
      for (let k = 0; k < Math.max(1, (w + h) / 60); k++) {
        let px = x + R() * w, py = y + R() * h; c.beginPath(); c.moveTo(px, py);
        for (let q = 0; q < 3; q++) { px += (R() - 0.5) * 24; py += 6 + R() * 10; c.lineTo(px, py); } c.stroke();
      }
      const g = c.createLinearGradient(0, y + h - 10, 0, y + h); g.addColorStop(0, 'rgba(255,90,30,0)'); g.addColorStop(1, 'rgba(255,90,30,.45)');
      c.fillStyle = g; c.fillRect(x, y + h - 10, w, 10);
      c.restore();
    },
    castle(c, b, T, R) { bricks(c, b, R, ['#2f2a42', '#28233a', '#35304a', '#2b2640'], '#0f0b18', false); c.strokeStyle = '#c9a24a'; c.lineWidth = 2; rr(c, b[0] + 3, b[1] + 3, b[2] - 6, b[3] - 6, 3); c.stroke(); },
  };
  function bricks(c, b, R, cols, dark, moss) {
    const [x, y, w, h] = b, bh = 18, bw = 34;
    c.save(); rr(c, x, y, w, h, 4); c.clip();
    c.fillStyle = dark; c.fillRect(x, y, w, h);
    for (let yy = y, row = 0; yy < y + h; yy += bh, row++) {
      for (let xx = x - (row % 2) * bw / 2; xx < x + w; xx += bw) {
        const col = cols[Math.floor(R() * cols.length)];
        const g = c.createLinearGradient(0, yy, 0, yy + bh); g.addColorStop(0, shade(col, 0.15)); g.addColorStop(1, shade(col, -0.1));
        c.fillStyle = g; rr(c, xx + 1.5, yy + 1.5, bw - 3, bh - 3, 3); c.fill();
        if (R() < 0.12) { c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(xx + 6, yy + 4); c.lineTo(xx + 12, yy + 10); c.lineTo(xx + 10, yy + 15); c.stroke(); }
      }
    }
    c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x, y, w, 3);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, y + h - 4, w, 4);
    c.restore();
    c.lineWidth = 3; c.strokeStyle = dark; rr(c, x, y, w, h, 4); c.stroke();
    if (moss) {
      c.fillStyle = 'rgba(95,170,70,.85)';
      for (let k = 0; k < w / 16; k++) if (R() < 0.6) { const mx = x + 4 + R() * (w - 8); c.beginPath(); c.arc(mx, y + 1, 3 + R() * 4, Math.PI, 0); c.fill(); }
    }
  }
  // 岩漿池：烤進場景裡的底圖（會冒泡的部分在 Art.lava 每一格畫）
  function lavaPool(c, b, R) {
    const [x, y, w, h] = b;
    c.fillStyle = '#2b1a16'; rr(c, x - 4, y - 4, w + 8, h + 8, 12); c.fill();     // 黑色的岩石邊
    const g = c.createLinearGradient(x, y, x + w * 0.3, y + h); g.addColorStop(0, '#ffcf4a'); g.addColorStop(0.45, '#ff7a1f'); g.addColorStop(1, '#d9361b');
    c.fillStyle = g; rr(c, x, y, w, h, 9); c.fill();
    c.save(); rr(c, x, y, w, h, 9); c.clip();
    for (let k = 0; k < Math.max(2, w * h / 900); k++) {     // 冷掉的黑殼
      const px = x + R() * w, py = y + R() * h, r = 4 + R() * 10;
      c.fillStyle = 'rgba(70,25,15,.55)'; c.beginPath(); c.ellipse(px, py, r * 1.4, r, R() * 3, 0, TAU); c.fill();
    }
    c.strokeStyle = 'rgba(255,240,170,.55)'; c.lineWidth = 2;
    for (let k = 0; k < Math.max(2, (w + h) / 40); k++) { const px = x + R() * w, py = y + R() * h; c.beginPath(); c.moveTo(px - 10, py); c.quadraticCurveTo(px, py - 6, px + 10, py); c.stroke(); }
    c.restore();
    c.lineWidth = 3; c.strokeStyle = '#1a0e0b'; rr(c, x - 4, y - 4, w + 8, h + 8, 12); c.stroke();
  }
  function sponge(c, b, R, flat) {
    const [x, y, w, h] = b;
    const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#b393ff'); g.addColorStop(1, '#7f4fe6');
    c.fillStyle = g; rr(c, x, y, w, h, flat ? 4 : 10); c.fill();
    c.save(); rr(c, x, y, w, h, flat ? 4 : 10); c.clip();
    const n = Math.max(3, Math.round(w * h / 140));
    for (let k = 0; k < n; k++) {
      const px = x + R() * w, py = y + R() * h, r = 1.5 + R() * 4;
      c.fillStyle = 'rgba(70,30,150,.45)'; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(px - r * 0.3, py - r * 0.3, r * 0.4, 0, TAU); c.fill();
    }
    c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x, y, w, 3);
    c.restore();
    c.lineWidth = 2.5; c.strokeStyle = '#5a2fc0'; rr(c, x, y, w, h, flat ? 4 : 10); c.stroke();
  }
  // 單向藤蔓：粗藤＋葉子，箭頭指「可以穿過去」的方向
  function vine(c, v) {
    const [x1, y1, x2, y2] = v.seg, L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    c.save(); c.lineCap = 'round';
    c.strokeStyle = 'rgba(20,40,10,.3)'; c.lineWidth = 12; c.beginPath(); c.moveTo(x1 + 4, y1 + 6); c.lineTo(x2 + 4, y2 + 6); c.stroke();
    c.strokeStyle = '#4a7a2a'; c.lineWidth = 10; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = '#7fc04f'; c.lineWidth = 3;
    c.beginPath(); for (let d = 0; d <= L; d += 6) { const w2 = Math.sin(d / 9) * 4; const px = x1 + ux * d - uy * w2, py = y1 + uy * d + ux * w2; d ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
    // 擋住的那一面（v.nx, v.ny）畫葉子，另一面畫箭頭
    for (let d = 14; d < L - 8; d += 26) {
      const px = x1 + ux * d, py = y1 + uy * d;
      c.fillStyle = '#5cbf4e'; c.beginPath(); c.ellipse(px + v.nx * 9, py + v.ny * 9, 8, 4, Math.atan2(v.ny, v.nx), 0, TAU); c.fill();
    }
    // 箭頭：子彈順著 n 的方向走就能穿過（v·n > 0 不會撞），畫在進入的那一面、尖端朝藤蔓
    for (let d = 28; d < L - 14; d += 56) {
      const px = x1 + ux * d, py = y1 + uy * d, ax = px - v.nx * 22, ay = py - v.ny * 22;
      c.beginPath(); c.moveTo(ax + v.nx * 10, ay + v.ny * 10); c.lineTo(ax + ux * 9, ay + uy * 9); c.lineTo(ax - ux * 9, ay - uy * 9); c.closePath();
      c.fillStyle = '#fff'; c.lineWidth = 2.5; c.strokeStyle = '#2b4a1a'; c.lineJoin = 'round'; c.stroke(); c.fill();
    }
    c.restore();
  }
  function mirror(c, P) {
    path(c, P); c.fillStyle = '#5b6a7d'; c.fill();       // 金屬框
    const ins = P.map((p, i) => { const o = P[(i + 2) % 4]; return [lerp(p[0], o[0], 0.18), lerp(p[1], o[1], 0.18)]; });
    path(c, ins);
    const g = c.createLinearGradient(P[0][0], P[0][1], P[1][0], P[1][1]);
    g.addColorStop(0, '#e6f7ff'); g.addColorStop(0.3, '#9ad8ff'); g.addColorStop(0.55, '#e9f8ff'); g.addColorStop(0.75, '#7cc7ff'); g.addColorStop(1, '#c9ecff');
    c.fillStyle = g; c.fill();
    c.lineWidth = 1.5; c.strokeStyle = '#2a4d73'; path(c, P); c.stroke();
    for (const k of [0.08, 0.92]) {     // 兩端螺絲
      const bx = lerp((P[0][0] + P[3][0]) / 2, (P[1][0] + P[2][0]) / 2, k), by = lerp((P[0][1] + P[3][1]) / 2, (P[1][1] + P[2][1]) / 2, k);
      c.fillStyle = '#d0d7df'; c.beginPath(); c.arc(bx, by, 3, 0, TAU); c.fill(); c.strokeStyle = '#46546a'; c.lineWidth = 1; c.stroke();
    }
  }

  // ── 主角「阿彈」：戴牛仔帽、綁紅領巾的小神槍手 ──
  // aim：畫面上的角度（度）；st：{ t, recoil(0..1), mood: 'idle'|'win'|'sad'|'ouch', blink }
  Art.hero = function (x, y, aim, st) {
    const a = -aim * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    const facing = ca >= 0 ? 1 : -1;
    const breathe = Math.sin(st.t * 2.4) * 0.8;
    const jump = st.mood === 'win' ? -Math.abs(Math.sin(st.t * 7)) * 10 : 0;
    const shake = st.mood === 'ouch' ? Math.sin(st.t * 60) * 2 : 0;
    upright(x, y, () => {
      ctx.translate(shake, 0);
      ctx.fillStyle = 'rgba(30,20,40,.25)'; ctx.beginPath(); ctx.ellipse(0, 20, 20 - jump * 0.3, 7, 0, 0, TAU); ctx.fill();
      ctx.translate(0, jump);
      const gunBehind = sa < -0.35;   // 槍往上指時畫在身體後面
      if (gunBehind) gun();
      // 腳
      ctx.fillStyle = '#5a3b22'; rr(ctx, -10, 12, 8, 8, 3); ctx.fill(); rr(ctx, 2, 12, 8, 8, 3); ctx.fill();
      // 身體：藍上衣＋皮帶
      ctx.fillStyle = (SHIRTS[st.shirt] || SHIRTS.blue).c; rr(ctx, -12, -2 + breathe * 0.3, 24, 18, 8); ctx.fill();
      ctx.fillStyle = '#7a4a24'; ctx.fillRect(-12, 9, 24, 4); ctx.fillStyle = '#ffd34d'; ctx.fillRect(-3, 8.5, 6, 5);
      // 頭
      ctx.translate(0, breathe * 0.5);
      ctx.fillStyle = '#ffd7b0'; ctx.beginPath(); ctx.arc(0, -14, 15, 0, TAU); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#d69a6a'; ctx.stroke();
      ctx.fillStyle = 'rgba(255,120,120,.45)'; ctx.beginPath(); ctx.arc(-9, -9, 3.2, 0, TAU); ctx.arc(9, -9, 3.2, 0, TAU); ctx.fill();
      // 眼睛
      const lx = ca * 2.2, ly = sa * 1.6;
      if (st.mood === 'win') {
        ctx.strokeStyle = '#2b2340'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(-5.5, -13, 3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.beginPath(); ctx.arc(5.5, -13, 3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      } else if (st.blink || st.mood === 'ouch') {
        ctx.strokeStyle = '#2b2340'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-8, -14); ctx.lineTo(-3, -14); ctx.moveTo(3, -14); ctx.lineTo(8, -14); ctx.stroke();
      } else {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-5.5, -14, 3.6, 4.4, 0, 0, TAU); ctx.ellipse(5.5, -14, 3.6, 4.4, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#2b2340'; ctx.beginPath(); ctx.arc(-5.5 + lx, -14 + ly, 2.3, 0, TAU); ctx.arc(5.5 + lx, -14 + ly, 2.3, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-4.8 + lx, -15 + ly, 0.8, 0, TAU); ctx.arc(6.2 + lx, -15 + ly, 0.8, 0, TAU); ctx.fill();
      }
      // 嘴
      ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
      if (st.mood === 'win') { ctx.fillStyle = '#c0392b'; ctx.arc(0, -7, 4, 0, Math.PI); ctx.fill(); }
      else if (st.mood === 'sad' || st.mood === 'ouch') ctx.arc(0, -4, 3.5, Math.PI * 1.15, Math.PI * 1.85);
      else ctx.arc(facing * 1.5, -8, 3.2, 0.25, Math.PI - 0.25);
      ctx.stroke();
      // 紅領巾
      ctx.fillStyle = st.hat === 'ninja' ? '#2b2340' : '#e8473c'; ctx.beginPath(); ctx.moveTo(-10, -2); ctx.lineTo(10, -2); ctx.lineTo(facing * 3, 6); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-facing * 6, -1); ctx.lineTo(-facing * 13, 4 + Math.sin(st.t * 5) * 1.5); ctx.lineTo(-facing * 9, 0); ctx.fill();
      HATS[st.hat || 'cowboy'](st.t, facing);
      ctx.translate(0, -breathe * 0.5);
      if (!gunBehind) gun();
    });
    function gun() {
      // 手臂從肩膀伸出去，槍跟著瞄準方向轉
      const kick = st.recoil * 7;
      ctx.save(); ctx.translate(facing * 6, 2); ctx.rotate(a);
      ctx.fillStyle = '#ffd7b0'; rr(ctx, 0 - kick, -3.5, 16, 7, 3.5); ctx.fill();
      ctx.translate(14 - kick, 0); if (facing < 0) ctx.scale(1, -1);
      GUNS[st.gun || 'revolver'](st.t);
      ctx.restore();
    }
  };
  // ── 換裝：帽子、槍、衣服、子彈軌跡（名字、要幾顆星）──
  Art.WARDROBE = {
    hat: [['cowboy', '牛仔帽', 0], ['cap', '棒球帽', 10], ['pirate', '海盜帽', 25], ['wizard', '巫師帽', 40], ['astro', '太空頭盔', 60], ['ninja', '忍者頭巾', 75], ['crown', '金皇冠', 100], ['leaf', '葉子王冠', 110], ['diver', '潛水面罩', 130], ['alien', '外星觸角', 160]],
    gun: [['revolver', '左輪槍', 0], ['water', '水槍', 15], ['laser', '雷射槍', 35], ['cannon', '小砲', 55], ['banana', '香蕉槍', 85]],
    shirt: [['blue', '藍上衣', 0], ['red', '紅上衣', 5], ['green', '綠上衣', 12], ['purple', '紫上衣', 30], ['gold', '金上衣', 70]],
    trail: [['gold', '金色', 0], ['rainbow', '彩虹', 20], ['hearts', '愛心', 30], ['stars', '星星', 45], ['fire', '火焰', 65], ['bubble', '泡泡', 95]],
  };
  const SHIRTS = { blue: { c: '#3f8de8' }, red: { c: '#e8473c' }, green: { c: '#3fae5a' }, purple: { c: '#8a5ad8' }, gold: { c: '#f2b632' } };
  const HATS = {
    cowboy() {
      ctx.fillStyle = '#8a5a32'; ctx.beginPath(); ctx.ellipse(0, -24, 22, 6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#a56b3a'; ctx.beginPath(); ctx.moveTo(-12, -24); ctx.quadraticCurveTo(-13, -38, -4, -36); ctx.quadraticCurveTo(0, -33, 4, -36); ctx.quadraticCurveTo(13, -38, 12, -24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a3b22'; ctx.fillRect(-12, -28, 24, 4);
      ctx.fillStyle = '#ffd34d'; star(ctx, 0, -26, 3.4);
    },
    cap(t, f) {
      ctx.fillStyle = '#e8473c'; ctx.beginPath(); ctx.arc(0, -22, 14, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(f * 14, -22, 11, 3.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -36, 2.5, 0, TAU); ctx.fill();
      ctx.font = '900 9px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('R', 0, -27);
    },
    pirate() {
      ctx.fillStyle = '#2b2340'; ctx.beginPath(); ctx.moveTo(-22, -22); ctx.quadraticCurveTo(-16, -40, 0, -38); ctx.quadraticCurveTo(16, -40, 22, -22); ctx.quadraticCurveTo(0, -27, -22, -22); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-20, -23.5); ctx.quadraticCurveTo(0, -28, 20, -23.5); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -32, 3.6, 0, TAU); ctx.fill(); ctx.fillRect(-2.4, -30, 4.8, 2.6);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-5, -27); ctx.lineTo(5, -24); ctx.moveTo(5, -27); ctx.lineTo(-5, -24); ctx.stroke();
      ctx.fillStyle = '#2b2340'; ctx.beginPath(); ctx.arc(-1.3, -32.5, 1, 0, TAU); ctx.arc(1.3, -32.5, 1, 0, TAU); ctx.fill();
    },
    wizard(t) {
      ctx.fillStyle = '#5a3fb8'; ctx.beginPath(); ctx.ellipse(0, -24, 20, 5.5, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-12, -25); ctx.quadraticCurveTo(-2, -40, 8 + Math.sin(t * 2) * 2, -52); ctx.quadraticCurveTo(4, -38, 12, -25); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd34d'; star(ctx, -2, -33, 3); star(ctx, 4, -42, 2.2); ctx.beginPath(); ctx.arc(-7, -27, 1.3, 0, TAU); ctx.fill();
    },
    astro(t) {
      ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#bfe8ff'; ctx.beginPath(); ctx.arc(0, -15, 20, 0, TAU); ctx.fill(); ctx.restore();
      ctx.lineWidth = 3; ctx.strokeStyle = '#e9eef3'; ctx.beginPath(); ctx.arc(0, -15, 20, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, -15, 15, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
      ctx.fillStyle = '#cfd6de'; ctx.fillRect(-2, -40, 4, 6); ctx.fillStyle = Math.sin(t * 6) > 0 ? '#ff6b5e' : '#ffd34d'; ctx.beginPath(); ctx.arc(0, -41, 2.6, 0, TAU); ctx.fill();
    },
    ninja(t, f) {
      ctx.fillStyle = '#2b2340'; ctx.beginPath(); ctx.ellipse(0, -21, 15.5, 5, 0, 0, TAU); ctx.fill(); ctx.fillRect(-15, -26, 30, 6);
      ctx.fillStyle = '#c0c6cf'; rr(ctx, -5, -27, 10, 7, 1.5); ctx.fill();
      ctx.fillStyle = '#2b2340'; ctx.beginPath(); ctx.moveTo(-f * 14, -24); ctx.lineTo(-f * 26, -26 + Math.sin(t * 7) * 3); ctx.lineTo(-f * 24, -20 + Math.sin(t * 7 + 1) * 3); ctx.closePath(); ctx.fill();
    },
    leaf(t) {
      for (let k = -3; k <= 3; k++) { ctx.save(); ctx.translate(k * 4.5, -26); ctx.rotate(k * 0.28 + Math.sin(t * 3 + k) * 0.05); ctx.fillStyle = k % 2 ? '#4fae52' : '#7fcf5e'; ctx.beginPath(); ctx.ellipse(0, -6, 3.5, 8, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      ctx.fillStyle = '#8a5a32'; ctx.fillRect(-14, -26, 28, 3.5);
      ctx.fillStyle = '#ff6b9a'; ctx.beginPath(); ctx.arc(8, -27, 3, 0, TAU); ctx.fill();
    },
    diver(t) {
      ctx.fillStyle = '#2b2340'; ctx.fillRect(-15, -18, 30, 3);
      ctx.fillStyle = 'rgba(150,220,255,.55)'; ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3; rr(ctx, -12, -21, 24, 13, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-9, -19, 5, 3);
      ctx.strokeStyle = '#3fae5a'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(13, -14); ctx.lineTo(16, -32); ctx.stroke();
      ctx.strokeStyle = 'rgba(200,240,255,.8)'; ctx.lineWidth = 1.2; const by = -36 - ((t * 20) % 14); ctx.beginPath(); ctx.arc(17, by, 2.5, 0, TAU); ctx.stroke();
    },
    alien(t) {
      for (const sd of [-1, 1]) {
        const sw = Math.sin(t * 4 + sd) * 3;
        ctx.strokeStyle = '#6bd36b'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sd * 6, -27); ctx.quadraticCurveTo(sd * 10 + sw, -36, sd * 8 + sw, -42); ctx.stroke();
        ctx.fillStyle = '#b6ff6b'; ctx.beginPath(); ctx.arc(sd * 8 + sw, -43, 3.6, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = '#6bd36b'; ctx.beginPath(); ctx.ellipse(0, -26, 14, 4, 0, 0, TAU); ctx.fill();
    },
    crown(t) {
      ctx.save(); ctx.translate(0, -25);
      ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.moveTo(-12, 3); ctx.lineTo(-14, -10); ctx.lineTo(-6, -4); ctx.lineTo(0, -14); ctx.lineTo(6, -4); ctx.lineTo(14, -10); ctx.lineTo(12, 3); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#a5761a'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#e8473c'; ctx.beginPath(); ctx.arc(0, -2, 2.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; star4(ctx, 9, -9, 1.5 + Math.sin(t * 5) * 1.2);
      ctx.restore();
    },
  };
  const GUNS = {
    revolver() {
      ctx.fillStyle = '#4b4f5c'; rr(ctx, 0, -4, 22, 7, 2); ctx.fill();
      ctx.fillStyle = '#6f7484'; ctx.fillRect(4, -5, 10, 2);
      ctx.fillStyle = '#7a4a24'; rr(ctx, -2, -1, 8, 11, 3); ctx.fill();
      ctx.fillStyle = '#8b90a0'; ctx.beginPath(); ctx.arc(6, -0.5, 3.4, 0, TAU); ctx.fill();
    },
    water() {
      ctx.fillStyle = '#3fb8e8'; rr(ctx, 0, -5, 20, 9, 4); ctx.fill();
      ctx.fillStyle = '#ffd34d'; rr(ctx, 18, -3, 7, 5, 2); ctx.fill();
      ctx.fillStyle = '#ff6b9a'; rr(ctx, -2, 0, 8, 11, 3); ctx.fill();
      ctx.fillStyle = 'rgba(160,230,255,.9)'; ctx.beginPath(); ctx.arc(8, -9, 5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2a8fc0'; ctx.lineWidth = 1.2; ctx.stroke();
    },
    laser(t) {
      ctx.fillStyle = '#e9eef3'; rr(ctx, 0, -5, 22, 9, 3); ctx.fill(); ctx.strokeStyle = '#7a8796'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#ff3fa4'; ctx.fillRect(4, -2, 12, 3);
      ctx.fillStyle = `rgba(255,63,164,${0.5 + Math.sin(t * 12) * 0.3})`; ctx.beginPath(); ctx.arc(24, -0.5, 3.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7a8796'; rr(ctx, -2, 0, 8, 11, 3); ctx.fill();
    },
    cannon() {
      ctx.fillStyle = '#2b2b33'; rr(ctx, -2, -7, 26, 13, 5); ctx.fill();
      ctx.fillStyle = '#4b4f5c'; ctx.fillRect(20, -8, 5, 15);
      ctx.fillStyle = '#c9a24a'; ctx.fillRect(4, -7, 3, 13); ctx.fillRect(12, -7, 3, 13);
      ctx.fillStyle = '#7a4a24'; ctx.beginPath(); ctx.arc(4, 7, 5, 0, TAU); ctx.fill();
    },
    banana(t) {
      ctx.fillStyle = '#ffd34d'; ctx.strokeStyle = '#b58a10'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-2, 6); ctx.quadraticCurveTo(8, -10, 26, -3); ctx.quadraticCurveTo(10, -4, 2, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5a3b22'; ctx.fillRect(24, -5, 4, 4); ctx.fillRect(-3, 5, 4, 4);
    },
  };
  function star(c, x, y, r) {
    c.beginPath(); for (let k = 0; k < 10; k++) { const rr2 = k % 2 ? r * 0.45 : r, an = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(x + Math.cos(an) * rr2, y + Math.sin(an) * rr2); } c.closePath(); c.fill();
  }
  Art.star = (x, y, r) => star(ctx, x, y, r);

  // ── 敵人：調皮的小哥布林，每隻配色和配件都不一樣 ──
  const SKINS = [['#6cc36a', '#3d8a3f'], ['#59b8a6', '#2f7f70'], ['#9bc95a', '#5d8a2a'], ['#7fc98a', '#3f8f52'], ['#4fae7e', '#2b7350']];
  const GEAR = ['none', 'helmet', 'horns', 'bandana', 'eyepatch', 'mohawk', 'none', 'cap'];
  const TYPE_SKIN = { crab: [['#f0644a', '#a8301e']], shaman: [['#c99a6a', '#7a5534'], ['#b98a5a', '#6a4524']], sniper: [['#9aa36a', '#5d6630'], ['#a9a17a', '#665c34']], gunner: [['#f39a4a', '#b5571c'], ['#f08a5d', '#a94a22']], shield: [['#7fb4c9', '#3c6f86'], ['#8cc0b8', '#3f7a72']], walker: [['#b08be0', '#6c47a8'], ['#c39ae8', '#7a4fb4']], boss: [['#5fae5a', '#2c6a2a']] };
  const TYPE_GEAR = { crab: ['none'], shaman: ['feather'], sniper: ['beret'], gunner: ['bandana', 'mohawk', 'eyepatch'], shield: ['helmet'], walker: ['cap', 'horns', 'none'], boss: ['crown'] };
  Art.enemyLook = (i, seed, type, theme) => {
    const R = rng((seed || 1) * 97 + i * 31 + 5);
    const skins = TYPE_SKIN[type] || SKINS;
    let gears = TYPE_GEAR[type] || GEAR;
    if (theme === 'sea' && !['shield', 'crab', 'shaman', 'sniper'].includes(type)) gears = type === 'boss' ? ['crown'] : ['goggles', 'goggles', 'none'];
    if (theme === 'jungle' && type !== 'shield' && type !== 'shaman' && type !== 'sniper') gears = type === 'boss' ? ['crown'] : ['leaf', 'leaf', 'bandana'];
    if (theme === 'volcano' && !['shield', 'crab', 'shaman', 'sniper'].includes(type)) gears = type === 'boss' ? ['crown'] : ['horns', 'helmet', 'horns'];
    if (theme === 'space' && type !== 'shield') gears = type === 'boss' ? ['crown'] : ['bubble'];
    if (theme === 'pirate' && type !== 'shield' && type !== 'sniper') gears = type === 'boss' ? ['pirhat'] : ['pirhat', 'eyepatch', 'bandana'];
    return { skin: skins[Math.floor(R() * skins.length)], gear: gears[Math.floor(R() * gears.length)], ph: R() * TAU, size: type === 'boss' ? C.BOSS_R / C.ENEMY_R : 0.95 + R() * 0.12, type: type || 'grunt' };
  };
  // look：enemyLook；st：{ t, dead(秒，-1=活著), lookX/lookY（看向哪裡的世界方向）, kx/ky（被打飛的方向）, scared,
  //   type, shield(盾牌多邊形，世界座標), cd(幾回合後開槍，0=不開槍), hp/maxHp(魔王血量), hurt(被打到後幾秒), moving(正在走) }
  Art.enemy = function (x, y, look, st) {
    const R0 = C.ENEMY_R * look.size;
    const t = st.t + look.ph;
    const type = look.type;
    if (st.dead >= 0) {
      const d = st.dead, fly = type === 'boss' ? 14 : 34;
      if (type === 'crab' && d < 0.7) {   // 寄居蟹：翻肚滑出去、變淡
        const k = d / 0.7, ease = 1 - (1 - k) * (1 - k);
        ctx.save(); ctx.globalAlpha = 1 - k * 0.7;
        crab(x + st.kx * fly * ease, y + st.ky * fly * ease, R0 * (1 - k * 0.3), look, t, { hidden: false });
        ctx.restore();
      } else if (d < 0.7) {               // 被打飛：往子彈方向滑出去、轉圈、變小
        const k = d / 0.7, ease = 1 - (1 - k) * (1 - k);
        upright(x + st.kx * fly * ease, y + st.ky * fly * ease, () => {
          ctx.rotate(ease * (type === 'boss' ? 2 : 5) * (st.kx >= 0 ? 1 : -1)); ctx.globalAlpha = 1 - k * 0.6; const sc = 1 - k * 0.35; ctx.scale(sc, sc);
          body(R0, look, t, d < 0.08 ? 'flash' : 'ko', 0, 0);
          ctx.globalAlpha = 1;
        });
        upright(x + st.kx * fly * ease, y + st.ky * fly * ease, () => {    // 頭上轉圈的星星
          for (let k2 = 0; k2 < 3; k2++) { const an = d * 9 + k2 * TAU / 3; ctx.fillStyle = '#ffd34d'; star(ctx, Math.cos(an) * (R0 * 0.8), -R0 - 6 + Math.sin(an) * 5, 4); }
        });
      }
      if (d > 0.4 && d < 1.8) {     // 小幽靈飄上去
        const k = (d - 0.4) / 1.4;
        upright(x + st.kx * fly, y + st.ky * fly, () => {
          ctx.globalAlpha = (1 - k) * 0.8; ctx.translate(Math.sin(d * 6) * 4, -k * 50 - 10);
          if (type === 'boss') ctx.scale(1.6, 1.6);
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 0); ctx.lineTo(9, 10); for (let q = 0; q < 3; q++) ctx.lineTo(6 - q * 6, q % 2 ? 10 : 6); ctx.lineTo(-9, 10); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#2b2340'; ctx.beginPath(); ctx.arc(-3, -1, 1.5, 0, TAU); ctx.arc(3, -1, 1.5, 0, TAU); ctx.fill();
          ctx.globalAlpha = 1;
        });
      }
      if (d >= 0.7) upright(x + st.kx * fly, y + st.ky * fly, () => {    // 留在地上的東西
        ctx.fillStyle = 'rgba(40,30,50,.18)'; ctx.beginPath(); ctx.ellipse(0, 6, R0 * 0.65, 5, 0, 0, TAU); ctx.fill();
        if (type === 'boss') { ctx.fillStyle = '#ffd34d'; crown(0, 2, 0.8); }
        else { ctx.fillStyle = look.skin[1]; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(0, 3, 7, Math.PI, 0); ctx.fill(); ctx.globalAlpha = 1; }
      });
      return;
    }
    if (st.shield) shield(st.shield, t);
    if (type === 'crab') { crab(x, y, R0, look, t, st); return; }
    upright(x, y, () => {
      const [lx, ly] = localDir(st.lookX || 0, st.lookY || 0);
      ctx.fillStyle = 'rgba(30,20,40,.25)'; ctx.beginPath(); ctx.ellipse(0, R0 * 0.85, R0 * 0.95, R0 * 0.32, 0, 0, TAU); ctx.fill();
      const walk = st.moving ? Math.sin(t * 22) : 0;
      if (type === 'walker') {          // 小靴子
        ctx.fillStyle = '#5a3b22';
        for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd * R0 * 0.4, R0 * 0.78 + (sd * walk) * 3); rr(ctx, -6, -4, 12, 8, 3); ctx.fill(); ctx.restore(); }
      }
      const hop = st.moving ? Math.abs(walk) * 5 : Math.abs(Math.sin(t * 3)) * (st.scared ? 4 : 2);
      ctx.translate(0, -hop);
      if (type === 'boss') {             // 披風
        ctx.fillStyle = '#b8323a'; ctx.beginPath(); ctx.moveTo(-R0 * 0.9, -R0 * 0.2); ctx.quadraticCurveTo(-R0 * 1.35, R0 * 0.9, -R0 * 0.7, R0 * 1.05); ctx.lineTo(R0 * 0.7, R0 * 1.05); ctx.quadraticCurveTo(R0 * 1.35, R0 * 0.9, R0 * 0.9, -R0 * 0.2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffd34d'; ctx.fillRect(-R0 * 0.75, R0 * 0.95, R0 * 1.5, 4);
      }
      const hurt = st.hurt >= 0 && st.hurt < 0.35;
      const sq = 1 + Math.sin(t * 6) * 0.03;
      ctx.save(); ctx.scale(1 / sq, sq);
      if (hurt) ctx.translate(Math.sin(st.hurt * 80) * 3, 0);
      body(R0, look, t, hurt ? 'flash' : st.scared ? 'scared' : st.cd === 1 ? 'angry' : 'idle', lx, ly);
      ctx.restore();
      if (type === 'shaman') staff(R0, t, st.heal === 1);
      if (type === 'sniper') rifle(R0, lx, ly, st.cd === 1, t);
      else if (type === 'gunner' || (type === 'boss' && st.cd)) blaster(R0, lx, ly, st.cd === 1, t);
      // 頭上的資訊：開槍倒數、魔王血量
      let top = -R0 - (look.gear === 'horns' || look.gear === 'mohawk' || type === 'boss' ? 26 : 16);
      if (st.maxHp > 1) {
        const n = st.maxHp, w = 13;
        for (let k = 0; k < n; k++) { ctx.fillStyle = k < st.hp ? '#ef4b3f' : 'rgba(43,35,64,.25)'; heart(-((n - 1) * w) / 2 + k * w, top, 5.5); }
        top -= 18;
      }
      if (st.heal) {           // 巫醫：綠色 + 倒數
        const warn = st.heal === 1, pul = warn ? 1 + Math.sin(t * 10) * 0.12 : 1;
        ctx.save(); ctx.translate(R0 * 0.75, top + 6); ctx.scale(pul, pul);
        ctx.fillStyle = warn ? '#3fcf8e' : '#fff'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = warn ? '#1d7a4e' : '#2b2340'; ctx.stroke();
        ctx.fillStyle = warn ? '#fff' : '#1d7a4e'; ctx.font = '900 12px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(warn ? '+' : String(st.heal), 0, 0.5);
        ctx.restore();
      }
      if (st.cd) {
        const warn = st.cd === 1, pul = warn ? 1 + Math.sin(t * 10) * 0.12 : 1;
        ctx.save(); ctx.translate(R0 * 0.75, top + 6); ctx.scale(pul, pul);
        ctx.fillStyle = warn ? '#ef4b3f' : '#fff'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = warn ? '#8f1f17' : '#2b2340'; ctx.stroke();
        ctx.fillStyle = warn ? '#fff' : '#2b2340'; ctx.font = '900 12px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(warn ? '!' : String(st.cd), 0, 0.5);
        ctx.restore();
      }
    });
  };
  // 射手拿的小砲（跟著主角的方向轉）
  function blaster(R, lx, ly, hot, t) {
    const a = Math.atan2(ly, lx);
    ctx.save(); ctx.translate(lx * R * 0.55, R * 0.15 + ly * R * 0.4); ctx.rotate(a);
    ctx.fillStyle = '#4b4f5c'; rr(ctx, 2, -5, R * 0.95, 10, 3); ctx.fill();
    ctx.fillStyle = hot ? '#ff6b5e' : '#7a7f8f'; ctx.fillRect(R * 0.75, -6, 6, 12);
    if (hot) { ctx.fillStyle = `rgba(255,120,90,${0.5 + Math.sin(t * 14) * 0.3})`; ctx.beginPath(); ctx.arc(R * 0.95 + 6, 0, 5, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#7a4a24'; rr(ctx, 0, 2, 8, 10, 2); ctx.fill();
    ctx.restore();
  }
  // 寄居蟹：露出來＝紅色螃蟹（有大鉗子）；躲起來＝螺旋貝殼、只露眼睛
  function crab(x, y, R, look, t, st) {
    upright(x, y, () => {
      ctx.fillStyle = 'rgba(30,20,40,.25)'; ctx.beginPath(); ctx.ellipse(2, R * 0.85, R, R * 0.32, 0, 0, TAU); ctx.fill();
      // 殼（一直都在背上）
      const sg = ctx.createRadialGradient(-R * 0.3, -R * 0.5, 2, 0, -R * 0.1, R * 1.1);
      sg.addColorStop(0, '#fff1d6'); sg.addColorStop(1, st.hidden ? '#c9915a' : '#d9a066');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, st.hidden ? 0 : -R * 0.35, R * (st.hidden ? 1 : 0.78), 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8a5a32'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.strokeStyle = 'rgba(138,90,50,.7)'; ctx.lineWidth = 2; ctx.beginPath();
      const cy = st.hidden ? 0 : -R * 0.35, sr = R * (st.hidden ? 1 : 0.78);
      for (let a = 0; a < 3 * TAU; a += 0.2) { const r = sr * (1 - a / (3 * TAU)) * 0.9; const px = Math.cos(a) * r, py = cy + Math.sin(a) * r; a ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke();
      if (st.hidden) {          // 從殼縫偷看
        ctx.fillStyle = '#2b2340'; ctx.beginPath(); ctx.arc(-5, R * 0.55, 2.2, 0, TAU); ctx.arc(5, R * 0.55, 2.2, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '900 11px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🛡', R * 0.9, -R * 0.8);
        return;
      }
      const [skin, dark] = look.skin, wave = Math.sin(t * 5) * 0.25;
      // 腳
      ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(sd * R * 0.5, R * 0.3 + k * 4); ctx.lineTo(sd * (R * 0.95 + k * 2), R * 0.55 + k * 5 + Math.sin(t * 8 + k) * 2); ctx.stroke(); }
      // 身體
      ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(0, R * 0.25, R * 0.72, R * 0.48, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 2.5; ctx.stroke();
      // 大鉗子
      for (const sd of [-1, 1]) {
        ctx.save(); ctx.translate(sd * R * 0.8, R * 0.05); ctx.rotate(sd * (0.4 + wave));
        ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(sd * 6, -6, 9, 7, 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff4ea'; ctx.beginPath(); ctx.moveTo(sd * 10, -10); ctx.lineTo(sd * 16, -6); ctx.lineTo(sd * 9, -4); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      // 眼睛（長在柄上）
      for (const sd of [-1, 1]) {
        ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sd * 5, R * 0.05); ctx.lineTo(sd * 7, -R * 0.35); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sd * 7, -R * 0.42, 4.5, 0, TAU); ctx.fill();
        ctx.fillStyle = '#2b2340'; ctx.beginPath(); ctx.arc(sd * 7 + (st.lookX || 0) * 1.5, -R * 0.42, 2.2, 0, TAU); ctx.fill();
      }
      ctx.strokeStyle = '#5a1e2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, R * 0.32, 4, 0.2, Math.PI - 0.2); ctx.stroke();
      if (st.hideNext) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2b2340'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(R * 0.95, -R * 0.95, 9, 0, TAU); ctx.fill(); ctx.stroke(); ctx.font = '900 10px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#2b2340'; ctx.fillText('🐚', R * 0.95, -R * 0.95); }
    });
  }
  // 巫醫的木杖（快救人時頂端的綠光會閃）
  function staff(R, t, hot) {
    ctx.save(); ctx.translate(R * 0.9, R * 0.1);
    ctx.strokeStyle = '#7a4a24'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, R * 0.8); ctx.lineTo(2, -R * 0.9); ctx.stroke();
    const g = ctx.createRadialGradient(2, -R, 1, 2, -R, R * 0.5); g.addColorStop(0, '#eaffd6'); g.addColorStop(1, hot ? 'rgba(63,207,142,.9)' : 'rgba(63,207,142,.45)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(2, -R, R * (0.28 + (hot ? Math.sin(t * 10) * 0.06 : 0)), 0, TAU); ctx.fill();
    ctx.restore();
  }
  // 神射手的長槍（有瞄準鏡、快開槍時紅點閃）
  function rifle(R, lx, ly, hot, t) {
    const a = Math.atan2(ly, lx);
    ctx.save(); ctx.translate(lx * R * 0.4, R * 0.2 + ly * R * 0.35); ctx.rotate(a);
    ctx.fillStyle = '#5a3b22'; rr(ctx, -6, -3, 16, 8, 3); ctx.fill();
    ctx.fillStyle = '#3b3f4a'; ctx.fillRect(8, -2.5, R * 1.5, 5);
    ctx.fillStyle = '#2b2340'; rr(ctx, 10, -9, 14, 6, 2); ctx.fill();
    ctx.fillStyle = '#7fd6ff'; ctx.beginPath(); ctx.arc(24, -6, 2.2, 0, TAU); ctx.fill();
    if (hot) { ctx.fillStyle = `rgba(255,60,60,${0.6 + Math.sin(t * 16) * 0.4})`; ctx.beginPath(); ctx.arc(8 + R * 1.5 + 4, 0, 3.5, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  // 盾牌（畫在世界座標：它真的會擋子彈）
  function shield(P, t) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,10,30,.25)'; ctx.translate(4, 5); path(ctx, P); ctx.fill(); ctx.translate(-4, -5);
    path(ctx, P);
    const g = ctx.createLinearGradient(P[0][0], P[0][1], P[3][0], P[3][1]);
    g.addColorStop(0, '#e8edf2'); g.addColorStop(0.5, '#a9b4c0'); g.addColorStop(1, '#6f7b88');
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#3b444f'; ctx.stroke();
    const mx = (P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, my = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4;
    ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.arc(mx, my, 4.5, 0, TAU); ctx.fill();
    for (const k of [0.12, 0.88]) {
      const bx = lerp((P[0][0] + P[3][0]) / 2, (P[1][0] + P[2][0]) / 2, k), by = lerp((P[0][1] + P[3][1]) / 2, (P[1][1] + P[2][1]) / 2, k);
      ctx.fillStyle = '#3b444f'; ctx.beginPath(); ctx.arc(bx, by, 2, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function heart(x, y, r) {
    ctx.beginPath(); ctx.moveTo(x, y + r * 0.9);
    ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.3, x, y - r * 0.45);
    ctx.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9);
    ctx.fill();
  }
  function crown(x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-16, -14); ctx.lineTo(-7, -6); ctx.lineTo(0, -18); ctx.lineTo(7, -6); ctx.lineTo(16, -14); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#a5761a'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#e8473c'; ctx.beginPath(); ctx.arc(0, -5, 2.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4a9dff'; ctx.beginPath(); ctx.arc(-9, -3, 2, 0, TAU); ctx.arc(9, -3, 2, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function body(R, look, t, face, lx, ly) {
    const [skin, dark] = face === 'flash' ? ['#ffffff', '#dddddd'] : look.skin;
    // 耳朵
    ctx.fillStyle = skin; ctx.strokeStyle = dark; ctx.lineWidth = 2.5;
    const ew = Math.sin(t * 2) * 0.08;
    for (const s of [-1, 1]) {
      ctx.save(); ctx.scale(s, 1); ctx.rotate(ew * s);
      ctx.beginPath(); ctx.moveTo(R * 0.7, -R * 0.35); ctx.quadraticCurveTo(R * 1.55, -R * 0.75, R * 1.45, -R * 0.05); ctx.quadraticCurveTo(R * 1.1, 0, R * 0.8, R * 0.05); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = shade(skin, -0.15); ctx.beginPath(); ctx.moveTo(R * 0.85, -R * 0.25); ctx.quadraticCurveTo(R * 1.3, -R * 0.5, R * 1.25, -R * 0.08); ctx.closePath(); ctx.fill(); ctx.fillStyle = skin;
      ctx.restore();
    }
    // 身體
    const g = ctx.createRadialGradient(-R * 0.3, -R * 0.4, R * 0.2, 0, 0, R * 1.1);
    g.addColorStop(0, shade(skin, 0.25)); g.addColorStop(1, skin);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.95, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = shade(skin, 0.35); ctx.beginPath(); ctx.ellipse(0, R * 0.45, R * 0.55, R * 0.32, 0, 0, TAU); ctx.fill();   // 肚子
    // 配件（頭上）
    gear(R, look.gear, dark);
    // 臉
    const eyeY = -R * 0.18;
    if (face === 'ko' || face === 'flash') {
      ctx.strokeStyle = '#2b2340'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      for (const s of [-1, 1]) { const ex = s * R * 0.36; ctx.beginPath(); ctx.moveTo(ex - 4, eyeY - 4); ctx.lineTo(ex + 4, eyeY + 4); ctx.moveTo(ex + 4, eyeY - 4); ctx.lineTo(ex - 4, eyeY + 4); ctx.stroke(); }
      ctx.fillStyle = '#7a1f2a'; ctx.beginPath(); ctx.ellipse(0, R * 0.32, 5, 6, 0, 0, TAU); ctx.fill();
      return;
    }
    const blink = (t % 3.7) < 0.12;
    for (const s of [-1, 1]) {
      const ex = s * R * 0.36;
      if (look.gear === 'eyepatch' && s < 0) { ctx.fillStyle = '#2b2340'; ctx.beginPath(); ctx.ellipse(ex, eyeY, 6, 5.5, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2b2340'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-R * 0.9, eyeY - 8); ctx.lineTo(R * 0.6, eyeY - 2); ctx.stroke(); continue; }
      if (blink) { ctx.strokeStyle = '#2b2340'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ex - 5, eyeY); ctx.lineTo(ex + 5, eyeY); ctx.stroke(); continue; }
      ctx.fillStyle = face === 'scared' ? '#fff' : '#fff9d6'; ctx.beginPath(); ctx.ellipse(ex, eyeY, face === 'scared' ? 6.5 : 5.8, face === 'scared' ? 7 : 6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = face === 'scared' ? '#2b2340' : '#c0392b'; ctx.beginPath(); ctx.arc(ex + lx * 2.4, eyeY + ly * 2.4, face === 'scared' ? 2 : 2.8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2b2340'; ctx.beginPath(); ctx.arc(ex + lx * 2.6, eyeY + ly * 2.6, 1.3, 0, TAU); ctx.fill();
    }
    // 眉毛
    ctx.strokeStyle = '#2b2340'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const bro = face === 'scared' ? -1 : face === 'angry' ? 1.8 : 1;
    ctx.beginPath(); ctx.moveTo(-R * 0.62, eyeY - 9 - bro * 2); ctx.lineTo(-R * 0.14, eyeY - 6 + bro * 2); ctx.moveTo(R * 0.62, eyeY - 9 - bro * 2); ctx.lineTo(R * 0.14, eyeY - 6 + bro * 2); ctx.stroke();
    // 嘴巴＋獠牙
    ctx.fillStyle = '#5a1e2a';
    if (face === 'scared') { ctx.beginPath(); ctx.ellipse(0, R * 0.38, 4, 5, 0, 0, TAU); ctx.fill(); }
    else {
      ctx.beginPath(); ctx.moveTo(-R * 0.4, R * 0.25); ctx.quadraticCurveTo(0, R * 0.55 + Math.sin(t * 4) * 1.5, R * 0.4, R * 0.25); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fffbea';
      ctx.beginPath(); ctx.moveTo(-R * 0.3, R * 0.27); ctx.lineTo(-R * 0.22, R * 0.08); ctx.lineTo(-R * 0.14, R * 0.3); ctx.fill();
      ctx.beginPath(); ctx.moveTo(R * 0.3, R * 0.27); ctx.lineTo(R * 0.22, R * 0.08); ctx.lineTo(R * 0.14, R * 0.3); ctx.fill();
    }
  }
  function gear(R, g, dark) {
    if (g === 'crown') { ctx.fillStyle = '#ffd34d'; crown(0, -R * 0.72, R / 24); return; }
    if (g === 'pirhat') {
      ctx.fillStyle = '#2b2340'; ctx.beginPath(); ctx.moveTo(-R * 1.05, -R * 0.55); ctx.quadraticCurveTo(-R * 0.7, -R * 1.45, 0, -R * 1.35); ctx.quadraticCurveTo(R * 0.7, -R * 1.45, R * 1.05, -R * 0.55); ctx.quadraticCurveTo(0, -R * 0.85, -R * 1.05, -R * 0.55); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -R * 1.05, R * 0.16, 0, TAU); ctx.fill(); ctx.fillRect(-R * 0.1, -R * 0.95, R * 0.2, R * 0.1);
      ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-R * 0.95, -R * 0.6); ctx.quadraticCurveTo(0, -R * 0.9, R * 0.95, -R * 0.6); ctx.stroke();
      return;
    }
    if (g === 'goggles') {
      ctx.strokeStyle = '#2b2340'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-R, -R * 0.2); ctx.lineTo(R, -R * 0.2); ctx.stroke();
      for (const sd of [-1, 1]) { ctx.fillStyle = 'rgba(150,220,255,.55)'; ctx.strokeStyle = '#ff8a3d'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(sd * R * 0.36, -R * 0.2, R * 0.3, R * 0.26, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
      ctx.strokeStyle = '#3fae5a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(R * 0.7, -R * 0.1); ctx.lineTo(R * 0.9, -R * 1.1); ctx.stroke();
      return;
    }
    if (g === 'leaf') {
      for (let k = -2; k <= 2; k++) { ctx.save(); ctx.translate(k * R * 0.22, -R * 0.82); ctx.rotate(k * 0.35); ctx.fillStyle = k % 2 ? '#4fae52' : '#6cc75e'; ctx.beginPath(); ctx.ellipse(0, -R * 0.25, R * 0.14, R * 0.34, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      return;
    }
    if (g === 'feather') {
      const cols = ['#e8473c', '#ffd34d', '#3fae5a', '#4a9dff', '#e8473c'];
      for (let k = -2; k <= 2; k++) { ctx.save(); ctx.translate(k * R * 0.26, -R * 0.75); ctx.rotate(k * 0.3); ctx.fillStyle = cols[k + 2]; ctx.beginPath(); ctx.ellipse(0, -R * 0.42, R * 0.13, R * 0.48, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -R * 0.85); ctx.stroke(); ctx.restore(); }
      ctx.fillStyle = '#8a5a32'; ctx.fillRect(-R * 0.75, -R * 0.82, R * 1.5, R * 0.16);
      return;
    }
    if (g === 'bubble') {
      ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = '#bfe8ff'; ctx.beginPath(); ctx.arc(0, -R * 0.05, R * 1.22, 0, TAU); ctx.fill(); ctx.restore();
      ctx.strokeStyle = 'rgba(220,240,255,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -R * 0.05, R * 1.22, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -R * 0.05, R * 0.95, Math.PI * 1.15, Math.PI * 1.45); ctx.stroke();
      ctx.fillStyle = '#cfd6de'; ctx.fillRect(-1.5, -R * 1.6, 3, R * 0.4); ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.arc(0, -R * 1.62, 2.6, 0, TAU); ctx.fill();
      return;
    }
    if (g === 'beret') {
      ctx.fillStyle = '#4f5a2a'; ctx.beginPath(); ctx.ellipse(-R * 0.1, -R * 0.75, R * 0.8, R * 0.35, -0.2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(R * 0.3, -R * 0.8, 2.6, 0, TAU); ctx.fill();
      return;
    }
    if (g === 'helmet') {
      ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.arc(0, -R * 0.35, R * 0.85, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5c6570'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#c9d0d7'; ctx.fillRect(-R * 0.15, -R * 1.2, R * 0.3, R * 0.5);
    } else if (g === 'horns') {
      ctx.fillStyle = '#f3e6c4'; ctx.strokeStyle = '#a8946a'; ctx.lineWidth = 1.5;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * R * 0.25, -R * 0.8); ctx.quadraticCurveTo(s * R * 0.5, -R * 1.5, s * R * 0.75, -R * 1.35); ctx.quadraticCurveTo(s * R * 0.5, -R * 1.05, s * R * 0.55, -R * 0.68); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    } else if (g === 'bandana') {
      ctx.fillStyle = '#e8473c'; ctx.beginPath(); ctx.ellipse(0, -R * 0.62, R * 0.92, R * 0.3, 0, Math.PI, 0); ctx.lineTo(R * 0.9, -R * 0.5); ctx.lineTo(-R * 0.9, -R * 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; for (const px of [-0.4, 0, 0.4]) { ctx.beginPath(); ctx.arc(px * R, -R * 0.66, 1.6, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#e8473c'; ctx.beginPath(); ctx.moveTo(R * 0.85, -R * 0.6); ctx.lineTo(R * 1.25, -R * 0.85); ctx.lineTo(R * 1.2, -R * 0.45); ctx.fill();
    } else if (g === 'mohawk') {
      ctx.fillStyle = '#ff6b9a'; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * R * 0.16 - 4, -R * 0.85); ctx.lineTo(k * R * 0.16, -R * 1.35 + Math.abs(k) * 4); ctx.lineTo(k * R * 0.16 + 4, -R * 0.85); ctx.fill(); }
    } else if (g === 'cap') {
      ctx.fillStyle = '#3f6fd8'; ctx.beginPath(); ctx.arc(0, -R * 0.5, R * 0.7, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillRect(-R * 0.1, -R * 0.56, R * 1.05, R * 0.16); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -R * 1.18, 2.6, 0, TAU); ctx.fill();
    }
  }

  // ── 炸藥桶：木桶＋鐵箍＋會冒火花的引信 ──
  Art.barrel = function (x, y, t) {
    const R = C.BARREL_R;
    upright(x, y, () => {
      ctx.fillStyle = 'rgba(30,20,40,.28)'; ctx.beginPath(); ctx.ellipse(3, R * 0.95, R * 1.05, R * 0.38, 0, 0, TAU); ctx.fill();
      const g = ctx.createLinearGradient(-R, 0, R, 0); g.addColorStop(0, '#8a4b22'); g.addColorStop(0.4, '#c77a3a'); g.addColorStop(1, '#7a3f1a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-R * 0.85, -R); ctx.quadraticCurveTo(-R * 1.15, 0, -R * 0.85, R); ctx.lineTo(R * 0.85, R); ctx.quadraticCurveTo(R * 1.15, 0, R * 0.85, -R); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#4a2a12'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#555b66'; ctx.lineWidth = 3;
      for (const yy of [-R * 0.62, R * 0.62]) { ctx.beginPath(); ctx.moveTo(-R * 0.98, yy); ctx.lineTo(R * 0.98, yy); ctx.stroke(); }
      ctx.fillStyle = '#e8473c'; ctx.fillRect(-R * 0.95, -R * 0.32, R * 1.9, R * 0.64);
      ctx.fillStyle = '#fff'; ctx.font = '900 10px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('TNT', 0, 0.5);
      ctx.fillStyle = '#d99a5c'; ctx.beginPath(); ctx.ellipse(0, -R, R * 0.85, R * 0.25, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#4a2a12'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.strokeStyle = '#2b2340'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -R); ctx.quadraticCurveTo(5, -R - 8, 2, -R - 13); ctx.stroke();
      const f = 0.6 + Math.sin(t * 25) * 0.4;
      ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(2, -R - 14, 3 + f * 2, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff6c0'; ctx.beginPath(); ctx.arc(2, -R - 14, 1.5 + f, 0, TAU); ctx.fill();
    });
  };

  // ── 量角器 ──
  Art.protractor = function (x, y, shown, base) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(0, 0, 50, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(43,35,64,.3)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 50, 0, TAU); ctx.stroke();
    for (let d = 0; d < 360; d += 5) {
      const big = d % 90 === 0, mid = d % 15 === 0, q = base - d * Math.PI / 180;
      const r1 = big ? 38 : mid ? 42 : 46;
      ctx.strokeStyle = big ? 'rgba(43,35,64,.6)' : mid ? 'rgba(43,35,64,.35)' : 'rgba(43,35,64,.18)'; ctx.lineWidth = big ? 2.5 : 1.5;
      ctx.beginPath(); ctx.moveTo(Math.cos(q) * r1, Math.sin(q) * r1); ctx.lineTo(Math.cos(q) * 50, Math.sin(q) * 50); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(239,75,63,.7)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 56, base, base - shown * Math.PI / 180, true); ctx.stroke();
    ctx.restore();
    for (const d of [0, 90, 180, 270]) {
      const q = base - d * Math.PI / 180;
      upright(x + Math.cos(q) * 66, y + Math.sin(q) * 66, () => { ctx.font = '800 10px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.strokeText(d + '°', 0, 0); ctx.fillStyle = 'rgba(43,35,64,.75)'; ctx.fillText(d + '°', 0, 0); });
    }
  };

  // ── 漫畫字（砰！轟！）──
  Art.comic = function (x, y, text, k, color) {
    upright(x, y, () => {
      const sc = k < 0.2 ? k / 0.2 * 1.25 : 1.25 - (k - 0.2) * 0.3;
      ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
      ctx.translate(0, -k * 26); ctx.scale(sc, sc); ctx.rotate(-0.12);
      ctx.font = '900 22px "PingFang TC","Noto Sans TC",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = '#2b2340'; ctx.strokeText(text, 0, 0);
      ctx.fillStyle = color || '#ffd34d'; ctx.fillText(text, 0, 0);
      ctx.globalAlpha = 1;
    });
  };


  // ── 傳送門：旋轉的光圈，一對同顏色 ──
  Art.portal = function (x, y, color, t, side) {
    const R = C.PORTAL_R;
    ctx.save(); ctx.translate(x, y);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, R * 1.3);
    g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.35, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55 + Math.sin(t * 3 + side) * 0.1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.3, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#1b1530'; ctx.beginPath(); ctx.arc(0, 0, R * 0.72, 0, TAU); ctx.fill();
    for (let k = 0; k < 3; k++) {          // 往裡面捲的漩渦
      ctx.save(); ctx.rotate(t * (side ? -2.2 : 2.2) + k * TAU / 3);
      ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.globalAlpha = 0.85;
      ctx.beginPath(); for (let q = 0; q <= 20; q++) { const a = q / 20 * 2.4, r = R * 0.68 * (1 - q / 24); const px = Math.cos(a) * r, py = Math.sin(a) * r; q ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 4; ctx.strokeStyle = color; ctx.beginPath(); ctx.arc(0, 0, R * 0.78, 0, TAU); ctx.stroke();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.setLineDash([5, 6]); ctx.lineDashOffset = t * 20;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.95, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    for (let k = 0; k < 6; k++) {          // 繞著轉的小光點
      const a = t * 1.6 + k * TAU / 6; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05, 1.8, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  // ── 能量門：開著是發光的力場（吸子彈），關著只剩兩端的發射器；next = 下一回合會不會開 ──
  Art.gate = function (b, on, next, t) {
    const [x, y, w, h] = b, horiz = w >= h;
    if (on) {
      const g = horiz ? ctx.createLinearGradient(0, y, 0, y + h) : ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, 'rgba(255,80,200,.25)'); g.addColorStop(0.5, `rgba(255,120,230,${0.75 + Math.sin(t * 12) * 0.15})`); g.addColorStop(1, 'rgba(255,80,200,.25)');
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let k = 0; k <= 30; k++) {          // 電流
        const u = k / 30, j = Math.sin(t * 30 + k * 2.1) * (horiz ? h : w) * 0.3;
        const px = horiz ? x + u * w : x + w / 2 + j, py = horiz ? y + h / 2 + j : y + u * h;
        k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.stroke();
    } else {
      ctx.save(); ctx.setLineDash([5, 6]); ctx.strokeStyle = 'rgba(255,120,230,.45)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); ctx.restore();
    }
    // 兩端的發射器＋下一回合狀態燈
    for (const e of horiz ? [[x - 6, y + h / 2], [x + w + 6, y + h / 2]] : [[x + w / 2, y - 6], [x + w / 2, y + h + 6]]) {
      ctx.fillStyle = '#5a6478'; ctx.beginPath(); ctx.arc(e[0], e[1], 9, 0, TAU); ctx.fill();
      ctx.fillStyle = next ? '#ff5ad0' : '#6bffb0'; ctx.beginPath(); ctx.arc(e[0], e[1], 4.5, 0, TAU); ctx.fill();
    }
  };
  // 岩漿池上冒泡（每一格畫，b = [x, y, w, h]）
  Art.lava = function (b, t, seed) {
    const [x, y, w, h] = b, n = Math.max(2, Math.round(w * h / 2500));
    ctx.save(); rr(ctx, x, y, w, h, 9); ctx.clip();
    for (let k = 0; k < n; k++) {
      const ph = (t * 0.6 + k * 0.618 + seed * 0.37) % 1, px = x + ((k * 97 + seed * 31) % 100) / 100 * w, py = y + ((k * 53 + seed * 17) % 100) / 100 * h;
      const r = 2 + ph * 7;
      ctx.globalAlpha = 1 - ph; ctx.strokeStyle = '#fff1a8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 0.12 + Math.sin(t * 2 + seed) * 0.06; ctx.fillStyle = '#fff3b0'; ctx.fillRect(x, y, w, h);
    ctx.restore(); ctx.globalAlpha = 1;
  };
  // 火山口：石頭圈＋裡面的岩漿；n = 再打幾發就噴發（1 = 下一發之後），r = 噴發範圍
  Art.vent = function (x, y, n, t, range) {
    const R = C.VENT_R, warn = n === 1, pulse = 0.5 + Math.sin(t * (warn ? 9 : 3)) * 0.5;
    if (warn) {                                     // 快噴發了：畫出會燙到的範圍
      ctx.save(); ctx.globalAlpha = 0.12 + pulse * 0.12; ctx.fillStyle = '#ff5a1f'; ctx.beginPath(); ctx.arc(x, y, range, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.7; ctx.strokeStyle = '#ff5a1f'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.arc(x, y, range, 0, TAU); ctx.stroke(); ctx.restore();
    }
    const hg = ctx.createRadialGradient(x, y, R * 0.6, x, y, R * 2.2); hg.addColorStop(0, `rgba(255,110,40,${0.35 + pulse * 0.15})`); hg.addColorStop(1, 'rgba(255,110,40,0)');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, y, R * 2.2, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(x + 5, y + 7, R + 4, 0, TAU); ctx.fill();
    for (let k = 0; k < 9; k++) {                   // 石頭圈
      const a = k / 9 * TAU, rx = x + Math.cos(a) * R * 0.86, ry = y + Math.sin(a) * R * 0.86;
      ctx.fillStyle = k % 2 ? '#8a7468' : '#a08a7c'; ctx.beginPath(); ctx.arc(rx, ry, R * 0.36, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.arc(rx - 2, ry - 2, R * 0.14, 0, TAU); ctx.fill();
    }
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#1e1412'; ctx.beginPath(); ctx.arc(x, y, R + 2, 0, TAU); ctx.stroke();
    const g = ctx.createRadialGradient(x, y, 2, x, y, R * 0.62);
    g.addColorStop(0, '#fff1a8'); g.addColorStop(0.5, warn ? '#ff7a1f' : '#ff9a2f'); g.addColorStop(1, '#c2301a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 0.62, 0, TAU); ctx.fill();
    for (let k = 0; k < 3; k++) {                   // 冒煙
      const ph = (t * 0.5 + k / 3) % 1;
      ctx.fillStyle = `rgba(80,70,70,${0.35 * (1 - ph)})`; ctx.beginPath(); ctx.arc(x + Math.sin(t + k * 2) * 6, y - R * 0.4 - ph * 40, 6 + ph * 10, 0, TAU); ctx.fill();
    }
    if (n > 0) {                                     // 倒數數字
      upright(x + R * 0.9, y - R * 0.9, () => {
        ctx.fillStyle = warn ? '#e8473c' : '#2b2340'; ctx.beginPath(); ctx.arc(0, 0, 12 + (warn ? pulse * 2 : 0), 0, TAU); ctx.fill();
        ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '900 15px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(n), 0, 1);
      });
    }
  };
  Art.rock = function (x, y, r, seed) {
    const R = rng(seed * 7 + 3);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(x + 5, y + 7, r, 0, TAU); ctx.fill();
    const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#b9aea0'); g.addColorStop(1, '#6e6358');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#4a4038'; ctx.stroke();
    for (let k = 0; k < 4; k++) {
      const a = R() * TAU, d = R() * r * 0.55, cr = r * (0.12 + R() * 0.16);
      ctx.fillStyle = 'rgba(60,50,40,.35)'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, cr, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d - cr * 0.3, y + Math.sin(a) * d - cr * 0.3, cr * 0.5, 0, TAU); ctx.fill();
    }
  };

  // ── 方向泡泡：透明泡泡＋裡面的箭頭（next：下一回合的方向，會轉的才畫）──
  Art.bubble = function (x, y, deg, next, t) {
    const R = C.BUBBLE_R, wob = Math.sin(t * 2.5) * 1.2;
    ctx.save(); ctx.translate(x, y);
    const g = ctx.createRadialGradient(-R * 0.35, -R * 0.35, 2, 0, 0, R + wob);
    g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.6, 'rgba(160,225,255,.35)'); g.addColorStop(1, 'rgba(90,190,255,.55)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R + wob, 0, TAU); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(60,150,220,.9)'; ctx.stroke();
    const arrow = (d, col, a) => {
      const q = -d * Math.PI / 180; ctx.save(); ctx.rotate(q); ctx.globalAlpha = a;
      ctx.fillStyle = col; ctx.strokeStyle = '#1b5a8a'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(R * 0.75, 0); ctx.lineTo(R * 0.05, -R * 0.45); ctx.lineTo(R * 0.05, -R * 0.18); ctx.lineTo(-R * 0.6, -R * 0.18); ctx.lineTo(-R * 0.6, R * 0.18); ctx.lineTo(R * 0.05, R * 0.18); ctx.lineTo(R * 0.05, R * 0.45); ctx.closePath();
      ctx.stroke(); ctx.fill(); ctx.restore();
    };
    if (next != null) arrow(next, 'rgba(255,255,255,.6)', 0.5);
    arrow(deg, '#ffd34d', 1);
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(-R * 0.4, -R * 0.45, R * 0.2, R * 0.12, -0.6, 0, TAU); ctx.fill();
    ctx.restore();
  };

  // ── 轉轉鏡：中間有軸的鏡子，旁邊的箭頭表示轉的方向 ──
  Art.spinner = function (seg, c0, step, t) {
    const [x1, y1, x2, y2] = seg;
    const L = Math.hypot(x2 - x1, y2 - y1), ox = -(y2 - y1) / L * C.MIRROR_T / 2, oy = (x2 - x1) / L * C.MIRROR_T / 2;
    const P = [[x1 + ox, y1 + oy], [x2 + ox, y2 + oy], [x2 - ox, y2 - oy], [x1 - ox, y1 - oy]];
    ctx.fillStyle = 'rgba(20,10,30,.25)'; ctx.save(); ctx.translate(5, 7); path(ctx, P); ctx.fill(); ctx.restore();
    mirror(ctx, P);
    // 軸
    ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(c0[0], c0[1], 8, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8a5c00'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#8a5c00'; ctx.beginPath(); ctx.arc(c0[0], c0[1], 2.5, 0, TAU); ctx.fill();
    // 轉的方向（逆時針為正：畫面上看起來的方向要考慮 y 往下）
    const dir = step >= 0 ? -1 : 1, r = 20;
    ctx.strokeStyle = 'rgba(255,211,77,.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const a0 = t * 0.8 * dir;
    ctx.beginPath(); ctx.arc(c0[0], c0[1], r, a0, a0 + 1.6 * dir, dir < 0); ctx.stroke();
    const ae = a0 + 1.6 * dir, hx = c0[0] + Math.cos(ae) * r, hy = c0[1] + Math.sin(ae) * r, tx = -Math.sin(ae) * dir, ty = Math.cos(ae) * dir;
    ctx.fillStyle = 'rgba(255,211,77,.95)'; ctx.beginPath(); ctx.moveTo(hx + tx * 6, hy + ty * 6); ctx.lineTo(hx - ty * 5, hy + tx * 5); ctx.lineTo(hx + ty * 5, hy - tx * 5); ctx.closePath(); ctx.fill();
  };
  Art.spinnerGhost = function (seg) {
    ctx.save(); ctx.setLineDash([7, 6]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(43,35,64,.45)'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(seg[0], seg[1]); ctx.lineTo(seg[2], seg[3]); ctx.stroke(); ctx.restore();
  };

  // ── 會滑動的牆：有箭頭紋路的方塊；ghost = 下一回合的位置（虛線框）──
  Art.mover = function (b, key, kind, slideX) {
    const [x, y, w, h] = b;
    ctx.fillStyle = 'rgba(20,10,30,.25)'; rr(ctx, x + 6, y + 8, w, h, 6); ctx.fill();
    const base = kind === 'soft' ? ['#b393ff', '#7f4fe6', '#5a2fc0'] : key === 'ice' ? ['#9fe0ff', '#4aa8dc', '#2a6f9e'] : key === 'factory' ? ['#ffcf5a', '#e0a020', '#8a5c00'] : key === 'castle' ? ['#a88bd8', '#6c4fa8', '#3a2668'] : ['#9fd88a', '#5aa846', '#336a26'];
    const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, base[0]); g.addColorStop(1, base[1]);
    ctx.fillStyle = g; rr(ctx, x, y, w, h, 6); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = base[2]; ctx.stroke();
    ctx.save(); rr(ctx, x, y, w, h, 6); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const horiz = slideX == null ? w >= h : slideX;
    for (let k = -1; k <= 1; k++) {          // 箭頭：滑動的方向
      ctx.beginPath();
      if (horiz) { const cx = x + w / 2 + k * 26; ctx.moveTo(cx - 5, y + h / 2 - 6); ctx.lineTo(cx + 2, y + h / 2); ctx.lineTo(cx - 5, y + h / 2 + 6); }
      else { const cy = y + h / 2 + k * 26; ctx.moveTo(x + w / 2 - 6, cy - 5); ctx.lineTo(x + w / 2, cy + 2); ctx.lineTo(x + w / 2 + 6, cy - 5); }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x, y, w, 3);
    ctx.restore();
    ctx.fillStyle = base[2];
    for (const [rx, ry] of [[x + 6, y + 6], [x + w - 6, y + 6], [x + 6, y + h - 6], [x + w - 6, y + h - 6]]) { ctx.beginPath(); ctx.arc(rx, ry, 2.4, 0, TAU); ctx.fill(); }
  };
  Art.moverGhost = function (b) {
    const [x, y, w, h] = b;
    ctx.save(); ctx.setLineDash([7, 6]); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(43,35,64,.45)'; ctx.fillStyle = 'rgba(255,255,255,.18)';
    rr(ctx, x, y, w, h, 6); ctx.fill(); ctx.stroke(); ctx.restore();
  };
  // 走路怪下一步會走到哪：腳印＋虛線
  Art.walkGhost = function (to, from) {
    if (Math.hypot(to[0] - from[0], to[1] - from[1]) < 2) return;
    ctx.save(); ctx.setLineDash([4, 7]); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(43,35,64,.4)';
    ctx.beginPath(); ctx.moveTo(from[0], from[1]); ctx.lineTo(to[0], to[1]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(43,35,64,.2)'; ctx.strokeStyle = 'rgba(43,35,64,.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(to[0], to[1], C.ENEMY_R, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
    upright(to[0], to[1], () => { ctx.fillStyle = 'rgba(43,35,64,.5)'; for (const [fx, fy] of [[-5, -3], [5, 4]]) { ctx.beginPath(); ctx.ellipse(fx, fy, 3, 4.5, 0, 0, TAU); ctx.fill(); } });
  };

  // ── 冰晶玻璃：半透明、有切面和閃光 ──
  Art.glass = function (b, t) {
    const [x, y, w, h] = b;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(ctx, x, y, w, h, 3); ctx.fill();
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, 'rgba(200,245,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(190,235,255,.55)');
    ctx.fillStyle = g; rr(ctx, x, y, w, h, 3); ctx.fill();
    ctx.setLineDash([6, 4]); ctx.lineWidth = 2.5; ctx.strokeStyle = '#33b5e5'; ctx.stroke(); ctx.setLineDash([]);
    ctx.clip();
    // 裂痕（一看就知道打得破）
    ctx.strokeStyle = 'rgba(40,110,160,.55)'; ctx.lineWidth = 1.3;
    const L = Math.max(w, h), n = Math.max(1, Math.round(L / 70));
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n;
      const cx = w > h ? x + u * w : x + w / 2, cy = w > h ? y + h / 2 : y + u * h;
      for (const a of [0.5, 2.1, 3.6, 5]) {
        ctx.beginPath(); ctx.moveTo(cx, cy);
        const r1 = Math.min(w, h) * 0.45 + 6;
        ctx.lineTo(cx + Math.cos(a) * r1 * 0.5, cy + Math.sin(a) * r1 * 0.5 + 2); ctx.lineTo(cx + Math.cos(a + 0.3) * r1, cy + Math.sin(a + 0.3) * r1);
        ctx.stroke();
      }
    }
    const sp = (t * 0.25) % 1.6 - 0.3;                                   // 一道光掃過去
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.beginPath();
    if (w > h) { const sx = x + sp * w; ctx.moveTo(sx, y); ctx.lineTo(sx + 12, y); ctx.lineTo(sx + 2, y + h); ctx.lineTo(sx - 10, y + h); }
    else { const sy = y + sp * h; ctx.moveTo(x, sy); ctx.lineTo(x, sy + 12); ctx.lineTo(x + w, sy + 2); ctx.lineTo(x + w, sy - 10); }
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff';
    star4(ctx, x + w * 0.25, y + h * 0.2, 3.5 + Math.sin(t * 4) * 1.5);
    star4(ctx, x + w * 0.7, y + h * 0.75, 3 + Math.cos(t * 3) * 1.2);
  };

  // ── 被抓住的小雪兔（人質）：綁著繩子，頭上冒「救命」──
  Art.hostage = function (x, y, st) {
    const R = C.HOSTAGE_R, t = st.t, hurt = st.hurt >= 0;
    upright(x, y, () => {
      ctx.fillStyle = 'rgba(30,20,40,.25)'; ctx.beginPath(); ctx.ellipse(0, R * 0.9, R, R * 0.32, 0, 0, TAU); ctx.fill();
      const hop = st.happy ? -Math.abs(Math.sin(t * 8)) * 10 : st.scared ? Math.sin(t * 40) * 1.5 : 0;
      ctx.translate(st.scared ? hop : 0, st.happy ? hop : 0);
      // 耳朵
      for (const sd of [-1, 1]) {
        ctx.save(); ctx.translate(sd * 7, -R * 0.7); ctx.rotate(sd * (0.18 + Math.sin(t * 2 + sd) * 0.06));
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#c9c3d6'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, -12, 6, 14, 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffc2d8'; ctx.beginPath(); ctx.ellipse(0, -12, 3, 10, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = hurt ? '#ffd6d6' : '#ffffff'; ctx.strokeStyle = '#c9c3d6'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.92, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,150,180,.5)'; ctx.beginPath(); ctx.arc(-9, 3, 3.5, 0, TAU); ctx.arc(9, 3, 3.5, 0, TAU); ctx.fill();
      // 眼睛
      ctx.fillStyle = '#2b2340';
      if (hurt) { ctx.strokeStyle = '#2b2340'; ctx.lineWidth = 2; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 6 - 3, -6); ctx.lineTo(sd * 6 + 3, -1); ctx.moveTo(sd * 6 + 3, -6); ctx.lineTo(sd * 6 - 3, -1); ctx.stroke(); } }
      else if (st.happy) { ctx.strokeStyle = '#2b2340'; ctx.lineWidth = 2.2; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(sd * 6, -3, 3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
      else {
        for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 6, -4, 3, 3.8, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sd * 6 + 1, -5, 1.1, 0, TAU); ctx.fill(); ctx.fillStyle = '#2b2340'; }
        ctx.fillStyle = 'rgba(120,200,255,.9)'; ctx.beginPath(); ctx.arc(-6, 1 + (t * 2 % 1) * 6, 1.6, 0, TAU); ctx.fill();   // 眼淚
      }
      ctx.fillStyle = '#ff8fb0'; ctx.beginPath(); ctx.moveTo(-2, 2); ctx.lineTo(2, 2); ctx.lineTo(0, 4.5); ctx.closePath(); ctx.fill();
      // 繩子
      if (!st.happy) {
        ctx.strokeStyle = '#b8864a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-R * 0.98, 6); ctx.quadraticCurveTo(0, 12, R * 0.98, 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-R * 0.9, 11); ctx.quadraticCurveTo(0, 17, R * 0.9, 11); ctx.stroke();
        ctx.fillStyle = '#8a5a32'; ctx.beginPath(); ctx.arc(R * 0.6, 12, 3, 0, TAU); ctx.fill();
      }
      // 「救命」泡泡（一陣一陣出現）
      const ph = (t % 4) / 4;
      if (!st.happy && !hurt && !st.quiet && ph < 0.45) {      // quiet：圖解裡不冒字
        const a = ph < 0.08 ? ph / 0.08 : ph > 0.37 ? (0.45 - ph) / 0.08 : 1;
        ctx.globalAlpha = a; ctx.translate(16, -R - 24);
        ctx.fillStyle = '#fff'; rr(ctx, -20, -11, 40, 20, 9); ctx.fill(); ctx.strokeStyle = '#2b2340'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-10, 9); ctx.lineTo(-16, 16); ctx.lineTo(-4, 9); ctx.fill();
        ctx.fillStyle = '#e8473c'; ctx.font = '900 11px "PingFang TC","Noto Sans TC",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('救命！', 0, -1);
        ctx.globalAlpha = 1;
      }
    });
  };

  root.RicoArt = Art;
})(window);
