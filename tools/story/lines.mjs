// 列出一款故事要錄音的句子，給 tools/story/voice/record.py 用。
//   node tools/story/lines.mjs windmail          寫出 windmail/tools/voice/lines.json
//   node tools/story/lines.mjs windmail --list   印出來看：id、章、誰、表情、文字
// id 是「誰|文字」的雜湊（engine/audio.js 的 lineId 要一致），改一個字就是新句子、要補錄。
// runs：同一個人連著講的幾句。錄的時候整段一起唸再切開，語氣才會連著走。
import fs from 'node:fs';
import path from 'node:path';
import { load, ROOT } from './load.mjs';
const slug = process.argv[2] || 'windmail', { SK, S, STORY: { meta } } = load(slug), clips = new Map(), runs = [];
let run = null, ch = '';
const cut = () => { if (run && run.ids.length) runs.push(run.ids); run = null; };
function add(who, face, text, join) {
  const t = SK.plain(text).replace(/\s+/g, ' ').trim(); if (!t) return;
  const id = SK.hash(who + '|' + SK.plain(text));
  if (clips.has(id)) { if (clips.get(id).t !== t) throw new Error('雜湊撞到：' + t); cut(); return; }
  clips.set(id, { c: ch, w: who, f: face || '', t });
  if (!join || !run || run.who !== who || run.face !== face || run.n + t.length > 170) { cut(); run = { who, face, n: 0, ids: [] }; }
  run.ids.push(id); run.n += t.length; if (!join) cut();
}
const both = t => { const m = String(t || '').match(/\{([^|{}]+)\|([^|{}]*)(?:\|([^{}]*))?\}/); return m ? [m[2], m[3] || ''].flatMap(x => both(t.replace(m[0], x))) : [t]; };
const solo = t => both(t).forEach(x => x && add('narrator', '', x, false));
const NUM = '一二三四五六七八九十', chName = i => `第${i < 10 ? NUM[i] : '十' + (NUM[i - 10] || '')}章`;
S.chapters.forEach(comp => {
  const i = meta.chapters.findIndex(c => c.id === comp.id); ch = comp.id;
  if (!i) for (const m of fs.readFileSync(path.join(ROOT, 'tools/story/engine/reader.js'), 'utf8').matchAll(/\['(?:tap|pick|ends)', '([^']+)'\]/g)) if (/唸給你聽|點一下|選不一樣/.test(m[1]) === !!meta.ui.pics) solo(m[1]);
  solo(chName(i) + '，' + meta.chapters[i].title);
  for (const sid of comp.order) {
    const sc = S.scenes[sid], face = {}; cut();
    for (const op of sc.ops) {
      if (op.t === 'show') face[op.who] = op.face;
      if (op.t === 'say') {
        const who = op.who || 'narrator'; if (op.who && op.face) face[who] = op.face;
        const all = both(op.text), join = all.length === 1 && !op.cond; if (!join) cut();
        all.forEach(t => add(who, op.who ? face[who] || '' : '', t, join));
      } else if (op.t === 'card') { cut(); [op.title].concat(op.lines || []).forEach(l => { const all = both(String(l || '').replace(/^>/, '')); all.forEach(t => t && add('narrator', '', t, all.length === 1)); }); cut(); }
      else if (['bg', 'jz', 'jmp', 'goto', 'end', 'next', 'music'].includes(op.t)) cut();
    }
    cut(); if (sc.ask) solo(sc.ask);
    for (const c of sc.choices) { if (c.text) solo(c.text); if (c.hint) solo(c.hint); }
  }
});
for (const e of Object.values(meta.endings)) both(e.text).forEach(t => solo('結局。' + e.name + '。' + t));
ch = 'book';
for (const d of [...Object.values(meta.items || {}), ...Object.values(meta.clues || {})]) both(d.text).forEach(t => solo(d.name + '。' + (t || '')));
if (process.argv.includes('--list')) for (const [id, c] of clips) console.log([id, c.c, c.w, c.f, c.t].join('\t'));
else {
  const dir = path.join(ROOT, slug, 'tools/voice'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'lines.json'), '{"slug":"' + slug + '",\n"clips":{\n' + [...clips].map(([id, c]) => JSON.stringify(id) + ':' + JSON.stringify(c)).join(',\n') + '\n},\n"runs":[\n' + runs.map(r => JSON.stringify(r)).join(',\n') + '\n]}\n');
  const by = {}; for (const c of clips.values()) { const b = by[c.c] = by[c.c] || [0, 0]; b[0]++; b[1] += c.t.replace(/[\p{P}\p{S}\s]/gu, '').length; }
  console.log(`${slug}：${clips.size} 句、${runs.length} 段。` + Object.entries(by).map(([k, [n, z]]) => `${k} ${n} 句 ${z} 字`).join('、'));
}
