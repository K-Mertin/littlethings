// 飛行棋模擬：讓電腦自己玩很多局，確認規則不會卡死、四個位置公平、一局大概多長
// 用法：node table/tools/ludo-sim.mjs [每種設定幾局，預設 1000]
import { createRequire } from 'node:module';
const L = createRequire(import.meta.url)('../ludo-logic.js');
const N = +process.argv[2] || 1000;
let errs = 0;
const bad = (...a) => { if (errs++ < 20) console.log('✗', ...a); };

// 固定種子的亂數，每次跑結果一樣
let seed = 20261224;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- 幾何和規則的基本檢查 ----
for (let c = 0; c < 4; c++) for (let s = 1; s <= L.LAST; s++) {
  if (((s - 2) % 4 === 0) !== (L.colorOf(L.outer(c, s)) === c)) bad('外圈顏色對不上', c, s);
}
{
  const G = L.create(['h', null, 'h', null], { n: 2, takeoff: 6, end: 'bounce' }, 0);
  const t = (pl0, pl2, k, d) => { G.pl[0] = pl0; G.pl[2] = pl2; return L.plan(G, 0, k, d); };
  const eq = (name, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) bad(name, JSON.stringify(a), '應該是', JSON.stringify(b)); };
  eq('沒擲到 6 不能起飛', t([-1, -1], [-1, -1], 0, 5), null);
  eq('擲 6 起飛', t([-1, -1], [-1, -1], 0, 6).to, 0);
  eq('走 3 格', t([0, -1], [-1, -1], 0, 3).to, 3);
  eq('同色跳', t([0, -1], [-1, -1], 0, 2).to, 6);
  eq('捷徑再跳', t([15, -1], [-1, -1], 0, 3).to, 34);
  eq('跳到捷徑口再飛', t([11, -1], [-1, -1], 0, 3).to, 30);
  eq('轉彎口不跳', t([47, -1], [-1, -1], 0, 3).to, 50);
  eq('剛好到家', t([50, -1], [-1, -1], 0, 6).to, 56);
  eq('彈回', t([54, -1], [-1, -1], 0, 5).to, 53);
  G.opt.end = 'exact'; eq('要剛好', t([54, -1], [-1, -1], 0, 5), null);
  G.opt.end = 'easy'; eq('超過也算到', t([54, -1], [-1, -1], 0, 5).to, 56);
  eq('撞回家', t([26, -1], [1, -1], 0, 1).hits, [[2, 0]]);          // 藍第 1 格 = 紅第 27 格
  eq('疊子有護盾', t([26, -1], [1, 1], 0, 1).hits, []);
  eq('跳過去也會撞', t([23, -1], [4, -1], 0, 3).hits, [[2, 0]]);    // 紅 26 跳到 30 = 藍第 4 格
}

// ---- 跑很多局 ----
function play(seats, opt, first) {
  const G = L.create(seats, opt, first);
  let turns = 0, last = -1, wait = 0, maxWait = 0;
  while (!G.over) {
    if (G.rolls > 6000) { bad('卡住了', JSON.stringify(G)); break; }
    if (G.turn !== last) { turns++; last = G.turn; }
    const c = G.turn, ms = L.setDice(G, L.roll(G, rnd));
    if (ms.length) { L.apply(G, L.choose(G, ms, +G.seats[c], rnd)); wait = 0; } else maxWait = Math.max(maxWait, ++wait);
    L.next(G);
    if (!L.valid(G)) { bad('局面不合法', JSON.stringify(G)); break; }
  }
  return { G, turns, maxWait };
}
const pct = a => a.map(v => (v * 100).toFixed(1).padStart(5) + '%').join(' ');
console.log('每種設定 ' + N + ' 局。一次（擲骰子＋走）連動畫大約 4 秒\n');
const LAY = { '2 人': ['1', null, '1', null], '3 人': ['1', '1', '1', null], '4 人': ['1', '1', '1', '1'] };
for (const [mode, opt] of [['小朋友', L.PRESET.kid], ['標準', L.PRESET.std], ['標準・要剛好・比名次', { ...L.PRESET.std, end: 'exact', rank: 'rank' }]]) {
  for (const [name, seats] of Object.entries(LAY)) {
    const on = seats.map((v, i) => v ? i : -1).filter(i => i >= 0);
    const win = [0, 0, 0, 0], ord = Array(on.length).fill(0); let rolls = 0, hits = 0, fly = 0, max = 0, mw = 0; const all = [];
    for (let i = 0; i < N; i++) {
      const f = on[i % on.length], { G, maxWait } = play(seats, opt, f), w = G.ranks[0];
      win[w]++; ord[(on.indexOf(w) - on.indexOf(f) + on.length) % on.length]++;
      rolls += G.rolls; all.push(G.rolls); max = Math.max(max, G.rolls); mw = Math.max(mw, maxWait);
      for (const c of on) { hits += G.cnt[c].hit; fly += G.cnt[c].fly; }
      if (new Set(G.ranks).size !== on.length) bad('名次不完整', G.ranks);
    }
    all.sort((a, b) => a - b);
    console.log(`${mode}・${name}：平均擲 ${(rolls / N).toFixed(0)} 次（最多 ${max}、九成在 ${all[Math.floor(N * .9)]} 次內）≈ ${(rolls / N * 4 / 60).toFixed(1)} 分；撞 ${(hits / N).toFixed(1)}、飛 ${(fly / N).toFixed(1)}；連續沒得走最多 ${mw} 次`);
    console.log('   各顏色勝率 ' + pct(on.map(c => win[c] / N)) + '   依先後手 ' + pct(ord.map(v => v / N)));
    const e = 1 / on.length, tol = 4 * Math.sqrt(e * (1 - e) / N);
    on.forEach(c => { if (Math.abs(win[c] / N - e) > tol) bad(mode, name, '顏色', c, '勝率不平均'); });
  }
}
{ // 棋力：普通電腦應該比簡單電腦強一點
  let w = 0; for (let i = 0; i < N; i++) if (play(['1', null, '0', null], L.PRESET.std, i % 2 ? 0 : 2).G.ranks[0] === 0) w++;
  console.log(`\n普通電腦對簡單電腦（標準、2 人）：贏 ${(w / N * 100).toFixed(1)}%`);
  if (w / N < 0.5) bad('普通電腦沒有比較強');
}
console.log(errs ? `\n有 ${errs} 個問題` : '\n全部通過');
process.exit(errs ? 1 : 0);
