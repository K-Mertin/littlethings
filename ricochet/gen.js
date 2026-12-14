// 反彈神射手：每日挑戰關卡產生器
// 用日期當種子亂數擺牆、敵人和機關，再用解題器確認打得完、算出 par；打不完或太簡單就換下一個種子再試。
// 同一天大家拿到的關卡一樣（全部是固定種子），不需要後端。
(function (root) {
  'use strict';
  const Core = root.RicoCore;
  const W = 800, H = 560;
  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const THEMES = ['camp', 'ice', 'factory', 'castle', 'pirate', 'space', 'jungle', 'sea'];
  // 從 VOLCANO_FROM 這一天開始，每日挑戰也會抽到火山（岩漿池＋火山口）。
  // 更早的日子照舊用上面那 8 個主題，同一天的關卡和排行榜才不會因為改版而變掉。
  const VOLCANO_FROM = '2026-12-16';
  const THEMES_V2 = THEMES.concat(['volcano']);
  const NAMES = {
    camp: ['靶場特訓', '木牆迷陣', '訓練營突襲'], ice: ['冰窟探險', '冰牆迴廊', '雪地伏擊'], factory: ['齒輪工坊', '輸送帶', '機關密室'],
    castle: ['地牢走廊', '城堡塔頂', '王座前廳'], pirate: ['甲板混戰', '貨艙伏擊', '船長室'], space: ['小行星帶', '太空艙', '能量核心'], jungle: ['藤蔓小徑', '古老神殿', '巫醫營地'], sea: ['珊瑚小徑', '沉船角落', '泡泡海溝'],
    volcano: ['岩漿小徑', '火山口邊', '熔岩洞穴'],
  };
  // 日期字串 → 種子
  function seedOf(dateStr) { let h = 2166136261; for (const ch of dateStr) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

  function candidate(seed, themes) {
    const R = rng(seed), pick = a => a[Math.floor(R() * a.length)], rint = (a, b) => a + Math.floor(R() * (b - a + 1));
    const theme = pick(themes || THEMES);
    const def = { name: pick(NAMES[theme]), theme, shots: 4, par: 1, enemies: [], walls: [] };
    // 主角在左邊或下面
    const left = R() < 0.6;
    def.player = left ? [rint(80, 140), rint(90, 470)] : [rint(160, 640), rint(460, 500)];
    const P = def.player;
    const far = (x, y, d) => Math.hypot(x - P[0], y - P[1]) > d;
    // 牆
    const nw = rint(2, 4);
    for (let k = 0; k < nw; k++) {
      const vert = R() < 0.55, L = rint(120, 260);
      const b = vert ? [rint(220, 620), rint(0, H - L), 30, L] : [rint(160, W - L - 60), rint(100, 440), L, 30];
      if (b[0] < P[0] + 50 && P[0] - 50 < b[0] + b[2] && b[1] < P[1] + 50 && P[1] - 50 < b[1] + b[3]) continue;
      def.walls.push(b);
    }
    // 依主題加機關
    if (theme === 'camp' || theme === 'castle') { if (R() < 0.7) def.mirrors = [mirrorAt(R, rint)]; }
    if (theme === 'ice') { const vert = R() < 0.5; def.glass = [vert ? [rint(300, 560), rint(60, 300), 30, rint(120, 200)] : [rint(250, 500), rint(150, 380), rint(120, 200), 26]]; }
    if (theme === 'pirate') def.spinners = [{ c: [rint(300, 600), rint(120, 440)], len: 110, a: pick([0, 45, 90, 135]), step: pick([45, -45, 90]) }];
    if (theme === 'space') { def.rocks = []; for (let k = 0; k < rint(2, 3); k++) def.rocks.push([rint(230, 620), rint(80, 480), rint(28, 42)]); }
    if (theme === 'factory' && R() < 0.6) def.movers = [{ box: [rint(300, 520), rint(150, 380), 30, rint(100, 160)], path: [[0, 0], [0, pick([-120, 120])]] }];
    if (theme === 'jungle') { const x = rint(300, 520), y1 = rint(40, 200), L = rint(200, 320); def.vines = [R() < 0.5 ? [x, y1, x, Math.min(540, y1 + L)] : [x, Math.min(540, y1 + L), x, y1]]; }
    if (theme === 'sea') { def.bubbles = [{ c: [rint(200, 600), rint(100, 460)], a: pick([0, 45, 90, 135, 180, 225, 270, 315]), step: pick([0, 0, 90]) }]; }
    if (theme === 'volcano') {
      // 一片岩漿擋在中間（子彈飛進去就融化），加一個會噴發的火山口
      const vert = R() < 0.5;
      def.lava = [vert ? [rint(280, 460), rint(0, 300), rint(50, 80), rint(160, 260)] : [rint(220, 460), rint(140, 380), rint(160, 240), rint(40, 60)]];
      const lb = def.lava[0];
      if (lb[0] < P[0] + 60 && P[0] - 60 < lb[0] + lb[2] && lb[1] < P[1] + 60 && P[1] - 60 < lb[1] + lb[3]) return null;
      def.vents = [{ c: [rint(470, 700), rint(110, 450)], erupt: pick([[0, 1], [0, 0, 1], [0, 1, 1]]) }];
      if (!far(def.vents[0].c[0], def.vents[0].c[1], 260)) return null;     // 噴發不要燙到主角
    }
    if (R() < 0.35) def.barrels = [[rint(420, 700), rint(80, 480)]];
    // 敵人：在遠的那一邊
    const ne = rint(2, 4);
    const w0 = Core.build(Object.assign({}, def, { enemies: [[0, 0]] }));
    let tries = 0;
    while (def.enemies.length < ne && tries++ < 60) {
      const x = left ? rint(430, 740) : rint(70, 730), y = left ? rint(60, 500) : rint(60, 300);
      if (!far(x, y, 230)) continue;
      if (Core.insideSolid(w0, x, y) || nearSolid(w0, x, y, 30)) continue;
      if (def.enemies.some(e => Math.hypot(e[0] - x, e[1] - y) < 80)) continue;
      if ((def.barrels || []).some(b => Math.hypot(b[0] - x, b[1] - y) < 50)) continue;
      if ((def.vents || []).some(v => Math.hypot(v.c[0] - x, v.c[1] - y) < 60)) continue;
      def.enemies.push([x, y]);
    }
    if (def.enemies.length < 2) return null;
    // 有時候其中一隻會開槍
    const gr = R();
    if (theme === 'jungle' && gr < 0.4) def.enemies[0].push({ type: 'shaman', heal: 2 });
    else if (theme === 'sea' && gr < 0.45) def.enemies[0].push({ type: 'crab', hide: pick([[0, 1], [1, 0]]) });
    else if (gr < 0.25) def.enemies[0].push({ type: 'gunner', every: 2 });
    else if (gr < 0.38) def.enemies[0].push({ type: theme === 'pirate' ? 'sniper' : 'shield', every: theme === 'pirate' ? 3 : 0, face: theme === 'pirate' ? null : Math.round(Math.atan2(-(P[1] - def.enemies[0][1]), P[0] - def.enemies[0][0]) * 180 / Math.PI) });
    if (def.enemies[0][2] && def.enemies[0][2].face == null) delete def.enemies[0][2].face;
    const w = Core.build(def);
    if (Core.insideSolid(w, P[0], P[1]) || nearSolid(w, P[0], P[1], 30)) return null;
    for (const b of def.barrels || []) if (Core.insideSolid(w, b[0], b[1])) return null;
    return def;
  }
  function mirrorAt(R, rint) {
    const cx = rint(250, 600), cy = rint(100, 460), a = [45, 135][Math.floor(R() * 2)] * Math.PI / 180, L = rint(50, 70);
    return [cx - Math.cos(a) * L, cy + Math.sin(a) * L, cx + Math.cos(a) * L, cy - Math.sin(a) * L].map(Math.round);
  }
  function nearSolid(w, x, y, d) {
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; if (Core.insideSolid(w, x + Math.cos(a) * d, y + Math.sin(a) * d)) return true; }
    return x < d || y < d || x > W - d || y > H - d;
  }

  // 產生某一天的關卡：最多試 maxTry 個種子
  function daily(dateStr, opt) {
    opt = opt || {};
    const base = seedOf('ricochet-' + dateStr), themes = dateStr >= VOLCANO_FROM ? THEMES_V2 : THEMES;
    for (let k = 0; k < (opt.maxTry || 40); k++) {
      const def = candidate(base + k * 7919, themes);
      if (!def) continue;
      const w = Core.build(def);
      const r = Core.solve(w, Core.newState(w), 4, { step: 0.2, minWin: 0.6, maxStates: 150 });
      if (r.min === Infinity || r.min > 3) continue;
      if (r.min === 1 && (r.oneShot > 2.5 || k < 3 && rng(base + k)() < 0.5)) continue;   // 太簡單（也故意讓一半的日子要兩發以上）
      def.par = r.min; def.shots = Math.min(5, r.min + 2);
      def.daily = dateStr; def.tries = k + 1; def.plan = r.plan.map(p => p.at);
      return def;
    }
    return null;
  }
  const api = { daily, candidate, seedOf, VOLCANO_FROM };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RicoGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
