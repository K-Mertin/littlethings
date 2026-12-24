'use strict';
// 深淵地牢：第一次冒險時的小手示範（給還不認字的孩子看），手勢引擎在 lesson.js、小圖在 howpics.js。
// 不是一次講完，而是「遇到了才教」：能走的時候教走路，怪物靠近了教點牠，受傷了教休息……做到就收起，兩次沒做也不再吵。
// 學會了哪些記在設定裡：Store.set.coach = { did: {walk: 1, …}, miss: {…}, off: 1 }；玩過的人（meta.runs > 0）不會看到。

const Coach = {
  wait: 0, cur: null,
  state() { return Store.set.coach; },
  on() { const c = this.state(); return c && !c.off; },
  // 開新局時呼叫（在 meta.runs 加一之前）
  begin() { if (!this.state() && !(Store.meta.runs > 0)) { Store.set.coach = { did: {}, miss: {} }; Store.saveSet(); } this.wait = now() + 1; Lesson.stop(); this.cur = null; },
  off() { const c = this.state(); if (c && !c.off) { c.off = 1; Store.saveSet(); } },
  need(k) { const c = this.state(); return !c.did[k] && !(c.miss[k] >= 2); },
  // 地圖上一格的中心在畫面的哪裡（被上下的列擋住就回傳 null）
  spot(x, y) {
    const [a, b] = Render.toScreen(x + 0.5, y + 0.5), d = Render.dpr, X = a / d, Y = b / d, I = Render.inset;
    return X > I.l + 20 && X < innerWidth - I.r - 20 && Y > I.t + 20 && Y < innerHeight - I.b - 20 ? [X, Y] : null;
  },
  tileMark(f) { const p = f(); if (!p) return []; const s = this.spot(p[0], p[1]); return s ? [{ x: s[0], y: s[1], r: Render.TS / Render.dpr * 0.42 }] : []; },
  tap: (g, H) => H.tap(40, 30, { at: 0.35 }),
  // 指著地圖上的一格（主角正在走過去時先收起來，不然再點一下會停住）／指著一個按鈕
  onTile(f0) { const f = () => UI.travel ? null : f0(); return { marks: () => this.tileMark(f), hands: [{ at: () => { const p = f(); return p && this.spot(p[0], p[1]); }, cell: this.tap }] }; },
  onEl(f) { return { marks: () => [f()].filter(Boolean), hands: [{ at: () => { const e = f(); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; }, cell: this.tap, size: 130 }] }; },

  // 現在最適合教哪一件事？回傳 lesson.js 的步驟（沒有就 null）
  pick() {
    const P = G.P, F = G.F, D = HowPics.P;
    const foes = Game.hostiles().filter(m => m.awake && cheb(m.x, m.y, P.x, P.y) <= 5 && this.spot(m.x, m.y)).sort((a, b) => cheb(a.x, a.y, P.x, P.y) - cheb(b.x, b.y, P.x, P.y));
    const foe = foes[0], near = foe && cheb(foe.x, foe.y, P.x, P.y) === 1;
    if (foe && this.need('fight')) {
      const hp = foe.hp, k0 = G.stats.kills; let t1 = near ? G.turn : null;
      return [Object.assign({ id: 'fight', label: '點怪物就會打牠', pics: [D.fight], max: 25, danger: 1, ok: () => {
        if (foe.hp < hp || G.stats.kills > k0) return true;
        if (cheb(foe.x, foe.y, P.x, P.y) > 1) t1 = null; else if (t1 == null) t1 = G.turn;
        return t1 != null && G.turn > t1;
      } }, this.onTile(() => foe.hp > 0 && Game.monVisible(foe) ? [foe.x, foe.y] : null))];
    }
    if (foe && near && this.need('skill')) {
      const abil = CLASSES[P.cls].abil, i = abil.findIndex(id => !(P.cds[id] > 0) && (ABIL[id].tgt === 'enemy' ? Game.abilityTargets(id).length : ABIL[id].tgt === 'none' && (id !== 'heal' || P.hp < P.mhp * 0.6)));
      if (i >= 0) {
        const id = abil[i], b = $('ab' + i), aim = this.onTile(() => UI.tgt && UI.target && [UI.target.x, UI.target.y]), btn = this.onEl(() => UI.tgt ? null : b);
        return [{ id: 'skill', label: '按橘色的技能鈕', pics: [D.skill], max: 14, danger: 1, ok: () => P.cds[id] > 0, marks: () => UI.tgt ? aim.marks() : btn.marks(), hands: aim.hands.concat(btn.hands) }];
      }
    }
    if (foe || Game.dangerNear() || UI.exploring || UI.travel || UI.resting) return null;
    const btn = a => document.querySelector('#bar [data-a="' + a + '"]');
    if (P.hp < P.mhp * 0.6 && this.need('rest')) return [Object.assign({ id: 'rest', label: '按休息補血', pics: [D.rest], max: 14, ok: () => UI.resting > 0 }, this.onEl(() => btn('rest')))];
    if (this.need('walk')) {
      const to = this.walkTo(), x = P.x, y = P.y;
      if (to) return [Object.assign({ id: 'walk', label: '點地上就會走過去', pics: [D.walk], max: 40, ok: () => P.x !== x || P.y !== y }, this.onTile(() => to))];
    }
    const st = F.stairs, onSt = st && P.x === st[0] && P.y === st[1], d0 = G.depth;
    if (onSt && !F.locked && this.need('stairs')) return [Object.assign({ id: 'stairs', label: '按下樓', pics: [D.stairs], max: 20, ok: () => G.depth > d0 }, this.onEl(() => $('bCtx')))];
    const gear = P.inv.find(o => ['weapon', 'armor', 'ring'].includes(o.c) && !Game.isEquipped(o) && !(o.known && o.cursed) && !(o.c === 'armor' && ITEMS[o.k].arm < (Game.equipped('a') ? ITEMS[Game.equipped('a').k].arm : 0)));
    if (gear && this.need('bag')) {
      const row = () => { const i = UI.sortedInv('normal').indexOf(gear), r = i >= 0 && document.querySelectorAll('#invList .it')[i]; if (!r) return null; if (!this.scrolled) { this.scrolled = 1; r.scrollIntoView({ block: 'nearest' }); } return r; };
      this.scrolled = 0;
      return [
        Object.assign({ id: 'bag', label: '打開背包', pics: [D.bag, D.equip], max: 16, ok: () => UI.ov === 'ovInv' }, this.onEl(() => btn('inv'))),
        Object.assign({ id: 'equip', label: '點東西，再點橘色的按鈕', max: 40, ok: () => UI.ov !== 'ovInv' || Game.isEquipped(gear) }, this.onEl(() => UI.invSel === gear.id ? document.querySelector('#invDetail .acts button') : row())),
      ];
    }
    if (this.need('pick')) {
      const o = F.items.find(o => o.seen && !o.skip && !o.it.price && Game.inView(o.x, o.y) && this.spot(o.x, o.y) && (Game.travelPath(o.x, o.y) || []).length);
      if (o) return [Object.assign({ id: 'pick', label: '走過去就會撿起來', pics: [D.pick], max: 16, ok: () => !F.items.includes(o) }, this.onTile(() => [o.x, o.y]))];
    }
    if (this.need('explore') && !this.need('walk')) return [Object.assign({ id: 'explore', label: '按探索，會自己找路', pics: [D.explore], max: 16, ok: () => UI.exploring }, this.onEl(() => btn('explore')))];
    if (st && !onSt && this.need('stairs') && this.need('tostairs') && Game.inView(st[0], st[1]) && this.spot(st[0], st[1]) && Game.travelPath(st[0], st[1])) return [Object.assign({ id: 'tostairs', label: '走到樓梯上', pics: [D.stairs], max: 14, ok: () => P.x === st[0] && P.y === st[1] || !!UI.travel }, this.onTile(() => st))];
    return null;
  },
  // 走路示範要點的那一格：走得到、兩到四步遠、看得到，盡量在主角的左右或下方（上方放小圖）
  walkTo() {
    const P = G.P; let best = null, bs = -99;
    for (let j = -2; j <= 3; j++) for (let i = -3; i <= 3; i++) {
      const x = P.x + i, y = P.y + j, d = cheb(x, y, P.x, P.y); if (d < 2 || !Game.inView(x, y) || Game.tile(x, y) !== T.FLOOR && Game.tile(x, y) !== T.GRASS || Game.monAt(x, y) || !this.spot(x, y)) continue;
      const p = Game.travelPath(x, y); if (!p || p.length > 4) continue;
      const s = -Math.abs(p.length - 2) * 2 + j * 0.8 - Math.abs(i) * 0.1; if (s > bs) { bs = s; best = [x, y]; }
    }
    return best;
  },
  tick(t) {
    if (UI.state !== 'play' || !G || G.demo || G.over || !this.on()) { if (this.cur) { Lesson.stop(); this.cur = null; } return; }
    if (G.depth > 2) { this.off(); return; }
    if (this.cur) {      // 正在教別的，怪物來了：先讓開，改教打怪
      if (!this.cur[0].danger && this.cur[0].id !== 'bag' && this.need('fight') && Game.dangerNear()) { Lesson.stop(); this.cur = null; this.wait = 0; }
      else return;
    }
    if (t < this.wait || UI.ov || UI.dlgOpen || G.perkChoices || G.relicChoices) return;
    this.wait = t + 0.4;
    const steps = this.pick(); if (!steps) return;
    this.cur = steps;
    Lesson.start({
      steps, skipLabel: '跳過示範',
      when: () => Lesson.step === 'equip' || Lesson.step === 'bag' && UI.ov === 'ovInv' || !UI.ov && !UI.dlgOpen,
      end: (did, skipped) => {
        const c = this.state(), id = steps[0].id; this.cur = null; this.wait = now() + 1.2;
        if (skipped) { this.off(); return; }
        if (did.includes(id)) c.did[id] = 1; else c.miss[id] = (c.miss[id] || 0) + 1;
        if (!did.length) this.wait = now() + 8;
        Store.saveSet();
      },
    });
  },
};
