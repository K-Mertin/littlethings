// 千軍突圍 — 場景與關卡產生器
'use strict';

const THEMES = [
  { id: 'meadow', name: '綠野',
    sky: ['#7cc8ff', '#c9ecff', '#f4fbff'], far: '#7fb08a', far2: '#5f9a70',
    side: ['#6cbf4f', '#62b247'], road: ['#5a6472', '#535c69'], kerb: ['#f4f4f4', '#e8453c'], line: '#f6f1d0',
    decor: ['tree', 'tree', 'bush', 'flower', 'rock', 'windmill'], fog: 'rgba(225,245,255,', bgm: 0 },
  { id: 'desert', name: '沙漠',
    sky: ['#ffb26b', '#ffd9a1', '#fff1d6'], far: '#d99a5b', far2: '#c4824a',
    side: ['#e8c07a', '#e0b56c'], road: ['#7a6656', '#715e4f'], kerb: ['#fff3dd', '#d9532b'], line: '#fff0c4',
    decor: ['cactus', 'cactus', 'rock', 'skull', 'palm', 'mesa'], fog: 'rgba(255,230,190,', bgm: 1 },
  { id: 'snow', name: '雪原',
    sky: ['#9fb8de', '#d3e2f5', '#f3f8ff'], far: '#c5d6ec', far2: '#a8bedb',
    side: ['#eef4fb', '#e2ebf6'], road: ['#6a7a8f', '#627186'], kerb: ['#ffffff', '#3a7bd5'], line: '#dff3ff',
    decor: ['pine', 'pine', 'snowman', 'ice', 'rock', 'pine'], fog: 'rgba(235,243,255,', bgm: 2 },
  { id: 'night', name: '霓虹夜城',
    sky: ['#0d0b2a', '#2a1550', '#5a2a6e'], far: '#1c1740', far2: '#2a2058',
    side: ['#2b2f45', '#262a3e'], road: ['#2f3442', '#2a2f3c'], kerb: ['#ff4fd8', '#3ff2ff'], line: '#ffe14f',
    decor: ['lamp', 'building', 'building', 'sign', 'lamp', 'building'], fog: 'rgba(60,30,90,', bgm: 3, dark: true },
  { id: 'volcano', name: '熔岩火山',
    sky: ['#1e0a12', '#5a1a1c', '#c4482a'], far: '#4a1c18', far2: '#2e1012',
    side: ['#3e2c2a', '#372624'], road: ['#4f4644', '#47403e'], kerb: ['#ffb020', '#2a1a18'], line: '#ffcf4a',
    decor: ['lavarock', 'deadtree', 'vent', 'lavarock', 'obsidian', 'deadtree'], fog: 'rgba(110,40,24,', bgm: 4, hot: true },
  { id: 'sky', name: '天空浮島',
    sky: ['#4f9cff', '#9fd0ff', '#eaf6ff'], far: '#d6e8fb', far2: '#bcd6f4',
    side: ['#f6f9ff', '#e9f1fd'], road: ['#a08a6c', '#957f62'], kerb: ['#ffffff', '#ffc83d'], line: '#fff4c0',
    decor: ['cloudpuff', 'floatrock', 'balloon', 'cloudpuff', 'skytower', 'floatrock'], fog: 'rgba(236,246,255,', bgm: 5, airy: true },
  { id: 'sea', name: '海底王國',
    sky: ['#8ff0f2', '#2fa6d4', '#13609e'], far: '#1c6c9c', far2: '#124d7c',
    side: ['#2f93a4', '#2a889b'], road: ['#4d7f9c', '#467590'], kerb: ['#ff8f86', '#fff0dc'], line: '#e6fff4',
    decor: ['coral', 'kelp', 'coral', 'clam', 'ruin', 'kelp', 'wreck'], fog: 'rgba(24,116,170,', bgm: 6, wet: true },
];

