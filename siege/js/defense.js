// 萬軍守城 — 遊戲邏輯：砲台不往前跑，一直射出小兵，穿過門變多，去打迎面來的怪物和敵方基地
'use strict';

const DEF_Z_BASE = 46;    // 敵方基地位置
const DEF_Z_CANNON = -1.2;
const DEF_UNIT_CAP = 420;
const DEF_UNIT_SPD = 7.5;

// df：每關的難度係數，用 tools/defsim.js 的機器人校準過（普通玩家勝率由 100% 慢慢降到 45%）
// 每關一個新花樣：roul 轉盤門、bomb 基地砲擊、wall 擋路的牆、pow 強化門、gey 噴火口
const DSTAGES = [
  { name: '草原前哨', theme: 0, rows: 1, slide: 0, red: 0, lvl: 1, tip: '怪物會從左右兩邊來，移過去擋住！' },
  { name: '風車防線', theme: 0, rows: 2, slide: 0, red: 0, lvl: 2, df: 2.2, tip: '兩排門：先 ×2 再 ×3 最划算' },
  { name: '沙丘堡壘', theme: 1, rows: 2, slide: 1, red: 0, lvl: 3, df: 2.3, tip: '會動的門：抓好時機再射' },
  { name: '峽谷關卡', theme: 1, rows: 2, slide: 0, red: 1, lvl: 4, df: 1.72, roul: 1, tip: '轉盤門會換數字，看準了再過' },
  { name: '冰原要塞', theme: 2, rows: 3, slide: 1, red: 1, lvl: 5, df: 2.4, bomb: 1, tip: '基地會砲擊！地上出現紅圈就快移開' },
  { name: '暴風雪', theme: 2, rows: 3, slide: 1, red: 1, lvl: 6, df: 1.43, wall: 1, tip: '中間有一道牆，打破它才能過後面的大門' },
  { name: '霓虹基地', theme: 3, rows: 3, slide: 2, red: 1, lvl: 7, df: 1.54, roul: 1, bomb: 1, tip: '轉盤門加砲擊，眼睛要放亮' },
  { name: '魔王城', theme: 3, rows: 3, slide: 1, red: 2, lvl: 8, df: 1.45, roul: 1, bomb: 1, wall: 1, tip: '魔王城什麼都有，記得挑好強化卡' },
  { name: '熔岩前線', theme: 4, rows: 3, slide: 1, red: 1, lvl: 9, df: 1.08, pow: 1, gey: 1, tip: '黃色強化門讓小兵變兩倍強' },
  { name: '噴火峽谷', theme: 4, rows: 3, slide: 2, red: 1, lvl: 10, df: 1.43, pow: 1, gey: 2, roul: 1, tip: '火口冒煙就要噴火了' },
  { name: '火龍巢穴', theme: 4, rows: 4, slide: 2, red: 2, lvl: 11, df: 0.6, pow: 2, gey: 2, bomb: 1, tip: '火口加砲擊，別待在同一個地方' },
  { name: '最終火山', theme: 4, rows: 4, slide: 2, red: 2, lvl: 12, df: 1.28, pow: 2, gey: 2, roul: 1, bomb: 1, wall: 1, tip: '火山最後一關，全部都來了！' },
  { name: '雲端前哨', theme: 5, rows: 3, slide: 1, red: 1, lvl: 13, df: 0.42, wind: 1, gap: 1, tip: '強風會把小兵吹歪；雲海上只有木板橋，掉下去就沒了' },
  { name: '雷雲高原', theme: 5, rows: 3, slide: 1, red: 1, lvl: 14, df: 1.25, roul: 1, bolt: 1, gap: 1, tip: '藍圈會被雷劈，小兵和怪物都會被劈到' },
  { name: '天空王座', theme: 5, rows: 4, slide: 2, red: 2, lvl: 15, df: 0.66, pow: 1, wind: 1, bolt: 1, gap: 1, bomb: 1, tip: '天空最後一關！強風、雷擊、斷橋、砲擊全部都來了' },
  // 進階：混合戰場（不同世界的花樣混在一起）
  { name: '沙塵風暴', theme: 1, rows: 4, slide: 2, red: 2, lvl: 16, df: 1.0, mix: 1, wind: 1, roul: 1, bomb: 1, pow: 1, tip: '沙塵暴會把小兵吹歪，轉盤門、砲擊也一起來' },
  { name: '冰雷要塞', theme: 2, rows: 4, slide: 2, red: 2, lvl: 17, df: 1.4, mix: 1, bolt: 1, wall: 1, bomb: 1, pow: 1, tip: '雪地裡也會打雷！藍圈裡的怪物也會被劈' },
  { name: '霓虹風暴', theme: 3, rows: 4, slide: 2, red: 2, lvl: 18, df: 1.6, mix: 1, wind: 1, bolt: 1, wall: 1, roul: 1, bomb: 1, pow: 2, tip: '守城戰最終關：強風、雷擊、牆、轉盤、砲擊全上' },
  // 第四部：頭目之戰。基地前面站著一隻頭目，打倒它才算贏。
  // 砲台前面有兩扇兵種門：左邊 🏹 弓箭手（剋會飛的），右邊 🔨 破甲兵（剋重甲）。頭目頭上的圖示是它的弱點。
  // weak：一開始的弱點；swap：每幾秒換一次弱點（0 = 不換）；bh：頭目血量係數；wf：小怪的量
  { name: '石像山谷', theme: 0, rows: 2, lvl: 9, boss: 'golem', weak: 'ham', swap: 0, bh: 1.0, wf: 0.55, tip: '巨石魔像全身是石頭：從右邊 🔨 破甲兵的門射過去，傷害變三倍！' },
  { name: '流沙王座', theme: 1, rows: 2, lvl: 10, boss: 'scorpion', weak: 'ham', swap: 18, bh: 1.25, wf: 0.6, tip: '沙暴蠍王翹起尾巴時弱點會換成 🏹，頭上的圖示閃了就要換邊' },
  { name: '冰霜王座', theme: 2, rows: 3, lvl: 11, boss: 'yeti', weak: 'ham', swap: 16, bh: 1.3, wf: 0.6, tip: '冰霜巨人會叫老鷹來幫忙，弓箭手打老鷹也特別快' },
  { name: '霓虹工廠', theme: 3, rows: 3, lvl: 12, boss: 'mech', weak: 'bow', swap: 15, bh: 2.4, wf: 0.7, roul: 1, tip: '機械魔王會發射飛彈，最後一排是轉盤門' },
  { name: '熔岩龍穴', theme: 4, rows: 3, lvl: 13, boss: 'dragon', weak: 'bow', swap: 14, bh: 0.75, wf: 0.62, gey: 1, tip: '熔岩炎龍飛起來時怕弓箭，趴下來時怕破甲' },
  { name: '雷霆之巔', theme: 5, rows: 3, lvl: 14, boss: 'thunder', weak: 'bow', swap: 12, bh: 2.3, wf: 0.76, roul: 1, wind: 1, tip: '天空的頭目！雷霆巨鷹會劈雷、會颳風，弱點換得很快' },
  // 第五部：海底王國。sea 機關：trench 海溝＋大氣泡、whirl 漩渦、ink 噴墨汁（L 的說明在「海底的機關」）
  { name: '珊瑚前哨', theme: 6, sea: 1, how: 'sea1', rows: 3, rowZ: [7, 21, 29], slide: 1, red: 1, lvl: 15, df: 0.75, trench: 1, tip: '海溝沒有橋！讓小兵搭上大氣泡，兩邊的氣泡輪流開船' },
  { name: '沉船海灣', theme: 6, sea: 1, how: 'sea2', rows: 4, slide: 1, red: 1, lvl: 16, df: 1.45, pow: 1, roul: 1, whirl: 1, ink: 1, tip: '漩渦會把小兵捲走，怪物也會被捲；墨汁黏黏的，小兵會走很慢' },
  { name: '深海王宮', theme: 6, sea: 1, how: 'sea3', rows: 3, lvl: 15, boss: 'kraken', weak: 'ham', swap: 14, bh: 0.85, wf: 0.52, whirl: 1, tip: '章魚大王舉起觸手要壓下來，換到有箭頭的那一邊！' },
];
const DEF_CLASSIC = 18;   // 無盡守城只用前 18 關的地形，頭目關不放進去
const DEF_Z_BOSS = 34;  // 頭目站的位置（基地前面）
// 兵種相剋：🏹 弓箭手剋會飛的，🔨 破甲兵剋重甲；打錯了只剩一半力氣
const DEF_CLS = { bow: { name: '弓箭手', ico: '🏹' }, ham: { name: '破甲兵', ico: '🔨' } };
const DEF_ARMOR = { brute: 1, shield: 1, magma: 1, thrower: 1, crab: 1 };
function defClsMul(u, e) {
  if (!u.c) return 1;
  if (e.t === 'boss') return e.weak === u.c ? 3 : 0.5;
  if (e.fly) return u.c === 'bow' ? 2 : 0.5;
  if (DEF_ARMOR[e.k]) return u.c === 'ham' ? 2 : 0.5;
  return 1;
}
// 每隻頭目的招式：throw 丟東西（kind 是丟什麼）、stomp 踩地、summon 叫小怪；半血以後還會衝過來
const DEF_BOSS = {
  golem:    { throw: 'rock',     seq: ['throw', 'stomp', 'throw', 'summon'], sum: ['shield', 'shield', 'grunt', 'grunt', 'grunt'] },
  scorpion: { throw: 'poison',   seq: ['throw', 'summon', 'stomp', 'throw'], sum: ['runner', 'runner', 'runner', 'shield', 'runner'] },
  yeti:     { throw: 'ice',      seq: ['throw', 'summon', 'throw', 'stomp'], sum: ['eagle', 'eagle', 'eagle', 'shield'] },
  mech:     { throw: 'missile',  seq: ['throw', 'throw', 'summon', 'stomp'], sum: ['bomber', 'bomber', 'shield', 'shield'] },
  dragon:   { throw: 'fireball', seq: ['throw', 'summon', 'throw', 'stomp'], sum: ['bat', 'bat', 'bat', 'magma'] },
  thunder:  { throw: 'bolt',     seq: ['throw', 'summon', 'throw', 'stomp', 'throw'], sum: ['eagle', 'eagle', 'eagle', 'bomber'] },
  kraken:   { throw: 'ink',      seq: ['throw', 'tent', 'summon', 'throw', 'tent'], sum: ['jelly', 'crab', 'jelly', 'crab', 'jelly'] },   // tent：觸手壓住半邊的路
};

