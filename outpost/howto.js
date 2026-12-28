// Crystal Outpost 的圖解：給還不認字的孩子看怎麼用手指玩（引擎在 how.js）。
// HowTo.strip('train') → 一排會動的小圖，用在「How to play」和第 1 個任務的對話框（只有觸控裝置會看到）。
// HowTo.guide() → 遊戲裡的大手：看現在該做什麼（點主堡、點訓練鈕、點工人、點空地蓋房子、叫士兵走路），指著真的東西示範；
//   三個陣營的第 1 個任務和第一次玩 Blue Outpost 的自由對戰時出現，每一種動作做過就不再指（存檔 crystalOutpost.guide）。
// 圖案都是遊戲自己的 icon()。這個檔在主程式之後載入，直接用主程式的 G、ME、cam、icon… 等。
const HowTo = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const IMG = {};
  const pic = (g, k, x, y, s) => { const src = icon(k), m = IMG[src] || (IMG[src] = Object.assign(new Image(), { src })); if (m.complete && m.naturalWidth) g.drawImage(m, x - s / 2, y - s / 2, s, s); };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  function grass(g) { g.fillStyle = '#84bf6a'; g.fillRect(0, 0, 100, 100); g.fillStyle = 'rgba(60,110,50,.25)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc((i * 37) % 100, (i * 61) % 100, 2 + i % 3, 0, TAU); g.fill(); } }
  const sel = (g, x, y, r, a = 1) => { g.save(); g.globalAlpha = a; g.strokeStyle = '#3cff7a'; g.lineWidth = 3.5; g.beginPath(); g.ellipse(x, y, r, r * 0.55, 0, 0, TAU); g.stroke(); g.restore(); };
  // 和指令面板一樣的方形按鈕
  function button(g, k, x, y, s, press) {
    g.fillStyle = 'rgba(30,40,60,.35)'; rr(g, x - s / 2, y - s / 2 + 3, s, s, 9); g.fill();
    g.fillStyle = press ? '#fff0b8' : '#fff'; g.strokeStyle = press ? '#f2a900' : '#d8ccb2'; g.lineWidth = press ? 4 : 2.5; rr(g, x - s / 2, y - s / 2 + (press ? 2 : 0), s, s, 9); g.fill(); g.stroke();
    pic(g, k, x, y + (press ? 2 : 0), s * 0.86);
  }
  const on = H => H.still || H.p > 0.35, hit = H => !H.still && H.p > 0.33 && H.p < 0.48;
  const tapThing = (k, s) => (g, H) => { grass(g); if (on(H)) sel(g, 48, 48 + s * 0.24, s * 0.52); pic(g, k, 48, 46, s); H.tap(54, 56, { at: 0.35, size: 0.95 }); };
  const tapBtn = k => (g, H) => { g.fillStyle = '#efe6d2'; g.fillRect(0, 0, 100, 100); button(g, k, 46, 44, 62, on(H) && (H.still || hit(H))); H.tap(56, 58, { at: 0.35, size: 0.95 }); };
  // 訓練：進度條跑完，新的單位走出來
  const comes = (b, u) => (g, H) => {
    grass(g); const k = H.still ? 1 : clamp(H.p / 0.45, 0, 1), o = H.still ? 1 : clamp((H.p - 0.45) / 0.3, 0, 1);
    pic(g, b, 36, 36, 62); g.fillStyle = 'rgba(30,40,60,.6)'; rr(g, 12, 68, 48, 8, 4); g.fill(); g.fillStyle = '#3cd06a'; rr(g, 13, 69, Math.max(6, 46 * k), 6, 3); g.fill();
    if (o > 0) { pic(g, u, 48 + 26 * o, 52 + 22 * o, 40); if (!H.still && o < 1) for (const [x, y] of [[60, 40], [86, 52], [52, 88]]) H.spark(x, y, 6, 1 - o); }
  };
  // 工人走去水晶、挖起來
  const mine = (w, c) => (g, H) => {
    grass(g); const k = H.still ? 1 : H.k(0.38, 0.7); for (const [x, y, s] of [[70, 26, 42], [84, 48, 34]]) pic(g, c, x, y, s);
    const x = 22 + 30 * k, y = 74 - 32 * k; sel(g, x, y + 10, 17); pic(g, w, x, y, 38);
    if (H.p > 0.7 || H.still) for (const i of [0, 1, 2]) H.spark(58 + i * 6, 34 - i * 5, 6, H.still ? 1 : Math.abs(Math.sin(H.t * 9 + i)));
    H.tap(76, 34, { at: 0.35, size: 0.85 });
  };
  // 地上的一塊：Bloom 是深綠色的活土、Shards 是發光的電力圈，在裡面才蓋得起來
  const patch = (fill, edge) => (g, x = 48, y = 50, r = 46) => { g.fillStyle = fill; g.strokeStyle = edge; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, TAU); g.fill(); g.stroke(); };
  const SOIL = patch('rgba(38,92,48,.62)', 'rgba(130,220,110,.7)'), POWER = patch('rgba(120,200,255,.32)', 'rgba(210,240,255,.95)');
  // 綠色的影子＝可以蓋；點一下，房子長出來
  const place = (k, ground) => (g, H) => {
    grass(g); if (ground) ground(g); const b = H.still ? 1 : clamp((H.p - 0.38) / 0.4, 0, 1), s = 60;
    if (b <= 0) { g.fillStyle = 'rgba(60,255,122,.4)'; g.strokeStyle = '#3cff7a'; g.lineWidth = 3; rr(g, 20, 24, 56, 48, 6); g.fill(); g.stroke(); g.globalAlpha = 0.55; pic(g, k, 48, 46, s); g.globalAlpha = 1; }
    else { g.save(); g.beginPath(); g.rect(0, 80 - 72 * b, 100, 100); g.clip(); pic(g, k, 48, 46, s); g.restore(); }
    H.tap(56, 58, { at: 0.35, size: 0.9 });
  };
  // 集合點設在遠方的方尖碑旁邊：新的士兵直接在那裡出現
  const rally = (b, u) => (g, H) => {
    grass(g); POWER(g, 60, 46, 37); pic(g, b, 68, 30, 46); const o = H.still ? 1 : clamp((H.p - 0.55) / 0.25, 0, 1);
    if (on(H)) { g.strokeStyle = '#3b3f4f'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 66); g.lineTo(40, 46); g.stroke(); g.fillStyle = '#2f7bff'; g.beginPath(); g.moveTo(41, 46); g.lineTo(55, 51); g.lineTo(41, 57); g.closePath(); g.fill(); }
    if (o > 0) { g.save(); g.globalAlpha = o; pic(g, u, 40, 62, 40); g.restore(); if (!H.still && o < 1) for (const [x, y] of [[26, 48], [56, 44], [40, 82]]) H.spark(x, y, 7, 1 - o); }
    if (H.still || H.p < 0.6) H.tap(40, 66, { at: 0.35, size: 0.9 });
  };
  const go = u => (g, H) => {
    grass(g); const k = H.still ? 0 : H.k(0.4, 0.85); for (const [x, y] of [[18, 66], [36, 80]]) { sel(g, x + 40 * k, y - 38 * k + 10, 14); pic(g, u, x + 40 * k, y - 38 * k, 34); }
    if (H.still) H.arrow(38, 60, 62, 40, { width: 5, head: 11 });
    if (on(H)) sel(g, 74, 34, 9, H.still ? 1 : 1 - k); H.tap(74, 34, { at: 0.35, size: 0.9 });
  };
  // 按住不放，再拖出一個框：框裡的士兵全部選起來
  const boxSel = u => (g, H) => {
    grass(g); const k = H.still ? 1 : H.k(0.3, 0.68), x1 = 12 + 70 * k, y1 = 16 + 56 * k;
    for (const [x, y] of [[32, 34], [60, 32], [46, 54]]) { if (x < x1 && y < y1) sel(g, x, y + 10, 14); pic(g, u, x, y, 34); }
    if (!H.still && H.p > 0.06 && H.p < 0.3) { g.strokeStyle = '#ff4a5a'; g.lineWidth = 4; g.beginPath(); g.arc(12, 16, 10, -Math.PI / 2, -Math.PI / 2 + TAU * clamp((H.p - 0.06) / 0.2, 0, 1)); g.stroke(); }
    if (k > 0) { g.fillStyle = 'rgba(60,255,122,.2)'; g.strokeStyle = '#3cff7a'; g.lineWidth = 2.5; g.fillRect(12, 16, x1 - 12, y1 - 16); g.strokeRect(12, 16, x1 - 12, y1 - 16); }
    H.hand(x1, y1, { press: H.still || (H.p > 0.06 && H.p < 0.75) ? 1 : 0, size: 0.85, alpha: H.still ? 1 : clamp(Math.min(H.p / 0.06, (1 - H.p) / 0.08), 0, 1) });
  };
  const fight = (u, foe) => (g, H) => {
    grass(g); const hp = H.still ? 0.4 : 1 - clamp((H.p - 0.45) / 0.4, 0, 1); pic(g, u, 24, 70, 38); sel(g, 24, 80, 15);
    if (hp > 0) { g.save(); g.globalAlpha = 0.45; g.fillStyle = '#ff3b50'; g.beginPath(); g.ellipse(72, 40, 20, 11, 0, 0, TAU); g.fill(); g.restore(); pic(g, foe, 72, 30, 40); g.fillStyle = '#3a2430'; g.fillRect(54, 6, 36, 5); g.fillStyle = '#ff4a5a'; g.fillRect(54, 6, 36 * hp, 5); }
    else for (const [x, y] of [[66, 24], [82, 34], [70, 44]]) H.spark(x, y, 9, clamp((1 - H.p) * 8, 0, 1));
    if (H.still || (H.p > 0.45 && hp > 0)) { const f = H.still ? 0.5 : (H.t * 4) % 1; g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(32 + 32 * f, 62 - 26 * f, 3.4, 0, TAU); g.fill(); }
    if (H.still || H.p < 0.55) H.tap(76, 36, { at: 0.3, size: 0.85 });
  };
  const pan = (g, H) => { const k = H.still ? 0.5 : H.k(0.15, 0.65); g.save(); g.translate(-34 * k, 0); g.fillStyle = '#84bf6a'; g.fillRect(-10, 0, 160, 100); pic(g, 'hq', 34, 40, 54); pic(g, 'crystal', 100, 34, 40); pic(g, 'crystal', 116, 56, 36); g.restore(); H.drag([[78, 76], [30, 76]], { size: 0.9 }); };

  const STRIPS = {
    train: ['Tap the Command Center, then the Worker button', () => [tapThing('hq', 74), tapBtn('worker'), comes('hq', 'worker')]],
    mine: ['Tap a worker, then a crystal', () => [tapThing('worker', 58), mine('worker', 'crystal')]],
    depot: ['Tap a worker, the build button, a building, then a free spot', () => [tapThing('worker', 58), tapBtn('build'), tapBtn('depot'), place('depot')]],
    barracks: ['Tap a worker, the build button, the Barracks, then a free spot', () => [tapThing('worker', 58), tapBtn('build'), tapBtn('barracks'), place('barracks')]],
    troop: ['Tap the Barracks, then the Trooper button', () => [tapThing('barracks', 74), tapBtn('trooper'), comes('barracks', 'trooper')]],
    move: ['Tap a soldier, then the ground', () => [tapThing('trooper', 58), go('trooper')]],
    box: ['Press and hold, then drag a box round your soldiers', () => [boxSel('trooper'), go('trooper')]],
    fight: ['Tap an enemy to attack it', () => [fight('trooper', 'beetle')]],
    pan: ['Drag to look around the map', () => [pan]],
    // The Bloom 第 1 個任務
    sprout: ['Tap the Heart Tree, then the Sprout button', () => [tapThing('heart', 74), tapBtn('sprout'), comes('heart', 'sprout')]],
    pod: ['Tap a Sprout, the grow button, the Seed Pod, then a spot on the dark green ground', () => [tapThing('sprout', 58), tapBtn('build'), tapBtn('pod'), place('pod', SOIL)]],
    nest: ['Tap a Sprout, the grow button, the Nest, then a spot on the dark green ground', () => [tapThing('sprout', 58), tapBtn('build'), tapBtn('nest'), place('nest', SOIL)]],
    spit: ['Tap the Heart Tree, then the Spitter button', () => [tapThing('heart', 74), tapBtn('spitter'), comes('heart', 'spitter')]],
    // The Shards 第 1 個任務
    obelisk: ['Tap a Spark, the warp button, the Obelisk, then a free spot', () => [tapThing('spark', 58), tapBtn('build'), tapBtn('obelisk'), place('obelisk')]],
    gate: ['Tap a Spark, the warp button, the Warp Gate, then a spot inside a glowing circle', () => [tapThing('spark', 58), tapBtn('build'), tapBtn('gate'), place('gate', POWER)]],
    lancer: ['Tap the Warp Gate, then the Lancer button', () => [tapThing('gate', 74), tapBtn('lancer'), comes('gate', 'lancer')]],
    far: ['Tap a Spark, the warp button, the Obelisk, then the marked spot far away', () => [tapThing('spark', 58), tapBtn('build'), tapBtn('obelisk'), place('obelisk')]],
    rally: ['Tap the Warp Gate, the flag button, then the ground next to the far Obelisk', () => [tapThing('gate', 74), tapBtn('rally'), rally('obelisk', 'lancer')]],
  };
  function strip(id) { const [label, cells] = STRIPS[id], el = HowStrip.make(cells(), label); if (cells().length > 3) el.classList.add('four'); return el; }
  function rows(box) { for (const id of ['train', 'mine', 'barracks', 'box', 'fight', 'pan']) { const r = document.createElement('div'); r.className = 'howrow'; r.appendChild(strip(id)); const p = document.createElement('p'); p.textContent = STRIPS[id][0]; r.appendChild(p); box.appendChild(r); } }

  // ── 遊戲裡的大手 ──
  const KEY = 'crystalOutpost.guide';
  let done = {}; try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { }
  const mark = k => { if (done[k]) return; done[k] = 1; try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { } };
  const BUILD = { blue: 'Build', bloom: 'Grow', shard: 'Warp' };   // 工人的「蓋房子」按鈕在三個陣營的名字
  const firstOf = c => MISSIONS.find(m => m.camp === c);           // Bloom、Shards 的第 1 個任務
  const taught = d => d === MISSIONS[0] || d === firstOf('bloom') || d === firstOf('shard');
  let now = null, since = 0, key = '', spot = null, moved = {};
  const scr = (x, y) => [(x - cam.x) * cam.z, (y - cam.y) * cam.z];
  const mineEnts = f => G.ents.filter(e => e.alive && !e.hidden && e.team === ME && f(e));
  // 指令面板上那顆按鈕（名字相同、按得下去的才指；一次孵兩隻的叫「Spitter ×2」）
  function cardBtn(name) { const i = curCard.findIndex(b => b && (b.name === name || b.name.startsWith(name + ' ×')) && !b.off && !b.poor), el = i >= 0 && document.querySelector(`#cmd [data-i="${i}"]`); return el ? { el } : null; }
  // 指著地圖上的東西；跑到畫面外或被面板蓋住時改成示範拖地圖
  // 手指比滑鼠粗：緊貼著面板的東西，瀏覽器會把點擊算到面板上，所以上下左右 14px 也要是空的才指
  const clear = (x, y) => document.elementFromPoint(x, y) === cv;
  const seen = (x, y, m = 26) => { const [sx, sy] = scr(x, y); return sx > m && sx < W - m && sy > m && sy < H - m && clear(sx, sy) && clear(sx, sy + 14) && clear(sx, sy - 14) && clear(sx + 14, sy) && clear(sx - 14, sy); };
  function at(id, x, y, r) {
    const [sx, sy] = scr(x, y);
    if (!seen(x, y)) { const cx = W / 2, cy = H / 2 - 20, d = Math.hypot(sx - cx, sy - cy) || 1; return { id: 'pan', dir: [(sx - cx) / d, (sy - cy) / d] }; }
    return { id, x: sx, y: sy, r: Math.max(26, r * cam.z) };
  }
  // 主堡旁邊可以蓋的空地（離水晶那一側遠一點，不擋採礦）
  function freeSpot(k) {
    const hq = mineEnts(e => e.d.hq)[0], d = DEF[k]; if (!hq) return null;
    const mid = q => [(q.tx + d.w / 2) * T, (q.ty + d.h / 2) * T];
    if (spot && spot.k === k && canPlace(k, spot.tx, spot.ty, ME) && seen(...mid(spot), 40)) return spot;
    let best = null, bd = 1e9; const c = bestCrystal(hq.x, hq.y, 12 * T) || hq, ax = Math.atan2(hq.y - c.y, hq.x - c.x), gx = hq.x / T + Math.cos(ax) * 5, gy = hq.y / T + Math.sin(ax) * 5;
    for (let ty = Math.floor(hq.y / T) - 9; ty < hq.y / T + 9; ty++) for (let tx = Math.floor(hq.x / T) - 9; tx < hq.x / T + 9; tx++) {
      let ok = true; for (let y = ty - 1; y <= ty + d.h && ok; y++) for (let x = tx - 1; x <= tx + d.w; x++) if (!canPlace('depot', x, y, ME) && BLK[y * MW + x]) { ok = false; break; }
      if (!ok || !canPlace(k, tx, ty, ME)) continue;
      const q = Math.hypot(tx + d.w / 2 - gx, ty + d.h / 2 - gy) + (seen(...mid({ tx, ty }), 40) ? 0 : 1000); if (q < bd) { bd = q; best = { k, tx, ty }; }
    }
    if (best && bd >= 1000) centerOn(...mid(best));   // 蓋房子時單指拖不動地圖：直接把鏡頭移過去
    return spot = best;
  }
  // 標記附近能蓋的那一格；離畫面太遠就把鏡頭移過去（蓋房子時單指拖不動地圖）
  function farSpot(k, f) {
    for (let r = 0; r < 4; r++) for (let ty = f.ty - r; ty <= f.ty + r; ty++) for (let tx = f.tx - r; tx <= f.tx + r; tx++) if (canPlace(k, tx, ty, ME)) { const x = (tx + 1) * T, y = (ty + 1) * T; if (!seen(x, y, 40)) centerOn(x, y); return { k, tx, ty }; }
    return null;
  }
  const button$ = (id, name) => { const b = cardBtn(name); return b ? { id, el: b.el } : null; };
  function trainAt(id, kind, unit) {
    const b = mineEnts(e => e.kind === kind && e.built >= 1)[0]; if (!b || (b.d.seeds ? b.seeds < 1 || b.queue.length > 3 : b.queue.length)) return null;   // Heart Tree 有種子就能一次孵好幾顆
    if (G.res[ME].c < DEF[unit].cost[0] || G.sup[ME].used + DEF[unit].sup > G.sup[ME].cap) return null;   // 錢或補給還不夠：先不指，免得按了沒反應
    if (ownBlds().some(q => q.kind === kind)) return button$(id, DEF[unit].name);
    return at(id, b.x, b.y, 58);
  }
  // far：Shards 要蓋在遠方標記的那一格（{ tx, ty }），附近還沒有才算沒蓋
  function buildIt(k, far) {
    const near = q => !far || Math.hypot(q.tx - far.tx, q.ty - far.ty) < 5;
    if (mineEnts(e => e.kind === k && near(e)).length || mineEnts(e => e.order && e.order.t === 'build' && e.order.k === k).length) return null;
    if (G.res[ME].c < DEF[k].cost[0]) return null;
    if (G.mode && G.mode.t === 'place' && G.mode.k === k) { const s = far ? farSpot(k, far) : freeSpot(k); return s && at('place', (s.tx + DEF[k].w / 2) * T, (s.ty + DEF[k].h / 2) * T, 40); }
    const us = ownUnits(); if (us.length && us.every(u => u.d.worker)) return G.sub === 'build' ? button$('pick', DEF[k].name) : button$('build', BUILD[facOf(ME)]);
    const hq = mineEnts(e => e.d.hq)[0], w = mineEnts(e => e.d.worker && !e.captive).sort((a, b) => hq ? Math.hypot(a.x - hq.x, a.y - hq.y) - Math.hypot(b.x - hq.x, b.y - hq.y) : 0);
    const keep = w.find(q => q.id === moved.w && seen(q.x, q.y)) || w.find(q => seen(q.x, q.y)) || w[0]; if (!keep) return null; moved.w = keep.id; return at('worker', keep.x, keep.y, 18);
  }
  // 現在最該做的一件事（沒有就回傳 null）
  function want() {
    const M = G.mission, S = G.stats, first = M && M.def === MISSIONS[0];
    if (M ? !taught(M.def) : (done.all || facOf(ME) !== 'blue' || G.replay || G.opt.online || G.time > 480)) return null;
    // 閒著的工人 → 水晶
    const us = ownUnits(), idle = mineEnts(e => e.d.worker && !e.captive && e.order.t === 'idle' && !(e.buildQ && e.buildQ.length));
    if (idle.length && !(G.mode) && G.sub !== 'build') {
      const s = us.length && us.every(u => u.d.worker) && us.some(u => u.order.t === 'idle');
      const w = idle.find(q => seen(q.x, q.y)) || idle[0], c = bestCrystal(w.x, w.y, 14 * T); if (c) return s ? at('crystal', c.x, c.y, 20) : at('worker', w.x, w.y, 18);
    }
    if (M && M.def === firstOf('bloom')) return !M.isDone('sp') ? trainAt('train', 'heart', 'sprout') : !M.isDone('pod') ? buildIt('pod') : !M.isDone('nest') ? buildIt('nest') : trainAt('train', 'heart', 'spitter');
    if (M && M.def === firstOf('shard')) return shard(M);
    if (first ? (S.made.worker || 0) < 2 : !done.wk) { const t = trainAt('train', 'hq', 'worker'); if (t || first) return t; }
    if (first ? M.has('dep') && !M.isDone('dep') : done.wk && !done.dep) return buildIt('depot');
    if (first ? M.has('rax') && !M.isDone('rax') : done.dep && !done.rax) return buildIt('barracks');
    if (first ? M.has('tr') : done.rax) {
      const t = trainAt('train', 'barracks', 'trooper'); if (t && (first || !done.tr)) return t;
      const tr = mineEnts(e => e.kind === 'trooper'); if (tr.length && !done.move) {
        if (us.some(u => u.kind === 'trooper')) { const u = us[0], a = Math.atan2(MH * T / 2 - u.y, MW * T / 2 - u.x); if (!moved.g) moved.g = [u.x + Math.cos(a) * 130, u.y + Math.sin(a) * 130]; return at('ground', moved.g[0], moved.g[1], 20); }
        return at('trooper', tr[0].x, tr[0].y, 18);
      }
    }
    return null;
  }
  // Shards：蓋方尖碑 → 傳送門 → 士兵 → 去遠方再蓋一座 → 把傳送門的集合點設在那裡 → 士兵直接在那裡出現
  function shard(M) {
    if (!M.isDone('ob')) return buildIt('obelisk');
    if (!M.isDone('gate')) return buildIt('gate');
    if (!M.isDone('lan')) return trainAt('train', 'gate', 'lancer');
    const f = G.mdata.fwd, far = { tx: tOf(f.x) - 1, ty: tOf(f.y) - 1 };
    if (!M.isDone('fwd')) return buildIt('obelisk', far);
    const g = mineEnts(e => e.kind === 'gate' && e.built >= 1)[0], o = mineEnts(e => e.kind === 'obelisk' && Math.hypot(e.x - f.x, e.y - f.y) < 4 * T)[0]; if (!g || !o) return null;
    if (g.rally && powerAt(ME, g.rally.x, g.rally.y) && Math.hypot(g.rally.x - o.x, g.rally.y - o.y) < 7 * T) return trainAt('train', 'gate', 'lancer');
    if (!ownBlds().some(q => q.kind === 'gate')) return at('gate', g.x, g.y, 58);
    // 用手指玩時要先按旗子（集合點）再點地上；遠方看不到就直接把鏡頭移過去
    if (!(G.mode && G.mode.t === 'rally')) return button$('flag', 'Set rally point');
    const w = nearestWalkable(tOf(o.x), tOf(o.y) + 2, 4) || { x: tOf(o.x), y: tOf(o.y) + 2 }, x = (w.x + 0.5) * T, y = (w.y + 0.5) * T;
    if (!seen(x, y, 40)) centerOn(x, y);
    return at('ground', x, y, 24);
  }
  // 做到了就記下來
  function learn() {
    const S = G.stats; if (G.replay) return;
    if ((S.made.worker || 0) >= 1) mark('wk'); if ((S.builtK.depot || 0) >= 1) mark('dep'); if ((S.builtK.barracks || 0) >= 1) mark('rax'); if ((S.made.trooper || 0) >= 1) mark('tr');
    if (mineEnts(e => e.kind === 'trooper' && e.order.t === 'move').length && moved.g) mark('move');
    if (done.wk && done.dep && done.rax && done.tr && done.move) mark('all');
  }
  const tapCell = (g, H) => { const q = (H.p * 2) % 1, d = H.still || (q > 0.3 && q < 0.62); H.hand(40 + (d ? 0 : 7), 30 + (d ? 0 : 9), { press: d ? 1 : 0, size: 0.95 }); };
  function guide() {
    now = null; spot = null; moved = {}; key = '';
    Lesson.stop();
    if (!Lesson.finger || !G || G.demo || G.replay || G.opt.online) return;
    if (G.mission ? !taught(G.mission.def) : done.all || facOf(ME) !== 'blue') return;
    // 每 0.08 秒問一次現在該指哪裡；換了一件事時先等 0.7 秒，會玩的孩子就不會一直看到手
    const find = () => {
      if (!G || G.demo) { Lesson.stop(); return null; }
      learn(); const t = drag ? now : want(), k = t ? t.id + (t.el ? t.el.dataset.i : '') : '';
      if (k !== key) { key = k; since = performance.now(); }
      return now = t && performance.now() - since > 700 ? t : null;
    };
    Lesson.start({ when: () => !!G && !G.demo && !G.over && !paused, steps: [{
      id: 'guide', label: 'What to tap next', max: Infinity,
      marks: () => { const t = find(); return !t || t.id === 'pan' ? [] : [t.el || { x: t.x, y: t.y, r: t.r }]; },
      hands: [{ size: 130, cell: tapCell, at: () => { if (!now || now.id === 'pan') return null; if (now.el) { const r = now.el.getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; } return [now.x, now.y]; } },
        { size: 210, at: () => now && now.id === 'pan' ? [W / 2 - 21, H / 2 + 20] : null, cell: (g, H) => { const [dx, dy] = now && now.dir || [1, 0]; H.drag([[50 + dx * 24, 40 + dy * 24], [50 - dx * 24, 40 - dy * 24]], { size: 0.62 }); } }],
    }], noSkip: true });
  }
  return { strip, rows, guide, get now() { return now; }, get done() { return done; } };
})();