// seed：指定用哪一份產生出來的關卡（海底三關挑過，海溝、漩渦、水母群都遇得到）；沒寫就照關號算
const STAGES = [
  { name: '綠野小路',   boss: 'golem',    rule: 'none',  feats: [] },
  { name: '風車農場',   boss: 'golem',    rule: 'crate', df: 1.02, feats: ['crate'] },
  { name: '森林關口',   boss: 'golem',    rule: 'slide', df: 1.14, feats: ['crate', 'slide'] },
  { name: '沙丘公路',   boss: 'scorpion', rule: 'wall',  df: 1.2, feats: ['wall', 'slide', 'crate'] },
  { name: '紅岩峽谷',   boss: 'scorpion', rule: 'saw',   df: 1.08, feats: ['saw', 'wall', 'crate'] },
  { name: '沙暴遺跡',   boss: 'scorpion', rule: 'fog',   df: 1.03, feats: ['saw', 'slide', 'wall'] },
  { name: '雪原隧道',   boss: 'yeti',     rule: 'ice',   df: 0.99, feats: ['crate', 'slide', 'saw'] },
  { name: '冰湖大道',   boss: 'yeti',     rule: 'spike', df: 0.84, feats: ['spike', 'saw', 'wall'] },
  { name: '極光山口',   boss: 'yeti',     rule: 'horde', df: 1.01, feats: ['crate', 'slide', 'spike'] },
  { name: '霓虹大道',   boss: 'mech',     rule: 'dark',  df: 0.93, feats: ['spike', 'wall', 'crate'] },
  { name: '港口夜色',   boss: 'mech',     rule: 'roul',  df: 0.91, feats: ['roul', 'saw', 'slide'] },
  { name: '最終要塞',   boss: 'mech',     rule: 'final', df: 1.28, feats: ['wall', 'saw', 'spike', 'slide', 'roul', 'crate'] },
  { name: '熔岩小徑',   boss: 'dragon',   rule: 'lava',  df: 1.05, feats: ['lava', 'crate', 'spec', 'slide'] },
  { name: '噴泉火口',   boss: 'dragon',   rule: 'geyser', df: 1.05, feats: ['geyser', 'lava', 'wall', 'spec', 'buff'] },
  { name: '炎龍巢穴',   boss: 'dragon',   rule: 'inferno', df: 0.85, feats: ['lava', 'geyser', 'saw', 'roul', 'spec', 'buff', 'crate'] },
  { name: '雲端棧道',   boss: 'thunder',  rule: 'wind',  df: 1.05, feats: ['gap', 'crate', 'slide', 'spec', 'buff'] },
  { name: '雷雲高原',   boss: 'thunder',  rule: 'storm', df: 0.89, feats: ['gap', 'wall', 'roul', 'spec', 'buff', 'crate'] },
  { name: '天空之城',   boss: 'thunder',  rule: 'skyfinal', df: 0.99, feats: ['gap', 'saw', 'spike', 'roul', 'spec', 'buff', 'crate', 'wall'] },
  { name: '珊瑚公路',   boss: 'kraken',   rule: 'bubble', df: 1.06, seed: 269, feats: ['trench', 'jelly', 'crate', 'slide', 'spec', 'buff'] },
  { name: '沉船海灣',   boss: 'kraken',   rule: 'whirl', df: 1.05, seed: 56, feats: ['whirl', 'jelly', 'wall', 'crate', 'spec', 'buff'] },
  { name: '深海王宮',   boss: 'kraken',   rule: 'seafinal', df: 1.04, seed: 13188, feats: ['trench', 'whirl', 'jelly', 'spike', 'roul', 'spec', 'buff', 'crate', 'wall'] },
];

// 每關的特殊規則
const RULES = {
  none:  { name: '基本訓練', desc: '選對門、閃開怪物，打倒最後的頭目' },
  crate: { name: '補給充足', desc: '路上有很多補給箱，打開就有士兵或火力' },
  slide: { name: '會動的門', desc: '有些門會左右移動，看準時機穿過去' },
  wall:  { name: '破牆前進', desc: '把牆打破才拿得到獎勵；沒打破會撞掉士兵' },
  saw:   { name: '刀鋸陷阱', desc: '旋轉刀鋸打不壞，只能閃開' },
  fog:   { name: '沙暴', desc: '風沙很大，門要靠近才看得清楚' },
  ice:   { name: '冰面路滑', desc: '路面結冰，部隊移動會滑一下才停' },
  spike: { name: '尖刺陷阱', desc: '地上的尖刺一下升起一下降下，看準了再過' },
  horde: { name: '大軍來襲', desc: '怪物多了一倍，但每隻比較弱' },
  dark:  { name: '停電了', desc: '城市停電，只看得到部隊前面一點點' },
  roul:  { name: '轉盤門', desc: '轉盤門會一直換數字，看準時機穿過' },
  final: { name: '最終決戰', desc: '所有陷阱都會出現' },
  lava:  { name: '岩漿河', desc: '岩漿流過馬路，從石橋上走過去才不會被燙到' },
  geyser: { name: '噴火口', desc: '路上的火口會噴火，冒煙的時候快離開；怪物也會被燒到' },
  inferno: { name: '火山爆發', desc: '火山彈一直從天上掉下來，看地上的紅圈閃開' },
  wind:  { name: '強風', desc: '一陣一陣的強風會把部隊吹向旁邊，看箭頭提早往反方向拉' },
  storm: { name: '雷雨', desc: '雷會打在地上的藍圈，圈亮起來之前快離開；怪物也會被劈到' },
  skyfinal: { name: '天空之城', desc: '強風、雷擊、斷橋全部都來了' },
  bubble: { name: '大氣泡', desc: '碰到大氣泡就會浮起來，從海溝和怪物上面飛過去' },
  whirl: { name: '大漩渦', desc: '漩渦會把部隊吸過去，用力往旁邊拉；怪物也會被捲走' },
  seafinal: { name: '海底大冒險', desc: '海溝、漩渦、水母群全部都來了，記得搭大氣泡' },
};