// 砲台一次射出一小隊（3 個人）。門是對「整隊」算的：
// ×2 讓整隊變兩倍，+6 讓整隊多 6 個人，所以隊伍越大，乘法門越划算。
const DEF_SQUAD = 3;
const DEF_K = { base: 1.6, flow: 1.0, steer: 0.9, ramp: 0.45, ex: 0.65, ls: 0.05, tz: 9, tw: 2.2, td: 0.5, bh: 6, stunK: 0.1, bw: 1, bramp: 80 }; // 平衡用的係數（模擬器會調）
function defApply(S, g) { return g.k === 'mul' ? S * g.v : g.k === 'add' ? S + g.v : g.k === 'kill' ? 0 : S; }
// 強化門：人數不變，但每個小兵變成兩倍強（算「戰力」時當 ×2）
function defPower(S, g) { return g.k === 'pow' ? S * 2 : defApply(S, g); }

// 遊戲裡每關的配置是固定的：從幾個種子裡挑一個「站在中間不動不划算」的
function genDefense(n, seed) {
  if (seed) return genDefense1(n, seed);
  let L = null;
  for (let k = 0; k < 24; k++) {
    L = genDefense1(n, n * 4241 + 77 + k * 7919);
    if (n === 1 || L.idleGain <= L.bestGain * (n === 2 ? 0.22 : 0.36)) break;
  }
  return L;
}
function genDefense1(n, seed) {
  const D = DSTAGES[n - 1];
  if (D.boss) return genBossStage(n, seed, D);
  const R = rng(seed);
  const pick = a => a[Math.floor(R() * a.length)];
  const gates = [];
  const rowZ = D.rowZ ? D.rowZ : D.rows === 1 ? [18] : D.rows === 2 ? [13, 24] : D.rows === 3 ? [11, 20, 29] : [9, 16.5, 24, 31.5];
  let slides = D.slide, reds = D.red, pows = D.pow || 0, rouls = D.roul || 0;
  rowZ.forEach((z, ri) => {
    // 每排 2～3 扇門，中間有空隙
    const cnt = D.rows === 1 ? 2 : R() < 0.5 ? 2 : 3;
    const xs = cnt === 2 ? [-1.9, 1.9] : [-2.7, 0, 2.7];
    const w = cnt === 2 ? 1.25 : 0.95;
    const opts = ri === 0 ? [{ k: 'mul', v: 2 }, { k: 'add', v: 4 }, { k: 'add', v: 5 }] : ri === 1 ? [{ k: 'mul', v: 2 }, { k: 'mul', v: 3 }, { k: 'add', v: 6 }, { k: 'add', v: 8 }] : [{ k: 'mul', v: 2 }, { k: 'mul', v: 3 }, { k: 'add', v: 10 }, { k: 'add', v: 15 }];
    xs.forEach((x, i) => {
      let g = n === 1 ? [{ k: 'mul', v: 2 }, { k: 'add', v: 5 }][i] : pick(opts);
      if (reds > 0 && i === cnt - 1 && ri > 0 && R() < 0.7) { g = { k: 'kill', v: 0 }; reds--; }
      else if (pows > 0 && ri >= D.rows - 2 && i === 0 && R() < 0.75) { g = { k: 'pow', v: 2 }; pows--; }
      const o = { t: 'gate', id: _uid++, x, w, z, k: g.k, v: g.v, pair: { used: false, n: 1 }, fade: 0, bump: 0, acc: 0 };
      if (slides > 0 && (g.k !== 'kill' || D.lvl >= 7) && i === 0 && R() < 0.8) { o.slide = { cx: 0, amp: 4.2 - w - 0.3, f: 0.6 + R() * 0.4, ph: R() * 6 }; slides--; }
      else if (rouls > 0 && ri >= 1 && i === Math.floor(cnt / 2) && g.k !== 'kill') {
        // 轉盤門：大獎和陷阱輪流出現
        const vals = ri === 1 ? [{ k: 'mul', v: 3 }, { k: 'add', v: 2 }, { k: 'kill', v: 0 }] : [{ k: 'mul', v: 4 }, { k: 'add', v: 4 }, { k: 'kill', v: 0 }];
        o.roul = { vals, per: 1.5, t: R() * 1.5, i: 0 }; o.k = vals[0].k; o.v = vals[0].v; rouls--;
      }
      gates.push(o);
    });
  });
  // 斷橋：雲海上只有木板橋，小兵要從橋上過
  if (D.gap) {
    const z = (rowZ[0] + rowZ[1]) / 2, sd = R() < 0.5 ? -1 : 1;
    gates.push({ t: 'dgap', id: _uid++, sky: 1, z: z - 1.3, len: 2.6, bridges: [{ cx: -2.2 * sd, w: 1.5, amp: 0, f: 1, ph: 0, x: -2.2 * sd }, { cx: 1.7 * sd, w: 1.4, amp: D.lvl >= 14 ? 1.1 : 0.6, f: 0.7 + R() * 0.3, ph: R() * 6, x: 1.6 * sd }] });
  }
  // 海溝：整條路斷了、沒有橋，兩邊的大氣泡輪流載小兵過去
  if (D.trench) gates.push(seaTrench((rowZ[0] + rowZ[1]) / 2 - 1.5, R() * 8));
  // 預期：好好瞄準時每秒能送出多少小兵
  const rate = 5;
  // 轉盤門算預期時用比較保守的那一格（+n），不然會把大獎當成常態
  for (const o of gates) if (o.roul) { o.k = o.roul.vals[1].k; o.v = o.roul.vals[1].v; }
  let best = 1;
  for (let x = -3.4; x <= 3.4; x += 0.2) best = Math.max(best, defPathGain(gates, x, 0));
  {
    // 門會動、會轉：用一段時間內的平均最佳路線來算，不然會高估
    let sum = 0;
    for (let t = 0; t < 10; t += 0.5) { let b = 1; for (let x = -3.4; x <= 3.4; x += 0.2) b = Math.max(b, defPathGain(gates, x, t)); sum += b; }
    best = Math.min(best, sum / 20);
  }
  for (const o of gates) if (o.roul) { o.k = o.roul.vals[0].k; o.v = o.roul.vals[0].v; }
  // 擋路的牆：放在最後一排門前面的中間，牆後面放一扇大門
  if (D.wall) {
    const zl = rowZ[rowZ.length - 1];
    gates.push({ t: 'dwall', id: _uid++, x: 0, w: 1.7, z: zl - 3.2, hp: 1, max: 1, hit: 0 });
  }
  // 站在中間（±0.6）不動能拿到多少
  let idle = 0;
  for (let t = 0; t < 10; t += 0.5) for (const x of [-0.6, 0, 0.6]) idle += defPathGain(gates, x, t) / 60;
  const E = rate * Math.pow(Math.min(best, 30), DEF_K.ex) * 0.75 * (D.bomb ? 0.9 : 1) * (D.wall ? 0.92 : 1);
  const lv = D.lvl;
  const lvE = lv <= 8 ? lv : 8 + (lv - 8) * 0.2;   // 火山關卡的難度主要來自火口和新怪物
  for (const o of gates) if (o.t === 'dwall') { o.hp = o.max = Math.round(E * (5 + lvE * 0.6)); }
  // 噴火口：放在門的排與排之間，噴火時小兵和怪物都會被燒
  for (let k = 0; k < (D.gey || 0); k++) {
    const z = k === 0 ? (rowZ[0] + rowZ[1]) / 2 : k === 1 ? (rowZ[rowZ.length - 1] + 38) / 2 : (rowZ[1] + rowZ[2]) / 2;
    gates.push({ t: 'geyser', id: _uid++, x: (R() * 2 - 1) * 2.6, z, per: 4.2 + R() * 1.4, ph: R() * 3, r: 1.15 });
  }
  return {
    n, name: D.name, theme: THEMES[D.theme], gates, E, lv, hot: !!THEMES[D.theme].hot,
    baseHp: Math.round(E * DEF_K.base * (26 + lvE * 2.2)),
    castle: 15,
    flow: E * DEF_K.flow * (D.df || 1) * (0.42 + lvE * DEF_K.ls),   // 怪物每秒的血量
    bomb: !!D.bomb || !!D.ink, wind: !!D.wind, bolt: !!D.bolt, airy: !!THEMES[D.theme].airy, tip: D.tip, idleGain: idle, bestGain: best,
    dur: 0, wet: !!THEMES[D.theme].wet, ink: !!D.ink, whirl: D.whirl ? rowZ.slice(1).map((z, i) => lerp(rowZ[i], z, 0.64)) : null,   // 漩渦只出現在兩排門中間（靠後面那一排，才不會被前面的門擋住）
  };
}

