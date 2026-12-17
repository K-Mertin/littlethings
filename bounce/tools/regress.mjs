// 彈彈球大冒險 · 回歸比對：同一串隨機按鍵，在「舊版 game.js」和「現在的 game.js」上一步一步比對狀態
//
// 用法（repo 根目錄）：
//   git show main:bounce/game.js > /tmp/game.old.js
//   git show main:bounce/levels.js > /tmp/levels.old.js
//   node bounce/tools/regress.mjs /tmp/game.old.js /tmp/levels.old.js [每關幾串] [每串幾個動作]
// 舊關卡（舊 levels.js 裡有的）每一個物理步都要完全一樣（只比舊版本來就有的欄位）。
import { loadGame } from './harness.mjs';

const [oldGame, oldLevels, runsArg = '6', lenArg = '400'] = process.argv.slice(2);
const RUNS = +runsArg, LEN = +lenArg;
const A = loadGame({ game: oldGame, levels: oldLevels });
const N = loadGame();
function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
// 只留下舊快照有的欄位
function project(a, b) {
  if (Array.isArray(a)) return a.map((v, i) => project(v, b[i]));
  if (a && typeof a === 'object') { const o = {}; for (const k of Object.keys(a)) o[k] = project(a[k], b[k]); return o; }
  return b;
}
let bad = 0, steps = 0;
for (let idx = 0; idx < A.levels.length; idx++) {
  for (let run = 0; run < RUNS; run++) {
    const R = rnd(idx * 1000 + run + 7);
    A.api.start(idx); N.api.start(idx);
    let ok = true;
    for (let i = 0; i < LEN && ok; i++) {
      const dir = R() < 0.62 ? 1 : R() < 0.5 ? 0 : -1, jump = R() < 0.45, press = jump && R() < 0.5;
      const n = 1 + (R() * 30 | 0);
      for (const g of [A, N]) { const k = g.api.keys; k.left = dir < 0; k.right = dir > 0; k.jump = jump; if (press) g.api.jump(); }
      for (let s = 0; s < n; s++) {
        A.api.step(1); N.api.step(1); steps++;
        const sa = A.api.snapshot(), sn = N.api.snapshot();
        const ja = JSON.stringify(sa), jn = JSON.stringify(project(sa, sn));
        if (ja !== jn) { console.log(`✗ 關卡 ${A.levels[idx].id} 第 ${run} 串、第 ${i} 個動作不一樣`); console.log(' 舊', ja.slice(0, 400)); console.log(' 新', jn.slice(0, 400)); ok = false; bad++; break; }
      }
      // 偶爾換一個隨機時間點從快照重來（也測 snapshot／restore）
      if (R() < 0.05) { const sa = A.api.snapshot(), sn = N.api.snapshot(); A.api.restore(sa); N.api.restore(sn); }
    }
  }
  console.log(`關卡 ${A.levels[idx].id}：${bad ? '' : '一樣'}`);
}
console.log(`比了 ${steps} 個物理步，${bad ? `${bad} 串不一樣` : '全部一樣'}`);
process.exit(bad ? 1 : 0);
