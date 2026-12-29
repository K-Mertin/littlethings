// 故事引擎的閱讀畫面：圖在上（或左）、文字在下（或右），點一下往下讀。
// 需要先載入 core.js、audio.js、這款故事的 meta／章節／art（放在 window.STORY）。
(function () {
  'use strict';
  const { meta, texts, art } = window.STORY, A = window.SKA;
  const S = SK.build(meta, texts), ui = meta.ui || {};
  const KEY = meta.slug + ':v1';
  const $ = (q, r) => (r || document).querySelector(q);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rich = s => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
  const clone = o => JSON.parse(JSON.stringify(o));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const svg = (inner, vb, cls, fit) => `<svg class="${cls || ''}" viewBox="${vb}" preserveAspectRatio="${fit || 'xMidYMid meet'}" aria-hidden="true">${inner}</svg>`;
  const icon = id => svg((art.icon[id] || (() => '<circle cx="50" cy="50" r="30" fill="#999"/>'))(), '0 0 100 100', 'ic');

  // ---------- 存檔 ----------
  // { v, cur:目前進度, trail:[選擇點], ch:{章:進章時的狀態}, ends:{結局:時間}, read:{場景:讀到第幾行}, set:{設定} }
  const fresh = () => ({ v: 1, cur: null, trail: [], ch: {}, ends: {}, read: {}, set: {}, how: 0 });
  let save = fresh(), storeOK = true;
  try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.v === 1) save = Object.assign(fresh(), j); } catch (e) { storeOK = false; }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); storeOK = true; } catch (e) { storeOK = false; } };
  const cfg = Object.assign({ size: ui.size || 1, voice: !!ui.voice, music: true, sfx: true, auto: !!ui.auto, two: !!ui.twoTap }, save.set);
  const setCfg = o => { Object.assign(cfg, o); save.set = clone(cfg); store(); applyCfg(); };

  // ---------- 畫面骨架 ----------
  const app = $('#app');
  app.innerHTML = `
  <div id="stage"><div id="bg"></div><div id="cast"></div><div id="fx"></div><div id="over"></div></div>
  <div id="panel"><div id="scroll"><div id="text" aria-live="polite"></div><div id="opts"></div></div><button id="more" type="button" aria-label="下一句"></button></div>
  <div id="bar">
    <button data-a="menu" aria-label="選單" title="選單">${gi('menu')}</button><span id="where"></span>
    <button data-a="skip" aria-label="快轉看過的內容" title="快轉看過的內容" hidden>${gi('skip')}</button>
    <button data-a="back" aria-label="回到上一個選擇" title="回到上一個選擇">${gi('back')}</button>
    <button data-a="book" aria-label="${esc(ui.bookName || '筆記')}" title="${esc(ui.bookName || '筆記')}">${gi('book')}<i id="dot" hidden></i></button>
    <button data-a="voice" aria-label="語音" title="語音">${gi('voice')}</button>
  </div>
  <div id="toast" role="status"></div><div id="cover"></div><div id="sheet" role="dialog" aria-modal="true" hidden></div>`;
  function gi(id) {   // 介面圖示（線條）
    const p = (art.gi || {})[id] || {
      menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', skip: '<path d="M4 6l7 6-7 6zM12 6l7 6-7 6z"/>', back: '<path d="M9 7L4 12l5 5M4 12h10a5 5 0 010 10h-2" transform="translate(0 -3)"/>',
      book: '<path d="M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2zM5 18a2 2 0 012-2h12M9 8h6"/>', voice: '<path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>',
      mute: '<path d="M4 9v6h4l5 4V5L8 9zM17 9.5l5 5M22 9.5l-5 5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', play: '<path d="M7 5l12 7-12 7z" fill="currentColor"/>', star: '<path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z"/>',
      list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
      lock: '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 017 0v3"/>', ok: '<path d="M5 12.5l5 5L19 7"/>', home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', redo: '<path d="M19 12a7 7 0 11-2-5M19 4v4h-4"/>', hand: '<path d="M9 12V5a1.6 1.6 0 013.2 0v5l5 1.2a2 2 0 011.5 2.3L18 19H10l-4-5a1.5 1.5 0 012.3-2z"/>',
    }[id] || '';
    return `<svg viewBox="0 0 24 24" class="gi" aria-hidden="true">${p}</svg>`;
  }
  const bgEl = $('#bg'), castEl = $('#cast'), textEl = $('#text'), optEl = $('#opts'), scr = $('#scroll'), sheet = $('#sheet'), cover = $('#cover'), more = $('#more');
  document.documentElement.classList.add('flow-' + (ui.flow || 'page'));
  if (art.mount) art.mount(app);   // 各款可以在舞台上多疊東西（顆粒、霧、紙紋）
  function applyCfg() {
    document.documentElement.style.setProperty('--fs', [.9, 1, 1.18, 1.4, 1.65][cfg.size]);
    A.config({ voice: cfg.voice, music: cfg.music, sfx: cfg.sfx });
    const b = $('[data-a=voice]'); b.innerHTML = gi(cfg.voice ? 'voice' : 'mute'); b.setAttribute('aria-pressed', cfg.voice);
  }

  // ---------- 舞台 ----------
  let st = null, stage = null, page = [], log = [], mode = 'title', opts = [], picked = -1, skipping = false, turn = 0;
  const newStage = () => ({ bg: '', music: '', cast: [] });
  function drawBg(id, now) {
    app.dataset.bg = id || '';
    if (!id) { bgEl.innerHTML = ''; return; }
    const f = art.bg[id], n = el('div', 'layer' + (now ? '' : ' in'), svg(f ? f() : '', '0 0 1200 1000', '', 'xMidYMid slice'));
    n.dataset.id = id; bgEl.appendChild(n);
    const old = [...bgEl.children].slice(0, -1);
    setTimeout(() => old.forEach(o => o.remove()), now ? 0 : 900);
  }
  const SLOT = { left: 24, center: 50, right: 76 };
  function drawCast(speaker) {
    app.dataset.who = speaker || ''; app.dataset.side = (stage.cast.find(c => c.who === speaker) || {}).side || '';
    const keep = new Set();
    for (const c of stage.cast) {
      const def = art.char[c.who]; if (!def) continue;
      keep.add(c.who);
      let n = castEl.querySelector(`[data-w="${c.who}"]`);
      const key = c.face || 'calm';
      if (!n) { n = el('div', 'ch enter'); n.dataset.w = c.who; castEl.appendChild(n); requestAnimationFrame(() => requestAnimationFrame(() => n.classList.remove('enter'))); }
      if (n.dataset.f !== key) { n.innerHTML = svg(def.draw(key), def.vb || '0 0 400 560', '', 'xMidYMax meet'); n.dataset.f = key; }
      n.style.left = (SLOT[c.side] || 50) + '%'; n.style.height = (def.h || 78) + '%'; n.style.bottom = (def.y || 0) + '%';
      n.classList.toggle('talk', speaker === c.who); n.classList.toggle('dim', !!speaker && speaker !== c.who && !!art.char[speaker]);
      n.style.zIndex = speaker === c.who ? 3 : 2;
    }
    for (const n of [...castEl.children]) if (!keep.has(n.dataset.w)) { n.classList.add('enter'); setTimeout(() => n.remove(), 350); n.dataset.w = ''; }
  }
  function show(who, face, side) {
    if (!art.char[who]) return;
    let c = stage.cast.find(x => x.who === who);
    if (!c) {
      const used = stage.cast.map(x => x.side), order = stage.cast.length ? ['right', 'left', 'center'] : ['center', 'right', 'left'];
      if (stage.cast.length === 1 && used[0] === 'center' && !side) { stage.cast[0].side = 'left'; }
      const used2 = stage.cast.map(x => x.side);
      if (stage.cast.length >= 3) stage.cast.shift();
      c = { who, face: '', side: side || order.find(s => !used2.includes(s)) || 'right' };
      stage.cast.push(c);
    }
    if (side) { c.side = side; stage.cast = stage.cast.filter(x => x === c || x.side !== side); }   // 同一個位子只站一個人
    if (face) c.face = face;
  }
  function fx(id) { const f = $('#fx'); f.className = ''; app.classList.remove('shake'); void f.offsetWidth; if (id === 'shake') app.classList.add('shake'); else f.className = id; }

  // ---------- 文字 ----------
  const nameOf = who => (meta.cast[who] || {}).name || who;
  function lineEl(p) {
    if (p.t === 'card') return cardEl(p);
    if (p.t === 'chose') return el('p', 'chose', gi('hand') + '<span>' + rich(p.text) + '</span>');
    const c = meta.cast[p.who] || {}, d = el('p', p.who ? 'say' : 'nar');
    d.innerHTML = p.who ? `<b style="--c:${c.color || 'var(--accent)'}">${esc(nameOf(p.who))}</b><span>${rich(p.text)}</span>` : rich(p.text);
    return d;
  }
  function cardEl(p) {
    const d = el('figure', 'card k-' + p.kind);
    if (p.kind === 'photo') {
      d.innerHTML = svg((art.photo[p.id] || (() => ''))(), art.photoVB || '0 0 600 600', 'ph') + (p.title ? `<figcaption>${rich(p.title)}</figcaption>` : '');
      d.tabIndex = 0; d.setAttribute('role', 'button'); d.setAttribute('aria-label', '放大照片：' + p.title); d.onclick = e => { e.stopPropagation(); zoom(p.id, p.title); };
      return d;
    }
    if (p.kind === 'chat') {
      d.innerHTML = `<header>${rich(p.title)}</header>` + p.lines.filter(Boolean).map(l => { const m = l.match(/^(>)?\s*([^:：]+)[:：]\s*(.*)$/); return m ? `<div class="msg${m[1] ? ' me' : ''}"><i>${rich(m[2])}</i><span>${rich(m[3])}</span></div>` : `<div class="sys">${rich(l)}</div>`; }).join('');
      return d;
    }
    d.innerHTML = (p.title ? `<header>${rich(p.title)}${p.sub ? `<small>${rich(p.sub)}</small>` : ''}</header>` : '') + p.lines.map(l => l ? `<p>${rich(l)}</p>` : '<p class="gap"></p>').join('');
    return d;
  }
  function zoom(id, title) {
    const o = $('#over'); o.innerHTML = ''; const z = el('div', 'zoom', svg(art.photo[id](), art.photoVB || '0 0 600 600') + (title ? `<p>${rich(title)}</p>` : ''));
    document.body.appendChild(z); z.onclick = e => { e.stopPropagation(); z.remove(); }; A.sfx('page');
  }
  function addLine(p) {
    if (ui.flow === 'line') textEl.innerHTML = '';
    textEl.querySelectorAll('.now').forEach(n => n.classList.remove('now'));
    const d = lineEl(p); d.classList.add('now'); if (skipping) d.classList.add('quick'); textEl.appendChild(d); page.push(p);
    toEnd();
  }
  // 新內容比畫面高時，從新內容的開頭看起，不要直接跳到最底
  function toEnd() { requestAnimationFrame(() => { const n = textEl.lastElementChild; if (!n) return; const top = n.offsetTop - 16, end = scr.scrollHeight - scr.clientHeight; scr.scrollTo({ top: Math.min(top, end), behavior: skipping ? 'auto' : 'smooth' }); }); }
  function clearPage() { textEl.innerHTML = ''; page = []; scr.scrollTop = 0; }
  const spoken = p => p.t === 'card' ? [p.title].concat(p.lines || []).map(x => String(x || '').replace(/^>/, '')).filter(x => SK.plain(x).trim()) : [p.text];   // 卡片一行一行唸

  // ---------- 一步一步往下讀 ----------
  let toastT = 0; const toasts = [];
  function toast(html) { toasts.push(html); if (toasts.length === 1) nextToast(); }
  function nextToast() { const t = $('#toast'); if (!toasts.length) return; t.innerHTML = toasts[0]; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => { t.classList.remove('on'); setTimeout(() => { toasts.shift(); nextToast(); }, 260); }, toasts.length > 1 ? 1300 : 2300); }
  const snap = () => ({ st: { sc: st.sc, ip: st.at || 0, v: clone(st.v) }, stage: clone(stage), page: page.slice(-14) });
  function autosave(pageNow) { save.cur = Object.assign(snap(), { page: pageNow.slice(-14), log: log.slice(-160) }); store(); }
  function tellVars(list) {
    for (const e of list) {
      const d = (meta.vars || {})[e.k]; if (!d || skipping) continue;
      if (d.toast) toast(`${d.icon ? icon(d.icon) : ''}<span>${esc(d.toast)}</span>`);
      else if (d.label && e.op !== '=') toast(`${d.icon ? icon(d.icon) : ''}<span>${esc(d.label)} ${e.op === '-=' ? '－' : '＋'}${e.n}</span>`);
    }
  }
  function pump() {
    turn++; more.hidden = true; optEl.innerHTML = ''; optEl.className = '';
    let bgChanged = false;
    for (;;) {
      const e = SK.step(S, st);
      if (e.t === 'bg') { if (stage.bg !== e.id) { stage.bg = e.id; stage.cast = []; drawBg(e.id); bgChanged = true; if (!skipping) A.sfx('page'); } continue; }
      if (e.t === 'music') { stage.music = e.id; A.music(e.id); continue; }
      if (e.t === 'sfx') { if (!skipping) A.sfx(e.id); continue; }
      if (e.t === 'fx') { if (!skipping) fx(e.id); continue; }
      if (e.t === 'show') { show(e.who, e.face, e.side); drawCast(); continue; }
      if (e.t === 'hide') { stage.cast = e.who === 'all' ? [] : stage.cast.filter(c => c.who !== e.who); drawCast(); continue; }
      if (e.t === 'set') { tellVars(e.fx); continue; }
      if (e.t === 'get') { gotThing(e); continue; }
      if (e.t === 'lose') continue;
      if (e.t === 'chapter') { skipping = false; stage = Object.assign(newStage(), { music: stage.music }); clearPage(); drawCast(); enterChapter(e.id); return; }
      if (e.t === 'say' || e.t === 'card') {
        const seen = (save.read[e.sc] ?? -1) >= e.ip;
        if (bgChanged && ui.flow !== 'line' && page.length > 2) clearPage();
        autosave(page);
        if (!seen) save.read[e.sc] = e.ip;
        if (skipping && !seen) skipping = false;
        const p = e.t === 'card' ? { t: 'card', kind: e.kind, title: e.title, sub: e.sub, id: e.id, lines: e.lines } : { t: 'say', who: e.who, text: e.text };
        if (e.who) show(e.who, e.face);
        drawCast(e.who); log.push(p); addLine(p);
        if (skipping) { if (page.length > 40) clearPage(); continue; }
        mode = 'say'; more.hidden = false; $('[data-a=skip]').hidden = !seen;
        voiceLine(p);
        return;
      }
      if (e.t === 'choices' || e.t === 'ask') { skipping = false; $('[data-a=skip]').hidden = true; mode = e.t; opts = e.list; picked = -1; drawCast(); pushTrail(); autosave(page); e.t === 'ask' ? askUI(e) : choiceUI(e); return; }
      if (e.t === 'end') { skipping = false; mode = 'end'; autosave(page); ending(e.id); return; }
      if (e.t === 'tobe') { skipping = false; mode = 'end'; autosave(page); tobe(e); return; }
    }
  }
  // 接下來幾句（含選項），先把錄音抓好
  function coming() {
    const sc = S.scenes[st.sc], out = []; if (!sc) return out;
    let ip = st.ip, cur = sc; for (let n = 0; n < 40 && out.length < 5; n++) {
      const op = cur.ops[ip++]; if (!op) { cur.choices.forEach(c => c.text && out.push([c.text])); break; }
      if (op.t === 'say') out.push([SK.fill(op.text, st.v), op.who]); else if (op.t === 'goto' && S.scenes[op.to]) { cur = S.scenes[op.to]; ip = 0; }
    }
    return out;
  }
  async function voiceLine(p) {
    const my = turn, c = meta.cast[p.who] || {};
    if (!cfg.voice && !cfg.auto) return;
    const n = p.who && castEl.querySelector(`[data-w="${p.who}"]`); if (n && cfg.voice) n.classList.add('mouth');
    const say = spoken(p); A.ahead(say.map(t => [t, p.who]).concat(coming()));
    let ok = true; for (const t of say) { ok = await A.speak(t, c.voice, p.who); if (!ok || my !== turn) { ok = false; break; } }
    if (n) n.classList.remove('mouth');
    if (ok && cfg.auto && my === turn && mode === 'say' && sheet.hidden && !document.hidden) { await new Promise(r => setTimeout(r, A.has(say[0], p.who) ? 240 : 450)); if (my === turn && sheet.hidden) advance(); }
  }
  function advance() {
    if (mode !== 'say' || !sheet.hidden) return;
    A.stopVoice(); pump();
  }
  function gotThing(e) {
    const d = (e.kind === 'item' ? meta.items : meta.clues)[e.id] || {};
    $('#dot').hidden = false;
    if (skipping) return;
    A.sfx(e.kind === 'item' ? 'get' : 'clue');
    toast(`${d.icon ? icon(d.icon) : gi('book')}<span>${e.kind === 'item' ? '得到' : esc(ui.clueWord || '記下')}：${esc(d.name || e.id)}</span>`);
  }

  // ---------- 選擇 ----------
  function pushTrail() {
    const t = save.trail, key = st.sc, last = t[t.length - 1];
    const s = Object.assign(snap(), { key });
    if (last && last.key === key && last.st.ip === s.st.ip && JSON.stringify(last.st.v) === JSON.stringify(s.st.v)) t.pop();
    t.push(s); while (t.length > 24) t.shift();
  }
  function choiceUI(e) {
    const kid = !!ui.pics;
    optEl.className = kid ? 'pics n' + opts.length : 'list';
    opts.forEach((o, i) => {
      const b = el('button', 'opt' + (o.locked ? ' locked' : ''));
      b.type = 'button'; b.innerHTML = (kid ? icon(o.icon) : `<kbd>${i + 1}</kbd>`) + `<span>${rich(o.text)}${o.locked ? `<small>${gi('lock')}${rich(o.hint)}</small>` : ''}</span>` + (kid ? `<i class="ok">${gi('ok')}</i>` : '');
      b.onclick = ev => { ev.stopPropagation(); tapOpt(i); };
      optEl.appendChild(b);
    });
    requestAnimationFrame(() => scr.scrollTo({ top: scr.scrollHeight, behavior: 'smooth' }));
    if (cfg.voice && kid) readOpts();
  }
  async function readOpts() {   // 一個一個唸給還不識字的孩子聽，唸到誰誰就跳一下
    const my = turn;
    for (let i = 0; i < opts.length; i++) {
      const b = optEl.children[i]; if (!b || my !== turn || picked >= 0) return;
      b.classList.add('hear'); const ok = await A.speak(opts[i].text); b.classList.remove('hear');
      if (!ok) return;
    }
  }
  function tapOpt(i) {
    const o = opts[i], b = optEl.children[i]; if (!o || mode !== 'choices') return;
    A.wake();
    if (o.locked) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); A.sfx('buzz'); if (cfg.voice) A.speak(o.hint); return; }
    if (ui.pics && cfg.two && picked !== i) {
      picked = i; [...optEl.children].forEach((x, k) => x.classList.toggle('sel', k === i)); A.sfx('hover'); if (cfg.voice) A.speak(o.text); return;
    }
    choose(o);
  }
  function choose(o) {
    A.stopVoice(); A.sfx('pick');
    const c = S.scenes[st.sc].choices[o.i], before = clone(st.v);
    const text = o.text || (thing(o.need).name || '');
    SK.choose(S, st, o.i); log.push({ t: 'chose', text });
    tellVars(c.fx.filter(f => (before[f.k] || 0) !== (st.v[f.k] || 0)));
    clearPage(); if (ui.flow !== 'line') { const p = { t: 'chose', text }; textEl.appendChild(lineEl(p)); page.push(p); }
    pump();
  }
  const thing = need => { const [k, id] = String(need).split('.'); return (k === 'item' ? meta.items : meta.clues)[id] || {}; };
  // 出示東西：從背包／筆記裡挑一樣
  function askUI(e) {
    optEl.className = 'ask'; optEl.appendChild(el('p', 'q', rich(e.q)));
    const kind = (opts.find(o => o.need && o.need !== '*') || { need: ui.askKind || 'clue.' }).need.split('.')[0], g = el('div', 'things'); optEl.appendChild(g);
    const have = Object.keys(st.v).filter(k => k.startsWith(kind + '.'));
    const other = opts.find(o => o.need === '*');
    let sel = null;
    const go = el('button', 'go'); go.type = 'button'; go.textContent = ui.askGo || '就是這個'; go.disabled = true;
    const about = el('p', 'about');
    for (const k of have) {
      const d = thing(k), b = el('button', 'thing', icon(d.icon) + `<span>${esc(d.name || k)}</span>`); b.type = 'button';
      b.onclick = ev => { ev.stopPropagation(); sel = k; [...g.children].forEach(x => x.classList.toggle('sel', x === b)); about.innerHTML = rich(d.text || ''); go.disabled = false; A.sfx('hover'); if (cfg.voice) A.speak(d.name + '。' + (d.text || '')); };
      g.appendChild(b);
    }
    if (!have.length) g.appendChild(el('p', 'none', '還沒有東西可以拿出來。'));
    go.onclick = ev => { ev.stopPropagation(); const o = opts.find(x => x.need === sel) || other; if (o) choose(Object.assign({}, o, { text: thing(sel).name })); };
    optEl.append(about, go);
    if (other && ui.askSkip !== false) { const n = el('button', 'pass', ui.askPass || '我不確定'); n.type = 'button'; n.onclick = ev => { ev.stopPropagation(); choose(Object.assign({}, other, { text: ui.askPass || '我不確定' })); }; optEl.appendChild(n); }
    requestAnimationFrame(() => scr.scrollTo({ top: scr.scrollHeight, behavior: 'smooth' }));
    if (cfg.voice) A.speak(e.q);
  }
  function load(s) {   // 從快照接回去
    st = clone(s.st); stage = clone(s.stage); page = [];
    bgEl.innerHTML = ''; castEl.innerHTML = ''; textEl.innerHTML = ''; toasts.length = 0; $('#toast').classList.remove('on');
    drawBg(stage.bg, true); drawCast(); A.music(stage.music);
    for (const p of s.page || []) { textEl.appendChild(lineEl(p)); page.push(p); }
    if (ui.flow === 'line') while (textEl.children.length > 1) textEl.firstChild.remove();
    where(); hideCover(); closeSheet(); mode = 'say'; pump();
  }
  function rewind() {
    const t = save.trail; if (mode === 'choices' || mode === 'ask') t.pop();
    const s = t.pop(); if (!s) { toast('<span>前面沒有可以重選的地方了</span>'); if (mode === 'choices' || mode === 'ask') pushTrail(); return; }
    A.stopVoice(); A.sfx('page'); log.push({ t: 'chose', text: '（回到這個選擇）' }); load(s);
  }

  // ---------- 章節、結局 ----------
  const chIndex = id => meta.chapters.findIndex(c => c.id === id);
  const NUM = '一二三四五六七八九十'.split('');
  const chName = id => { const i = chIndex(id); return `第${i < 10 ? NUM[i] : '十' + (NUM[i - 10] || '')}章`; };
  function where() { const s = S.scenes[st.sc]; $('#where').textContent = s ? chName(s.ch) + '　' + meta.chapters[chIndex(s.ch)].title : ''; }
  function enterChapter(id) {
    st.at = st.ip; save.ch[id] = { v: clone(st.v) }; where();
    const c = meta.chapters[chIndex(id)];
    mode = 'cover'; A.stopVoice(); A.sfx(ui.chapterSfx || 'bell'); preload(id);
    cover.className = 'on chap'; cover.innerHTML = `<div class="art">${svg((art.bg[c.cover || meta.cover] || (() => ''))(), '0 0 1200 1000', '', 'xMidYMid slice')}</div><div class="in"><small>${chName(id)}</small><h1>${esc(c.title)}</h1><button class="big" type="button">${gi('play')}<span>開始</span></button></div>`;
    if (cfg.voice) A.speak(chName(id) + '，' + c.title);
    save.cur = Object.assign(snap(), { log: log.slice(-160) }); store();
    cover.querySelector('.big').onclick = () => { A.wake(); A.stopVoice(); hideCover(); mode = 'say'; pump(); };
  }
  const preload = id => ((art.files || {})[id] || []).forEach(u => { new Image().src = u; });   // 這一章的點陣圖先抓好，翻頁才不會閃
  function hideCover() { cover.className = ''; cover.innerHTML = ''; app.classList.remove('titled'); }
  function startChapter(id) {
    const comp = S.chapters.find(c => c.id === id), s = save.ch[id]; if (!comp || !s) return;
    st = { sc: comp.start, ip: 0, v: clone(s.v) }; stage = newStage(); log = []; save.trail = []; clearPage(); castEl.innerHTML = ''; bgEl.innerHTML = ''; closeSheet(); hideCover(); enterChapter(id);
  }
  function newGame() { st = SK.newState(S); stage = newStage(); log = []; save.trail = []; clearPage(); castEl.innerHTML = ''; bgEl.innerHTML = ''; closeSheet(); enterChapter(S.chapters[0].id); }
  const endBtns = `<div class="row"><button type="button" data-e="back">${gi('back')}<span>回到最後一個選擇</span></button><button type="button" data-e="chap">${gi('list')}<span>從某一章重來</span></button><button type="button" data-e="ends">${gi('star')}<span>看結局收藏</span></button></div>`;
  function wireEnd() { cover.querySelectorAll('[data-e]').forEach(b => b.onclick = () => ({ back: () => { const s = save.trail.pop(); if (s) load(s); }, chap: () => openSheet('chap'), ends: () => openSheet('ends') }[b.dataset.e]())); }
  function ending(id) {
    const d = meta.endings[id], first = !save.ends[id]; save.ends[id] = save.ends[id] || new Date().toISOString().slice(0, 10); store();
    const n = Object.keys(save.ends).length, all = Object.keys(meta.endings).length;
    cover.className = 'on fin'; cover.innerHTML = `<div class="art">${svg((art.bg[d.art] || (() => ''))(), '0 0 1200 1000', '', 'xMidYMid slice')}</div><div class="in"><small>結局 ${n} / ${all}${first ? '　新的結局！' : ''}</small><h1>${esc(d.name)}</h1><p>${rich(d.text)}</p>${endBtns}</div>`;
    A.sfx('win'); if (cfg.voice) A.speak('結局。' + d.name + '。' + d.text); wireEnd();
  }
  function tobe(e) {
    const c = meta.chapters[chIndex(e.from)];
    cover.className = 'on fin'; cover.innerHTML = `<div class="art">${svg((art.bg[c.cover || meta.cover] || (() => ''))(), '0 0 1200 1000', '', 'xMidYMid slice')}</div><div class="in"><small>${chName(e.from)}　完</small><h1>${e.next ? '下一章：' + esc(e.next.title) : '待續'}</h1><p>${rich(meta.tobe || '後面的故事還在寫。你做過的選擇都記著，下一章會接著走。')}</p>${endBtns}</div>`;
    A.sfx('win'); if (cfg.voice) A.speak(chName(e.from) + '，完。'); wireEnd();
  }

  // ---------- 標題 ----------
  function title() {
    mode = 'title'; turn++; A.stopVoice(); app.classList.add('titled'); closeSheet();
    const n = Object.keys(save.ends).length, all = Object.keys(meta.endings).length;
    const cur = save.cur && S.scenes[save.cur.st.sc];
    cover.className = 'on title'; cover.innerHTML = `<div class="art">${svg(art.bg[meta.cover](), '0 0 1200 1000', '', 'xMidYMid slice')}</div>
      <div class="in"><h1>${art.logo ? art.logo() : esc(meta.title)}</h1><p class="tag">${esc(meta.tagline)}</p>
      <div class="menu">${cur ? `<button class="big" data-m="go">${gi('play')}<span>繼續<small>${chName(cur.ch)}　${esc(meta.chapters[chIndex(cur.ch)].title)}</small></span></button><button data-m="new">${gi('redo')}<span>從頭開始</span></button>` : `<button class="big" data-m="new">${gi('play')}<span>開始</span></button>`}
      <button data-m="chap">${gi('list')}<span>章節</span></button><button data-m="ends">${gi('star')}<span>結局 ${n} / ${all}</span></button><button data-m="set">${gi('gear')}<span>設定</span></button><a href="../index.html">${gi('home')}<span>回大廳</span></a></div>
      ${storeOK ? '' : '<p class="warn">這個瀏覽器現在不能存檔，關掉頁面進度就會不見。</p>'}</div>`;
    cover.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
      A.wake(); const m = b.dataset.m;
      if (m === 'go') { log = (save.cur.log || []).slice(); resumeCur(); }
      else if (m === 'new') { if (cur) openSheet('new'); else how(newGame); }
      else openSheet(m);
    });
  }
  function resumeCur() {
    if (!S.scenes[save.cur.st.sc]) { const ids = Object.keys(save.ch); return ids.length ? startChapter(ids[ids.length - 1]) : newGame(); }   // 改版後場景不見了：從那一章開頭接
    const s = save.cur, sc = S.scenes[s.st.sc]; if (s.st.ip > sc.ops.length) s.st.ip = 0;
    load(s); preload(sc.ch);
  }
  // 第一次玩：三張圖教怎麼玩（不識字也看得懂）
  function how(then) {
    if (save.how) return then();
    const H = ui.pics ? [['tap', '點一下，往下翻。'], ['pick', '圖片會唸給你聽。點一次先聽，再點一次就選它。'], ['ends', '選不一樣的路，會走到不一樣的結局。']]
      : [['tap', '點畫面任何地方往下讀。'], ['pick', '你選過的事，後面的章節都會記得。'], ['ends', '進度自動存檔。右上角的箭頭可以回到上一個選擇。']];
    let i = 0; mode = 'cover';
    const draw = () => {
      cover.className = 'on how'; cover.innerHTML = `<div class="in"><div class="pic">${howPic(H[i][0])}</div><p>${H[i][1]}</p><div class="dots">${H.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><button class="big" type="button">${gi(i < H.length - 1 ? 'play' : 'ok')}<span>${i < H.length - 1 ? '下一張' : '開始玩'}</span></button></div>`;
      if (cfg.voice) A.speak(H[i][1]);
      cover.querySelector('.big').onclick = () => { A.wake(); A.sfx('page'); if (++i < H.length) draw(); else { save.how = 1; store(); then(); } };
    };
    draw();
  }
  function howPic(k) {
    if (art.how) return art.how(k);
    const hand = (x, y) => `<g class="hh" transform="translate(${x} ${y})"><path d="M0 0c-6-9 4-16 10-8l12 18V-18c0-10 14-10 14 0v26l22 6c8 2 11 9 9 16l-6 26H26z" fill="#fff" stroke="#333" stroke-width="4" stroke-linejoin="round"/></g>`;
    const book = `<rect x="30" y="20" width="240" height="160" rx="14" fill="#fff" stroke="#333" stroke-width="5"/><rect x="42" y="32" width="216" height="80" rx="8" fill="var(--accent)" opacity=".5"/>`;
    if (k === 'tap') return svg(`${book}<path d="M54 132h150M54 152h110" stroke="#999" stroke-width="7" stroke-linecap="round"/>${hand(200, 140)}`, '0 0 300 220');
    if (k === 'pick') return svg(`<rect x="24" y="30" width="112" height="140" rx="16" fill="#fff" stroke="#333" stroke-width="5"/><circle cx="80" cy="84" r="30" fill="#8cc6e8"/><rect x="164" y="22" width="112" height="152" rx="16" fill="#fff" stroke="var(--accent)" stroke-width="9"/><path d="M220 54l28 52h-56z" fill="#f3b04c"/><circle cx="262" cy="34" r="19" fill="#3aa76d"/><path d="M253 34l7 7 12-14" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M56 144h48M196 144h48" stroke="#999" stroke-width="7" stroke-linecap="round"/>${hand(206, 142)}`, '0 0 300 220');
    return svg(`<path d="M150 190c0-50-70-40-80-100M150 190c0-60 0-60 0-110M150 190c0-50 70-40 80-100" fill="none" stroke="#333" stroke-width="7" stroke-dasharray="4 14" stroke-linecap="round"/>${[[66, 60], [150, 46], [234, 60]].map(([x, y], i) => `<path transform="translate(${x} ${y})" d="M0-28l8 18 20 2-15 13 5 20L0 15l-18 10 5-20-15-13 20-2z" fill="${['#f3b04c', '#e8776a', '#6fb7de'][i]}" stroke="#333" stroke-width="4" stroke-linejoin="round"/>`).join('')}`, '0 0 300 220');
  }

  // ---------- 視窗：選單、筆記、章節、結局、設定、回顧 ----------
  let backTo = null;
  function closeSheet() { sheet.hidden = true; sheet.innerHTML = ''; }
  function openSheet(id) {
    A.stopVoice(); A.sfx('page');
    const V = SHEETS[id](); sheet.hidden = false;
    sheet.innerHTML = `<div class="box s-${id}"><header><h2>${V.title}</h2><button type="button" class="x" aria-label="關閉">${gi('x')}</button></header><div class="cont">${V.html}</div></div>`;
    sheet.querySelector('.x').onclick = () => { closeSheet(); if (mode === 'say') voiceLine(page[page.length - 1] || {}); };
    if (V.wire) V.wire($('.cont', sheet));
  }
  sheet.addEventListener('click', e => { if (e.target === sheet) $('.x', sheet).click(); });
  const thumb = id => svg((art.bg[id] || (() => '<rect width="1200" height="1000" fill="#888"/>'))(), '0 0 1200 1000', '', 'xMidYMid slice');
  const SHEETS = {
    menu: () => ({ title: esc(meta.title), html: `<div class="menu2">${[['log', 'list', '看前面的內容'], ['book', 'book', ui.bookName || '筆記'], ['chap', 'play', '章節'], ['ends', 'star', '結局收藏'], ['set', 'gear', '設定'], ['title', 'home', '回標題畫面']].map(([a, g, t]) => `<button type="button" data-g="${a}">${gi(g)}<span>${t}</span></button>`).join('')}</div>`, wire: r => r.querySelectorAll('[data-g]').forEach(b => b.onclick = () => b.dataset.g === 'title' ? title() : openSheet(b.dataset.g)) }),
    log: () => ({ title: '前面的內容', html: '<div class="log"></div>', wire: r => { const d = r.firstChild; log.slice(-120).forEach(p => d.appendChild(lineEl(p))); requestAnimationFrame(() => r.scrollTop = r.scrollHeight); } }),
    book: () => {
      $('#dot').hidden = true; const v = st ? st.v : {};
      const has = (k, all) => Object.keys(v).filter(x => x.startsWith(k + '.')).map(x => all[x.slice(k.length + 1)]).filter(Boolean);
      const stats = Object.entries(meta.vars || {}).filter(([, d]) => d.label);
      const items = has('item', meta.items || {}), clues = has('clue', meta.clues || {});
      const people = Object.entries(meta.cast).filter(([k, c]) => c.about && v['met.' + k]);
      const sec = (t, l) => l.length ? `<h3>${t}</h3><div class="cards">${l.map(d => `<button type="button" class="it" data-say="${esc(d.name + '。' + SK.plain(d.text || ''))}">${icon(d.icon)}<span><b>${esc(d.name)}</b>${rich(d.text || '')}</span></button>`).join('')}</div>` : '';
      return { title: esc(ui.bookName || '筆記'), html:
        (stats.length ? `<div class="stats">${stats.map(([k, d]) => { const n = v[k] || 0; return `<div>${icon(d.icon)}<b>${esc(d.label)}</b><span class="meter" aria-label="${n} / ${d.max}">${Array.from({ length: d.max - Math.max(0, d.min) }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></div>`; }).join('')}</div>` : '')
        + sec(ui.itemWord || '帶在身上的東西', items) + sec(ui.clueHead || '線索', clues)
        + (people.length ? `<h3>認識的人</h3><div class="cards">${people.map(([k, c]) => `<div class="it">${art.char[k] ? svg(art.char[k].draw('calm'), art.char[k].face || '80 40 240 240', 'ic face') : ''}<span><b>${esc(c.name)}</b>${rich(SK.fill(c.about, v))}</span></div>`).join('')}</div>` : '')
        + (!stats.length && !items.length && !clues.length && !people.length ? '<p class="none">現在還是空的。</p>' : ''),
        wire: r => r.querySelectorAll('[data-say]').forEach(b => b.onclick = () => { if (cfg.voice) A.speak(b.dataset.say); }) };
    },
    chap: () => ({ title: '章節', html: `<p class="tip">從某一章重來，會帶著你走到那一章時的選擇。</p><div class="chs">${meta.chapters.map((c, i) => { const ok = save.ch[c.id] && S.chapters.some(x => x.id === c.id), made = S.chapters.some(x => x.id === c.id); return `<button type="button" data-c="${c.id}" ${ok ? '' : 'disabled'}><i>${ok ? thumb(c.cover || meta.cover) : gi('lock')}</i><span><small>${chName(c.id)}</small>${ok || made ? esc(c.title) : '還在寫'}</span></button>`; }).join('')}</div>`,
      wire: r => r.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { A.wake(); startChapter(b.dataset.c); }) }),
    ends: () => { const E = Object.entries(meta.endings); return { title: '結局收藏', html: `<p class="tip">找到 ${Object.keys(save.ends).length} 個，總共 ${E.length} 個。</p><div class="ends">${E.map(([k, d]) => save.ends[k] ? `<div class="got"><i>${thumb(d.art)}</i><span><b>${esc(d.name)}</b>${rich(d.text)}</span></div>` : `<div><i>${gi('lock')}</i><span><b>？？？</b>${rich(d.hint)}</span></div>`).join('')}</div>` }; },
    new: () => ({ title: '從頭開始？', html: '<p>目前讀到一半的進度會換成新的。找到的結局和到過的章節會留著。</p><div class="menu2"><button type="button" data-y>重新開始</button><button type="button" data-n>先不要</button></div>', wire: r => { $('[data-y]', r).onclick = () => { closeSheet(); newGame(); }; $('[data-n]', r).onclick = closeSheet; } }),
    set: () => ({ title: '設定', html: `
      <div class="setrow"><span>字的大小</span><div class="seg">${['小', '中', '大', '特大', '最大'].map((t, i) => `<button type="button" data-size="${i}" aria-pressed="${cfg.size === i}" style="font-size:${[13, 15, 18, 21, 24][i]}px">${t}</button>`).join('')}</div></div>
      ${[['voice', '唸給我聽'], ['auto', '自動翻頁'], ['music', '音樂'], ['sfx', '音效']].concat(ui.pics ? [['two', '選項點兩次才算（先聽再選）']] : []).map(([k, t]) => `<div class="setrow"><span>${t}</span><button type="button" class="sw" role="switch" data-k="${k}" aria-checked="${!!cfg[k]}" aria-label="${t}"></button></div>`).join('')}
      <p class="tip">${ui.recorded ? '故事是錄好的聲音。還沒錄到的句子，會用這台裝置內建的中文聲音。' : '語音用的是這台裝置內建的中文聲音，每台聽起來不太一樣。'}</p>`,
      wire: r => { r.querySelectorAll('[data-size]').forEach(b => b.onclick = () => { setCfg({ size: +b.dataset.size }); r.querySelectorAll('[data-size]').forEach(x => x.setAttribute('aria-pressed', x === b)); }); r.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const v = !cfg[b.dataset.k]; setCfg({ [b.dataset.k]: v }); b.setAttribute('aria-checked', v); A.sfx('hover'); }); } }),
  };

  // ---------- 操作 ----------
  $('#bar').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); A.wake();
    ({ menu: () => openSheet('menu'), book: () => openSheet('book'), back: rewind, voice: () => { setCfg({ voice: !cfg.voice }); toast(`<span>語音${cfg.voice ? '打開' : '關掉'}了</span>`); if (cfg.voice && mode === 'say') voiceLine(page[page.length - 1] || {}); }, skip: () => { if (mode === 'say') { A.stopVoice(); skipping = true; pump(); } } })[b.dataset.a]();
  });
  let downAt = null;
  app.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY, scr.scrollTop]; });
  app.addEventListener('click', e => {
    if (e.target.closest('button,a,#bar,#sheet,#cover')) { if (e.target.closest('#more')) { A.wake(); advance(); } return; }
    if (downAt && (Math.abs(e.clientY - downAt[1]) > 12 || Math.abs(scr.scrollTop - downAt[2]) > 8)) return;   // 是在捲動，不是點
    A.wake(); advance();
  });
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const z = $('.zoom'); if (z) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { z.remove(); e.preventDefault(); } return; }
    if (e.key === 'Escape') { if (!sheet.hidden) $('.x', sheet).click(); else if (!cover.className) openSheet('menu'); return; }
    if (!sheet.hidden || (e.target.closest && e.target.closest('button,a') && (e.key === 'Enter' || e.key === ' '))) return;
    if ([' ', 'Enter', 'ArrowRight', 'ArrowDown'].includes(e.key)) { e.preventDefault(); A.wake(); if (cover.className) { const b = cover.querySelector('.big'); if (b) b.click(); } else advance(); }
    else if (/^[1-9]$/.test(e.key) && mode === 'choices') tapOpt(+e.key - 1);
    else if (e.key === 'ArrowLeft' && !cover.className) rewind();
  });
  document.addEventListener('visibilitychange', () => document.hidden ? A.hush() : A.resume());

  A.loadIndex(ui.recorded); applyCfg(); title();
  window.SKDebug = { S, get st() { return st; }, get mode() { return mode; }, get opts() { return opts; }, get save() { return save; }, jump(sc, v) { hideCover(); st = { sc, ip: 0, v: Object.assign({}, v) }; stage = stage || newStage(); clearPage(); where(); pump(); }, title, openSheet };
})();