const BOSSES = {
  golem:    { name: '巨石魔像', r: 1.9, h: 4.2 },
  scorpion: { name: '沙暴蠍王', r: 2.3, h: 3.4 },
  yeti:     { name: '冰霜巨人', r: 2.0, h: 4.6 },
  mech:     { name: '機械魔王', r: 2.2, h: 4.8 },
  dragon:   { name: '熔岩炎龍', r: 2.4, h: 4.6 },
  thunder:  { name: '雷霆巨鷹', r: 2.3, h: 4.4 },
  kraken:   { name: '章魚大王', r: 2.3, h: 4.3 },
};

const startN = s => 6 + s * 2;
const themeOf = s => THEMES[Math.min(THEMES.length - 1, Math.floor((s - 1) / 3))];

// 預期的每位士兵每秒傷害（不含強化）
function genDps(wid, lv) { const w = WEAPONS[wid]; return w.rate * w.dmg * (w.n > 1 ? w.n * 0.8 : 1) * (1 + (w.eff - 1) * 0.5) * lvMult(lv); }

// 以前用 a.sort(() => R() - 0.5) 洗牌：每種瀏覽器比較的順序和次數不一樣，同一關在 iPad 和電腦上會排得不同。
// 這裡把 Chrome／Android 原本的比較順序寫死（先看開頭連續的一段，再一個一個二分插入），
// 所以 Chrome 上熟悉的關卡完全沒變，其他瀏覽器也會排出同一份。改這裡＝第 1～18 關、每日挑戰、無盡全部變樣。
// 只有陣列少於 64 個時和 Chrome 一樣（最多的一波也不到）。
function mixV8(a, R) {
  const n = a.length, c = () => R() - 0.5;
  if (n < 2) return a;
  let run = 2;
  const desc = c() < 0;
  while (run < n) { const o = c(); if (desc ? o >= 0 : o < 0) break; run++; }
  if (desc) for (let i = 0, j = run - 1; i < j; i++, j--) [a[i], a[j]] = [a[j], a[i]];
  for (let k = run; k < n; k++) {
    const v = a[k];
    let lo = 0, hi = k;
    while (lo < hi) { const m = lo + ((hi - lo) >> 1); if (c() < 0) hi = m; else lo = m + 1; }
    for (let i = k; i > lo; i--) a[i] = a[i - 1];
    a[lo] = v;
  }
  return a;
}