// 頭目關：左右兩條一樣的走廊（左邊弓箭手、右邊破甲兵），選哪邊只看頭目的弱點
function genBossStage(n, seed, D) {
  const R = rng(seed);
  const pick = a => a[Math.floor(R() * a.length)];
  const gates = [];
  const rowZ = D.rows === 2 ? [12, 23] : [10, 18.5, 27];
  const opts = [[{ k: 'mul', v: 2 }, { k: 'add', v: 5 }], [{ k: 'mul', v: 2 }, { k: 'mul', v: 3 }, { k: 'add', v: 8 }], [{ k: 'mul', v: 2 }, { k: 'mul', v: 3 }, { k: 'add', v: 12 }]];
  const mk = (x, w, z, k, v) => ({ t: 'gate', id: _uid++, x, w, z, k, v, pair: { used: false, n: 1 }, fade: 0, bump: 0, acc: 0 });
  rowZ.forEach((z, ri) => {
    const g = pick(opts[Math.min(ri, 2)]);
    for (const sd of [-1, 1]) {
      const o = mk(sd * 1.95, 1.2, z, g.k, g.v);
      if (D.roul && ri === rowZ.length - 1) {
        // 轉盤門：兩邊錯開半拍，總有一邊是好的
        const vals = [{ k: 'mul', v: 3 }, { k: 'add', v: 4 }, { k: 'kill', v: 0 }];
        o.roul = { vals, per: 1.6, t: sd < 0 ? 0 : 0.8, i: sd < 0 ? 0 : 1 }; o.k = vals[o.roul.i].k; o.v = vals[o.roul.i].v;
      }
      gates.push(o);
    }
  });
  // 兵種門：砲台一射出來就先過
  for (const [x, v] of [[-1.95, 'bow'], [1.95, 'ham']]) { const o = mk(x, 1.2, 4.6, 'cls', 0); o.v = v; gates.push(o); }
  let best = 1;
  for (const o of gates) if (o.roul) { o.k = o.roul.vals[1].k; o.v = o.roul.vals[1].v; }
  for (let x = -3.4; x <= 3.4; x += 0.2) best = Math.max(best, defPathGain(gates, x, 0));
  for (const o of gates) if (o.roul) { o.k = o.roul.vals[o.roul.i].k; o.v = o.roul.vals[o.roul.i].v; }
  for (let k = 0; k < (D.gey || 0); k++) gates.push({ t: 'geyser', id: _uid++, x: (R() < 0.5 ? -1 : 1) * 1.95, z: (rowZ[rowZ.length - 2] + rowZ[rowZ.length - 1]) / 2, per: 5 + R(), ph: R() * 3, r: 1.0 });
  const E = 5 * Math.pow(Math.min(best, 30), DEF_K.ex) * 0.75;
  const lvE = 8 + (D.lvl - 8) * 0.2;
  return {
    n, name: D.name, theme: THEMES[D.theme], gates, E, lv: D.lvl, hot: !!THEMES[D.theme].hot,
    baseHp: 1, castle: 15,
    flow: E * DEF_K.flow * DEF_K.bw * (D.wf || 0.6) * (0.42 + lvE * DEF_K.ls),
    bomb: false, wind: !!D.wind, bolt: false, airy: !!THEMES[D.theme].airy, tip: D.tip, idleGain: 0, bestGain: best, dur: 0,
    boss: D.boss, weak0: D.weak || 'ham', swap: D.swap || 0, homeZ: rowZ[rowZ.length - 1] + 2.5,
    bossHp: Math.round(E * DEF_K.base * DEF_K.bh * (26 + lvE * 2.2) * (D.bh || 1)),
    wet: !!THEMES[D.theme].wet, ink: false, whirl: D.whirl ? rowZ.slice(1).map((z, i) => lerp(rowZ[i], z, 0.64)) : null,
  };
}

// ---------- 無盡守城：打爆一座基地就換下一段，怪物越來越強，城破了才結束 ----------
// 段數照守城關卡的順序換地形和花樣，18 段之後在第 10–18 關之間輪流，難度一直往上加（頭目關不算在內）
function endlessStage(seg) { return seg <= DEF_CLASSIC ? seg : 10 + (seg - DEF_CLASSIC - 1) % (DEF_CLASSIC - 9); }
function endlessK(seg) { return 0.85 * Math.pow(1.15, seg - 1); }   // 強化卡是乘上去的，怪物也要用乘的才追得上
function defEndlessLevel(seg) {
  const L = genDefense(endlessStage(seg));
  const k = endlessK(seg);
  L.flow *= k;
  L.baseHp = Math.round(L.baseHp * k);
  return L;
}
function defNextSeg() {
  const E = G.endless;
  E.seg++; E.t0 = G.t;
  if (fxOn()) FX.bossdie({ x: 0, z: DEF_Z_BASE, r: 3, h: 4, k: 'base' });
  const L = defEndlessLevel(E.seg);
  G.L = L;
  // 舊的門、牆、砲擊換成新的一段；還在路上的怪物留著（不會因為換段就喘一口氣），小兵衝進基地算勝利
  G.objs = L.gates.concat(G.objs.filter(o => o.t === 'en' && !o.dead));
  G.units.length = 0;
  G.base = { t: 'base', hp: L.baseHp, max: L.baseHp, hit: 0, rage: false, x: 0, z: DEF_Z_BASE };
  G.castle = Math.min(G.castleMax, G.castle + 4);   // 打下一座基地，城修好一點
  G.spawnAcc = 0; G.waveN = 0; G.bombT = 9; G.gust = null; G.windT = 5; G.boltT = 4;
  if (E.seg % 2 === 1) G.cardT = Math.min(G.cardT, 2);   // 每兩段馬上給一張強化卡當獎勵
  G.shake = 1;
  emit('dseg', E.seg);
}

// 從 x 直直往前，一隊會變成原本的幾倍（看當下門的位置）
function defPathGain(gates, x, t) {
  let S = DEF_SQUAD;
  for (const g of gates) if (g.t === 'dtrench' && !seaDocks(g, t).some(b => b.on && Math.abs(x - b.x) <= SEA.dockW)) return 0;
  for (const g of gates) if (g.t === 'dgap' && !g.bridges.some(b => Math.abs(x - (b.cx + b.amp * Math.sin(t * b.f + b.ph))) <= b.w)) return 0;
  const gs = gates.filter(g => g.t === 'gate').sort((a, b) => a.z - b.z);
  for (const g of gs) {
    const gx = g.slide ? g.slide.cx + g.slide.amp * Math.sin(t * g.slide.f + g.slide.ph) : g.x;
    if (Math.abs(x - gx) <= g.w) S = defPower(S, g);
  }
  return S / DEF_SQUAD;
}

function newDefense(n, opts) {
  opts = opts || {};
  const L = opts.endless ? defEndlessLevel(1) : genDefense(n, opts.seed);
  const up = Object.assign({ rate: 0, wall: 0, power: 0, giant: 0, card: 0 }, opts.up || {});
  G = {
    mode: 'defense', s: n, L, st: 'play', t: 0, dist: 0, spd: 0, scroll: false,
    px: 0, tx: 0, vx: 0,
    units: [], objs: L.gates.slice(), parts: [], floats: [], fx: [], decals: [], q: [], bullets: [], sold: [],
    fireAcc: 0, rate: 5 * (1 + up.rate * 0.05), pow: 1 + up.power * 0.06,
    castle: L.castle + up.wall * 2, castleMax: L.castle + up.wall * 2,
    base: { t: 'base', hp: L.baseHp, max: L.baseHp, hit: 0, rage: false, x: 0, z: DEF_Z_BASE },
    spawnAcc: 0, waveT: 2.5, waveN: 0, giant: 0, giantMax: Math.round(90 * (1 - 0.06 * up.giant)), sqId: 0,
    shake: 0, flash: 0, kills: 0, sent: 0, peak: 0, endT: 0, sim: !!opts.sim,
    rule: 'none', N: 0, lost: 0,
    endless: opts.endless ? { seg: 1, t0: 0 } : null,
    squadN: DEF_SQUAD, card: null, cardT: 18 - up.card * 3, cards: 0, picked: [], bombT: 9, gust: null, windT: 5, boltT: 4, whirlT: 6, freeze: 0, twin: 0,
    boss: null,
  };
  if (L.boss) {
    const B = BOSSES[L.boss];
    G.boss = { t: 'boss', id: _uid++, k: L.boss, x: 0, z: DEF_Z_BOSS, hp: L.bossHp, max: L.bossHp, r: B.r, h: B.h, phase: 1, hit: 0, ph: 0, intro: 2.2, dead: 0, atk: 0, atkT: 5, mi: 0, weak: L.weak0, swapT: L.swap, stomp: null, charge: null, stun: 0, sway: Math.random() * 6, dmgT: 0 };
    G.objs.push(G.boss);
    emit('dbossin', G.boss);
  }
  return G;
}

function defEnemy(k, x, z, hp) {
  const K = ENEMIES[k];
  return { t: 'en', id: _uid++, k, art: K.art || k, x, z, hp, max: hp, r: K.r, h: K.h, spd: K.spd * 0.62 + 0.4, mass: 1, ph: Math.random() * 6, hit: 0, dead: 0, pow: k === 'brute' ? 4 : k === 'shield' || k === 'magma' || k === 'crab' ? 2 : 1, fly: K.fly };
}

