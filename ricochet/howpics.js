// 反彈神射手：圖解的每一格（給還不認字的孩子看怎麼玩；一排會動的小圖，引擎在 how.js）。
// 每一格是一個小場面：在 800×560 的場地上擺幾樣東西，用 core.js 的物理真的算一次子彈路線（所以反彈角度、穿透、爆炸都和遊戲裡一樣），
// 再用 art.js 的畫法只畫其中一小塊正方形（win = [x, y, 邊長]）。
// RicoHow.strip(名字) → 一排圖解（HowStrip 的 <div class="how">）；RicoHow.KEYS = 有哪些圖解。
// 關卡用 levels.js 的 how: '名字' 指定進關提示要配哪一排圖。
(function () {
  'use strict';
  const Core = window.RicoCore, Art = window.RicoArt, C = Core.C;
  const PORTAL = ['#ff8a3d', '#7b6bff', '#2fc6a0'];
  const TOP = [160, 120, 320, 24], BOTTOM = [160, 416, 320, 24];      // 很多場面共用：最上面（最下面）一道牆
  let look = { hat: 'cowboy', gun: 'revolver', shirt: 'blue' };
  try { const l = JSON.parse(localStorage.getItem('ricochet:look')); if (l) look = Object.assign(look, l); } catch (e) {}

  // ── 場面（角度是用 core.js 算過的；改了東西的位置要重算，見 README「圖解」）──
  const SC = {
    straight: { win: [160, 120, 320], player: [210, 390], enemies: [[420, 190]], deg: 43.6, aimFrom: 5 },
    bounce: { win: [160, 120, 320], player: [210, 390], enemies: [[420, 390]], walls: [TOP, [300, 250, 30, 190]], deg: 66.9, aimFrom: 20, bounces: 1 },
    pierce: { win: [160, 120, 320], player: [200, 400], enemies: [[305, 320], [415, 236]], deg: 37.3 },
    mirror: { win: [160, 120, 320], player: [200, 390], enemies: [[400, 180]], mirrors: [[365, 425, 435, 355]], deg: 0 },
    spongeBad: { win: [160, 120, 320], player: [200, 390], enemies: [[330, 175]], mirrors: [[295, 425, 365, 355]], soft: [[430, 140, 40, 300]], deg: 22 },
    spongeOk: { win: [160, 120, 320], player: [200, 390], enemies: [[330, 175]], mirrors: [[295, 425, 365, 355]], soft: [[430, 140, 40, 300]], deg: 0 },
    barrel: { win: [160, 120, 320], player: [200, 400], enemies: [[300, 215], [455, 300], [415, 395]], barrels: [[360, 305]], deg: 31.6 },
    fine: { win: [160, 120, 320], player: [200, 330], enemies: [[440, 280]], walls: [[320, 140, 30, 150], [320, 314, 30, 126]], deg: 11.8, aimFrom: 16.5 },
    glass: { win: [160, 120, 320], player: [200, 390], enemies: [[430, 390]], glass: [[320, 300, 22, 140]], walls: [[320, 140, 22, 160]], deg: 0 },
    portal: { win: [160, 120, 320], player: [200, 390], enemies: [[430, 200]], portals: [[290, 390, 290, 200]], walls: [[340, 290, 30, 150]], deg: 0 },
    bunnyBad: { win: [160, 120, 320], player: [200, 390], enemies: [[440, 390]], hostages: [[320, 390]], walls: [TOP], deg: 0 },
    bunnyOk: { win: [160, 120, 320], player: [200, 390], enemies: [[440, 390]], hostages: [[320, 390]], walls: [TOP], deg: 64 },
    self: { win: [160, 120, 320], player: [230, 300], enemies: [[330, 190]], walls: [[420, 140, 30, 300]], deg: 0, bounces: 1 },
    moverA: { win: [160, 120, 320], player: [200, 390], enemies: [[440, 390]], movers: [{ box: [330, 340, 34, 100], path: [[0, 0], [0, -150]] }], deg: 0, turn: 0, noShot: true },
    moverB: { win: [160, 120, 320], player: [200, 390], enemies: [[440, 390]], movers: [{ box: [330, 340, 34, 100], path: [[0, 0], [0, -150]] }], deg: 0, turn: 1 },
    boomBunnyBad: { win: [160, 120, 320], player: [200, 420], enemies: [[440, 320], [385, 175]], hostages: [[285, 395]], barrels: [[295, 290], [440, 225]], deg: 53.7 },
    boomBunnyOk: { win: [160, 120, 320], player: [200, 420], enemies: [[440, 320], [385, 175]], hostages: [[285, 395]], barrels: [[295, 290], [440, 225]], deg: 39.0 },
    gunnerWarn: { win: [160, 120, 320], player: [200, 400], enemies: [[430, 190, { type: 'gunner', every: 2 }]], deg: 42.4, turn: 1, noShot: true, warn: 0 },
    gunnerShot: { win: [160, 120, 320], player: [200, 400], enemies: [[430, 190, { type: 'gunner', every: 2 }]], deg: 42.4, turn: 1, warn: 0 },
    shieldBad: { win: [160, 120, 320], player: [200, 420], enemies: [[400, 300, { type: 'shield', face: 180 }]], walls: [[460, 140, 20, 300]], deg: 35.2 },
    shieldOk: { win: [160, 120, 320], player: [200, 420], enemies: [[400, 300, { type: 'shield', face: 180 }]], walls: [[460, 140, 20, 300]], deg: 20.5 },
    shieldMirror: { win: [160, 120, 320], player: [200, 400], enemies: [[340, 260, { type: 'shield', face: 268 }], [440, 380]], deg: 35.7 },
    friendly: { win: [160, 120, 320], player: [200, 410], enemies: [[440, 190, { type: 'gunner', every: 2 }], [335, 287]], soft: [[238, 320, 30, 70]], from: 0, turn: 1 },
    bossA: { win: [160, 120, 320], player: [200, 400], enemies: [[400, 270, { type: 'boss', hp: 3, every: 0 }]], deg: 32, hp: [3] },
    bossB: { win: [160, 120, 320], player: [200, 400], enemies: [[400, 270, { type: 'boss', hp: 3, every: 0 }]], deg: 32, hp: [2] },
    bossC: { win: [160, 120, 320], player: [200, 400], enemies: [[400, 270, { type: 'boss', hp: 3, every: 0 }]], deg: 32, hp: [1] },
    spinA: { win: [160, 120, 320], player: [200, 390], enemies: [[330, 175]], spinners: [{ c: [330, 390], len: 100, a: 0, step: 45 }], deg: 0, turn: 0, noShot: true, spin: 0 },
    spinB: { win: [160, 120, 320], player: [200, 390], enemies: [[330, 175]], spinners: [{ c: [330, 390], len: 100, a: 0, step: 45 }], deg: 0, turn: 1 },
    sniperWarn: { win: [160, 120, 320], player: [200, 380], enemies: [[450, 230, { type: 'sniper', every: 2 }]], walls: [TOP, [300, 250, 30, 166], BOTTOM], turn: 1, noShot: true, warn: 0 },
    sniperShot: { win: [160, 120, 320], player: [200, 380], enemies: [[450, 230, { type: 'sniper', every: 2 }]], walls: [TOP, [300, 250, 30, 166], BOTTOM], deg: 54, turn: 1, warn: 0 },
    gateOn: { win: [160, 120, 320], player: [200, 390], enemies: [[440, 390]], gates: [{ box: [326, 250, 18, 190], on: [1, 0] }], deg: 0, turn: 0 },
    gateOff: { win: [160, 120, 320], player: [200, 390], enemies: [[440, 390]], gates: [{ box: [326, 250, 18, 190], on: [1, 0] }], deg: 0, turn: 1 },
    rock: { win: [160, 120, 320], player: [200, 400], enemies: [[300, 230]], rocks: [[360, 330, 40]], deg: 34.3 },
    vinePass: { win: [160, 120, 320], player: [200, 390], enemies: [[440, 390]], vines: [[320, 140, 320, 440]], deg: 0 },
    vineBlock: { win: [160, 120, 320], player: [440, 390], enemies: [[220, 200]], vines: [[320, 140, 320, 440]], deg: 160 },
    shamanHeal: { win: [160, 120, 320], player: [200, 400], enemies: [[420, 300, { type: 'shaman', heal: 2 }], [400, 180]], dead: [1], turn: 1, noShot: true, heal: 0 },
    shamanShot: { win: [160, 120, 320], player: [200, 400], enemies: [[420, 300, { type: 'shaman', heal: 2 }], [400, 180]], dead: [1], deg: 23.2, turn: 1 },
    bubble: { win: [160, 120, 320], player: [200, 390], enemies: [[320, 175]], bubbles: [{ c: [320, 390], a: 90, step: 0 }], deg: 0 },
    bubbleSpinA: { win: [160, 120, 320], player: [200, 390], enemies: [[320, 175]], bubbles: [{ c: [320, 390], a: 0, step: 90 }], deg: 0, turn: 0, noShot: true, spinBubble: 0 },
    bubbleSpinB: { win: [160, 120, 320], player: [200, 390], enemies: [[320, 175]], bubbles: [{ c: [320, 390], a: 0, step: 90 }], deg: 0, turn: 1 },
    crabHid: { win: [160, 120, 320], player: [200, 390], enemies: [[420, 370, { type: 'crab', hide: [1, 0] }]], deg: 2.4, turn: 0 },
    crabOut: { win: [160, 120, 320], player: [200, 390], enemies: [[420, 370, { type: 'crab', hide: [1, 0] }]], deg: 2.4, turn: 1 },
    lavaBad: { win: [160, 120, 320], player: [200, 400], enemies: [[440, 400]], lava: [[290, 250, 60, 190]], walls: [TOP], deg: 0 },
    lavaOk: { win: [160, 120, 320], player: [200, 400], enemies: [[440, 400]], lava: [[290, 250, 60, 190]], walls: [TOP], deg: 64.9 },
    ventWait: { win: [160, 120, 320], player: [200, 410], enemies: [[300, 215], [430, 330]], vents: [{ c: [340, 280], erupt: [0, 1] }], noShot: true, vent: 'wait' },
    ventBoom: { win: [160, 120, 320], player: [200, 410], enemies: [[300, 215], [430, 330]], vents: [{ c: [340, 280], erupt: [0, 1] }], noShot: true, vent: 'boom' },
    ventEdge: { win: [160, 120, 320], player: [200, 400], enemies: [[300, 230]], vents: [{ c: [360, 330], erupt: [0, 0, 0, 1] }], deg: 30.0 },
    walkA: { win: [160, 120, 320], player: [200, 390], enemies: [[420, 390, { type: 'walker', path: [[420, 230]] }]], deg: 0, turn: 0, noShot: true, walk: 0 },
    walkB: { win: [160, 120, 320], player: [200, 390], enemies: [[420, 390, { type: 'walker', path: [[420, 230]] }]], deg: 36.0, turn: 1 },
  };

  // 預先算好：世界、子彈路線、每個事件在路線上的哪裡（cut = 畫到哪裡為止）
  function prep(sc) {
    if (sc._p) return sc._p;
    const def = Object.assign({ enemies: [] }, sc);
    const world = Core.build(def), state = Core.newState(world);
    state.turn = sc.turn || 0;
    (sc.dead || []).forEach(i => state.dead.add(i));
    (sc.hp || []).forEach((h, i) => { state.bossHp[i] = h; });
    const st0 = Core.cloneState(state);
    const looks = world.enemies.map(e => Art.enemyLook(e.i, 5 + e.i, e.type, 'camp'));
    const P = { world, state: st0, looks, ev: [], path: [], cut: 0, from: null, deg: sc.deg };
    if (!sc.noShot) {
      let deg = sc.deg, from = null, owner = null;
      if (sc.from != null) { const ns = Core.cloneState(state); from = Core.enemyPos(world, world.enemies[sc.from], ns.turn); owner = sc.from; deg = Core.enemyAim(world, ns, sc.from); P.from = from; }
      const b = Core.makeBullet(world, deg, from, owner), s = Core.cloneState(state);
      const raw = [];
      Core.advance(world, b, C.MAX_DIST, s, (t, d) => raw.push({ t, d }));
      P.path = b.path; P.deg = deg;
      // 路線轉成「走了多遠 → 在哪裡」的線段（傳送門那裡斷開）
      const legs = []; let acc = 0;
      for (let i = 1; i < b.path.length; i++) { const a = b.path[i - 1], q = b.path[i]; if (!a || !q) continue; const l = Math.hypot(q[0] - a[0], q[1] - a[1]); legs.push({ a, q, d0: acc, l }); acc += l; }
      P.legs = legs; P.total = acc;
      // 每個事件發生在路線上的哪裡：從上一個事件往後找最靠近事件位置的點（碰到敵人、炸藥桶、人質、主角時，提早一個身體的距離）
      const R = { hit: C.ENEMY_R, hurt: C.ENEMY_R, barrel: C.BARREL_R, hostage: C.HOSTAGE_R, ouch: C.PLAYER_HIT_R };
      let prev = 0, blast = -1;
      for (const e of raw) {
        // 炸藥桶爆炸時一起發生的事（炸倒的敵人、人質、主角、玻璃、連環爆）：和爆炸同一個時間
        if (e.t === 'barrel' && blast >= 0 || blast >= 0 && ((e.t === 'hit' && e.d.how !== 'bullet') || e.t === 'hurt' || e.t === 'hostage' || e.t === 'glass' || (e.t === 'ouch' && e.d.by === 'boom'))) { P.ev.push({ t: e.t, d: e.d, at: blast }); continue; }
        if (e.t !== 'barrel') blast = -1;
        const x = e.t === 'ouch' ? world.player.x : e.d.x, y = e.t === 'ouch' ? world.player.y : e.d.y;
        let best = prev, bd = Infinity;
        if (x != null) for (const L of legs) {
          if (L.d0 + L.l < prev - 1) continue;
          const ux = (L.q[0] - L.a[0]) / (L.l || 1), uy = (L.q[1] - L.a[1]) / (L.l || 1);
          const u = Math.max(Math.max(0, prev - 1 - L.d0), Math.min(L.l, (x - L.a[0]) * ux + (y - L.a[1]) * uy));
          const dd = Math.hypot(L.a[0] + ux * u - x, L.a[1] + uy * u - y);
          if (dd < bd - 0.5) { bd = dd; best = L.d0 + u; }
        }
        const at = Math.max(prev, best - (R[e.t] ? R[e.t] * 0.7 : 0));
        P.ev.push({ t: e.t, d: e.d, at }); prev = at;
        if (e.t === 'barrel') blast = at;
      }
      // 畫到哪裡：子彈停下來（打倒最後一隻、被吸住、打到人質或自己）之後一點點；離開小窗戶就停
      const [wx, wy, ws] = sc.win, out = p => p[0] < wx - 25 || p[0] > wx + ws + 25 || p[1] < wy - 25 || p[1] > wy + ws + 25;
      let exit = acc;
      for (let d = 0; d < acc; d += 4) if (out(posAt(P, d))) { exit = d; break; }
      const stop = P.ev.find(e => e.t === 'stop' || e.t === 'ouch' || e.t === 'hostage');
      P.cut = Math.min(exit, stop ? stop.at + 20 : acc, acc);
      P.ev = P.ev.filter(e => e.at <= P.cut + 1);
    }
    sc._p = P; return P;
  }
  function posAt(P, D) {
    for (const L of P.legs) if (D <= L.d0 + L.l) { const f = L.l ? Math.max(0, D - L.d0) / L.l : 0; return [L.a[0] + (L.q[0] - L.a[0]) * f, L.a[1] + (L.q[1] - L.a[1]) * f]; }
    const L = P.legs[P.legs.length - 1]; return L ? L.q : [0, 0];
  }
  // 路線上 D0～D1 這一段的點（畫軌跡用）
  function pathPts(P, D0, D1) {
    const out = []; let run = [];
    for (const L of P.legs) {
      const a = Math.max(D0, L.d0), b = Math.min(D1, L.d0 + L.l); if (b <= a) continue;
      const pa = posAt(P, a + 0.01), pb = posAt(P, b - 0.01);
      if (run.length && Math.hypot(run[run.length - 1][0] - pa[0], run[run.length - 1][1] - pa[1]) > 3) { out.push(run); run = []; }
      if (!run.length) run.push(pa); run.push(pb);
    }
    if (run.length) out.push(run); return out;
  }
  const A0 = 0.16, A1 = 0.62;
  // 「下一回合會變成這樣」的小圖（滑動牆、轉轉鏡、旋轉泡泡、走路怪）：動畫在 35%～75% 之間變過去；靜止圖畫「還沒變」加虛線和箭頭
  const turnK = H => H.still ? 0 : H.k(0.35, 0.75);
  const BIG = 1.2;      // 小圖裡的角色、炸藥桶、小雪兔畫大一點（只放大圖，碰撞照遊戲的大小算）
  const big = (g, x, y, fn) => { g.save(); g.translate(x, y); g.scale(BIG, BIG); g.translate(-x, -y); fn(); g.restore(); };      // 子彈在這一輪的 16%～62% 之間飛
  const patches = new Map();

  // 一格：畫場面。o = { hand: 'drag'|'fire'|'fine', badge: 'no'|'ok', extra(g, H, info) }
  function panel(name, o) {
    o = o || {};
    return (g, H) => {
      const sc = SC[name], P = prep(sc), [wx, wy, ws] = sc.win, k = 100 / ws, w = P.world;
      const px = Math.round(g.canvas.width) || 200, key = name + '|' + px;
      if (!patches.has(key)) patches.set(key, Art.patch(sc, w, 'camp', sc.win, px, 7));
      const t = H.still ? 2.6 : H.t + 3;     // 動畫時間（角色呼吸、傳送門轉）
      const shoots = !sc.noShot && o.hand !== 'drag' && o.hand !== 'fine';      // 示範瞄準的那一格不開槍
      const fire = shoots && (H.still || H.p >= A0);
      const D = !shoots ? 0 : H.still ? P.cut : P.cut * Math.max(0, Math.min(1, (H.p - A0) / (A1 - A0)));
      const pOf = at => A0 + (at / (P.cut || 1)) * (A1 - A0);
      const since = at => H.still ? 0.32 : (H.p - pOf(at)) * 2.4;      // 事件發生後過了幾秒（靜止圖畫「剛打中」的樣子）
      const done = e => fire && e.at <= D + 0.01;
      const evs = t2 => P.ev.filter(e => e.t === t2 && done(e));
      g.save(); g.scale(k, k); g.translate(-wx, -wy);
      g.drawImage(patches.get(key), wx, wy, ws, ws);
      Art.use(g, false);
      const turn = P.state.turn;
      w.portals.forEach((p, i) => { Art.portal(p.a[0], p.a[1], PORTAL[i % 3], t, 0); Art.portal(p.b[0], p.b[1], PORTAL[i % 3], t, 1); });
      for (const m of w.movers) {
        if (sc.noShot) {      // 會滑的牆：先畫下一回合的位置（虛線框），再滑過去
          const a = Core.moverBox(m, turn), b = Core.moverBox(m, turn + 1), q = turnK(H);
          if (q < 1) Art.moverGhost(b);
          Art.mover([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2], a[3]], 'camp', m.kind, false);
          if (q < 0.95) arrow(g, a[0] + a[2] / 2 + 34, a[1] + a[3] / 2, b[0] + b[2] / 2 + 34, b[1] + b[3] / 2, '#ff8a1c', 1 - q);
        } else Art.mover(Core.moverBox(m, turn), 'camp', m.kind, false);
      }
      w.bubbles.forEach(m => {
        if (sc.spinBubble != null) { const q = turnK(H), d0 = Core.bubbleDir(m, turn), d1 = Core.bubbleDir(m, turn + 1); Art.bubble(m.c[0], m.c[1], d0 + (d1 - d0) * q, q < 1 ? d1 : null, t); }
        else Art.bubble(m.c[0], m.c[1], Core.bubbleDir(m, turn), null, t);
      });
      w.rocks.forEach(r => Art.rock(r.x, r.y, r.r, r.i + 3));
      w.polys.forEach((p, i) => { if (p.lava) { const xs = p.pts.map(q => q[0]), ys = p.pts.map(q => q[1]); Art.lava([Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)], t, i); } });
      w.vents.forEach(v => {
        if (sc.vent === 'wait') Art.vent(v.x, v.y, H.still || H.p > 0.45 ? 1 : 2, t, C.ERUPT_R);
        else if (sc.vent === 'boom') Art.vent(v.x, v.y, 2, t, C.ERUPT_R);
        else Art.vent(v.x, v.y, Core.turnsUntilErupt(w, P.state, v.i), t, C.ERUPT_R);
      });
      w.gates.forEach(gt => Art.gate(gt.box, Core.gateOn(gt, turn), Core.gateOn(gt, turn + 1), t));
      for (const m of w.spinners) {
        if (sc.spin != null) {
          const q = turnK(H), a = (m.a + m.step * (turn + q)) * Math.PI / 180, dx = Math.cos(a) * m.len / 2, dy = -Math.sin(a) * m.len / 2;
          if (q < 1) Art.spinnerGhost(Core.spinnerSeg(m, turn + 1));
          Art.spinner([m.c[0] - dx, m.c[1] - dy, m.c[0] + dx, m.c[1] + dy], m.c, m.step, t);
        } else Art.spinner(Core.spinnerSeg(m, turn), m.c, m.step, t);
      }
      const broke = new Set(evs('glass').map(e => e.d.i));
      for (const gl of w.glass) if (!broke.has(gl.i)) Art.glass(gl.box, t);
      const boomed = evs('barrel');
      for (const r of w.barrels) if (!boomed.some(e => e.d.i === r.i)) big(g, r.x, r.y, () => Art.barrel(r.x, r.y, t + r.i));
      const hostHit = evs('hostage');
      w.hostages.forEach(h => { const e = hostHit.find(q => q.d.i === h.i); big(g, h.x, h.y, () => Art.hostage(h.x, h.y, { t, hurt: e ? since(e.at) : -1, happy: !e && fire && D >= P.cut && P.ev.some(q => q.t === 'hit'), scared: fire && D < P.cut, quiet: true })); });
      // 敵人
      const lp = w.player, hits = evs('hit'), hurts = evs('hurt');
      for (const pass of [0, 1]) for (const e of w.enemies) {
        const hit = hits.find(q => q.d.i === e.i), pre = P.state.dead.has(e.i);
        let dead = pre ? 2.2 : hit ? Math.min(0.32, since(hit.at)) : -1;      // 打中的停在「被打得暈頭轉向」那一下，不會飛出小圖
        if (sc.vent === 'boom' && !H.still ? H.p > 0.3 : sc.vent === 'boom') dead = H.still ? 0.32 : (H.p - 0.3) * 2.4;
        if (sc.heal != null && pre) dead = !H.still && H.p > 0.55 ? -1 : 2.2;      // 巫醫把倒下的同伴救起來（靜止圖畫「還沒救」和綠色虛線）
        if ((dead >= 0) !== (pass === 0)) continue;
        let [x, y] = Core.enemyPos(w, e, turn);
        if (sc.walk != null) { const b = Core.enemyPos(w, e, turn + 1), q = turnK(H); if (q < 1) { Art.walkGhost(b, [x, y]); if (q < 0.95) arrow(g, x + 40, y - 10, b[0] + 40, b[1] + 10, '#ff8a1c', 1 - q); } x += (b[0] - x) * q; y += (b[1] - y) * q; }
        const L = Math.hypot(lp.x - x, lp.y - y) || 1, hu = hurts.filter(q => q.d.i === e.i), lastHurt = hu[hu.length - 1];
        let kx = hit ? hit.d.vx : 0, ky = hit ? hit.d.vy : 0;
        if (sc.vent === 'boom') { const v = w.vents[0], l2 = Math.hypot(x - v.x, y - v.y) || 1; kx = (x - v.x) / l2; ky = (y - v.y) / l2; }
        big(g, x, y, () => Art.enemy(x, y, P.looks[e.i], {
          t: t + e.i, dead, kx, ky, lookX: (lp.x - x) / L, lookY: (lp.y - y) / L, scared: fire && D < P.cut, type: e.type,
          shield: e.face != null && dead < 0 ? Core.shieldPts(w, e, turn) : null, hp: P.state.bossHp[e.i] - hu.length, maxHp: e.hp,
          hurt: lastHurt ? (H.still ? 0.5 : since(lastHurt.at)) : -1, cd: e.every && dead < 0 ? Core.turnsUntilFire(w, P.state, e.i) : 0,
          heal: e.heal && dead < 0 ? Core.turnsUntilHeal(w, P.state, e.i) : 0, hidden: Core.crabHidden(e, turn), moving: sc.walk != null && turnK(H) > 0 && turnK(H) < 1,
        }));
      }
      // 射手、神射手的警告線（紅色虛線）；巫醫要救誰（綠色虛線）
      if (sc.warn != null && !(fire && hits.length)) {
        const ns = Core.cloneState(P.state); ns.turn++;
        const e = w.enemies[sc.warn], from = Core.enemyPos(w, e, ns.turn);
        dashed(g, Core.aimPath(w, Core.enemyAim(w, ns, e.i), e.smart ? 3 : 1, 60, ns, from, e.i).segs, '#ff3b3b', t, fire ? 0.35 : 0.85);
      }
      if (sc.heal != null && (H.still || H.p <= 0.55)) { const a = Core.enemyPos(w, w.enemies[0], turn), b = Core.enemyPos(w, w.enemies[1], turn); dashed(g, [[a, b]], '#3fcf8e', t, 0.85); }
      // 瞄準線（還沒開槍時）
      const shown = sc.aimFrom != null && o.hand === 'drag' ? sc.aimFrom + (P.deg - sc.aimFrom) * H.k(0.12, 0.55) : sc.aimFrom != null && o.hand === 'fine' ? sc.aimFrom + (P.deg - sc.aimFrom) * (H.still ? 1 : H.p < 0.3 ? 0 : H.p < 0.55 ? 0.5 : 1) : P.deg;
      const aiming = sc.from == null && (sc.aim || (!sc.noShot && !fire));
      if (aiming && shown != null) dashed(g, Core.aimPath(w, shown, sc.bounces || 0, sc.bounces ? 90 : 400, P.state).segs, '#ef4b3f', t, 0.75);
      // 主角
      const ouch = evs('ouch')[0], won = fire && D >= P.cut && w.enemies.every(e => P.state.dead.has(e.i) || hits.some(q => q.d.i === e.i));
      const heroAim = sc.from != null ? 20 : aiming ? shown : P.deg != null ? P.deg : 20;
      big(g, lp.x, lp.y, () => Art.hero(lp.x, lp.y, heroAim, Object.assign({ t, recoil: fire && sc.from == null ? Math.max(0, 1 - since(0) * 5) * (H.still ? 0 : 1) : 0, mood: ouch ? 'ouch' : won && sc.from == null ? 'win' : 'idle', blink: false }, look)));
      // 子彈與軌跡
      if (fire && P.legs) {
        const red = sc.from != null;
        if (H.still) dashed(g, pathPts(P, 0, P.cut), red ? '#ff3b3b' : '#ffab3d', 0, 0.9, [2, 9], 5);
        else {
          const fade = D >= P.cut ? Math.max(0, 1 - (H.p - A1) * 4) : 1;
          for (const run of pathPts(P, Math.max(0, D - 170), D)) trail(g, run, red, fade);
          if (D < P.cut) bullet(g, ...posAt(P, D), red);
        }
        for (const e of evs('bounce')) ring(g, e.d.x, e.d.y, since(e.at), '#fff3b0');
        for (const e of boomed) boom(g, e.d.x, e.d.y, since(e.at));
        for (const e of evs('glass')) shards(g, e.d.x, e.d.y, since(e.at));
        for (const e of evs('stop')) if (e.d.soft || e.d.lava) puff(g, e.d.x, e.d.y, since(e.at), e.d.lava);
        if (ouch) heart(H, g, lp.x, lp.y - 52, since(ouch.at));
        if (H.still && !red) arrowHead(g, P, P.cut);
      }
      if (sc.vent === 'boom') { const v = w.vents[0], q = H.still ? 0.3 : (H.p - 0.12) * 2.4; if (q > 0 && q < 0.9) boom(g, v.x, v.y, q, C.ERUPT_R); }
      g.restore();
      if (o.extra) o.extra(g, H);
      if (o.hand === 'drag') {      // 手指在場地上拖：瞄準線跟著轉
        const R = 120, pts = [];
        for (let i = 0; i <= 8; i++) { const a = (sc.aimFrom + (P.deg - sc.aimFrom) * i / 8) * Math.PI / 180; pts.push([(lp.x + Math.cos(a) * R - wx) * k, (lp.y - Math.sin(a) * R - wy) * k]); }
        H.drag(pts, { a: 0.12, b: 0.55, size: 0.85 });
      }
      if (o.hand === 'fire') { fireBtn(g, 62, 87, !H.still && H.p > A0 - 0.03 && H.p < A0 + 0.1); H.tap(62, 87, { at: A0, size: 0.8 }); }
      if (o.hand === 'fine') {
        const on = !H.still && ((H.p > 0.27 && H.p < 0.33) || (H.p > 0.52 && H.p < 0.58));
        turnBtn(g, 84, 86, on);
        if (H.still) H.tap(84, 86, { size: 0.8 }); else { H.tap(84, 86, { at: 0.3, size: 0.8 }); if (H.p > 0.42) H.tap(84, 86, { at: 0.55, size: 0.8 }); }
      }
      if (o.badge === 'no') H.no(14, 14, (H.p - 0.62) * 4);
      if (o.badge === 'ok') H.ok(14, 14, (H.p - 0.62) * 4);
    };
  }
  // ── 小畫法 ──
  function dashed(g, segs, col, t, alpha, dash, wd) {
    dash = dash || [8, 7];
    g.save(); g.lineCap = 'round'; g.setLineDash(dash); g.lineDashOffset = -(t * 40) % (dash[0] + dash[1]); g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = wd || 4;
    for (const P of segs) { if (P.length < 2) continue; g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); g.stroke(); }
    g.restore();
  }
  function arrowHead(g, P, D) {
    const a = posAt(P, Math.max(0, D - 14)), b = posAt(P, D), an = Math.atan2(b[1] - a[1], b[0] - a[0]);
    g.save(); g.fillStyle = '#ff8a1c'; g.translate(b[0], b[1]); g.rotate(an); g.beginPath(); g.moveTo(10, 0); g.lineTo(-10, -11); g.lineTo(-10, 11); g.closePath(); g.fill(); g.restore();
  }
  function arrow(g, x0, y0, x1, y1, col, alpha) {
    const an = Math.atan2(y1 - y0, x1 - x0);
    g.save(); g.globalAlpha = alpha; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - Math.cos(an) * 10, y1 - Math.sin(an) * 10); g.stroke();
    g.translate(x1, y1); g.rotate(an); g.beginPath(); g.moveTo(4, 0); g.lineTo(-14, -12); g.lineTo(-14, 12); g.closePath(); g.fill(); g.restore();
  }
  function trail(g, P, red, fade) {
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = 0.35 * fade; g.strokeStyle = red ? '#ffb0b0' : '#fff3b0'; g.lineWidth = 16;
    g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke();
    g.globalAlpha = 0.9 * fade; g.strokeStyle = red ? '#e8473c' : '#ffab3d'; g.lineWidth = 6; g.stroke(); g.restore();
  }
  function bullet(g, x, y, red) {
    const gr = g.createRadialGradient(x, y, 1, x, y, 18);
    gr.addColorStop(0, red ? 'rgba(255,150,150,.9)' : 'rgba(255,240,170,.9)'); gr.addColorStop(1, 'rgba(255,170,60,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill();
    g.fillStyle = red ? '#ff6b5e' : '#fff6cf'; g.beginPath(); g.arc(x, y, C.BULLET_R + 3, 0, 7); g.fill();
    g.lineWidth = 2.5; g.strokeStyle = red ? '#8f1f17' : '#d0841a'; g.stroke();
  }
  function ring(g, x, y, s, col) { if (s < 0 || s > 0.35) return; const k = 1 - s / 0.35; g.save(); g.globalAlpha = k; g.strokeStyle = col; g.lineWidth = 4 * k + 1; g.beginPath(); g.arc(x, y, 10 + (1 - k) * 26, 0, 7); g.stroke(); g.restore(); }
  function boom(g, x, y, s, R) {
    if (s < 0 || s > 0.7) return; const k = 1 - s / 0.7, q = 1 - k, BR = R || C.BLAST_R;
    g.save(); g.globalAlpha = k; const gr = g.createRadialGradient(x, y, 4, x, y, BR * (0.5 + q * 0.6));
    gr.addColorStop(0, '#fff6c0'); gr.addColorStop(0.4, '#ffb347'); gr.addColorStop(0.8, 'rgba(239,75,63,.7)'); gr.addColorStop(1, 'rgba(239,75,63,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, BR * (0.5 + q * 0.6), 0, 7); g.fill();
    g.globalAlpha = k * 0.9; g.strokeStyle = '#fff'; g.lineWidth = 5 * k + 1; g.beginPath(); g.arc(x, y, BR * (0.3 + q * 0.8), 0, 7); g.stroke(); g.restore();
  }
  function shards(g, x, y, s) {
    if (s < 0 || s > 0.6) return; const k = 1 - s / 0.6;
    g.save(); g.globalAlpha = k; g.fillStyle = 'rgba(210,240,255,.95)'; g.strokeStyle = 'rgba(90,170,220,.9)'; g.lineWidth = 1.5;
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, r = 8 + s * 90 * (0.6 + (i % 3) * 0.25); g.save(); g.translate(x + Math.cos(a) * r, y + Math.sin(a) * r + s * s * 60); g.rotate(a * 3 + s * 8); g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 4); g.lineTo(-4, 3); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    g.restore();
  }
  function puff(g, x, y, s, lava) {
    if (s < 0 || s > 1) return; const k = 1 - s;
    g.save(); for (let i = 0; i < 4; i++) { g.globalAlpha = k * 0.55; g.fillStyle = lava ? '#6b6478' : '#b393ff'; g.beginPath(); g.arc(x + (i - 1.5) * 8, y - s * 40 - i * 6, 7 + s * 14, 0, 7); g.fill(); } g.restore();
  }
  function heart(H, g, x, y, s) {
    if (s < 0) return; g.save(); g.setTransform(g.getTransform()); H.emoji(s < 0.25 ? '❤️' : '💔', x, y - Math.min(1, s) * 14, 34); g.restore();
  }
  // 「發射」鈕（畫面右下角的紅色按鈕，圖上不寫字：畫一顆子彈飛出去）
  function fireBtn(g, x, y, on) {
    g.save(); g.translate(x, y + (on ? 1.5 : 0));
    g.fillStyle = '#a92b22'; rr(g, -17, -9 + (on ? 0 : 2), 34, 18, 7); g.fill();
    g.fillStyle = '#ef4b3f'; rr(g, -17, -10, 34, 18, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(5, -1, 3.6, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); for (const dy of [-3, 0, 3]) { g.moveTo(-9, -1 + dy); g.lineTo(-3, -1 + dy * 0.6); } g.stroke();
    g.restore();
  }
  // ↻ 微調鈕
  function turnBtn(g, x, y, on) {
    g.save(); g.translate(x, y + (on ? 1.5 : 0));
    g.fillStyle = 'rgba(43,35,64,.25)'; rr(g, -11, -9 + (on ? 0 : 2), 22, 20, 6); g.fill();
    g.fillStyle = on ? '#ffe9b0' : '#fff'; rr(g, -11, -10, 22, 20, 6); g.fill();
    g.strokeStyle = '#2b2340'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 5.5, -2.6, 1.6); g.stroke();
    g.fillStyle = '#2b2340'; g.beginPath(); const a = 1.6, ex = Math.cos(a) * 5.5, ey = Math.sin(a) * 5.5; g.moveTo(ex - 4, ey - 1); g.lineTo(ex + 2, ey + 3.5); g.lineTo(ex + 2.5, ey - 3.5); g.closePath(); g.fill();
    g.restore();
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }

  // ── 每一種圖解：哪幾格、給螢幕閱讀器的說明 ──
  const S = {
    shot: [[panel('bounce', { hand: 'drag' }), panel('bounce', { hand: 'fire' }), '⭐'], '圖解：在場地上拖曳瞄準，按紅色的發射鈕，子彈撞牆反彈打倒敵人'],
    straight: [[panel('straight', { hand: 'drag' }), panel('straight', { hand: 'fire' }), '⭐'], '圖解：在場地上拖曳瞄準，按紅色的發射鈕，子彈飛過去打倒敵人'],
    bounce: [[panel('bounce'), '⭐'], '圖解：子彈撞到牆會反彈，繞過擋住的牆打到敵人'],
    pierce: [[panel('pierce'), '⭐'], '圖解：子彈穿過敵人繼續飛，一發打倒兩隻'],
    mirror: [[panel('mirror'), '⭐'], '圖解：子彈撞到斜斜的鏡子會轉彎'],
    sponge: [[panel('spongeBad', { badge: 'no' }), '|', panel('spongeOk', { badge: 'ok' })], '圖解：紫色海綿會吸住子彈，用鏡子轉彎才打得到'],
    barrel: [[panel('barrel'), '⭐'], '圖解：打中炸藥桶會爆炸，旁邊的敵人都倒下'],
    fine: [[panel('fine', { hand: 'fine' }), panel('fine'), '⭐'], '圖解：按旋轉鈕一點一點微調角度，子彈就能穿過窄縫'],
    glass: [[panel('glass'), '⭐'], '圖解：冰晶玻璃一打就碎，子彈直接穿過去'],
    portal: [[panel('portal'), '⭐'], '圖解：子彈進了傳送門，會從另一個同顏色的門飛出來'],
    bunny: [[panel('bunnyBad', { badge: 'no' }), '|', panel('bunnyOk', { badge: 'ok' }), '⭐'], '圖解：子彈不能打到小雪兔，要彈牆繞過牠'],
    mover: [[panel('moverA'), panel('moverB'), '⭐'], '圖解：藍色冰塊每打一發就滑到虛線框的位置，等它滑開再打'],
    boomBunny: [[panel('boomBunnyBad', { badge: 'no' }), '|', panel('boomBunnyOk', { badge: 'ok' })], '圖解：炸藥桶也會炸到小雪兔，要選離小兔子遠的桶子'],
    gunner: [[panel('gunnerWarn'), panel('gunnerShot'), '⭐'], '圖解：射手頭上變成驚嘆號、出現紅色虛線時就會開槍，先打倒牠'],
    shield: [[panel('shieldBad', { badge: 'no' }), '|', panel('shieldOk', { badge: 'ok' })], '圖解：從前面打盾牌兵會被彈回來，彈牆繞到後面打'],
    shieldMirror: [[panel('shieldMirror'), '⭐'], '圖解：盾牌像鏡子，可以把子彈彈去打別的敵人'],
    friendly: [[panel('friendly'), '⭐'], '圖解：射手的子彈也會打到自己的同伴'],
    boss: [[panel('bossA'), panel('bossB'), panel('bossC'), '⭐'], '圖解：大王頭上有三顆愛心，要打三下才會倒'],
    spinner: [[panel('spinA'), panel('spinB'), '⭐'], '圖解：轉轉鏡每打一發就轉到虛線的角度，看準了再打'],
    sniper: [[panel('sniperWarn'), panel('sniperShot'), '⭐'], '圖解：神射手會找牆反彈打你，紅色虛線是牠的路線，先打倒牠'],
    gate: [[panel('gateOn', { badge: 'no' }), panel('gateOff', { badge: 'ok' }), '⭐'], '圖解：粉紅色能量門開著會吸住子彈，等它關掉再打'],
    rock: [[panel('rock'), '⭐'], '圖解：子彈撞到圓圓的隕石會往旁邊彈開'],
    vine: [[panel('vinePass', { badge: 'ok' }), '|', panel('vineBlock')], '圖解：順著白色箭頭的方向可以穿過藤蔓，反過來會被彈回去'],
    shaman: [[panel('shamanHeal'), panel('shamanShot'), '⭐'], '圖解：巫醫會把倒下的同伴救起來，先打倒巫醫'],
    bubble: [[panel('bubble'), '⭐'], '圖解：子彈碰到泡泡，會往黃色箭頭的方向飛出去'],
    bubbleSpin: [[panel('bubbleSpinA'), panel('bubbleSpinB'), '⭐'], '圖解：這顆泡泡每打一發就轉一次，淡淡的箭頭是下一次的方向'],
    crab: [[panel('crabHid', { badge: 'no' }), panel('crabOut', { badge: 'ok' }), '⭐'], '圖解：寄居蟹躲在殼裡時子彈會彈開，等牠出來再打'],
    lava: [[panel('lavaBad', { badge: 'no' }), '|', panel('lavaOk', { badge: 'ok' })], '圖解：岩漿會把子彈融掉，從缺口彈過去'],
    vent: [[panel('ventWait'), panel('ventBoom'), '⭐'], '圖解：火山口的數字變成 1 就快噴發了，噴發會把旁邊的哥布林燙倒'],
    ventEdge: [[panel('ventEdge'), '⭐'], '圖解：火山口的石頭邊很硬，子彈會被彈開'],
    walker: [[panel('walkA'), panel('walkB'), '⭐'], '圖解：走路怪每回合走到虛線圈的位置，瞄準牠下一步的地方'],
  };
  SC.selfAim = Object.assign({}, SC.self, { noShot: true, aim: true });
  S.self = [[panel('selfAim'), panel('self', { badge: 'no' })], '圖解：子彈直直撞牆會彈回來打到自己，少一顆愛心'];

  window.RicoHow = {
    KEYS: Object.keys(S),
    strip(name) { const s = S[name]; if (!s || !window.HowStrip) return null; return HowStrip.make(s[0], s[1]); },
    _SC: SC, _prep: prep,
  };
})();
