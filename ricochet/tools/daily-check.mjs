// 每日挑戰檢查：產生接下來 N 天的關卡，確認每天都產生得出來、花多久時間
// 用法：node ricochet/tools/daily-check.mjs [天數，預設 30]
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
const dir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
globalThis.RicoCore = require(path.join(dir, 'core.js'));
const Gen = require(path.join(dir, 'gen.js'));
const n = +(process.argv[2] || 30);
let bad = 0, worst = 0;
for (let k = 0; k < n; k++) {
  const d = new Date(Date.UTC(2026, 11, 10 + k)); const ds = d.toISOString().slice(0, 10);
  const t = Date.now(); const def = Gen.daily(ds); const ms = Date.now() - t; worst = Math.max(worst, ms);
  if (!def) { bad++; console.log('✗', ds, '產生不出來', ms + 'ms'); continue; }
  console.log('✓', ds, def.theme.padEnd(8), def.name.padEnd(6, '　'), `敵 ${def.enemies.length} 發 ${def.shots} par ${def.par} 試 ${def.tries} 次`, ms + 'ms', def.enemies.filter(e => e[2]).map(e => e[2].type).join(','));
}
console.log(`失敗 ${bad} 天，最久 ${worst}ms`);
process.exit(bad ? 1 : 0);
