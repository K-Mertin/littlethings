// 第一次用手指玩時的示範（給還不認字的孩子看）：一次一步，真的按鈕外面有一圈亮光、一隻大手在上面示範，旁邊一張會動的小圖說明按了會怎樣。
// 玩家照著做到了就打勾、換下一步；一直沒做也會自己往下走，不會卡住。▶▶ 可以直接跳過。整層不擋手指（只有 ▶▶ 按得到）。
// 引擎是 how.js 的 HowStrip；內容和 racing/lesson.js 一樣（只差疊在工具列上面的 z-index），MW 實驗室的作品共用這一份（由 kit/guide.js 載入）。
//
// Lesson.start({ steps, when, end }) — when() 為假時（暫停、選單）先藏起來、時間也停；end(做到的步驟, 是不是按了跳過) 在全部結束時呼叫；noSkip 不放 ▶▶。
// 一步 = {
//   id, label（給螢幕閱讀器）, pics: [格子…]（HowStrip 的格子，可省略）,
//   marks: () => [方框…]      要亮起來的地方：元素或 { x, y, r }（畫面座標）
//   hands: [{ at: () => [x, y], cell: (g, H) => {…}, size }]   大手：小畫布的 (40, 30) 對準 at
//   begin()                   這一步開始時呼叫；ok() 回傳現在是不是正在做
//   hold: 秒                  要做滿多久（預設一做到就算）；release: true 要放開才算
//   max: 秒                   最多等多久就換下一步（預設 9，Infinity＝一直示範）
// }
(function (root) {
  'use strict';
  const CSS = `
  #lesson{position:fixed;inset:0;z-index:15;pointer-events:none}
  #lesson .ls-ring{position:absolute;box-sizing:border-box;border:5px solid #ffd23f;border-radius:50%;box-shadow:0 0 0 3px rgba(40,30,20,.55),0 0 22px 8px rgba(255,210,63,.75),inset 0 0 0 2px rgba(40,30,20,.35);animation:lsring .9s ease-in-out infinite alternate}
  #lesson .ls-hand{position:absolute;margin:0;background:none;border:0;padding:0}
  #lesson .ls-hand canvas{display:block;width:100%;height:100%}
  #lesson .ls-card{position:absolute;left:50%;top:var(--ls-top,22%);transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:20px;background:rgba(255,251,242,.96);box-shadow:0 8px 26px rgba(20,20,40,.4)}
  #lesson .ls-card .how{display:flex;align-items:center;justify-content:center;gap:4px;margin:0}
  #lesson .ls-card .how canvas{width:var(--ls-cell,min(27vw,112px));height:var(--ls-cell,min(27vw,112px));border-radius:14px;box-shadow:0 0 0 2px rgba(40,30,60,.25);display:block}
  #lesson .ls-card .how i{font-style:normal;font-size:18px;color:#ff8a1c}
  #lesson .ls-side{display:flex;flex-direction:column;align-items:center;gap:8px}
  #lesson .ls-dots{display:flex;gap:5px}
  #lesson .ls-dots b{width:9px;height:9px;border-radius:50%;background:rgba(40,30,60,.2)}
  #lesson .ls-dots b.on{background:#ff8a1c}#lesson .ls-dots b.ok{background:#3fcf8e}
  #lesson .ls-skip{pointer-events:auto;touch-action:manipulation;width:48px;height:48px;padding:0;border-radius:50%;border:2px solid rgba(40,30,60,.2);background:#fff;color:#3a3550;font:700 16px/1 system-ui,sans-serif;letter-spacing:-3px;text-indent:-3px;cursor:pointer}
  #lesson .ls-ok{position:absolute;left:50%;top:50%;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;background:#3fcf8e;border:5px solid #fff;box-sizing:border-box;box-shadow:0 6px 18px rgba(0,0,0,.3);animation:lsok .35s cubic-bezier(.2,1.7,.4,1)}
  #lesson .ls-ok::after{content:'';position:absolute;left:26px;top:12px;width:16px;height:32px;border:solid #fff;border-width:0 9px 9px 0;transform:rotate(42deg)}
  #lesson.done .ls-ring{border-color:#3fcf8e;animation:none}#lesson.done .ls-hand{visibility:hidden}
  @keyframes lsring{from{transform:scale(1)}to{transform:scale(1.1)}}
  @keyframes lsok{from{transform:scale(.2)}to{transform:scale(1)}}
  @media (max-height:460px){#lesson{--ls-cell:84px}#lesson .ls-card{top:var(--ls-top,64px);padding:7px 9px}}
  @media (prefers-reduced-motion:reduce){#lesson .ls-ring,#lesson .ls-ok{animation:none}}`;
  let cur = null, styled = false;
  const box = m => { if (!m) return null; if (m.getBoundingClientRect) { const r = m.getBoundingClientRect(); return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height } : null; } return { x: m.x, y: m.y, w: m.w || m.r * 2, h: m.h || m.r * 2, sq: m.sq }; };
  function show(c) {
    const s = c.o.steps[c.i], el = c.el;
    el.className = ''; el.innerHTML = '';
    c.rings = []; c.hands = [];
    if (s.pics) {
      const card = document.createElement('div'); card.className = 'ls-card';
      card.appendChild(root.HowStrip.make(s.pics, s.label)); c.card = card;
      const side = document.createElement('div'); side.className = 'ls-side'; side.appendChild(c.skip); side.appendChild(c.dots); card.appendChild(side); el.appendChild(card);
    } else { c.card = null; if (!c.o.noSkip) el.appendChild(c.skip); }
    c.dots.innerHTML = c.o.steps.map((q, i) => `<b class="${i === c.i ? 'on' : c.did.includes(q.id) ? 'ok' : ''}"></b>`).join('');
    for (const h of s.hands || []) { const d = root.HowStrip.make([h.cell], s.label); d.className = 'ls-hand'; d.style.width = d.style.height = (h.size || 170) + 'px'; el.appendChild(d); c.hands.push([d, h]); }
    c.t = c.held = 0; c.ok = 0;
    if (s.begin) s.begin();
    place(c); root.HowStrip.wake();
  }
  function place(c) {
    const s = c.o.steps[c.i], ms = (s.marks ? s.marks() : []).map(box).filter(Boolean);
    while (c.rings.length < ms.length) { const r = document.createElement('div'); r.className = 'ls-ring'; c.el.insertBefore(r, c.el.firstChild); c.rings.push(r); }
    c.rings.forEach((r, i) => { const m = ms[i]; r.hidden = !m; if (!m) return; const w = m.w + 18, h = m.h + 18; r.style.cssText = `left:${m.x - w / 2}px;top:${m.y - h / 2}px;width:${w}px;height:${h}px` + (m.sq || Math.abs(w - h) > 12 ? ';border-radius:20px' : ''); });
    for (const [d, h] of c.hands) { const p = h.at(), z = h.size || 170; d.hidden = !p; if (p) { d.style.left = p[0] - z * 0.4 + 'px'; d.style.top = p[1] - z * 0.3 + 'px'; } }
  }
  function next(c) { if (++c.i >= c.o.steps.length) finish(false); else show(c); }
  function finish(skipped) { const c = cur; if (!c) return; stop(); if (c.o.end) c.o.end(c.did, skipped); }
  function tick() {
    const c = cur; if (!c) return;
    const now = performance.now(), dt = Math.min(0.25, (now - c.last) / 1000); c.last = now;
    const on = !c.o.when || c.o.when();
    if (c.el.hidden === on) { c.el.hidden = !on; if (on) root.HowStrip.wake(); }
    if (!on) return;
    place(c);
    const s = c.o.steps[c.i];
    if (c.ok) { c.ok -= dt; if (c.ok <= 0) next(c); return; }
    c.t += dt;
    const good = s.ok && s.ok(); if (good) c.held += dt;
    if ((s.release ? !good : good) && c.held > 0 && c.held >= (s.hold || 0)) {
      c.did.push(s.id); c.ok = 0.7; c.el.className = 'done'; const m = document.createElement('div'); m.className = 'ls-ok'; (c.card || c.el).appendChild(m);
    } else if (c.t > (s.max || 9) && !good) next(c);
  }
  function start(o) {
    stop();
    if (!styled) { styled = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
    const el = document.createElement('div'); el.id = 'lesson'; document.body.appendChild(el);
    const skip = document.createElement('button'); skip.type = 'button'; skip.className = 'ls-skip'; skip.textContent = '▶▶'; skip.setAttribute('aria-label', o.skipLabel || '跳過示範'); skip.addEventListener('click', e => { e.stopPropagation(); finish(true); });
    const dots = document.createElement('div'); dots.className = 'ls-dots';
    const c = cur = { o, el, skip, dots, i: 0, did: [], last: performance.now() };
    c.timer = setInterval(tick, 80);
    show(c); tick();
  }
  function stop() { const c = cur; if (!c) return; cur = null; clearInterval(c.timer); c.el.remove(); }
  // 最近一次按的是不是手指（觸控筆電用滑鼠、鍵盤玩的人不用看）
  let finger = false;
  addEventListener('pointerdown', e => { finger = e.pointerType === 'touch'; }, true);
  root.Lesson = { start, stop, get on() { return !!cur; }, get finger() { return finger; }, get step() { return cur ? cur.o.steps[cur.i].id : null; } };
})(window);