// 一波怪物：總血量依時間與關卡增加
function defWave() {
  const L = G.L, lv = L.lv;
  G.waveN++;
  // 頭目關越拖越難：小怪一直變多（打得慢就守不住）
  const ramp = L.boss ? 1 + Math.min(1.6, G.t / DEF_K.bramp) + (G.boss && G.boss.phase > 1 ? 0.2 : 0) : 1 + Math.min(DEF_K.ramp, (G.t - (G.endless ? G.endless.t0 : 0)) / 120) + (G.base.rage || (G.boss && G.boss.phase > 1) ? 0.25 : 0);
  const hpBudget = L.flow * G.waveT * ramp;
  const kinds = [];
  let w = 0;
  const add = (k, hk) => { kinds.push(k); w += hk; };
  if (L.boss) {
    // 頭目關：空中一波、重甲一波輪流來，兵種要跟著換
    if (G.waveN % 2) { for (let i = 2 + Math.floor(Math.random() * 2); i > 0; i--) add(L.hot ? 'bat' : L.wet ? 'jelly' : 'eagle', 1); }
    else if (L.wet) { add('crab', 3); if (G.waveN % 4 === 0) add('brute', 8); else if (Math.random() < 0.5) add('crab', 3); }
    else { add('shield', 3); if (G.waveN % 4 === 0) add('brute', 8); else if (Math.random() < 0.5) add('shield', 3); }
  }
  const big = !L.boss && lv >= 2 && G.waveN % 3 === 0;
  if (big) add('brute', 8);
  if (!L.boss && lv >= 3 && Math.random() < 0.5) add('shield', 3);
  if (!L.boss && lv >= 4 && Math.random() < 0.4) add('splitter', 3);
  if (L.boss) { /* 上面已經配好了 */ }
  else if (L.airy) {
    for (let i = 1 + Math.floor(Math.random() * 2); i > 0; i--) add('eagle', 1);
    if (Math.random() < 0.3) add('healer', 2);
  }
  if (L.hot) {
    for (let i = 1 + Math.floor(Math.random() * 2); i > 0; i--) add('bat', 1);
    if (lv >= 10 && Math.random() < 0.35) add('healer', 2);
    if (Math.random() < 0.35) add('magma', 3);
  }
  if (L.wet && !L.boss) {
    for (let i = 1 + Math.floor(Math.random() * 2); i > 0; i--) add('jelly', 1);
    if (Math.random() < 0.5) add('crab', 3);
    add('puffer', 2);
  }
  const nSmall = L.boss ? 3 + Math.floor(Math.random() * 2) : 4 + Math.floor(Math.random() * 3) + Math.floor(Math.min(lv, 8) / 2);   // 後面的關卡怪物比較少、比較壯，不會一大群漏過去
  for (let i = 0; i < nSmall; i++) add(Math.random() < 0.25 && lv >= 2 ? 'runner' : 'grunt', 1);
  const unit = hpBudget / w;
  // 左右輪流來，偶爾從中間：站著不動一定會漏
  const side = G.waveN % 2 ? 1 : -1;
  const cx = G.waveN % 5 === 0 ? (Math.random() - 0.5) * 1.2 : side * (2.4 + Math.random() * 1.0);
  kinds.forEach((k, i) => {
    const hk = k === 'brute' ? 8 : k === 'shield' || k === 'splitter' || k === 'magma' || k === 'crab' ? 3 : k === 'healer' || k === 'puffer' ? 2 : 1;
    const x = clamp(cx + (Math.random() - 0.5) * 1.8, -PX_MAX, PX_MAX);
    G.objs.push(defEnemy(k, x, DEF_Z_BASE - 2 - (i % 4) * 0.9 - Math.random(), Math.max(1, Math.round(unit * hk))));
  });
  emit('dwave', { n: G.waveN });
}

// 巨魔兵：基地半血時派出來，很耐打，撞到城扣很多
function defBoss() {
  if (G.L.lv < 2) return;
  const o = defEnemy(G.L.hot ? 'magma' : 'brute', (Math.random() - 0.5) * 2, DEF_Z_BASE - 2.5, Math.round(G.L.E * (5 + G.L.lv * 0.8)));
  o.h *= G.L.hot ? 2.6 : 1.9; o.r *= G.L.hot ? 2.3 : 1.7; o.pow = 6; o.spd *= 0.7; o.boss = 1;
  G.objs.push(o);
  emit('dboss', o);
}

function defFireUnit(giant, sq, k) {
  if (G.units.length >= DEF_UNIT_CAP && !giant) return;
  const off = k == null ? 0 : (k - (G.squadN - 1) / 2) * 0.32;
  const u = { x: G.px + off + (Math.random() - 0.5) * 0.12, vx: (Math.random() - 0.5) * 0.4, z: DEF_Z_CANNON + 0.6 - (k || 0) % 2 * 0.25, ph: Math.random() * 6, v: (Math.random() * 3) | 0, gates: 0, pop: 0.6, sq };
  if (giant) { u.giant = 1; u.hp = 24 * G.pow; u.r = 0.62; u.spd = 4.2; }
  else { u.hp = G.pow; u.r = 0.22; u.spd = DEF_UNIT_SPD; }
  G.units.push(u);
  if (sq) sq.size++;
  G.sent++;
  return u;
}
// 一次射一隊
function defFireSquad() {
  const sq = { id: ++G.sqId, size: 0, used: 0 };
  let n = 0;
  for (let k = 0; k < G.squadN; k++) if (defFireUnit(false, sq, k)) n++;
  return n;
}

function defLaunchGiant() {
  if (G.mode !== 'defense' || G.st !== 'play' || G.giant < G.giantMax) return false;
  G.giant = 0;
  defFireUnit(true);
  emit('giant');
  return true;
}