// 產生一關。回傳事件清單（依距離排序）
function genStage(s, seed, opts) {
  opts = opts || {};
  const R = rng(seed || STAGES[s - 1].seed || (s * 7919 + 1301));
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const pick = a => a[Math.floor(R() * a.length)];
  const ev = [];
  const L = { rule: opts.rule || STAGES[s - 1].rule, feats: opts.feats || STAGES[s - 1].feats };
  const hot = opts.hot != null ? opts.hot : (s >= 13 && s <= 15);   // 火山的新怪物
  const airy = opts.airy != null ? opts.airy : (s >= 16 && s <= 18);  // 天空的新怪物
  const wet = opts.wet != null ? opts.wet : s >= 19;                 // 海底的新怪物和大氣泡
  let trenchN = 0;
  // 洗牌：第 19 關以後和海底用一般的洗牌；其他的用 mixV8，和以前 Chrome 排出來的一模一樣，每種瀏覽器都相同
  const mix = a => { if (!wet) return mixV8(a, R); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let specGiven = 0;
  const len = opts.len || 400 + s * 28;
  const spd = 7 + s * 0.12;
  // 「選得好」的預期狀態，用來決定後面敵人有多強
  let N = opts.startN || startN(s), wid = opts.wid || 'rifle', lv = opts.lv || 1;
  const dps = () => N * genDps(wid, lv);
  let d = 42, cyc = 0, wpnGiven = 0, lastGate = '';
  const rnd5 = v => v >= 40 ? Math.round(v / 5) * 5 : Math.round(v);

  const gateStep = () => Math.max(2, dps() * 0.55); // 打多少傷害 +1

  function addPair(L, Rg, extra) {
    const swap = R() < 0.5;
    const e = { d, type: 'gates', L: swap ? Rg : L, R: swap ? L : Rg, step: gateStep() };
    Object.assign(e, extra || {});
    ev.push(e);
    // 預期選最好的那邊
    const val = g => {
      if (g.k === 'add') return Math.max(0, N + g.v) * genDps(wid, lv);
      if (g.k === 'mul') return N * g.v * genDps(wid, lv);
      if (g.k === 'div') return Math.ceil(N / g.v) * genDps(wid, lv);
      if (g.k === 'wpn') return N * genDps(g.v, lv);
      if (g.k === 'lv') return N * genDps(wid, Math.min(LV_MAX, lv + 1));
      if (g.k === 'spec') return N * genDps(wid, lv) * 1.2;
      if (g.k === 'buff') return N * genDps(wid, lv) * 1.12;
      return 0;
    };
    const best = val(e.L) >= val(e.R) ? e.L : e.R;
    if (best.k === 'add') N = Math.max(1, N + best.v);
    else if (best.k === 'mul') N = N * best.v;
    else if (best.k === 'div') N = Math.ceil(N / best.v);
    else if (best.k === 'wpn') wid = best.v;
    else if (best.k === 'lv') lv = Math.min(LV_MAX, lv + 1);
  }

  function gates(second) {
    const fx = L.feats;
    // 會動的門：只有一扇，對準了才拿得到
    if (!second && fx.includes('slide') && cyc > 0 && R() < 0.3) {
      const g = N < 25 ? { k: 'add', v: rnd5(Math.max(8, N * (0.9 + R() * 0.5))) } : { k: 'mul', v: R() < 0.3 ? 3 : 2 };
      const e = { d, type: 'gates', slide: { amp: 2.3 + R() * 0.3, f: 1.0 + R() * 0.7 + s * 0.03, ph: R() * 6 }, L: g, step: gateStep() };
      ev.push(e);
      const got = g.k === 'mul' ? N * g.v : N + g.v;
      N = Math.round(N * 0.3 + got * 0.7);
      lastGate = 'slide';
      return;
    }
    // 轉盤門：兩邊都會換數字
    if (!second && fx.includes('roul') && cyc > 0 && R() < 0.4) {
      const mk = () => {
        const vals = [{ k: 'mul', v: 2 }, { k: 'add', v: rnd5(Math.max(4, N * 0.5)) }, { k: 'add', v: -rnd5(Math.max(3, N * 0.3)) }, R() < 0.5 ? { k: 'div', v: 2 } : { k: 'mul', v: 3 }];
        return mix(vals);
      };
      ev.push({ d, type: 'gates', roul: [{ vals: mk(), per: 0.75 + R() * 0.3 }, { vals: mk(), per: 0.75 + R() * 0.3 }], step: gateStep() });
      N = Math.round(N * 1.6);
      lastGate = 'roul';
      return;
    }
    let types;
    if (s === 1 && cyc < 4) types = [['plusMinus', 'mulAdd', 'weapon', 'plusPlus'][cyc]];
    else {
      types = ['plusMinus', 'plusMinus', 'plusPlus', 'mulAdd', 'mulAdd', 'mulDiv'];
      if (s >= 3) types.push('minusMinus', 'mulAdd');
      if (s >= 5) types.push('minusMinus', 'mulMul');
      if (cyc % 3 === 2 && wpnGiven < 3 && !second) types = ['weapon'];
      if (L.rule === 'horde') types.push('plusPlus', 'mulAdd');
    }
    if (s > 1 && !second && types[0] !== 'weapon') {
      if (fx.includes('spec') && specGiven < 4) types.push('spec', 'spec');
      if (fx.includes('buff')) types.push('buff');
    }
    let t = pick(types);
    if (t === lastGate && t !== 'weapon') t = pick(types);
    lastGate = t;
    const a = rnd5(Math.max(3, N * (0.35 + R() * 0.5) + ri(2, 6)));
    if (t === 'plusMinus') addPair({ k: 'add', v: a }, { k: 'add', v: -rnd5(Math.max(3, N * (0.35 + R() * 0.3) + ri(1, 4))) });
    else if (t === 'plusPlus') addPair({ k: 'add', v: a }, { k: 'add', v: rnd5(Math.max(1, a * (0.35 + R() * 0.3))) });
    else if (t === 'mulAdd') {
      // ×2 和 +a 很接近，要快速心算
      const m = (N > 30 && R() < 0.3) ? 3 : 2;
      const near = rnd5(Math.max(3, N * (m - 1) * (0.75 + R() * 0.5)));
      addPair({ k: 'mul', v: m }, { k: 'add', v: near });
    }
    else if (t === 'mulDiv') addPair({ k: 'mul', v: 2 }, R() < 0.5 ? { k: 'div', v: 2 } : { k: 'add', v: -rnd5(Math.max(2, N * 0.3)) });
    else if (t === 'mulMul') addPair({ k: 'mul', v: 2 }, { k: 'mul', v: 3 });
    else if (t === 'minusMinus') addPair({ k: 'add', v: -rnd5(Math.max(2, N * (0.12 + R() * 0.1))) }, { k: 'add', v: -rnd5(Math.max(4, N * (0.45 + R() * 0.2))) });
    else if (t === 'weapon') {
      const opts = WPN_ORDER.filter(w => w !== wid && (s >= 2 || w !== 'rocket'));
      const w = s === 1 ? 'smg' : pick(opts);
      const other = (lv < LV_MAX && R() < 0.5) ? { k: 'lv', v: 1 } : (R() < 0.5 && s > 1 ? { k: 'wpn', v: pick(opts.filter(x => x !== w)) } : { k: 'add', v: rnd5(Math.max(3, N * 0.25)) });
      addPair({ k: 'wpn', v: w }, other);
      wpnGiven++;
    }
    else if (t === 'spec') {
      // 兵種門：專家 vs 一般士兵（或另一種專家）
      const a2 = pick(SPEC_ORDER);
      const other = R() < 0.35 ? { k: 'spec', v: pick(SPEC_ORDER.filter(x => x !== a2)) } : { k: 'add', v: rnd5(Math.max(4, N * (0.2 + R() * 0.2))) };
      addPair({ k: 'spec', v: a2 }, other);
      specGiven++;
    }
    else if (t === 'buff') {
      addPair({ k: 'buff', v: R() < 0.5 ? 'shield' : 'fury' }, R() < 0.5 ? { k: 'mul', v: 2 } : { k: 'add', v: rnd5(Math.max(4, N * (0.4 + R() * 0.3))) });
    }
  }

  function wave(T, guard) {
    const H = dps() * T * (hot || airy || wet ? 1.1 : 1);
    const sHP = dps() / N; // 一名士兵等值
    const kinds = [];
    const ng = ri(7, 12) + Math.min(8, s);
    for (let i = 0; i < ng; i++) kinds.push('grunt');
    if (s >= 2) for (let i = ri(0, 2 + Math.floor(s / 3)); i > 0; i--) kinds.push('runner');
    if (s >= 3 && R() < 0.35 + s * 0.05) for (let i = ri(1, 1 + Math.floor(s / 5)); i > 0; i--) kinds.push('brute');
    if (s >= 6 && R() < 0.45) for (let i = ri(1, 3); i > 0; i--) kinds.push('shield');
    if (s >= 4 && guard == null && R() < 0.3 + s * 0.03) for (let i = ri(1, s >= 9 ? 2 : 1); i > 0; i--) kinds.push('thrower');
    if (s >= 7 && R() < 0.5) for (let i = ri(1, 2 + (s >= 10 ? 1 : 0)); i > 0; i--) kinds.push('splitter');
    if (hot) {
      for (let i = ri(1, 3); i > 0; i--) kinds.push('bat');
      if (guard == null && R() < 0.45) kinds.push('healer');
      if (R() < 0.5) for (let i = ri(1, 2); i > 0; i--) kinds.push('magma');
    }
    if (airy) {
      for (let i = ri(1, 3); i > 0; i--) kinds.push('eagle');
      if (guard == null && R() < 0.5) for (let i = ri(1, 2); i > 0; i--) kinds.push('bomber');
      if (R() < 0.35) kinds.push('healer');
    }
    if (wet) {
      for (let i = ri(1, 3); i > 0; i--) kinds.push('puffer');
      if (guard == null && R() < 0.6) for (let i = ri(1, 2); i > 0; i--) kinds.push('crab');
      if (guard == null && R() < 0.5) for (let i = ri(1, 2); i > 0; i--) kinds.push('jelly');
      // 飄過來的大氣泡：搭上去可以從這一波怪物上面飛過去
      if (guard == null && R() < 0.3) ev.push({ d: d - 9, type: 'bubble', list: [{ cx: (R() * 2 - 1) * 2.6, amp: 0.4 + R() * 0.6, f: 0.8 + R() * 0.5, ph: R() * 6 }] });
    }
    if (L.rule === 'horde') { const n0 = kinds.length; for (let i = 0; i < n0; i++) if (kinds[i] === 'grunt' || kinds[i] === 'runner') kinds.push(kinds[i]); }
    let W = 0; for (const k of kinds) W += ENEMIES[k].hpK;
    const h = H / W;
    const list = [];
    const rows = Math.ceil(kinds.length / 5);
    mix(kinds);
    kinds.forEach((k, i) => {
      const row = Math.floor(i / 5);
      const x = guard != null ? clamp(guard + (R() - 0.5) * 3, -PX_MAX, PX_MAX) : (R() * 2 - 1) * (ROAD - 0.7);
      list.push({ k, x, dz: row * 1.6 + R() * 1.1 + (k === 'brute' ? 1.5 : 0), hp: h * ENEMIES[k].hpK });
    });
    const e = { d, type: 'wave', list, sHP, exp: dps() };
    // 補給箱
    const crateP = L.feats.includes('crate') ? (L.rule === 'crate' ? 0.75 : 0.35) : 0;
    if (guard == null && R() < crateP) {
      e.crates = [];
      const nc = L.rule === 'crate' && R() < 0.4 ? 2 : 1;
      for (let i = 0; i < nc; i++) {
        const rw = lv < LV_MAX && R() < 0.3 ? { k: 'lv', v: 1 } : { k: 'add', v: rnd5(Math.max(4, N * (0.18 + R() * 0.15))) };
        e.crates.push({ x: (R() * 2 - 1) * (ROAD - 1), dz: -3 - R() * 3, hp: dps() * (0.35 + R() * 0.2), rw });
        if (rw.k === 'lv') lv = Math.min(LV_MAX, lv + 1); else N += Math.round(rw.v * 0.6);
      }
    }
    if (s >= 2 && R() < 0.35 && guard == null) {
      e.barrels = [];
      const nb = ri(1, 2);
      for (let i = 0; i < nb; i++) e.barrels.push({ x: (R() * 2 - 1) * (ROAD - 1.2), dz: -2 - R() * 2, hp: H * 0.05, boom: H * 0.35 });
    }
    ev.push(e);
    N = Math.max(1, Math.round(N * (0.9 - s * 0.003)));
    return rows;
  }

  // 兩波之間的陷阱或牆
  function cross() {
    const n = 5 + Math.min(6, s) + ri(0, 3);
    const dir = R() < 0.5 ? 1 : -1;
    const H = dps() * (0.9 + s * 0.05);
    ev.push({ d, type: 'cross', n, dir, spd: 2.2 + R() * 1.2 + s * 0.05, hp: H / n, sHP: dps() / N, exp: dps() });
  }

  function fork() {
    const len2 = 30;
    const kinds = ['gate', 'crate', 'weapon', 'safe'];
    const a = pick(kinds); let b = pick(kinds); if (b === a) b = pick(kinds.filter(k => k !== a));
    const lane = (kind) => {
      if (kind === 'gate') return { gate: N < 25 ? { k: 'add', v: rnd5(Math.max(8, N)) } : { k: 'mul', v: R() < 0.35 ? 3 : 2 }, guard: 0.9 + s * 0.06 };
      if (kind === 'crate') return { crates: 2, saw: true, gate: { k: 'add', v: rnd5(Math.max(4, N * 0.35)) } };
      if (kind === 'weapon') return { gate: lv < LV_MAX && R() < 0.5 ? { k: 'lv', v: 1 } : { k: 'wpn', v: pick(WPN_ORDER.filter(w => w !== wid && (s >= 2 || w !== 'rocket'))) }, guard: 0.6 + s * 0.04 };
      return { gate: { k: 'add', v: rnd5(Math.max(4, N * 0.45)) } };
    };
    const L1 = lane(a), L2 = lane(b);
    const H = dps();
    for (const Lx of [L1, L2]) {
      if (Lx.guard) Lx.guardHp = H * Lx.guard;
      if (Lx.crates) Lx.crateHp = H * 0.4;
      Lx.crateRw = { k: 'add', v: rnd5(Math.max(3, N * 0.15)) };
    }
    ev.push({ d, type: 'fork', len: len2, L: L1, R: L2, sHP: dps() / N, exp: dps() });
    // 預期：選比較好的那條
    const gain = Lx => Lx.gate.k === 'mul' ? N * (Lx.gate.v - 1) : Lx.gate.k === 'add' ? Lx.gate.v : N * 0.25;
    N += Math.round(Math.max(gain(L1), gain(L2)) * 0.8);
    d += len2 + 26;
  }

  function feature() {
    const opts = L.feats.filter(f => f === 'wall' || f === 'saw' || f === 'spike' || f === 'lava' || f === 'geyser' || f === 'gap' || f === 'trench' || f === 'whirl' || f === 'jelly');
    if (!opts.length || d > len - 110) return;
    const main = { wall: 'wall', saw: 'saw', spike: 'spike', lava: 'lava', geyser: 'geyser', wind: 'gap', storm: 'gap', skyfinal: 'gap', bubble: 'trench', whirl: 'whirl', seafinal: 'trench' }[L.rule];
    const first = L.rule === 'bubble' && !trenchN;   // 大氣泡這關一開始就先遇到一條海溝
    if (!first && R() > (main ? 0.8 : 0.5)) return;
    const f = first ? 'trench' : main && R() < 0.6 ? main : pick(opts);
    if (f === 'wall') {
      const rw = R() < 0.45 ? { k: 'mul', v: 2 } : lv < LV_MAX && R() < 0.3 ? { k: 'lv', v: 1 } : { k: 'add', v: rnd5(Math.max(8, N * (0.6 + R() * 0.4))) };
      ev.push({ d, type: 'wall', hp: dps() * (1.3 + R() * 0.6 + s * 0.03), rw, sHP: dps() / N, expN: N });
      if (rw.k === 'mul') N = Math.round(N * 1.7); else if (rw.k === 'lv') lv = Math.min(LV_MAX, lv + 1); else N += Math.round(rw.v * 0.8);
      d += 16;
    } else if (f === 'saw') {
      const n = ri(1, s >= 8 ? 3 : 2);
      const list = [];
      for (let i = 0; i < n; i++) list.push({ dz: i * 5.5, cx: (R() * 2 - 1) * 2.2, amp: R() < 0.6 ? 1.2 + R() * 1.6 : 0, f: 1 + R() * 1.2, ph: R() * 6 });
      ev.push({ d, type: 'saw', list });
      d += 10 + n * 5.5;
    } else if (f === 'spike') {
      const n = ri(1, 2);
      const list = [];
      for (let i = 0; i < n; i++) {
        const side = R() < 0.5 ? -1 : 1, w = 4.2 + R() * 2;
        const x0 = side < 0 ? -ROAD : ROAD - w;
        list.push({ dz: i * 5, x0, x1: x0 + w, per: 2.2 - Math.min(0.6, s * 0.04), ph: R() * 2 });
      }
      ev.push({ d, type: 'spike', list });
      d += 10 + n * 5;
    } else if (f === 'lava') {
      // 岩漿河：一兩座石橋，第 14 關以後橋會慢慢左右移動
      const nb = R() < 0.55 ? 1 : 2;
      const bridges = [];
      if (nb === 1) bridges.push({ cx: (R() * 2 - 1) * 2.2, w: 1.45, amp: s >= 14 && R() < 0.5 ? 1.0 + R() * 0.6 : 0, f: 0.7 + R() * 0.5, ph: R() * 6 });
      else { const sd = R() < 0.5 ? -1 : 1; bridges.push({ cx: -2.6 * sd, w: 1.2, amp: 0, f: 1, ph: 0 }, { cx: 2.1 * sd, w: 1.2, amp: s >= 14 ? 0.7 : 0, f: 0.9 + R() * 0.4, ph: R() * 6 }); }
      ev.push({ d, type: 'lava', len: 2.6, bridges });
      d += 14;
    } else if (f === 'gap') {
      // 斷橋：雲海上只有木板橋，掉下去會少兵；第 17 關以後橋會晃
      const nb = R() < 0.6 ? 1 : 2, mv = s >= 17;
      const bridges = [];
      if (nb === 1) bridges.push({ cx: (R() * 2 - 1) * 2.3, w: 1.35, amp: mv && R() < 0.6 ? 0.9 + R() * 0.7 : 0, f: 0.8 + R() * 0.5, ph: R() * 6 });
      else { const sd = R() < 0.5 ? -1 : 1; bridges.push({ cx: -2.6 * sd, w: 1.15, amp: mv ? 0.6 : 0, f: 1.1, ph: R() * 6 }, { cx: 2.1 * sd, w: 1.15, amp: mv ? 0.8 : 0, f: 0.9 + R() * 0.4, ph: R() * 6 }); }
      ev.push({ d, type: 'lava', sky: 1, len: 3.2, bridges });
      d += 15;
    } else if (f === 'geyser') {
      const n = ri(2, 3 + (s >= 15 ? 1 : 0));
      const list = [];
      for (let i = 0; i < n; i++) list.push({ dz: i * 4.5, x: (R() * 2 - 1) * 3.0, per: 2.6 + R() * 0.8, ph: R() * 3 });
      ev.push({ d, type: 'geyser', list });
      d += 10 + n * 4.5;
    } else if (f === 'trench') {
      // 海溝：整條路都斷了、沒有橋，要先搭上前面的大氣泡才過得去；第 20 關以後氣泡飄得比較遠
      const mv = s >= 20, amp = () => mv ? 0.7 + R() * 0.8 : 0.35;
      const sd = R() < 0.5 ? -1 : 1, list = [{ cx: sd * (0.6 + R() * 1.8), amp: amp(), f: 0.8 + R() * 0.5, ph: R() * 6 }];
      if (!trenchN || R() < 0.4) list.push({ cx: -sd * 2.3, amp: amp(), f: 0.8 + R() * 0.5, ph: R() * 6 });
      trenchN++;
      ev.push({ d, type: 'bubble', list });
      ev.push({ d: d + 9, type: 'trench', len: 4.6 });
      d += 26;
    } else if (f === 'whirl') {
      // 漩渦：左右交錯，會把部隊（和怪物）往中間吸
      const n = ri(1, 2), sd = R() < 0.5 ? -1 : 1, list = [];
      for (let i = 0; i < n; i++) list.push({ dz: i * 11, x: sd * (i % 2 ? -1 : 1) * (0.7 + R() * 1.9) });
      ev.push({ d, type: 'whirl', list });
      d += 10 + n * 10;
    } else if (f === 'jelly') {
      // 水母群：一整排上上下下，趁牠飄上去的時候從下面鑽過去
      const ph = R() * 6, list = [];
      for (let i = 0; i < 5; i++) list.push({ x: (i - 2) * 1.75, ph: ph + (i % 2 ? Math.PI : 0) });
      ev.push({ d, type: 'jelly', list, hp: dps() * 0.22, exp: dps() });
      d += 16;
    }
  }

  while (d < len - 75) {
    // 有時候好門前面有怪守著
    const guarded = s >= 2 && R() < 0.22 + s * 0.02;
    if (guarded) {
      const side = R() < 0.5 ? -1 : 1;
      wave(0.7 + s * 0.04, side * ROAD / 2);
      d += 12;
    }
    // 岔路：中間有隔牆，左右兩條路的東西不一樣，要先決定走哪邊
    if (s >= 3 && cyc > 0 && R() < 0.22 + s * 0.01 && d < len - 140) { fork(); cyc++; continue; }
    gates();
    // 連續門：第二對門緊接在後面
    if (s >= 4 && R() < 0.22) { d += 10; gates(true); }
    d += 32 + R() * 8;
    const rows = wave((4.0 + R() * 0.6) * (s === 1 ? 0.8 : 1));
    d += 30 + rows * 2 + R() * 10;
    // 橫越的怪物：一排怪從路邊走過去
    if (s >= 2 && R() < 0.3) { cross(); d += 16; }
    feature();
    cyc++;
  }
  const bk = opts.boss || STAGES[s - 1].boss;
  const tier = opts.tier != null ? opts.tier : (s - 1) % 3;
  const bossT = (11 + s * 0.15) * (opts.bossK || 1) * (opts.bossK != null ? 1 : wet ? 1.5 : hot || airy ? 1.1 : 1);
  ev.push({ d: len, type: 'boss', k: bk, tier, hp: dps() * bossT, eat: Math.max(1, N * 0.05), sHP: dps() / N, exp: dps() });
  ev.sort((a, b) => a.d - b.d);
  return { s, len, spd, ev, theme: opts.theme || themeOf(s), name: opts.name || STAGES[s - 1].name, expN: N, rule: L.rule, feats: L.feats, hot, airy, wet };
}

// ---- 無盡模式：一段一段接下去，每段尾巴有頭目 ----
const THEME_RULES = {
  meadow: ['crate', 'slide', 'wall', 'saw', 'horde', 'roul'],
  desert: ['wall', 'saw', 'fog', 'slide', 'crate', 'horde'],
  snow:   ['ice', 'spike', 'horde', 'saw', 'crate', 'slide'],
  night:  ['dark', 'roul', 'spike', 'wall', 'saw', 'horde'],
  volcano: ['lava', 'geyser', 'inferno', 'lava', 'crate', 'saw'],
  sky: ['wind', 'storm', 'wind', 'storm', 'crate', 'roul'],
  sea: ['bubble', 'whirl', 'bubble', 'whirl', 'seafinal', 'crate'],
};
const BOSS_OF_THEME = { meadow: 'golem', desert: 'scorpion', snow: 'yeti', night: 'mech', volcano: 'dragon', sky: 'thunder', sea: 'kraken' };
function featsOf(rule) { const st = STAGES.find(x => x.rule === rule); return st ? st.feats : []; }

function legStage(leg, seed, carry) {
  const R = rng((seed || 1) * 131 + leg * 977 + 7);
  const theme = THEMES[leg % THEMES.length];
  const list = THEME_RULES[theme.id];
  const rule = leg === 0 ? 'crate' : list[Math.floor(R() * list.length)];
  const sv = Math.min(12, 2 + leg * 2);
  return genStage(sv, (seed || 1) * 7 + leg * 101, { rule, feats: featsOf(rule).concat(leg >= 2 ? ['spec'] : []), hot: !!theme.hot, airy: !!theme.airy, wet: !!theme.wet, boss: BOSS_OF_THEME[theme.id], theme, name: `第 ${leg + 1} 段 · ${theme.name}`, len: 330 + Math.min(leg, 6) * 25, tier: Math.min(2, Math.floor(leg / 4)), bossK: 0.8, startN: carry && carry.N, wid: carry && carry.wid, lv: carry && carry.lv });
}

// ---- 每日挑戰：用日期當種子，每天一關不一樣 ----
function todayKey(d) { d = d || new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
function dailyStage(key) {
  const R = rng(key * 31 + 17);
  const nw = key >= 20261226 ? 7 : key >= 20261031 ? 6 : key >= 20261029 ? 5 : 4;   // 火山 10/29、天空 10/31、海底 12/26 起加入每日挑戰
  const theme = THEMES[Math.floor(R() * nw)];
  const list = THEME_RULES[theme.id];
  const rule = list[Math.floor(R() * list.length)];
  const sv = 5 + Math.floor(R() * 5);
  const L = genStage(sv, key, { rule, feats: featsOf(rule).concat(nw > 4 ? ['spec'] : []), hot: !!theme.hot, airy: !!theme.airy, wet: !!theme.wet, boss: BOSS_OF_THEME[theme.id], theme, name: '每日挑戰' });
  L.daily = key;
  return L;
}

// ---- 頭目連戰：七個頭目一個接一個，中間只有一小段路 ----
const BR_BOSSES = ['golem', 'scorpion', 'yeti', 'mech', 'dragon', 'thunder', 'kraken'];
const CN_NUM = ['零', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十'];
const BR_CN = CN_NUM[BR_BOSSES.length];   // 畫面上的「七個頭目」「七連勝」
function bossLeg(i, seed, carry) {
  const R = rng((seed || 1) * 53 + i * 311 + 3);
  const theme = THEMES[i];
  const list = THEME_RULES[theme.id];
  const rule = i === 0 ? 'crate' : list[Math.floor(R() * list.length)];
  const sv = 3 + i * 3;
  return genStage(sv, (seed || 1) * 11 + i * 211, { rule, feats: featsOf(rule).concat(['spec']), hot: !!theme.hot, airy: !!theme.airy, wet: !!theme.wet, boss: BR_BOSSES[i], theme, name: `第 ${i + 1} 戰 · ${BOSSES[BR_BOSSES[i]].name}`, len: 230 + i * 10, tier: Math.min(2, Math.floor((i + 1) / 2)), bossK: 0.85, startN: carry && carry.N, wid: carry && carry.wid, lv: carry && carry.lv });
}
