'use strict';
// 守塔奇兵：圖解的內容——每一格畫什麼（給還不認字的孩子看），動畫引擎在 how.js。
// 背景是第一關真正的地圖開一個小窗（Render.mini），塔、敵人、士兵、城堡都用遊戲自己的畫法，看到的和玩的時候一樣。
// 每一格是 (g, H) => {…}，在 100×100 的小畫布上畫；H 的用法寫在 how.js 開頭。
// 用法：HowTo.strip('build') → 一排圖解（一個 <div class="how">）。

const HowTo = (() => {
  const { rrect, circ, lgrad, rgrad, poly } = Gfx;
  const CELLS = 3.4;
  // 三個小窗：草地（道路直直往下走，右邊是空地）、敵人的入口、城堡
  const LAWN = [2.6, 2.75], GATE = [-0.55, 1.15], HOME = [13.1, 4.5];
  const RX = 3.5, TX = 4.65, TY = 4.6;          // 道路中間的 x；示範的塔蓋在哪（格）
  const scene = (g, H, at, fn) => Render.mini(g, at[0], at[1], CELLS, 100 + (H.still ? 0.6 : H.t), fn);
  const step = (H, a, b) => H.still ? 1 : clamp((H.p - a) / (b - a), 0, 1);   // 等速的進度

  // ── 零件 ──
  function band(g) { g.fillStyle = 'rgba(22,27,50,.96)'; g.fillRect(0, 62, 100, 38); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, 62, 100, 1); }
  // 商店的塔卡片（中心 x、選到了沒）
  function card(g, K, k, x, on) {
    rrect(g, x - 17, 65, 34, 32, 6); g.fillStyle = lgrad(g, 0, 65, 0, 97, on ? ['#5a5088', '#40386a'] : ['#3a4472', '#262d52']); g.fill();
    g.strokeStyle = on ? '#ffc94a' : 'rgba(255,255,255,.2)'; g.lineWidth = on ? 2.5 : 1; g.stroke();
    K.towerAt(k, 0, x, 90, 17);
  }
  function redBtn(g, x, y, w, h, press) {
    const d = press ? 2 : 0;
    rrect(g, x - w / 2, y - h / 2 + 3, w, h, 7); g.fillStyle = '#9a2430'; g.fill();
    rrect(g, x - w / 2, y - h / 2 + d, w, h, 7); g.fillStyle = lgrad(g, 0, y - h / 2, 0, y + h / 2, ['#ff8a5a', '#e5484d']); g.fill();
    g.fillStyle = '#fff'; g.font = '900 13px "Noto Sans TC","PingFang TC",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('開始！', x, y + d + 0.5);
  }
  // 升級按鈕：綠色、往上的箭頭、要花的金幣
  function upBtn(g, x, y, press) {
    const d = press ? 1.5 : 0;
    rrect(g, x - 32, y - 12 + d, 64, 24, 7); g.fillStyle = lgrad(g, 0, y - 12, 0, y + 12, ['#4a8a64', '#2c5240']); g.fill(); g.strokeStyle = 'rgba(140,255,190,.6)'; g.lineWidth = 1.5; g.stroke();
    poly(g, [x - 14, y - 8 + d, x - 5, y + 1 + d, x - 10, y + 1 + d, x - 10, y + 8 + d, x - 18, y + 8 + d, x - 18, y + 1 + d, x - 23, y + 1 + d], '#d8ffe6');
    coin(g, x + 13, y + d, 6.5);
  }
  function coin(g, x, y, r) { circ(g, x, y, r, '#c98a1a'); circ(g, x - r * 0.08, y - r * 0.1, r * 0.84, '#ffd84a'); circ(g, x - r * 0.3, y - r * 0.32, r * 0.24, '#fff4c0'); }
  let ICON = {};
  function skillBtn(g, k, x, y, on) {
    if (!ICON[k]) ICON[k] = UI.skillCanvas(k);
    rrect(g, x - 15, y - 15, 30, 30, 9); g.fillStyle = lgrad(g, 0, y - 15, 0, y + 15, ['#4a3d76', '#2a2346']); g.fill();
    g.strokeStyle = on ? '#ffc94a' : 'rgba(255,255,255,.3)'; g.lineWidth = on ? 2.5 : 1; g.stroke();
    g.drawImage(ICON[k], x - 12, y - 12, 24, 24);
  }
  function arrowTo(g, x0, y0, x1, y1, u) {       // 飛到一半的箭
    if (u <= 0 || u >= 1) return;
    const at = v => [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v - Math.sin(v * Math.PI) * 5], [x, y] = at(u), [px, py] = at(u - 0.05);
    g.save(); g.translate(x, y); g.rotate(Math.atan2(y - py, x - px)); g.scale(1.45, 1.45);
    g.strokeStyle = '#7a5532'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-8, 0); g.lineTo(0, 0); g.stroke();
    poly(g, [3, 0, -1, -2, -1, 2], '#eef2f8'); poly(g, [-8, 0, -11, -2, -7, 0, -11, 2], '#f2ece0'); g.restore();
  }
  function ball(g, x0, y0, x1, y1, u, h) { if (u > 0 && u < 1) circ(g, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * h, 3.2, '#2e3238'); }
  function boom(g, x, y, r, u) {                // 爆炸：一團火光往外散
    if (u <= 0 || u >= 1) return;
    g.save(); g.globalAlpha = 1 - u; const R = r * (0.5 + u * 0.6);
    circ(g, x, y, R, rgrad(g, x, y, 0, R, ['#fff6c8', '#ffb03a', 'rgba(255,90,30,0)']));
    g.strokeStyle = '#ffb347'; g.lineWidth = 3 * (1 - u); g.beginPath(); g.arc(x, y, r * (0.4 + u * 0.8), 0, 7); g.stroke(); g.restore();
  }
  // 一座箭塔對著道路射箭：shots = 射幾次（平均分在 a～b 之間），回傳現在第幾箭、飛到哪裡
  function shoot(H, a, b, shots) { const q = clamp((H.p - a) / (b - a), 0, 1) * shots, i = Math.min(shots - 1, Math.floor(q)); return { i, u: H.still ? 0.55 : H.p < a || H.p > b ? 0 : q - i }; }

  // ── 蓋塔 ──
  function pickTile(g, H) {
    scene(g, H, LAWN, K => { const on = H.still || H.p > 0.35; K.tile(TX - 0.15, TY - 0.1, on); });
    H.tap(56, 51, { at: 0.35, size: 0.95 });
  }
  function pickTower(g, H) {
    scene(g, H, LAWN, K => {
      const on = H.still || H.p > 0.35; K.tile(TX - 0.15, TY - 0.1, true);
      if (on) K.range(TX - 0.15, TY - 0.1, 1.5, '#9fffb0');
      band(g); card(g, K, 'arrow', 27, on); card(g, K, 'cannon', 66, false);
    });
    H.tap(29, 82, { at: 0.35, size: 0.8 });
  }
  function tapAgain(g, H) {
    scene(g, H, LAWN, K => {
      const b = H.still ? 1 : clamp((H.p - 0.35) / 0.3, 0, 1);
      if (b <= 0) { K.tile(TX - 0.15, TY - 0.1, true); K.range(TX - 0.15, TY - 0.1, 1.5, '#9fffb0'); } else K.tower('arrow', 0, TX - 0.15, TY - 0.1, { build: b });
      band(g); card(g, K, 'arrow', 27, b <= 0); card(g, K, 'cannon', 66, false);
    });
    if (!H.still && H.p > 0.65) for (const [x, y] of [[34, 22], [80, 26], [76, 54]]) H.spark(x, y, 6, 1 - (H.p - 0.65) / 0.35);
    H.tap(29, 82, { at: 0.3, size: 0.8 });
  }

  // ── 開始一波 ──
  function pressGo(g, H) {
    scene(g, H, GATE, K => {
      const k = H.still ? 0.8 : clamp((H.p - 0.42) / 0.58, 0, 1);
      for (let i = 0; i < 2; i++) { const x = 0.35 + k * 2.6 - i * 0.85; if (x > 0.3) K.enemy('slime', Math.min(x, 2.9), 2.5, { id: i, wob: 60 + x * 8 }); }
      K.portal();
      band(g);
    });
    redBtn(g, 48, 80, 56, 24, !H.still && H.p > 0.33 && H.p < 0.47);
    H.tap(62, 82, { at: 0.35, size: 0.8 });
  }
  function towerShoots(g, H) {
    scene(g, H, LAWN, K => {
      const kill = 0.62, y = 3.25 + step(H, 0, kill) * 1.15, s = shoot(H, 0.14, kill, 2), yy = H.still ? 4.3 : y;
      const [ex, ey] = K.P(RX, yy), [tx, ty] = K.P(TX, TY);
      if (H.still || H.p < kill) K.enemy('slime', RX, yy, { wob: 60 + yy * 8, hp: H.still ? 0.5 : 1 - s.i * 0.5, flash: s.i && s.u < 0.12 ? 0.08 : 0 });
      else K.dead('slime', RX, yy, (H.p - kill) / 0.3);
      K.tower('arrow', 0, TX, TY, { ang: Math.PI * 0.95, pull: s.u || 0.4 });
      arrowTo(g, tx - 4, ty - 34, ex, ey - 5, s.u);
      const c = (H.p - kill) / 0.33; if (!H.still && c > 0) { g.globalAlpha = 1 - c * c; coin(g, ex, ey - 12 - c * 22, 6); g.globalAlpha = 1; }
    });
  }

  // ── 走到城堡：扣一顆心｜旁邊有塔：沒事 ──
  function heart(H, x, y, k) { H.emoji(k > 0 ? '💔' : '❤️', x, y, 18 + (k > 0 && k < 0.3 ? 6 : 0)); }
  function leak(g, H) {
    scene(g, H, HOME, K => {
      const k = step(H, 0.05, 0.6), x = 13.2 + (H.still ? 0.62 : k) * 2.3, in2 = (H.p - 0.52) / 0.1;
      if (H.still || in2 < 1) { g.save(); g.globalAlpha = H.still ? 1 : 1 - clamp(in2, 0, 1); K.enemy('slime', x, 6.6, { wob: 60 + x * 8 }); g.restore(); }
      const hit = !H.still && H.p > 0.58 ? 1 - Math.min(1, (H.p - 0.58) / 0.25) : 0;
      K.castle(Math.sin(H.p * 160) * hit * 2.5);
      if (hit) { g.fillStyle = `rgba(255,50,50,${hit * 0.3})`; g.fillRect(0, 0, 100, 100); }
    });
    if (H.still) H.arrow(48, 80, 70, 74, { width: 4 });
    heart(H, 16, 86, H.still ? 1 : H.p - 0.58);
    H.no(86, 86, (H.p - 0.62) * 4);
  }
  function guard(g, H) {
    scene(g, H, HOME, K => {
      const kill = 0.55, x = 13.2 + step(H, 0, kill) * 1.0, s = shoot(H, 0.1, kill, 2), xx = H.still ? 14 : x, ty = 5.35;
      K.castle(0);
      K.tower('arrow', 0, 14.35, ty, { ang: Math.PI * 0.8, pull: s.u || 0.4 });
      if (H.still || H.p < kill) K.enemy('slime', xx, 6.6, { wob: 60 + xx * 8, hp: H.still ? 0.5 : 1 - s.i * 0.5, flash: s.i && s.u < 0.12 ? 0.08 : 0 });
      else K.dead('slime', xx, 6.6, (H.p - kill) / 0.3);
      const [ex, ey] = K.P(xx, 6.6), [tx, tb] = K.P(14.35, ty); arrowTo(g, tx - 3, tb - 34, ex, ey - 5, s.u);
    });
    heart(H, 16, 86, 0);
    H.ok(86, 86, (H.p - 0.6) * 4);
  }

  // ── 升級 ──
  function tapTower(g, H) {
    scene(g, H, LAWN, K => { if (H.still || H.p > 0.35) K.range(TX, TY, 1.55); K.tower('arrow', 0, TX, TY); });
    H.tap(62, 43, { at: 0.35, size: 0.95 });
  }
  function tapUp(g, H) {
    scene(g, H, LAWN, K => { const f = (H.p - 0.4) / 0.35; K.tower('arrow', H.still || f > 0 ? 1 : 0, TX, TY, { flash: H.still ? 0 : f }); band(g); });
    upBtn(g, 50, 81, !H.still && H.p > 0.33 && H.p < 0.47);
    H.tap(40, 83, { at: 0.35, size: 0.8 });
  }
  function stronger(g, H) {
    scene(g, H, LAWN, K => {
      const kill = 0.4, y = 3.3 + step(H, 0, kill) * 0.9, s = shoot(H, 0.12, kill, 1), yy = H.still ? 4.2 : y;
      const [tx, ty] = K.P(TX, TY);
      for (const [dy, w] of [[0, 0], [-0.75, 1]]) { const q = yy + dy; if (H.still || H.p < kill) K.enemy('slime', RX, q, { id: w, wob: 60 + q * 8 + w * 2 }); else K.dead('slime', RX, q, (H.p - kill) / 0.3); }
      K.tower('arrow', 1, TX, TY, { ang: Math.PI * 0.95, pull: s.u || 0.4 });
      for (const dy of [0, -0.75]) { const [ex, ey] = K.P(RX, yy + dy); arrowTo(g, tx - 4 + dy * 6, ty - 38, ex, ey - 5, s.u); }
    });
    const k = H.k(0.55, 0.75); if (k > 0) H.star(82, 18, 12 * k);
  }

  // ── 技能：隕石、冰封 ──
  const SL = [3.7, 4.45, 5.2];                  // 路上三隻史萊姆的位置
  const crowd = (K, dy, o) => SL.forEach((y, i) => K.enemy('slime', RX, y + dy, Object.assign({ id: i, wob: 60 + (y + dy) * 8 + i }, o)));
  function tapSkill(g, H, k) {
    scene(g, H, LAWN, K => { crowd(K, step(H, 0, 1) * 0.2 - 0.4); band(g); });
    const on = H.still || H.p > 0.35; skillBtn(g, 'meteor', 30, 81, on && k === 'meteor'); skillBtn(g, 'freeze', 68, 81, on && k === 'freeze');
    H.tap(k === 'meteor' ? 31 : 69, 83, { at: 0.35, size: 0.8 });
  }
  function aimMeteor(g, H) {
    scene(g, H, LAWN, K => {
      crowd(K, step(H, 0, 1) * 0.2 - 0.2);
      const [x, y] = K.P(RX, 4.45);
      if (H.still || H.p > 0.35) { g.fillStyle = 'rgba(255,90,40,.22)'; g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill(); g.strokeStyle = '#ff7a4a'; g.lineWidth = 2; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]); }
    });
    H.tap(27, 50, { at: 0.35, size: 0.95 });
  }
  function meteorHit(g, H) {
    scene(g, H, LAWN, K => {
      const at = 0.36, u = H.still ? 0.72 : H.p / at, d = (H.p - at) / 0.35, [x, y] = K.P(RX, 4.45);
      if (H.still || d <= 0) crowd(K, 0); else SL.forEach(q => K.dead('slime', RX, q, d));
      K.meteor(RX, 4.45, u);
      if (!H.still) { boom(g, x, y, 36, (H.p - at) / 0.4); boom(g, x - 8, y + 20, 22, (H.p - at - 0.06) / 0.35); boom(g, x + 9, y - 22, 22, (H.p - at - 0.1) / 0.35); }
    });
  }
  function frozen(g, H) {
    scene(g, H, LAWN, K => {
      const on = H.still || H.p > 0.2, dy = (on ? 0.2 : H.p) * 0.6 - 0.12, s = shoot(H, 0.3, 0.95, 2);
      crowd(K, dy, on ? { frozenT: 1 } : null);
      K.tower('arrow', 0, TX, TY, { ang: Math.PI * 0.95, pull: s.u || 0.4 });
      const [ex, ey] = K.P(RX, SL[1] + dy), [tx, ty] = K.P(TX, TY); arrowTo(g, tx - 4, ty - 34, ex, ey - 5, s.u);
      const f = H.still ? 0 : 1 - Math.min(1, Math.abs(H.p - 0.22) / 0.12); if (f > 0) { g.fillStyle = `rgba(220,245,255,${f * 0.7})`; g.fillRect(0, 0, 100, 100); }
    });
  }

  // ── 會飛的敵人：砲塔打不到｜箭塔打得到 ──
  function cannonMiss(g, H) {
    scene(g, H, LAWN, K => {
      const y = 3.4 + step(H, 0, 1) * 2.6, yy = H.still ? 4.7 : y, u = H.still ? 0 : (H.p - 0.25) / 0.2, [tx, ty] = K.P(TX, TY), [gx, gy] = K.P(RX, 4.75);
      K.tower('cannon', 0, TX, TY, { ang: Math.PI * 0.95, rec: u > 0 && u < 1 ? 1 - u : 0 });
      ball(g, tx - 8, ty - 18, gx, gy, u, 8); boom(g, gx, gy, 14, (H.p - 0.45) / 0.25);
      K.enemy('bat', RX, yy, { wob: 60 + yy * 14 });
    });
    H.no(86, 86, (H.p - 0.55) * 4);
  }
  function arrowHits(g, H) {
    scene(g, H, LAWN, K => {
      const kill = 0.55, y = 3.4 + step(H, 0, kill) * 1.4, yy = H.still ? 4.7 : y, s = shoot(H, 0.12, kill, 2), [tx, ty] = K.P(TX, TY), [ex, ey] = K.P(RX, yy);
      K.tower('arrow', 0, TX, TY, { ang: Math.PI * 1.02, pull: s.u || 0.4 });
      if (H.still || H.p < kill) K.enemy('bat', RX, yy, { wob: 60 + yy * 14, hp: H.still ? 0.5 : 1 - s.i * 0.5, flash: s.i && s.u < 0.12 ? 0.08 : 0 }); else K.dead('bat', RX, yy, (H.p - kill) / 0.3);
      arrowTo(g, tx - 4, ty - 34, ex, ey - 24, s.u);
    });
    H.ok(86, 86, (H.p - 0.6) * 4);
  }

  // ── 兵營：士兵擋路｜點兵營再點道路，士兵換地方 ──
  const SOL = [[-0.2, 0], [0.2, 0.08]];         // 兩名士兵站的位置（相對集結點）
  function hold(g, H) {
    scene(g, H, LAWN, K => {
      const c = H.still ? 1 : clamp(H.p / 0.25, 0, 1), sw = c < 1 ? 0 : Math.abs(Math.sin(H.p * 22));
      K.enemy('slime', RX - 0.18, 3.35 + c * 0.75, { id: 1, held: c >= 1, wob: 60 + c * 7 }); K.enemy('slime', RX + 0.2, 3.0 + c * 0.75, { id: 2, held: c >= 1, wob: 62 + c * 7 });
      SOL.forEach(([dx, dy], i) => K.soldier(RX + dx, 4.75 + dy, 1, 0, i ? 1 - sw : sw));
      K.tower('barracks', 0, TX + 0.1, TY + 0.15);
    });
  }
  function tapBarracks(g, H) {
    scene(g, H, LAWN, K => {
      if (H.still || H.p > 0.35) { K.range(TX, TY, 1.6); K.flag(RX, 3.9); }
      SOL.forEach(([dx, dy], i) => K.soldier(RX + dx, 4.0 + dy, 1, 0, 0));
      K.tower('barracks', 0, TX + 0.1, TY + 0.15);
    });
    H.tap(63, 51, { at: 0.35, size: 0.95 });
  }
  function tapRoad(g, H) {
    scene(g, H, LAWN, K => {
      const on = H.still || H.p > 0.35, w = H.still ? 0.6 : clamp((H.p - 0.4) / 0.4, 0, 1), y = 4.0 + w * 1.55, mv = w > 0 && w < 1;
      K.range(TX, TY, 1.6); K.flag(RX, on ? 5.45 : 3.9);
      SOL.forEach(([dx, dy], i) => K.soldier(RX + dx, y + dy, 1, mv ? [1, 0, 3, 0][Math.floor(H.t * 10 + i) % 4] : 0, 0));
      K.tower('barracks', 0, TX + 0.1, TY + 0.15);
    });
    H.tap(27, 80, { at: 0.35, size: 0.8 });
  }

  // ── 第三章的機關：開的是那一關自己的地圖 ──
  const sceneAt = (g, H, li, x, y, cells, fn) => Render.mini(g, x, y, cells, 100 + (H.still ? 0.6 : H.t), fn, li);
  // 雪崩陷阱（霜牙雪原）：點雪坡 → 雪滑下來砸中路上的敵人
  const SNOW = (g, H, fn) => sceneAt(g, H, 20, 2.75, 3.35, 3.4, fn), SX = 4.5;
  const herd = (K, y) => [0, 1, 2].forEach(i => K.enemy('goblin', SX, y - i * 0.72, { id: i, wob: 60 + y * 8 + i * 2 }));
  function tapSnow(g, H) {
    SNOW(g, H, K => { K.G.traps.forEach(t => { t.cd = 0; }); K.mech(); herd(K, 5.2 + step(H, 0, 1) * 0.5); });
    H.tap(82, 58, { at: 0.35, size: 0.95 });
  }
  function snowFall(g, H) {
    SNOW(g, H, K => {
      const at = 0.3, u = H.still ? 0.6 : H.p / at, hit = H.still ? 0 : (H.p - at) / 0.4, t = K.G.traps[0];
      K.G.traps.forEach(q => { q.cd = q === t ? 14 : 0; }); K.mech();
      if (H.still || hit <= 0) herd(K, 5.7); else [0, 1, 2].forEach(i => K.dead('goblin', SX, 5.7 - i * 0.72, hit));
      const [ax, ay] = K.P(t.cx, t.cy), [bx, by] = K.P(SX, 5.0);
      if (H.still || u < 1) for (let i = 0; i < 9; i++) { const v = clamp(u * 1.3 - (i % 3) * 0.12, 0, 1), x = ax + (bx - ax) * v + (i % 3 - 1) * 9, y = ay - 18 + (by - ay + 18) * v + (Math.floor(i / 3) - 1) * 17 * v, r = 6 + (i % 4) * 1.4; circ(g, x, y, r, '#dcebf6'); circ(g, x - r * 0.25, y - r * 0.3, r * 0.72, '#ffffff'); }
      else if (hit < 1) for (let i = 0; i < 12; i++) { const an = i * 0.52, d = 12 + hit * 26; g.save(); g.globalAlpha = 1 - hit; circ(g, bx + Math.cos(an) * d, by + Math.sin(an) * d, 5 * (1 - hit * 0.5), '#ffffff'); g.restore(); }
    });
  }
  // 碎石（矮人熔爐）：點一下 → 再點一下花金幣清掉 → 就能蓋塔
  const FORGE = (g, H, fn) => sceneAt(g, H, 21, 2.9, 2.2, 3.2, fn), RUB = { x: 4, y: 3 };
  const rubbleGone = (K, gone, fn) => { const c = K.G.grid[RUB.y][RUB.x]; c.rub = !gone; try { fn(); } finally { c.rub = true; } };
  function tapRubble(g, H) {
    FORGE(g, H, K => K.mech({ selRub: H.still || H.p > 0.35 ? RUB : null }));
    H.tap(52, 46, { at: 0.35, size: 0.95 });
  }
  function payRubble(g, H) {
    const at = 0.35, d = H.still ? 0.5 : (H.p - at) / 0.3;
    FORGE(g, H, K => rubbleGone(K, !H.still && d > 0, () => {
      K.mech({ selRub: RUB });
      const [x, y] = K.P(RUB.x + 0.5, RUB.y + 0.5);
      if (!H.still && d > 0 && d < 1) for (let i = 0; i < 9; i++) { const an = i * 0.7; g.save(); g.globalAlpha = 1 - d; circ(g, x + Math.cos(an) * (6 + d * 20), y + Math.sin(an) * (4 + d * 14) - Math.sin(d * 3.14) * 8, 4, i % 2 ? '#8a7e74' : '#5a4e48'); g.restore(); }
      if (H.still || (d > 0 && d < 1)) { g.save(); g.globalAlpha = H.still ? 1 : 1 - d * d; coin(g, 82, 20 + (H.still ? 0 : d * 12), 7); g.restore(); }
    }));
    H.tap(52, 46, { at, size: 0.95 });
  }
  function rubbleTower(g, H) {
    FORGE(g, H, K => rubbleGone(K, true, () => { K.mech(); K.tower('arrow', 0, RUB.x + 0.5, RUB.y + 0.55, { build: H.still ? 1 : clamp((H.p - 0.15) / 0.4, 0, 1) }); }));
    if (!H.still && H.p > 0.55) for (const [x, y] of [[26, 24], [78, 26], [76, 60]]) H.spark(x, y, 6, 1 - (H.p - 0.55) / 0.45);
  }
  // 輸送帶（齒輪要塞）：點拉桿 → 輸送帶反轉，敵人被往回送
  const COG = (g, H, fn) => sceneAt(g, H, 23, 6.1, 5.35, 4.3, fn), BY = 8.5;
  const march = (K, x, back) => [0, 1, 2].forEach(i => K.enemy('goblin', x - i * 0.75, BY, { id: i, face: 1, wob: 60 + x * 8 * (back ? 0.3 : 1) + i * 2 }));
  function tapLever(g, H) {
    COG(g, H, K => { K.G.belt.on = 0; K.G.belt.cd = 0; K.mech(); march(K, 7.5 + step(H, 0, 1) * 0.6); });
    H.tap(81, 30, { at: 0.35, size: 0.95 });
  }
  function beltBack(g, H) {
    COG(g, H, K => { K.G.belt.on = 3; K.G.belt.cd = 20; K.mech(); K.G.belt.on = 0; march(K, 8.1 - step(H, 0.05, 0.95) * 1.7, true); });
    H.arrow(H.still ? 74 : 74, 54, 34, 54, { width: 5, head: 11, color: '#ffcf7a' });
  }

  // ── 剩越多心，星星越多 ──
  const tally = n => (g, H) => {
    H.bg('#2f3966', '#1c2344');
    for (let i = 0; i < 3; i++) { g.save(); if (i >= n) { g.globalAlpha = 0.25; g.filter = 'grayscale(1)'; } H.emoji('❤️', 24 + i * 26, 28, 20); g.restore(); }
    H.arrow(50, 42, 50, 56, { width: 4, head: 8 });
    for (let i = 0; i < 3; i++) { const on = i < n, k = on ? H.k(0.15 + i * 0.15, 0.35 + i * 0.15) : 1; if (k > 0) H.star(24 + i * 26, 76, on ? 12 * (0.6 + 0.4 * k) : 11, on ? '#ffc83d' : '#4a5170'); }
  };

  const STRIPS = {
    lose: [[leak, '|', guard], '圖解：敵人走到城堡會扣一顆心；在路旁蓋塔，塔會把敵人打倒'],
    build: [[pickTile, pickTower, tapAgain], '圖解：點路旁的空草地，點一座塔，再點一次就蓋好'],
    go: [[pressGo, towerShoots, '⭐'], '圖解：按紅色的開始，敵人出來，塔會自己射箭打倒敵人拿金幣'],
    upgrade: [[tapTower, tapUp, stronger], '圖解：點蓋好的塔，按綠色的升級，塔變得更厲害'],
    meteor: [[(g, H) => tapSkill(g, H, 'meteor'), aimMeteor, meteorHit], '圖解：按隕石，再點敵人很多的地方，隕石掉下來把敵人炸飛'],
    freeze: [[(g, H) => tapSkill(g, H, 'freeze'), frozen], '圖解：按雪花，全部的敵人都被冰凍住'],
    air: [[cannonMiss, '|', arrowHits], '圖解：會飛的敵人，砲塔打不到，箭塔打得到'],
    troops: [[hold, '|', tapBarracks, tapRoad], '圖解：兵營的士兵在路上擋住敵人；點兵營再點道路，士兵會走過去'],
    avalanche: [[tapSnow, snowFall, '⭐'], '圖解：敵人走到虛線圈裡時點雪坡，雪崩下來把敵人砸倒'],
    rubble: [[tapRubble, payRubble, rubbleTower], '圖解：點碎石，再點一次花金幣清掉，就可以在那裡蓋塔'],
    belt: [[tapLever, beltBack], '圖解：點拉桿，輸送帶反轉，把敵人往回送'],
    stars: [[tally(3), '|', tally(1)], '圖解：剩下的心越多，拿到的星星越多'],
  };
  return { strip: k => HowStrip.make(STRIPS[k][0], STRIPS[k][1]), STRIPS };
})();