function defStep(dt, input) {
  if (G.st === 'win' || G.st === 'lost') return;
  G.t += dt;
  if (input && input.abs != null) G.tx = clamp(input.abs, -PX_MAX, PX_MAX);
  G.px += clamp(G.tx - G.px, -12 * dt, 12 * dt);
  if (G.st !== 'play') {
    G.endT -= dt;
    if (G.endT <= 0) G.st = G.st === 'lose' ? 'lost' : 'win';
    if (G.st === 'win') emit('win');
    if (G.boss) { const b = G.boss; b.ph += dt; if (b.hit > 0) b.hit -= dt; if (b.atk > 0) b.atk -= dt; }
    stepFx(dt);
    defUnitsMove(dt, true);
    return;
  }
  // 強化卡：選的時候遊戲停住
  if (G.card) return;
  G.cardT -= dt;
  if (G.cardT <= 0 && G.cards < (G.endless ? 4 + Math.floor((G.endless.seg - 1) / 2) : 4)) { G.cardT = 24; defCardOffer(); return; }
  // 轉盤門
  for (const o of G.objs) if (o.t === 'gate' && o.roul) {
    const r = o.roul; r.t += dt;
    if (r.t >= r.per) { r.t -= r.per; r.i = (r.i + 1) % r.vals.length; o.k = r.vals[r.i].k; o.v = r.vals[r.i].v; o.bump = 0.4; }
  }
  // 基地砲擊：紅圈預告，落下時炸掉圈裡的小兵
  if (G.L.bomb) {
    G.bombT -= dt;
    if (G.bombT <= 0) {
      G.bombT = Math.max(4.5, 7.5 - G.L.lv * 0.25) * (G.base.rage ? 0.8 : 1);
      // 瞄準小兵最多的地方
      let bx = G.px, bz = 14 + Math.random() * 14, cnt = 0;
      for (let k = 0; k < G.units.length; k += 2) { const u = G.units[k]; if (u.z > 6 && u.z < 34) { let c = 0; for (let j = 0; j < G.units.length; j += 3) { const w = G.units[j]; if (Math.abs(w.x - u.x) < 1.4 && Math.abs(w.z - u.z) < 2) c++; } if (c > cnt) { cnt = c; bx = u.x; bz = u.z - 2; } } }
      const T = 1.7;
      G.objs.push({ t: 'lob', id: _uid++, kind: G.L.ink ? 'ink' : 'missile', sx: 0, sz: DEF_Z_BASE - 1, sh: 5, tx: clamp(bx, -PX_MAX, PX_MAX), tz: clamp(bz, 6, 34), T, age: 0, rad: G.L.ink ? SEA.inkR : 1.25, x: 0, z: DEF_Z_BASE - 1, h: 5, def: 1 });
      emit(G.L.ink ? 'dink' : 'dbomb');
    }
  }
  for (let i = G.objs.length - 1; i >= 0; i--) {
    const o = G.objs[i];
    if (o.t !== 'lob' || !o.def) continue;
    o.age += dt;
    const q = Math.min(1, o.age / o.T);
    o.x = lerp(o.sx, o.tx, q); o.z = lerp(o.sz, o.tz, q); o.h = lerp(o.sh, 0, q) + 6 * q * (1 - q);
    if (o.age >= o.T) {
      G.objs.splice(i, 1);
      if (o.kind === 'ink') { seaInkLand(o); continue; }
      if (fxOn()) FX.boom(o.tx, o.tz, o.rad * 0.8, true);
      emit('land', o);
      const U = G.units;
      for (let k = U.length - 1; k >= 0; k--) { const u = U[k]; if (Math.hypot(u.x - o.tx, (u.z - o.tz) * 0.8) < o.rad) { if (u.giant) { u.hp -= 8 * G.pow; if (u.hp > 0) continue; } U.splice(k, 1); defUnitGone(u); } }
    }
  }
  // 強風：箭頭預告，接著把場上的小兵吹向一邊
  if (G.L.wind) {
    const gu = G.gust;
    if (!gu) { G.windT -= dt; if (G.windT <= 0) { G.gust = { dir: Math.random() < 0.5 ? -1 : 1, warn: 1.3, push: 2.0 }; emit('gustwarn', G.gust); } }
    else if (gu.warn > 0) { gu.warn -= dt; if (gu.warn <= 0) emit('gust', gu); }
    else {
      gu.push -= dt;
      for (const u of G.units) if (!u.giant) u.x = clamp(u.x + gu.dir * 1.3 * dt, -ROAD + 0.3, ROAD - 0.3);
      if (gu.push <= 0) { G.gust = null; G.windT = 5 + Math.random() * 3; }
    }
  }
  // 雷擊：藍圈預告，劈下來時圈裡的小兵和怪物都會被劈到
  if (G.L.bolt) {
    G.boltT -= dt;
    if (G.boltT <= 0) {
      G.boltT = 3.2 + Math.random() * 1.6;
      const u = G.units.length ? G.units[Math.floor(Math.random() * G.units.length)] : null;
      const x = clamp(u ? u.x + (Math.random() - 0.5) * 1.5 : (Math.random() - 0.5) * 6, -PX_MAX, PX_MAX);
      const z = clamp(u ? u.z + 3 + Math.random() * 4 : 12 + Math.random() * 18, 6, 36);
      G.objs.push({ t: 'bolt', id: _uid++, x, z, r: 1.25, warn: 1.25, flash: 0 });
      emit('boltwarn');
    }
  }
  for (let i = G.objs.length - 1; i >= 0; i--) {
    const o = G.objs[i];
    if (o.t !== 'bolt') continue;
    if (o.warn > 0) {
      o.warn -= dt;
      if (o.warn <= 0) {
        o.flash = 0.28; emit('zap', o);
        if (fxOn()) FX.boom(o.x, o.z, 0.8, true);
        const U = G.units;
        for (let k = U.length - 1; k >= 0; k--) { const u = U[k]; if (Math.hypot(u.x - o.x, (u.z - o.z) * 0.8) < o.r) { if (u.giant) { u.hp -= 6 * G.pow; if (u.hp > 0) continue; } U.splice(k, 1); defUnitGone(u); } }
        for (const e of G.objs) if (e.t === 'en' && !e.dead && Math.hypot(e.x - o.x, (e.z - o.z) * 0.8) < o.r + e.r * 0.4) { e.hp -= e.max * 0.9; e.hit = 0.1; }
      }
    } else { o.flash -= dt; if (o.flash <= 0) G.objs.splice(i, 1); }
  }
  if (G.L.wet) seaStep(dt);
  for (const o of G.objs) if (o.t === 'dgap') for (const b of o.bridges) b.x = b.cx + b.amp * Math.sin(G.t * b.f + b.ph);
  if (G.freeze > 0) G.freeze -= dt;
  if (G.twin > 0) G.twin -= dt;
  // 牆：被打破就消失
  for (let i = G.objs.length - 1; i >= 0; i--) { const o = G.objs[i]; if (o.t === 'dwall') { if (o.hit > 0) o.hit -= dt; if (o.hp <= 0) { G.objs.splice(i, 1); emit('wallbreak', o); if (fxOn()) FX.wallbreak(o); } } }
  // 發射：每次一小隊
  G.fireAcc += dt * G.rate / DEF_SQUAD * (G.twin > 0 ? 2 : 1);   // 每秒幾隊不變；強化卡加的是每隊人數
  let shots = 0;
  while (G.fireAcc >= 1) { G.fireAcc -= 1; shots += defFireSquad(); G.giant = Math.min(G.giantMax, G.giant + G.squadN); }
  if (shots) emit('dshot', { n: shots });
  // 門移動、噴火口
  for (const o of G.objs) if (o.t === 'gate') {
    if (o.slide) o.x = o.slide.cx + o.slide.amp * Math.sin(G.t * o.slide.f + o.slide.ph);
    if (o.bump > 0) o.bump = Math.max(0, o.bump - dt * 5);
  } else if (o.t === 'geyser') {
    const c = (G.t + o.ph) % o.per, idx = Math.floor((G.t + o.ph) / o.per);
    o.erupt = c > o.per - 0.75; o.warn = !o.erupt && c > o.per - 1.9;
    if (o.erupt) {
      if (o.killC !== idx) { o.killC = idx; emit('geyser', o); }
      const U = G.units;
      for (let k = U.length - 1; k >= 0; k--) {
        const u = U[k];
        if (Math.abs(u.x - o.x) < o.r && Math.abs(u.z - o.z) < o.r) {
          if (u.giant) { u.hp -= 6 * dt * G.pow; if (u.hp > 0) continue; }
          U.splice(k, 1); defUnitGone(u);
        }
      }
      for (const e of G.objs) if (e.t === 'en' && !e.dead && Math.abs(e.x - o.x) < o.r + e.r * 0.5 && Math.abs(e.z - o.z) < o.r + e.r * 0.5) e.hp -= e.max * 1.3 * dt, e.hit = 0.08;
    }
  } else if (o.t === 'pool') {
    o.life -= dt;
    if (o.ink) continue;   // 墨汁不會打倒小兵，只會讓小兵走很慢（defUnitsMove）
    const U = G.units;
    for (let k = U.length - 1; k >= 0; k--) { const u = U[k]; if (!u.giant && Math.abs(u.x - o.x) < o.r && Math.abs(u.z - o.z) < o.r * 0.8) { U.splice(k, 1); defUnitGone(u); } }
  }
  for (let i = G.objs.length - 1; i >= 0; i--) if (G.objs[i].t === 'pool' && G.objs[i].life <= 0) G.objs.splice(i, 1);
  // 砲台的護城機槍：自動打靠近城、又在砲台前面的怪（所以砲台要移過去）
  G.tAcc = (G.tAcc || 0) + dt;
  if (G.tAcc >= 0.25) {
    G.tAcc -= 0.25;
    let tgt = null, tz = 1e9;
    for (const e of G.objs) if (e.t === 'en' && !e.dead && e.z < DEF_K.tz && Math.abs(e.x - G.px) < DEF_K.tw) { const k = e.z - (e.fly ? 4 : 0); if (k < tz) { tz = k; tgt = e; } }   // 會飛的優先打
    if (tgt) {
      tgt.hp -= G.L.E * DEF_K.td * 0.25 * G.pow; tgt.hit = 0.08;
      G.tShot = { x: tgt.x, z: tgt.z, t: 0.12 };
      emit('dturret', tgt);
      if (fxOn()) FX.add({ k: 'spark', x: tgt.x, z: tgt.z, h: 0.6, life: 0.1, size: 0.6, fl: 'y', rot: Math.random() * 3 });
    }
  }
  if (G.tShot) { G.tShot.t -= dt; if (G.tShot.t <= 0) G.tShot = null; }
  // 怪物出生
  G.waveT = Math.max(3.0, 3.8 - G.L.lv * 0.07);   // 左右輪流，間隔太短砲台會來不及兩邊跑
  G.spawnAcc += dt;
  if (G.spawnAcc >= G.waveT) { G.spawnAcc -= G.waveT; defWave(); }
  if (G.boss) { defBossStep(dt); if (G.st !== 'play') return; }
  defUnitsMove(dt, false);
  // 怪物前進
  const O = G.objs;
  for (let i = O.length - 1; i >= 0; i--) {
    const o = O[i];
    if (o.t !== 'en') continue;
    if (o.hit > 0) o.hit -= dt;
    if (o.hp <= 0 && !o.dead) { o.dead = 1; G.kills++; emit('kill', o); if (fxOn()) FX.kill(o); if (o.k === 'magma') O.push({ t: 'pool', id: _uid++, x: o.x, z: o.z, r: 1.0, life: 3 }); }
    if (o.dead) { O.splice(i, 1); continue; }
    if (o.k === 'healer') {
      o.healT = (o.healT == null ? 2 : o.healT) - dt;
      if (o.healT <= 0) {
        o.healT = 2.6; o.atk = 0.4;
        for (const e of O) if (e.t === 'en' && !e.dead && e !== o && e.hp < e.max && Math.abs(e.x - o.x) < 3.5 && Math.abs(e.z - o.z) < 4) e.hp = Math.min(e.max, e.hp + e.max * 0.15);
        emit('enheal', o);
        if (fxOn()) FX.add({ k: 'ring', x: o.x, z: o.z, life: 0.6, size: 3.5, col: '120,255,140' });
      }
      if (o.atk > 0) o.atk -= dt;
    }
    if (G.freeze > 0 && !o.boss) { o.hit = Math.max(o.hit, 0.02); continue; }   // 冰凍：怪物停住
    if (o.k === 'puffer') seaPuffer(o, dt);
    o.z -= o.spd * (o.wh > 0 ? 0.25 : 1) * dt;
    o.ph += dt * (5 + o.spd);
    // 看到附近有小兵就衝過去打（兩邊的人會撞在一起）
    let tx = null, bd = 1e9;
    for (let k = 0; k < G.units.length; k += 3) {
      const u = G.units[k], dz = o.z - u.z, dx = u.x - o.x;
      if (dz < -0.5 || dz > 5) continue;
      const dd = Math.abs(dx) + dz * 0.5;
      if (Math.abs(dx) < DEF_K.steer && dd < bd) { bd = dd; tx = u.x; }
    }
    if (tx != null) o.x += clamp(tx - o.x, -1, 1) * 1.6 * dt;
    else o.x += Math.sin(G.t * 0.8 + o.id) * 0.25 * dt;
    if (o.z <= 0.2) {
      O.splice(i, 1);
      G.castle -= o.pow;
      G.shake = Math.max(G.shake, 0.35 + o.pow * 0.05);
      G.flash = Math.max(G.flash, 0.5);
      floatText(o.x, 0.6, 1.4, '−' + o.pow, '#ff6b6b', 1);
      if (fxOn()) FX.crowdHit(o, o.pow);
      emit('castlehit', { pow: o.pow });
      if (G.castle <= 0) { G.castle = 0; G.st = 'lose'; G.endT = 1.8; emit('lose'); return; }
    }
  }
  if (G.base.hit > 0) G.base.hit -= dt;
  stepFx(dt);
}

function defUnitGone(u) { if (u.sq) u.sq.size = Math.max(0, u.sq.size - 1); }

