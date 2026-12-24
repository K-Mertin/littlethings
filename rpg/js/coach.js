'use strict';
// 曉鐘傳說：第一次冒險時的小手示範（給還不認字的孩子看），引擎在 lesson.js、小圖在 howpics.js。
// 「遇到了才教」：故事翻頁教按 A、能走動了教方向鍵（一路指到門口）、面對村民教按 A、再教 B 選單、第一次戰鬥教選攻擊。
// 做到就收起，兩次沒做也不再出現。記在設定裡：Store.data.coach = { did, miss, off }；已經有記錄的人不會看到。

const Coach = {
  cur: null, wait: 0, t: 0, nA: 0,
  init() {
    const n = () => { this.nA++; };
    document.getElementById('btnA').addEventListener('pointerdown', n); cv.addEventListener('pointerdown', n);
    addEventListener('keydown', e => { if (Input.map[e.code] === 'ok') n(); });
  },
  // 開新的冒險時呼叫（在寫入第一筆記錄之前）
  begin() { this.stop(); if (!Store.data.coach && ![1, 2, 3].some(n => SaveIO.read(n))) { Store.data.coach = { did: {}, miss: {} }; Store.save(); } this.wait = 0.8; },
  stop() { if (this.cur) { this.cur = null; Lesson.stop(); } },
  need(k) { const c = Store.data.coach; return !c.did[k] && !(c.miss[k] >= 2); },
  // 指著畫面上的按鈕（鍵盤玩的時候按鈕藏著，只看小圖）
  on(f) {
    const mid = () => { const e = f(), r = e && e.getBoundingClientRect(); return r && r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; };
    return { marks: () => mid() ? [f()] : [], hands: [{ at: mid, size: 150, cell: (g, H) => H.tap(40, 30, { at: 0.35, color: '#ffd23f' }) }] };
  },
  A: () => document.getElementById('btnA'), B: () => document.getElementById('btnB'),
  // 往門口的下一步要按哪個方向（寬度優先搜尋）
  way() {
    const p = Field.leader(), W = Field.w, goal = (x, y) => y === 8, from = new Map([[p.y * W + p.x, null]]), q = [[p.x, p.y]];
    for (let h = 0; h < q.length && h < 400; h++) {
      const [x, y] = q[h];
      if (goal(x, y)) { let k = y * W + x, d = null; while (from.get(k)) { d = from.get(k)[1]; k = from.get(k)[0]; } return d; }
      for (const d in DIRS) { const nx = x + DIRS[d][0], ny = y + DIRS[d][1], k = ny * W + nx; if (from.has(k) || Field.passable(nx, ny) !== true) continue; from.set(k, [y * W + x, d]); q.push([nx, ny]); }
    }
    return null;
  },
  pick() {
    const D = HowPics.P, top = UI.top();
    if (Game.scene === 'battle') {
      const cmd = top && top.o && top.o.items && top.o.items[0] && top.o.items[0].t === '攻擊';
      if (!cmd || !this.need('fight')) return null;
      return [
        Object.assign({ id: 'fight', label: '選攻擊', pics: [D.fight], max: 40, ok: () => BScene.selecting || UI.top() !== top }, this.on(this.A)),
        Object.assign({ id: 'target', label: '選怪物', pics: [D.fight], max: 40, ok: () => !BScene.selecting }, this.on(this.A)),
      ];
    }
    if (Game.scene !== 'field' || Game.fading) return null;
    if (top && this.need('page')) { const n = this.nA; return [Object.assign({ id: 'page', label: '按 A 看下一頁', max: 60, ok: () => this.nA >= n + 2 }, this.on(this.A))]; }
    if (UI.busy() || Field.busy || Field.moving()) return null;
    const p = Field.leader();
    if (Field.id === 'maple' && p.x < 9 && p.y < 8 && this.need('walk')) {
      const s0 = Field.stepCount || 0, pad = document.getElementById('pad');
      return [Object.assign({ id: 'walk', label: '按方向鍵走路', pics: [D.walk], max: 60, ok: () => Field.id !== 'maple' || Field.leader().y >= 8 || (Field.stepCount || 0) > s0 + 14 },
        this.on(() => pad.querySelector('.' + ({ up: 'u', down: 'd', left: 'l', right: 'r' }[this.way()] || 'd'))))];
    }
    const [dx, dy] = DIRS[p.dir], n = Field.npcAt(p.x + dx, p.y + dy);
    if (n && n.d.talk && !n.d.mon && this.need('talk')) return [Object.assign({ id: 'talk', label: '按 A 說話', pics: [D.talk], max: 12, ok: () => UI.busy() }, this.on(this.A))];
    if (!this.need('walk') && this.need('menu') && G.time > (this.since || (this.since = G.time)) + 5) return [
      Object.assign({ id: 'menu', label: '按 B 打開選單', pics: [D.menu], max: 14, ok: () => Field.menuOn }, this.on(this.B)),
      Object.assign({ id: 'close', label: '再按一次 B 關掉', max: 20, ok: () => !Field.menuOn }, this.on(this.B)),
    ];
    return null;
  },
  tick(dt) {
    const c = Store.data.coach;
    if (!c || c.off || Game.scene === 'title') { this.stop(); return; }
    if (this.cur) return;
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.3;
    const steps = this.pick(); if (!steps) return;
    this.cur = steps;
    Lesson.start({
      steps, skipLabel: '跳過示範', when: () => !Game.fading && document.getElementById('howto').hidden,
      end: (did, skipped) => {
        const id = steps[0].id; this.cur = null; this.wait = did.length ? 0.6 : 8;
        if (skipped) c.off = 1; else if (did.includes(id)) c.did[id] = 1; else c.miss[id] = (c.miss[id] || 0) + 1;
        Store.save();
      },
    });
  },
};