// ───────── 第一關的指路小手 ─────────
// 還沒過第一關的人玩第一關時：一隻會動的手依序指「這塊草地 → 箭塔 → 再點一次箭塔 → 開始！」，按完開始就不再出現。
// 不看字也知道下一步要點哪裡；面板上的文字提示（ui.js 的 tipHtml）照常顯示。手只是指，點別的地方也都可以。
const Guide = (() => {
  let el = null, key = '';
  function make() {
    el = document.createElement('div'); el.id = 'guide'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<i></i><span><canvas width="192" height="192"></canvas></span>';
    const g = el.querySelector('canvas').getContext('2d'); g.scale(3, 3);
    HowStrip.helpers(g, 0, true).hand(16, 10, { size: 1.25 });
    app.appendChild(el);
  }
  // 現在該指哪裡：回傳 [名稱, x, y]（螢幕座標），不用指就回傳 null
  function target(G) {
    const ui = App.ui;
    ui.hint = null;
    if (G._guide === undefined) G._guide = G.li === 0 && !G.endless && !G.chal && !G.heroic && !G.weekly && !G.rush && Prog.cleared() === 0;
    if (!G._guide || G.state !== 'ready' || App.paused || (ui.banner && ui.banner.intro && ui.banner.t < 2.4)) return null;
    const mid = (n, e) => { const r = e.getBoundingClientRect(); return [n, r.left + r.width / 2, r.top + r.height * 0.45]; };
    if (G.towers.length) return mid('go', $('bNext'));
    if (ui.selTile) { const k = ui.pending || 'arrow'; return mid('shop' + (ui.pending || ''), $('shop').querySelector(`[data-k=${k}]`)); }
    const q = G._spot || (G._spot = botBestSpot(G, 'arrow')); if (!q) return null;
    ui.hint = q;
    return ['tile', ...App.Vplay.P(q.x + 0.5, q.y + 0.5)];
  }
  function tick(G) {
    const t = target(G), k = t ? t.map(v => typeof v === 'number' ? Math.round(v) : v).join() : '';
    if (k === key) return;
    key = k;
    if (!t) { if (el) el.className = ''; return; }
    if (!el) make();
    el.className = ''; void el.offsetWidth;    // 換地方時動畫從頭開始
    el.style.left = t[1] + 'px'; el.style.top = t[2] + 'px';
    el.className = 'on' + (t[1] > App.W - 56 ? ' flip' : '');
  }
  return { tick };
})();
