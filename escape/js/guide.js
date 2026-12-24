'use strict';
// 第一次玩的「小手示範」：給還不識字的孩子看。只在第一次進第一章時出現，照著現在該做的事，
// 用一隻會動的小手指出來：左右拖看旁邊 → 按箭頭轉身 → 點東西調查 → 點道具拿在手上 → 點要用的地方。
// 每一種動作做到一次，小手就收起來；之後只有停很久沒動，才會再出來提醒。用鑰匙打開抽屜以後，示範就結束，不會再出現。
// 存檔：Store.data.guide＝{ 動作: 1, …, end: 1 }（舊存檔沒有這一欄，當作空的；破過第一章的人不會看到）。
const HAND = `<svg class="gHand" viewBox="-30 -8 84 92" aria-hidden="true"><g transform="rotate(-24)" stroke="#4a3426" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"><rect x="-9" y="0" width="18" height="44" rx="9" fill="#fff6ec"/><rect x="-12" y="27" width="46" height="42" rx="17" fill="#fff6ec"/><ellipse cx="-12" cy="45" rx="8" ry="14" transform="rotate(-28 -12 45)" fill="#fff6ec"/><path d="M-9 30V9a9 9 0 0 1 18 0v21" fill="#fff6ec"/><path d="M10 33q9-9 12 3M22 34q8-7 11 4" fill="none" stroke-width="2.8"/><ellipse cx="0" cy="7" rx="4.6" ry="3.2" fill="#ffb8a6" stroke="none"/></g></svg>`;
const Guide = {
  WAIT: 800, REST: 9000, // 沒學過的動作很快就示範；學過的要停 9 秒才提醒
  el: null, cur: null, at: 0,
  know() { return Store.data.guide || (Store.data.guide = {}); },
  active() { const C = G.ctrl; return !!(C && G.active && C.kind === 'room' && C.room.id === 'r1' && !C.chal && !C.replay && !this.know().end && !(Store.data.prog.r1 || {}).done); },
  // 現在該做的事：k＝動作、at＝要指的東西、swipe＝要往哪邊拖（-1 手指往左、1 往右、2 左右來回）
  step() {
    const C = G.ctrl, s = C.s, v = C.view, W0 = C.room.walls, kn = this.know();
    if (s.cab) { kn.end = 1; Store.save(); return null; }
    if (G.panMax && !kn.drag && W0.includes(v)) return { id: 'drag', k: 'drag', swipe: 2, t: '左右拖' };
    const hot = (id, k, t) => {
      const e = $(`#hs [data-hs="${id}"]`); if (!e) return null;
      const r = e.getBoundingClientRect(), w = $('#sceneWrap').getBoundingClientRect(), x = r.left + r.width / 2;
      if (G.panMax && (x < w.left + 40 || x > w.right - 40)) return { id: 'pan' + id, k: 'drag', soon: !kn[k], swipe: x > w.right - 40 ? -1 : 1, t: '拖過來看' };
      return { id: k + id, k, at: e, t };
    };
    const wall = d => { // 轉到第 d 面牆；在特寫裡就先返回
      if (!W0.includes(v)) return { id: 'back', k: 'back', at: $('#nB'), t: '返回' };
      const n = W0.length, q = (W0.indexOf(d) - W0.indexOf(v) + n) % n; return { id: 'turn' + v + d, k: 'turn', at: $(q <= n / 2 ? '#nR' : '#nL'), t: '看旁邊' };
    };
    if (C.has('skey')) {
      if (v === 'cab') return G.held === 'skey' ? hot('drawer', 'use', '用在這裡') : { id: 'hold', k: 'hold', at: $('#slots [data-slot="skey"]'), t: '拿起來' };
      return v === 's' ? hot('cabinet', 'tap', '點點看') : wall('s');
    }
    if (!s.ticket) return v === 'coat' ? hot('pocket', 'tap', '點點看') : v === 'e' ? hot('coat', 'tap', '點點看') : v === 's' && !s.keyTaken ? hot('mat', 'tap', '點點看') : wall('e');
    return v === 's' ? hot('mat', 'tap', '點點看') : wall('s');
  },
  busy() { return ['#dlg', '#modal', '#ovl', '#bang'].some(q => !$(q).hidden); },
  hide() { if (this.el) this.el.hidden = true; this.on = 0; },
  tick() {
    if (!this.active()) { if (this.cur || this.on) { this.cur = null; this.hide(); } return; }
    const now = performance.now();
    if (this.busy()) { this.hide(); this.at = now; return; }
    const st = this.step(), kn = this.know();
    if (this.cur && (!st || st.id !== this.cur.id)) { // 上一步做到了：記住這個動作
      const k = this.cur.k; if (k !== 'drag' && !kn[k]) { kn[k] = 1; Store.save(); }
      this.hide(); this.at = now;
    }
    this.cur = st; if (!st) return;
    if (now - this.at < (kn[st.k] && !st.soon ? this.REST : this.WAIT)) { this.hide(); return; }
    this.show(st);
  },
  show(st) {
    if (!this.el) { this.el = document.createElement('div'); this.el.id = 'guide'; this.el.setAttribute('aria-hidden', 'true'); $('#app').appendChild(this.el); }
    const e = this.el, w = $('#sceneWrap').getBoundingClientRect();
    let x, y;
    if (st.swipe) { x = w.left + w.width / 2; y = w.top + w.height * 0.62; }
    else { if (!st.at) return; const r = st.at.getBoundingClientRect(); if (!r.width) { this.hide(); return; } x = r.left + r.width / 2; y = r.top + r.height / 2; }
    if (!this.on || this.on !== st.id) {
      this.on = st.id; const it = st.k === 'use' && G.held && ITEMS[G.held];
      e.className = st.swipe ? 'sw' + (st.swipe === 2 ? ' both' : st.swipe < 0 ? ' lf' : ' rt') : 'tp';
      e.innerHTML = (st.swipe ? `<svg class="gArr" viewBox="-100 -20 200 40"><path d="M${st.swipe === 1 ? -80 : -88} 0H${st.swipe === -1 ? 80 : 88}" stroke="#4a3426" stroke-width="13" stroke-linecap="round"/><path d="M${st.swipe === 1 ? -80 : -88} 0H${st.swipe === -1 ? 80 : 88}" stroke="#ffd36a" stroke-width="7" stroke-linecap="round"/>${st.swipe !== 1 ? '<path d="M-70-15l-22 15 22 15z" fill="#ffd36a" stroke="#4a3426" stroke-width="3.6" stroke-linejoin="round"/>' : ''}${st.swipe !== -1 ? '<path d="M70-15l22 15-22 15z" fill="#ffd36a" stroke="#4a3426" stroke-width="3.6" stroke-linejoin="round"/>' : ''}</svg>` : '<i class="gRing"></i><i class="gRing r2"></i>') +
        `<div class="gMove">${it ? `<svg class="gIt" viewBox="0 0 100 100">${it.ic(G.ctrl.s)}</svg>` : ''}${HAND}</div><b class="gLbl">${st.t}</b>`;
    }
    e.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;
    e.classList.toggle('up', y > innerHeight - 120); // 太靠近下緣時，字放在上面
    e.classList.toggle('mir', x > innerWidth - 62); // 靠近右邊時，手改從左下方伸過來
    e.style.setProperty('--lx', (clamp(x, 54, innerWidth - 54) - x).toFixed(0) + 'px'); // 字不要超出畫面
    e.hidden = false;
  },
  init() {
    setInterval(() => this.tick(), 200);
    // 手一碰畫面就先收起來，不要擋住
    document.addEventListener('pointerdown', () => { if (!this.cur) return; this.hide(); this.at = performance.now() + (this.know()[this.cur.k] ? 0 : 1200); }, true);
  },
  // 真的把場景拖開了才算會拖
  dragged() { if (!this.active()) return; const kn = this.know(); if (!kn.drag) { kn.drag = 1; Store.save(); } },
};
addEventListener('load', () => Guide.init());
