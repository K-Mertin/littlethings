// 把故事引擎的正本（tools/story/engine/）複製到三款故事遊戲的 engine/。每款資料夾自成一體，離線包才抓得到。
//   node tools/story/sync.mjs          複製
//   node tools/story/sync.mjs --check  只檢查有沒有不一樣（有的話 exit 1）
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
export const GAMES = ['windmail', 'frame13', 'thatcase'];
const SRC = path.join(ROOT, 'tools/story/engine'), check = process.argv.includes('--check');
let bad = 0;
for (const g of GAMES) for (const f of fs.readdirSync(SRC)) {
  const to = path.join(ROOT, g, 'engine', f), a = fs.readFileSync(path.join(SRC, f), 'utf8'), b = fs.existsSync(to) ? fs.readFileSync(to, 'utf8') : null;
  if (a === b) continue;
  if (check) { console.log('不一樣：', path.relative(ROOT, to)); bad++; } else { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, a); console.log('更新', path.relative(ROOT, to)); }
}
if (bad) process.exit(1);