function defUnitsMove(dt, endOnly) {
  const U = G.units, O = G.objs;
  const gates = O.filter(o => o.t === 'gate');
  const ens = O.filter(o => o.t === 'en' && !o.dead);
  const sea = G.L.wet && !endOnly, trench = sea && O.find(o => o.t === 'dtrench'), inks = sea ? O.filter(o => o.t === 'pool' && o.ink) : null;
  const tent = sea && G.boss && G.boss.tent && G.boss.tent.t <= 0 && G.boss.tent.down > 0 ? G.boss.tent : null;
  for (let i = U.length - 1; i >= 0; i--) {
    const u = U[i];
    const z0 = u.z;
    if (u.rd) seaRide(u, trench, dt);   // 在大氣泡裡：跟著氣泡走
    else u.z += u.spd * (sea && !u.giant && inks.some(o => Math.abs(u.x - o.x) < o.r && Math.abs(u.z - o.z) < o.r * 0.9) ? SEA.inkSlow : 1) * dt;
    if (u.vx) { u.x = clamp(u.x + u.vx * dt, -ROAD + 0.3, ROAD - 0.3); u.vx *= Math.pow(0.5, dt); }
    u.ph += dt * 12;
    if (u.pop > 0) u.pop = Math.max(0, u.pop - dt * 3);
    if (endOnly) { if (u.z > DEF_Z_BASE + 2) U.splice(i, 1); continue; }
    // 穿過門
    if (!u.giant) for (let k = 0; k < gates.length; k++) {
      const g = gates[k];
      if (z0 < g.z && u.z >= g.z && Math.abs(u.x - g.x) <= g.w && !(u.gates & (1 << k))) {
        u.gates |= 1 << k;
        if (g.k === 'kill') { U.splice(i, 1); defUnitGone(u); emit('unitdie'); if (fxOn() && Math.random() < 0.4) FX.add({ k: 'spark', x: u.x, z: g.z, h: 0.6, life: 0.12, size: 0.6, fl: 'o', rot: 0 }); break; }
        if (g.k === 'cls') {
          if (!u.c) { u.c = g.v; u.pop = Math.max(u.pop, 0.5); if (!G.sim && G.t - (g.ftT || -9) > 1.2) { g.ftT = G.t; g.bump = 0.5; emit('dcls', g); } }
          continue;
        }
        if (g.k === 'pow') { u.hp *= 2; u.pw = (u.pw || 0) + 1; if (!G.sim && G.t - (g.ftT || -9) > 0.9) { g.ftT = G.t; g.bump = 0.6; floatText(g.x, g.z, 3.3, '變強！', '#ffe066', 0.55); } continue; }
        const sq = u.sq;
        if (!sq || (sq.used & (1 << k))) continue;   // 這一隊已經算過這扇門了
        sq.used |= 1 << k;
        const before = sq.size;
        const extra = Math.max(0, Math.round(defApply(before, g)) - before);
        let made = 0;
        for (let c = 0; c < extra && U.length < DEF_UNIT_CAP; c++) {
          const nu = { x: clamp(u.x + ((c % 6) - 2.5) * 0.3, g.x - g.w + 0.1, g.x + g.w - 0.1), vx: (Math.random() - 0.5) * 1.4, z: u.z + 0.05 + Math.floor(c / 6) * 0.3, ph: Math.random() * 6, v: (Math.random() * 3) | 0, gates: u.gates, pop: 1, hp: u.hp, r: u.r, spd: u.spd, sq };
          if (u.c) nu.c = u.c;
          if (u.pw) nu.pw = u.pw;
          U.push(nu); made++;
        }
        sq.size += made;
        if (made > 0) { g.bump = 0.6; emit('mult', { g }); if (!G.sim && G.t - (g.ftT || -9) > 0.9) { g.ftT = G.t; floatText(g.x, g.z, 3.3, `${before}→${before + made}`, '#ffffff', 0.55); } }
      }
    }
    if (U[i] !== u) continue;
    // 斷橋：沒走在木板橋上就掉下去
    if (!endOnly && !u.giant) {
      let fell = false;
      for (const o of O) if (o.t === 'dgap' && u.z > o.z && u.z < o.z + o.len && !o.bridges.some(b => Math.abs(u.x - b.x) <= b.w)) { fell = true; break; }
      if (fell) { U.splice(i, 1); defUnitGone(u); if (Math.random() < 0.05) emit('fall'); continue; }
    }
    // 海溝：搭上岸邊的大氣泡才過得去，沒搭到就掉下去
    if (trench && !u.giant && !u.rd && u.z > trench.z - SEA.shore && u.z < trench.z + trench.len) {
      const k = trench.docks.findIndex(b => b.on && Math.abs(u.x - b.x) <= SEA.dockW);
      if (k >= 0 && z0 < trench.z) seaBoard(u, trench, k);
      else if (u.z > trench.z) { U.splice(i, 1); defUnitGone(u); if (Math.random() < 0.06) emit('fall'); if (fxOn() && Math.random() < 0.3) FX.swallow(u); continue; }
    }
    // 撞到牆：把力氣都打在牆上
    if (!endOnly) {
      let wall = null;
      for (const o of O) if (o.t === 'dwall' && o.hp > 0 && z0 < o.z && u.z >= o.z - 0.1 && Math.abs(u.x - o.x) <= o.w + u.r) { wall = o; break; }
      if (wall) { const d = Math.min(u.hp, wall.hp); wall.hp -= d; wall.hit = 0.08; U.splice(i, 1); defUnitGone(u); continue; }
    }
    // 頭目關：過了最後一排門，小兵會自己往頭目那邊靠（頭目衝過來時也一樣）
    const bs = G.boss;
    if (bs && !bs.dead && u.z > Math.min(G.L.homeZ, bs.z - 8)) u.x += clamp(bs.x - u.x, -1, 1) * 3.2 * dt;
    // 撞到怪物
    let hitE = null;
    for (const e of ens) {
      if (e.dead) continue;
      if (Math.abs(e.z - u.z) < 0.45 + e.r * 0.4 && Math.abs(e.x - u.x) < e.r + u.r) { hitE = e; break; }
    }
    if (hitE) {
      // 兵種相剋：打得贏的一個抵兩個，打不贏的只剩一半
      const m = u.c ? defClsMul(u, hitE) : 1;
      const d = Math.min(u.hp * m, hitE.hp);
      hitE.hp -= d; u.hp -= d / m; hitE.hit = 0.08;
      if (m > 1 && !G.sim && Math.random() < 0.08) floatText(hitE.x, hitE.z, hitE.h + 0.4, '剋！', u.c === 'bow' ? '#7dffb0' : '#ffb080', 0.45);
      if (hitE.hp <= 0.001) {
        hitE.dead = 1; G.kills++;
        emit('kill', hitE);
        if (fxOn()) FX.kill(hitE);
        if (hitE.k === 'magma') G.objs.push({ t: 'pool', id: _uid++, x: hitE.x, z: hitE.z, r: 1.0, life: 3 });
        if (hitE.k === 'splitter') for (let c = 0; c < 3; c++) G.objs.push(defEnemy('mini', clamp(hitE.x + (c - 1) * 0.7, -PX_MAX, PX_MAX), hitE.z + 0.4, Math.max(1, Math.round(hitE.max * 0.25))));
      }
      if (u.hp <= 0.001) { U.splice(i, 1); defUnitGone(u); continue; }
    }
    // 打到頭目（章魚大王的觸手趴在地上的時候，打觸手也算）
    if (bs && !bs.dead && (Math.abs(u.z - bs.z) < 0.5 + bs.r * 0.35 && Math.abs(u.x - bs.x) < bs.r * 0.85 + u.r || tent && u.z > SEA.tentZ0 && u.z < SEA.tentZ1 && Math.abs(u.x - tent.x) < 0.75 + u.r)) {
      let m = defClsMul(u, bs);
      if (bs.stun > 0) m *= 1.5;
      const d = u.hp * m;
      bs.hp -= d; bs.hit = 0.08;
      U.splice(i, 1); defUnitGone(u);
      emit('bosshit', { d, m, giant: !!u.giant });
      if (!G.sim) {
        bs.dmgT += d;
        if (G.t - (bs.ftT || -9) > 0.5) { bs.ftT = G.t; floatText(bs.x + (Math.random() - 0.5) * bs.r, bs.z, bs.h * 0.7, (m >= 3 ? '弱點！−' : '−') + fmtNum(Math.round(bs.dmgT)), m >= 3 ? '#ffe14f' : m < 1 ? '#b8c0d0' : '#ffffff', m >= 3 ? 0.7 : 0.5); bs.dmgT = 0; }
        if (fxOn() && Math.random() < (u.giant ? 1 : 0.15)) FX.add({ k: 'spark', x: u.x, z: bs.z - 0.6, h: 0.5 + Math.random() * bs.h * 0.6, life: 0.12, size: u.giant ? 2 : 0.8, fl: m >= 3 ? 'y' : 'o', rot: Math.random() * 3 });
      }
      if (!bs.phase2 && bs.hp <= bs.max * 0.5) { bs.phase2 = 1; bs.phase = 2; bs.atkT = Math.min(bs.atkT, 1.5); emit('brage', bs); }
      if (bs.hp <= 0 && G.st === 'play') { defBossDie(); return; }
      continue;
    }
    // 打到基地（頭目關的基地有頭目的護盾，打不動）
    if (bs && u.z >= DEF_Z_BASE - 1.2) {
      U.splice(i, 1); defUnitGone(u);
      if (fxOn() && Math.random() < 0.1) FX.add({ k: 'spark', x: u.x, z: DEF_Z_BASE - 1.4, h: 0.5 + Math.random() * 2.5, life: 0.12, size: 0.6, fl: 'c', rot: Math.random() * 3 });
      continue;
    }
    if (u.z >= DEF_Z_BASE - 1.2) {
      const b = G.base;
      b.hp -= u.hp; b.hit = 0.1;
      U.splice(i, 1); defUnitGone(u);
      emit('basehit', { d: u.hp, giant: !!u.giant });
      if (fxOn() && Math.random() < (u.giant ? 1 : 0.2)) FX.add({ k: 'spark', x: u.x, z: DEF_Z_BASE - 1.4, h: 0.5 + Math.random() * 2.5, life: 0.12, size: u.giant ? 2 : 0.8, fl: 'y', rot: Math.random() * 3 });
      if (u.giant && fxOn()) FX.boom(u.x, DEF_Z_BASE - 1.4, 1.2);
      if (!b.rage && b.hp < b.max * 0.5) { b.rage = true; emit('baserage'); defBoss(); }
      if (b.hp <= 0 && G.st === 'play' && G.endless) { defNextSeg(); return; }
      if (b.hp <= 0 && G.st === 'play') {
        b.hp = 0; G.st = 'winning'; G.endT = 2.6; G.shake = 1.2;
        for (const e of G.objs) if (e.t === 'en' && !e.dead) { e.dead = 1; if (fxOn()) FX.kill(e); }
        if (fxOn()) { FX.bossdie({ x: 0, z: DEF_Z_BASE, r: 3, h: 4, k: 'base' }); }
        emit('bossdie', b);
      }
    }
  }
  G.N = U.length;
  if (G.N > G.peak) G.peak = G.N;
}

