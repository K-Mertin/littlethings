// 在 Node 裡載入一款故事（meta、章節、圖），給檢查工具用
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
export function load(slug) {
  const dir = path.join(ROOT, slug), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const files = [...html.matchAll(/<script src="([^"\/][^"]*)"/g)].map(m => m[1]).filter(f => !f.endsWith('reader.js'));
  const w = { console, TextEncoder, setTimeout, clearTimeout, setInterval, clearInterval }; w.window = w.self = w; vm.createContext(w);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), w, { filename: slug + '/' + f });
  const extra = fs.readdirSync(path.join(dir, 'story')).filter(f => f.endsWith('.js') && !files.includes('story/' + f));
  return { SK: w.SK, SKA: w.SKA, SKD: w.SKD, STORY: w.STORY, S: w.SK.build(w.STORY.meta, w.STORY.texts), missing: extra };
}
