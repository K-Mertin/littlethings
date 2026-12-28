// 列出一款故事要錄音的句子：id、角色、文字。id 是文字的雜湊（和 math／zhuyin 一樣），改一個字就是新句子。
//   node tools/story/lines.mjs windmail > windmail/audio/phrases.tsv
// 錄音要在 MK 的 Mac 上跑（雲端連不到語音服務）。錄好後把 audio/index.json（有哪些 id）放好，meta.js 的 ui.recorded 改成 true。
import { load } from './load.mjs';
const { SK, S, STORY: { meta } } = load(process.argv[2] || 'windmail'), out = new Map();
const add = (who, t) => { t = SK.plain(t); if (!t) return; const id = SK.hash(t), old = out.get(id); if (old && old[1] !== t) { console.error('雜湊撞到：' + t); process.exit(1); } if (!old) out.set(id, [who, t]); };
const both = t => { const m = t.match(/\{([^|{}]+)\|([^|{}]*)(?:\|([^{}]*))?\}/); return m ? [m[2], m[3] || ''].flatMap(x => both(t.replace(m[0], x))) : [t]; };
for (const sc of Object.values(S.scenes)) {
  for (const op of sc.ops) { if (op.t === 'say') both(op.text).forEach(t => add(op.who || 'narrator', t)); if (op.t === 'card') add('narrator', [op.title].concat(op.lines).filter(Boolean).join('。')); }
  for (const c of sc.choices) if (c.text) { add('narrator', c.text); if (c.hint) add('narrator', c.hint); }
}
for (const [id, [who, t]] of out) console.log(`${id}\t${who}\t${t.replace(/\s+/g, ' ')}`);