// ---------- 頭目：會換弱點、丟東西、踩地、叫小怪，半血以後還會衝過來 ----------
function defBossStep(dt) {
  const b = G.boss;
  if (!b || b.dead) return;
  const run = b.charge && b.charge.st === 'run';
  b.ph += dt * (run ? 7 : 2);
  if (b.hit > 0) b.hit -= dt;
  if (b.atk > 0) b.atk -= dt;
  if (b.intro > 0) { b.intro -= dt; return; }
  if (G.freeze > 0) return;   // 冰凍彈連頭目也凍住
  // 弱點輪換：換之前 3 秒頭上的圖示會閃（小兵跑過去要 5 秒，要提早換邊）
  if (G.L.swap) {
    const prev = b.swapT;
    b.swapT -= dt;
    if (prev > 3 && b.swapT <= 3) emit('bweakwarn', b);
    if (b.swapT <= 0) { b.weak = b.weak === 'ham' ? 'bow' : 'ham'; b.swapT = G.L.swap * (b.phase > 1 ? 0.8 : 1); emit('bweak', b); }
  }
  // 踩地：紅圈預告，時間到圈裡的小兵都會被震飛
  if (b.stomp) {
    const st = b.stomp;
    st.warn -= dt;
    if (st.warn <= 0) {
      b.stomp = null; b.atk = 0.35;
      const U = G.units;
      for (let k = U.length - 1; k >= 0; k--) { const u = U[k]; if (Math.hypot(u.x - st.x, (u.z - st.z) * 0.8) < st.r) { if (u.giant) { u.hp -= 10 * G.pow; if (u.hp > 0) continue; } U.splice(k, 1); defUnitGone(u); } }
      G.shake = Math.max(G.shake, 0.6);
      if (fxOn()) { FX.boom(st.x, st.z, 1.2, true); FX.add({ k: 'ring', x: st.x, z: st.z, life: 0.5, size: st.r * 2, col: '255,120,60' }); }
      emit('bstomp', st);
    }
  }
  if (b.tent) { seaTentStep(b, dt); b.x += clamp(-b.x, -1.2 * dt, 1.2 * dt); return; }   // 觸手舉著、壓著的時候不做別的事
  // 衝鋒：預告 → 衝向城 → 被打暈或撞城 → 走回去
  if (b.stun > 0) {
    b.stun -= dt;
    if (b.stun <= 0) b.charge = { st: 'back' };
    return;
  }
  const ch = b.charge;
  if (ch) {
    if (ch.st === 'warn') {
      ch.t -= dt;
      b.x += clamp(ch.x - b.x, -2.5 * dt, 2.5 * dt);
      if (ch.t <= 0) { ch.st = 'run'; ch.hp0 = b.hp; emit('bcharge', b); }
    } else if (ch.st === 'run') {
      b.z -= 6.5 * dt;
      if (ch.hp0 - b.hp >= b.max * DEF_K.stunK) {
        // 衝過來時被集中火力打，會暈倒，暈的時候受到的傷害 ×1.5
        b.stun = 2.8; b.charge = { st: 'back' }; G.shake = Math.max(G.shake, 0.5);
        if (!G.sim) floatText(b.x, b.z, b.h + 0.6, '暈倒了！', '#ffe14f', 0.9);
        emit('bstun', b);
      } else if (b.z <= 11) {
        b.z = 11; b.atk = 0.35; b.charge = { st: 'back' };
        const U = G.units, r = 3.4;
        for (let k = U.length - 1; k >= 0; k--) { const u = U[k]; if (Math.hypot(u.x - b.x, (u.z - b.z + 1.5) * 0.8) < r) { if (u.giant) { u.hp -= 12 * G.pow; if (u.hp > 0) continue; } U.splice(k, 1); defUnitGone(u); } }
        if (fxOn()) { FX.boom(b.x, b.z - 1.5, 1.6, true); FX.add({ k: 'ring', x: b.x, z: b.z - 1.5, life: 0.6, size: r * 2, col: '255,60,60' }); }
        G.castle -= 3; G.shake = Math.max(G.shake, 1); G.flash = Math.max(G.flash, 0.6);
        if (!G.sim) floatText(b.x, 1, 1.6, '−3', '#ff6b6b', 1.1);
        emit('bslam', b); emit('castlehit', { pow: 3 });
        if (G.castle <= 0) { G.castle = 0; G.st = 'lose'; G.endT = 1.8; emit('lose'); return; }
      }
    } else if (ch.st === 'back') {
      b.z += 4 * dt;
      if (b.z >= DEF_Z_BOSS) { b.z = DEF_Z_BOSS; b.charge = null; b.atkT = Math.max(b.atkT, 2.5); }
    }
    return;
  }
  // 平常：左右慢慢晃，時間到就出招
  b.x += clamp(Math.sin(G.t * 0.35 + b.sway) * 1.9 - b.x, -1.2 * dt, 1.2 * dt);
  b.atkT -= dt;
  if (b.atkT > 0) return;
  const D = DEF_BOSS[b.k], p2 = b.phase > 1;
  b.atkT = p2 ? 4.0 : 5.4;
  b.mi++;
  const mv = p2 && b.mi % 3 === 0 ? 'charge' : D.seq[b.mi % D.seq.length];
  if (mv === 'charge') {
    b.charge = { st: 'warn', t: 1.4, x: clamp(G.px, -2.2, 2.2) };
    emit('bchargewarn', b);
  } else if (mv === 'stomp') {
    b.stomp = { warn: 1.1, x: b.x, z: b.z - 3.4, r: 3.2 };
    emit('bstompwarn', b);
  } else if (mv === 'tent') {
    seaTent(b);
  } else if (mv === 'summon') {
    b.atk = 0.35;
    const hp = G.L.flow * 1.3 / D.sum.length;
    D.sum.forEach((k, i) => G.objs.push(defEnemy(k, clamp(b.x + (i - (D.sum.length - 1) / 2) * 0.9, -PX_MAX, PX_MAX), b.z - 1.5 - (i % 2) * 0.6, Math.max(1, Math.round(hp * (DEF_ARMOR[k] ? 2 : 1))))));
    emit('bsummon', b);
  } else {
    b.atk = 0.35;
    // 瞄準小兵最多的地方（半血以後一次丟兩個）
    const tg = [];
    let bx = G.px, bz = 14 + Math.random() * 10, cnt = 0;
    for (let k = 0; k < G.units.length; k += 2) { const u = G.units[k]; if (u.z > 6 && u.z < 32) { let c = 0; for (let j = 0; j < G.units.length; j += 3) { const w = G.units[j]; if (Math.abs(w.x - u.x) < 1.4 && Math.abs(w.z - u.z) < 2) c++; } if (c > cnt) { cnt = c; bx = u.x; bz = u.z - 2; } } }
    tg.push([bx, bz]);
    if (p2) tg.push([-bx * 0.8 + (Math.random() - 0.5), bz + 4]);
    for (const [tx0, tz0] of tg) {
      const tx = clamp(tx0, -PX_MAX, PX_MAX), tz = clamp(tz0, 6, 32);
      if (D.throw === 'bolt') G.objs.push({ t: 'bolt', id: _uid++, x: tx, z: tz + 1, r: 1.3, warn: 1.3, flash: 0 });
      else G.objs.push({ t: 'lob', id: _uid++, kind: D.throw, sx: b.x, sz: b.z - 1, sh: b.h * 0.8, tx, tz, T: 1.6, age: 0, rad: D.throw === 'ink' ? SEA.inkR : 1.3, x: b.x, z: b.z - 1, h: b.h * 0.8, def: 1 });
    }
    emit('bthrow', b);
  }
}
function defBossDie() {
  const b = G.boss;
  b.hp = 0; b.dead = 1; b.deadAt = G.t; b.stomp = null; b.charge = null; b.tent = null;
  G.st = 'winning'; G.endT = 2.8; G.shake = 1.2;
  for (const e of G.objs) if (e.t === 'en' && !e.dead) { e.dead = 1; if (fxOn()) FX.kill(e); }
  if (fxOn()) FX.bossdie(b);
  emit('bossdie', b);
}

