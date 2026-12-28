// 故事引擎核心：把「故事稿」編譯成場景，並一步一步執行。瀏覽器和 Node（檢查工具）共用這一份。
// 正本在 tools/story/engine/，三款故事遊戲的 engine/ 是複製品：改完跑 node tools/story/sync.mjs。
// 故事稿的寫法見 tools/story/README.md。
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.SK = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- 條件式：trust >= 2 && (item.lamp || !seen.gate) ----------
  const TOK = /\s*(>=|<=|==|!=|&&|\|\||[()!<>]|-?\d+|[a-zA-Z_][\w.]*)/y;
  const exprCache = new Map();
  function expr(src) {
    if (exprCache.has(src)) return exprCache.get(src);
    const toks = []; TOK.lastIndex = 0;
    const s = src.trim();
    while (TOK.lastIndex < s.length) {
      const at = TOK.lastIndex, m = TOK.exec(s);
      if (!m) throw new Error('條件看不懂：' + src + '（第 ' + (at + 1) + ' 個字）');
      toks.push(m[1]);
    }
    let i = 0; const names = new Set();
    const peek = () => toks[i], eat = t => { if (toks[i] !== t) throw new Error('條件少了 ' + t + '：' + src); i++; };
    const or = () => { let a = and(); while (peek() === '||') { i++; const l = a, r = and(); a = v => l(v) || r(v); } return a; };
    const and = () => { let a = not(); while (peek() === '&&') { i++; const l = a, r = not(); a = v => l(v) && r(v); } return a; };
    const not = () => { if (peek() === '!') { i++; const a = not(); return v => !a(v); } return cmp(); };
    const cmp = () => {
      const a = atom(), op = peek();
      if (!/^(>=|<=|==|!=|<|>)$/.test(op || '')) return v => !!a(v);
      i++; const b = atom();
      return { '>=': v => a(v) >= b(v), '<=': v => a(v) <= b(v), '==': v => a(v) === b(v), '!=': v => a(v) !== b(v), '<': v => a(v) < b(v), '>': v => a(v) > b(v) }[op];
    };
    const atom = () => {
      const t = toks[i++];
      if (t === '(') { const a = or(); eat(')'); return a; }
      if (t === undefined) throw new Error('條件不完整：' + src);
      if (/^-?\d+$/.test(t)) { const n = +t; return () => n; }
      if (!/^[a-zA-Z_]/.test(t)) throw new Error('條件看不懂：' + src);
      names.add(t); return v => v[t] || 0;
    };
    const fn = or();
    if (i < toks.length) throw new Error('條件多了東西：' + src);
    const out = { src: s, fn, names: [...names] };
    exprCache.set(src, out);
    return out;
  }

  // ---------- 改變數：brave += 1; met_mo; !angry; way = 2 ----------
  function effects(src) {
    return src.split(';').map(x => x.trim()).filter(Boolean).map(x => {
      let m;
      if ((m = x.match(/^([a-zA-Z_][\w.]*)\s*(\+=|-=|=)\s*(-?\d+)$/))) return { k: m[1], op: m[2], n: +m[3] };
      if ((m = x.match(/^!([a-zA-Z_][\w.]*)$/))) return { k: m[1], op: '=', n: 0 };
      if ((m = x.match(/^([a-zA-Z_][\w.]*)$/))) return { k: m[1], op: '=', n: 1 };
      throw new Error('看不懂的變數設定：' + x);
    });
  }
  function apply(fx, v, defs) {
    for (const e of fx) {
      const cur = v[e.k] || 0;
      let n = e.op === '=' ? e.n : e.op === '+=' ? cur + e.n : cur - e.n;
      const d = defs && defs[e.k];
      if (d) n = Math.max(d.min, Math.min(d.max, n));
      if (n) v[e.k] = n; else delete v[e.k];
    }
  }

  // ---------- 編譯一章 ----------
  // 選項： * (圖示) 文字 -> 場景 | if 條件 | set 變數 | once | hint 還不能選時的說明
  function choice(line, where) {
    const parts = line.replace(/\|\|/g, '\u0001').split('|').map(x => x.replace(/\u0001/g, '||').trim());   // 條件裡的 || 不是分隔
    const m = parts[0].match(/^(?:\(([\w-]+)\)\s*)?(.*?)\s*->\s*([\w.]+)$/);
    if (!m) throw new Error(where + ' 選項格式不對：' + line);
    const c = { icon: m[1] || '', text: m[2], to: m[3], fx: [] };
    for (const p of parts.slice(1)) {
      if (p.startsWith('if ')) c.cond = expr(p.slice(3));
      else if (p.startsWith('set ')) c.fx = effects(p.slice(4));
      else if (p === 'once') c.once = true;
      else if (p.startsWith('hint ')) c.hint = p.slice(5).trim();
      else throw new Error(where + ' 選項看不懂：' + p);
    }
    return c;
  }
  function compile(ch) {
    const scenes = {}, order = [];
    let sc = null, ask = null, card = null;
    const stack = [];
    const lines = ch.text.split('\n');
    lines.forEach((raw, li) => {
      const where = `${ch.id} 第 ${li + 1} 行`;
      let line = raw.trim();
      if (card) { if (line === '~~') { sc.ops.push(card); card = null; } else card.lines.push(line); return; }
      if (!line || line.startsWith('//')) return;
      let m;
      if ((m = line.match(/^==\s*([\w]+)$/))) {
        if (stack.length) throw new Error(where + ' 上一個場景的 ~if 沒有 ~endif');
        if (scenes[m[1]]) throw new Error(where + ' 場景重複：' + m[1]);
        sc = scenes[m[1]] = { id: m[1], ch: ch.id, ops: [], choices: [], line: li + 1 }; order.push(m[1]); ask = null; return;
      }
      if (!sc) throw new Error(where + ' 場景之外的內容');
      if (line.startsWith('* ')) { sc.choices.push(choice(line.slice(2), where)); return; }
      if (line.startsWith('= ')) {
        if (!sc.ask) throw new Error(where + ' 「=」要放在 ~ask 後面');
        const c = choice(line.slice(2), where); c.need = c.text; c.text = ''; sc.choices.push(c); return;
      }
      let cond = null;
      if ((m = line.match(/^\?\{([^}]+)\}\s*(.*)$/))) { cond = expr(m[1]); line = m[2]; }
      const push = op => { if (cond) op.cond = cond; op.line = li + 1; sc.ops.push(op); return op; };
      if (line.startsWith('~')) {
        const [, cmd, rest] = line.match(/^~(\w+)\s*(.*)$/) || [];
        switch (cmd) {
          case 'if': { const op = push({ t: 'jz', test: expr(rest), to: -1 }); stack.push(op); return; }
          case 'else': { const a = stack.pop(); if (!a) throw new Error(where + ' 多餘的 ~else'); const j = push({ t: 'jmp', to: -1 }); a.to = sc.ops.length; stack.push(j); return; }
          case 'endif': { const a = stack.pop(); if (!a) throw new Error(where + ' 多餘的 ~endif'); a.to = sc.ops.length; return; }
          case 'bg': push({ t: 'bg', id: rest }); return;
          case 'music': push({ t: 'music', id: rest }); return;
          case 'sfx': push({ t: 'sfx', id: rest }); return;
          case 'fx': push({ t: 'fx', id: rest }); return;
          case 'show': { const [who, face, side] = rest.split(/\s+/); push({ t: 'show', who, face: face || '', side: side || '' }); return; }
          case 'hide': push({ t: 'hide', who: rest || 'all' }); return;
          case 'set': push({ t: 'set', fx: effects(rest) }); return;
          case 'get': push({ t: 'get', kind: 'item', id: rest }); return;
          case 'lose': push({ t: 'lose', id: rest }); return;
          case 'clue': push({ t: 'get', kind: 'clue', id: rest }); return;
          case 'goto': push({ t: 'goto', to: rest }); return;
          case 'end': push({ t: 'end', id: rest }); return;
          case 'next': push({ t: 'next', to: rest }); return;
          case 'ask': sc.ask = rest; return;
          case 'card': { const p = rest.split('|').map(x => x.trim()); card = push({ t: 'card', kind: p[0], title: p[1] || '', sub: p[2] || '', lines: [] }); sc.ops.pop(); return; }
          case 'photo': { const p = rest.split('|').map(x => x.trim()); push({ t: 'card', kind: 'photo', title: p[1] || '', id: p[0], lines: [] }); return; }
          default: throw new Error(where + ' 看不懂的指令：' + line);
        }
      }
      if ((m = line.match(/^@(\w+)(?:\s+(\w+))?\s*[:：]\s*(.+)$/))) { push({ t: 'say', who: m[1], face: m[2] || '', text: m[3] }); return; }
      if (line.startsWith('@')) throw new Error(where + ' 台詞格式不對：' + line);
      push({ t: 'say', who: '', face: '', text: line });
    });
    if (card) throw new Error(ch.id + ' 有 ~card 沒有用 ~~ 收尾');
    if (stack.length) throw new Error(ch.id + ' 有 ~if 沒有 ~endif');
    return { id: ch.id, title: ch.title, start: ch.start || order[0], scenes, order };
  }

  // ---------- 一款故事：meta ＋ 各章 ----------
  function build(meta, texts) {
    const S = { meta, chapters: [], scenes: {}, first: null };
    for (const c of meta.chapters) {
      const t = texts[c.id]; if (!t) continue;
      const comp = compile({ id: c.id, title: c.title, start: t.start, text: t.text });
      S.chapters.push(comp);
      for (const id of comp.order) { if (S.scenes[id]) throw new Error('場景 id 在兩章重複：' + id); S.scenes[id] = comp.scenes[id]; }
    }
    S.first = S.chapters[0].start;
    return S;
  }
  const newState = S => { const v = {}; for (const [k, d] of Object.entries(S.meta.vars || {})) if (d.init) v[k] = d.init; return { sc: S.first, ip: 0, v, in: 0 }; };
  const nextChapter = (S, chId) => { const i = S.meta.chapters.findIndex(c => c.id === chId); const n = S.meta.chapters[i + 1]; return n ? { id: n.id, title: n.title, comp: S.chapters.find(c => c.id === n.id) || null } : null; };

  // 走一步：從 st.sc/st.ip 往下執行，回傳一個事件。st 直接被改。
  // 事件：say card bg music sfx fx show hide get lose（顯示用）、choices、ask、end、chapter、tobe
  // st.ip 指到「下一個要執行的」；blocking 事件的位置記在 st.at，存檔從那裡重來。
  function step(S, st) {
    for (let guard = 0; guard < 5000; guard++) {
      const sc = S.scenes[st.sc];
      if (!sc) throw new Error('找不到場景 ' + st.sc);
      if (st.ip === 0) st.v['seen.' + st.sc] = 1;
      if (st.ip >= sc.ops.length) {
        st.at = st.ip;
        const list = options(S, st);
        return { t: sc.ask ? 'ask' : 'choices', q: sc.ask || '', list, sc: sc.id };
      }
      const at = st.ip, op = sc.ops[st.ip++];
      if (op.cond && !op.cond.fn(st.v)) continue;
      switch (op.t) {
        case 'jz': if (!op.test.fn(st.v)) st.ip = op.to; continue;
        case 'jmp': st.ip = op.to; continue;
        case 'set': apply(op.fx, st.v, S.meta.vars); return { t: 'set', fx: op.fx };
        case 'get': { const k = op.kind + '.' + op.id; if (st.v[k]) continue; st.v[k] = 1; return { t: 'get', kind: op.kind, id: op.id }; }
        case 'lose': { delete st.v['item.' + op.id]; return { t: 'lose', id: op.id }; }
        case 'goto': st.sc = op.to; st.ip = 0; continue;
        case 'end': st.at = at; return { t: 'end', id: op.id };
        case 'next': {
          const n = op.to ? { id: op.to, title: (S.meta.chapters.find(c => c.id === op.to) || {}).title, comp: S.chapters.find(c => c.id === op.to) } : nextChapter(S, sc.ch);
          if (!n || !n.comp) { st.at = at; return { t: 'tobe', from: sc.ch, next: n }; }
          st.sc = n.comp.start; st.ip = 0; st.at = 0; return { t: 'chapter', id: n.id, title: n.title };
        }
        case 'say': case 'card': st.at = at; return Object.assign({ sc: sc.id, ip: at }, op, op.t === 'say' ? { text: fill(op.text, st.v) } : { lines: op.lines.filter(l => !l || fill(l, st.v)).map(l => fill(l, st.v)) });
        default: return op;
      }
    }
    throw new Error('場景繞圈圈，沒有停下來：' + st.sc);
  }
  // 文字裡的 {條件|成立時|不成立時}
  function fill(t, v) { return t.indexOf('{') < 0 ? t : t.replace(/\{([^|{}]+)\|([^|{}]*)(?:\|([^{}]*))?\}/g, (_, c, a, b) => expr(c).fn(v) ? a : (b || '')); }

  // 目前場景能選的（locked＝看得到但還不能選）
  function options(S, st) {
    const sc = S.scenes[st.sc], out = [];
    sc.choices.forEach((c, i) => {
      if (c.once && st.v['seen.' + c.to]) return;
      if (c.need && c.need !== '*' && !st.v[c.need]) return;
      const ok = !c.cond || c.cond.fn(st.v);
      if (!ok && !c.hint) return;
      out.push({ i, text: c.text, icon: c.icon, need: c.need || '', locked: !ok, hint: c.hint || '' });
    });
    return out;
  }
  function choose(S, st, i) {
    const c = S.scenes[st.sc].choices[i];
    apply(c.fx, st.v, S.meta.vars); st.sc = c.to; st.ip = 0; st.at = 0;
  }

  // 台詞 id（和 math／zhuyin 一樣：文字的 FNV-1a 雜湊），預錄語音用
  function hash(text) { let h = 0x811c9dc5; for (const b of new TextEncoder().encode(text)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); }
  const plain = t => t.replace(/\*([^*]+)\*/g, '$1').replace(/[「」『』《》〈〉]/g, '');

  return { expr, effects, compile, build, newState, step, options, choose, nextChapter, hash, plain, fill, apply };
});