// ---------- 海底的機關（第 25–27 關）----------
// 大氣泡：海溝這一岸左右各有一個碼頭，輪流長出一顆大氣泡。小兵走進去就待在裡面，時間到氣泡飛過海溝、啵一聲把整群放下來。
//   dockT 秒換一邊，新的一顆會先長出來 over 秒，所以任何時候都至少有一邊可以搭；快開船的時候氣泡會閃。
// 漩渦：先冒小圈圈預告，再轉 life 秒；小兵被吸進中間就不見了，怪物會被絆住、一直扣血。
// 墨汁：掉在地上一大攤，小兵走進去變很慢（不會消失）。
// 觸手（章魚大王）：舉起來預告，壓住半邊的路，趴著的時候小兵打得到。
const SEA = { dockW: 1.55, dockX: 2.05, dockT: 3.6, over: 1.2, fly: 1.1, shore: 1.5, inkR: 1.8, inkSlow: 0.3, whirlR: 1.9, whirlWarn: 1.6, whirlLife: 4.5, whirlGap: 5, whirlDmg: 0.28, tentZ0: 9, tentZ1: 31, tentX: 2.1, tentW: 1.95 };
function seaTrench(z, ph) {
  const o = { t: 'dtrench', id: _uid++, x: 0, z, len: 3, ph, docks: [] };
  o.docks = seaDocks(o, 0);
  return o;
}
// 兩個碼頭在時間 t 的樣子：on 可以搭、grow 長多大、q 飛到哪（0–1）、soon 快開船、hint 下一顆要從這裡冒出來
function seaDocks(o, t) {
  const P2 = SEA.dockT * 2, open = SEA.dockT + SEA.over;
  return [-1, 1].map((sd, i) => {
    const c = ((t + o.ph - i * SEA.dockT) % P2 + P2) % P2, on = c < open, fly = !on && c < open + SEA.fly;
    return { x: sd * SEA.dockX, on, grow: on ? Math.min(1, 0.25 + c / 0.6) : fly ? 1 : 0, q: fly ? (c - open) / SEA.fly : 0, fly, soon: on && c > open - 0.9, hint: !on && !fly && c > P2 - 0.9 };
  });
}
function seaBoard(u, o, k) {
  const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.85;
  u.rd = k + 1; u.rx = Math.cos(a) * r; u.rz = Math.sin(a) * r * 0.8; u.fh = 0; u.vx = 0;
  if (G.t - (o.brdT || -9) > 0.3) { o.brdT = G.t; emit('dboard', o.docks[k]); }
}
function seaRide(u, o, dt) {
  const b = o && o.docks[u.rd - 1];
  if (!b || !(b.on || b.fly)) { u.rd = 0; u.fh = 0; u.vx = (Math.random() - 0.5) * 1.6; return; }   // 到對岸了，散開繼續跑
  const cz = o.z - 1.1 + b.q * (o.len + 2.4), k = Math.min(1, dt * 9);
  u.x += (b.x + u.rx - u.x) * k; u.z += (cz + u.rz - u.z) * (b.fly ? Math.min(1, dt * 30) : k);
  u.fh += ((b.fly ? 0.7 + 0.8 * Math.sin(b.q * Math.PI) : 0.35) - u.fh) * k;
}
function seaStep(dt) {
  const U = G.units;
  for (const o of G.objs) if (o.t === 'dtrench') {
    const was = o.docks;
    o.docks = seaDocks(o, G.t);
    o.docks.forEach((b, i) => {
      if (b.fly && !was[i].fly) emit('dsail', b);
      if (!b.fly && was[i].fly) { emit('dpop', b); if (fxOn()) FX.pop(b.x, o.z + o.len + 1.3, 0.8, 1); }
    });
  }
  // 漩渦：預告 → 轉 → 消失
  if (G.L.whirl) {
    G.whirlT -= dt;
    if (G.whirlT <= 0) {
      G.whirlT = SEA.whirlWarn + SEA.whirlLife + SEA.whirlGap * (0.7 + Math.random() * 0.6);
      G.objs.push({ t: 'dwhirl', id: _uid++, x: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 1.2), z: G.L.whirl[Math.floor(Math.random() * G.L.whirl.length)], r: SEA.whirlR, warn: SEA.whirlWarn, life: SEA.whirlLife });
      emit('dwhirlwarn');
    }
    for (const e of G.objs) if (e.wh > 0) e.wh -= dt;
    for (let i = G.objs.length - 1; i >= 0; i--) {
      const o = G.objs[i];
      if (o.t !== 'dwhirl') continue;
      if (o.warn > 0) { o.warn -= dt; if (o.warn <= 0) emit('dwhirl', o); continue; }
      o.life -= dt;
      if (o.life <= 0) { G.objs.splice(i, 1); continue; }
      for (let k = U.length - 1; k >= 0; k--) {
        const u = U[k];
        if (u.giant || u.rd) continue;
        const dx = u.x - o.x, dz = (u.z - o.z) * 0.85, d = Math.hypot(dx, dz);
        if (d > o.r) continue;
        if (d < 0.45) { U.splice(k, 1); defUnitGone(u); if (Math.random() < 0.1) emit('swallow', o); if (fxOn() && Math.random() < 0.3) FX.swallow(u); continue; }
        const q = 1 - d / o.r, pull = (1.5 + 6 * q) * dt / d, spin = (2 + 5 * q) * dt / d;
        u.x = clamp(u.x - dx * pull - dz * spin, -ROAD + 0.3, ROAD - 0.3);
        u.z += (-dz * pull + dx * spin) - u.spd * 0.55 * q * dt;
      }
      for (const e of G.objs) if (e.t === 'en' && !e.dead && !e.boss && Math.hypot(e.x - o.x, (e.z - o.z) * 0.85) < o.r + e.r * 0.3) {
        e.wh = 0.1; e.x += clamp(o.x - e.x, -1, 1) * 2 * dt; e.hp -= e.max * SEA.whirlDmg * dt; if (Math.random() < dt * 6) e.hit = 0.06;
      }
    }
  }
}
function seaInkLand(o) {
  G.objs.push({ t: 'pool', ink: 1, id: _uid++, x: o.tx, z: o.tz, r: SEA.inkR, life: 6 });
  emit('dinkland', o);
}
// 河豚：被打痛了就鼓起來，變大、變慢
function seaPuffer(o, dt) {
  if (o.pop > 0) o.pop -= dt * 3;
  if (o.art === 'puffbig' || o.hp > o.max * 0.6) return;
  const B = ENEMIES.puffbig;
  o.art = 'puffbig'; o.r = B.r; o.h = B.h; o.spd *= 0.6; o.pop = 1;
  emit('dpuff', o);
}
// 章魚大王的觸手：挑小兵比較多的那半邊；狂暴時收回來馬上再打另一邊
function seaTent(b, side) {
  if (!side) { let n = 0; for (const u of G.units) if (u.z > SEA.tentZ0 - 6 && u.z < SEA.tentZ1) n += u.x < 0 ? -1 : 1; side = n < 0 ? -1 : 1; b.tentN = b.phase > 1 ? 2 : 1; }
  const T = b.phase > 1 ? 1.35 : 1.6;
  b.tent = { side, x: side * SEA.tentX, t: T, T, down: 1.7 };
  emit('dtent', b);
}
function seaTentStep(b, dt) {
  const tn = b.tent, U = G.units;
  if (tn.t > 0) {
    tn.t -= dt; b.atk = 0.24;   // 舉著觸手
    if (tn.t > 0) return;
    for (let k = U.length - 1; k >= 0; k--) { const u = U[k]; if (u.z > SEA.tentZ0 && u.z < SEA.tentZ1 && Math.abs(u.x - tn.x) < SEA.tentW) { if (u.giant) { u.hp -= 8 * G.pow; if (u.hp > 0) continue; } U.splice(k, 1); defUnitGone(u); } }
    G.shake = Math.max(G.shake, 0.7);
    if (fxOn()) for (const z of [12, 18, 24]) FX.pop(tn.x, z, 0.3, 0.8);
    emit('dtentslam', b);
    return;
  }
  tn.down -= dt;
  if (tn.down <= -0.35) { b.tent = null; if (--b.tentN > 0) seaTent(b, -tn.side); }
}

// ---------- 強化卡：每隔一段時間停下來選一張 ----------
const DCARDS = {
  rate:  { name: '砲台加速', desc: '射得更快 +25%', ico: '⚡' },
  squad: { name: '擴編小隊', desc: '每次多射 1 個人', ico: '👥' },
  armor: { name: '鋼鐵小兵', desc: '小兵變強 +40%', ico: '🛡️' },
  gate:  { name: '門升級', desc: '+ 門再 +3、✕ 門變成 +3', ico: '🚪' },
  fix:   { name: '修補城牆', desc: '城的血量 +6', ico: '🧱' },
  giant: { name: '大兵支援', desc: '馬上放出金色大兵', ico: '💪' },
  freeze: { name: '冰凍彈', desc: '所有怪物停住 4 秒', ico: '❄️' },
  twin:  { name: '連發模式', desc: '8 秒內射兩倍快', ico: '🔥' },
};
function defCardOffer() {
  const pool = ['rate', 'squad', 'armor', 'giant', 'freeze', 'twin'];
  if (G.objs.some(o => o.t === 'gate' && (o.k === 'add' || o.k === 'kill') && !o.roul)) pool.push('gate');
  if (G.castle < G.castleMax) pool.push('fix', 'fix');
  const out = [];
  while (out.length < 3 && pool.length) { const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; if (!out.includes(k)) out.push(k); }
  G.card = out;
  emit('dcard', out);
}
function defPickCard(k) {
  if (!G.card || !G.card.includes(k)) return false;
  G.card = null; G.cards++; G.picked.push(k);
  if (k === 'rate') G.rate *= 1.25;
  else if (k === 'squad') G.squadN++;
  else if (k === 'armor') G.pow *= 1.4;
  else if (k === 'gate') { for (const o of G.objs) if (o.t === 'gate' && !o.roul) { if (o.k === 'add') o.v += 3; else if (o.k === 'kill') { o.k = 'add'; o.v = 3; } o.bump = 0.8; } }
  else if (k === 'fix') G.castle = Math.min(G.castleMax, G.castle + 6);
  else if (k === 'giant') { G.giant = G.giantMax; defLaunchGiant(); }
  else if (k === 'freeze') G.freeze = 4;
  else if (k === 'twin') G.twin = 8;
  emit('dpick', k);
  return true;
}
