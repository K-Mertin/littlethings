// 飛行棋規則＋電腦（畫面 ludo.html 和模擬 tools/ludo-sim.mjs 共用；純邏輯，不碰 DOM）
//
// 顏色 0..3 依走的方向（順時針）排：0 紅（左下）、1 黃（左上）、2 藍（右上）、3 綠（右下）。
// 每架飛機用「自己走了幾格」表示位置：
//   -1 在機庫、0 在停機坪（已起飛，還沒上外圈）、1..50 外圈、51..55 自己的終點跑道、56 到家。
// 外圈共 52 格，同一格對不同顏色是不同的步數，換算用 outer(c, s)。
// 外圈每 4 格輪一種顏色，自己的顏色在第 2、6、10 … 50 格；第 18 格是飛行捷徑，直接飛到第 30 格。
(function (root) {
  'use strict';
  const HOME = -1, PAD = 0, LAST = 50, GOAL = 56, RING = 52, FLY_FROM = 18, FLY_TO = 30, JUMP = 4;
  const outer = (c, s) => (s >= 1 && s <= LAST) ? (13 * c + s - 1) % RING : -1;   // 外圈格子編號 0..51（不在外圈回傳 -1）
  const colorOf = i => (i + 3) % 4;                                              // 外圈第 i 格的顏色
  const ownCell = s => s >= 2 && s < LAST && (s - 2) % JUMP === 0;               // 停在這裡會再跳（第 50 格是轉彎口，不跳）

  // 預設規則。kid＝小朋友模式、std＝標準
  const PRESET = {
    kid: { n: 2, takeoff: 5, end: 'easy', auto: true, rank: 'stop' },
    std: { n: 4, takeoff: 6, end: 'bounce', auto: true, rank: 'stop' },
  };

  /** 開一局。seats：長度 4，'h' 真人、'0' 簡單電腦、'1' 普通電腦、null 沒有人；first：先手顏色 */
  function create(seats, opt, first) {
    const o = Object.assign({}, PRESET.std, opt || {});
    const G = { v: 1, seats: seats.slice(0, 4), opt: { n: o.n, takeoff: o.takeoff, end: o.end, auto: o.auto !== false, rank: o.rank || 'stop' },
      pl: [0, 1, 2, 3].map(c => seats[c] ? Array(o.n).fill(HOME) : []), turn: 0, phase: 'roll', dice: 0, idle: [0, 0, 0, 0], rolls: 0, ranks: [], over: false,
      cnt: [0, 1, 2, 3].map(() => ({ hit: 0, fly: 0 })) };
    const on = active(G); G.turn = first != null && seats[first] ? first : on[0];
    return G;
  }
  const active = G => [0, 1, 2, 3].filter(c => G.seats[c]);
  const doneN = (G, c) => G.pl[c].filter(s => s === GOAL).length;
  const progress = (G, c) => G.pl[c].reduce((a, s) => a + s + 1, 0);

  /** 好起飛的時候有保底：連續 3 次都沒有飛機可以走，下一次一定擲到可以起飛的點數（每個顏色都一樣） */
  function roll(G, rnd) {
    const r = rnd || Math.random;
    if (G.opt.takeoff === 5 && G.idle[G.turn] >= 3) return r() < 0.5 ? 5 : 6;
    return 1 + Math.floor(r() * 6);
  }

  /** 第 k 架飛機擲到 d 會怎麼走；不能走回傳 null。
      segs 給畫面播動畫：{ t: launch｜walk｜back｜jump｜fly, path: [步數…], hits: [[顏色, 第幾架]…] } */
  function plan(G, c, k, d) {
    const s = G.pl[c][k];
    if (s === GOAL) return null;
    if (s === HOME) return d >= G.opt.takeoff ? { c, k, from: s, to: PAD, segs: [{ t: 'launch', path: [HOME, PAD], hits: [] }], hits: [] } : null;
    const segs = [], hits = [], gone = new Set();
    let at = s + d;
    if (at > GOAL) {
      if (G.opt.end === 'exact') return null;
      if (G.opt.end === 'easy') at = GOAL;
    }
    const walk = [s]; for (let i = s + 1; i <= Math.min(at, GOAL); i++) walk.push(i);
    const stop = (seg, p) => {                                     // 停下來：把這格落單的別人撞回家（兩架以上疊在一起有護盾，撞不動）
      const i = outer(c, p); if (i < 0) return;
      for (const e of active(G)) if (e !== c) {
        const on = []; G.pl[e].forEach((q, j) => { if (!gone.has(e + '-' + j) && outer(e, q) === i) on.push(j); });
        if (on.length === 1) { gone.add(e + '-' + on[0]); seg.hits.push([e, on[0]]); hits.push([e, on[0]]); }
      }
    };
    const w = { t: 'walk', path: walk, hits: [] }; segs.push(w);
    if (at > GOAL) { const b = [GOAL]; at = GOAL * 2 - at; for (let i = GOAL - 1; i >= at; i--) b.push(i); segs.push({ t: 'back', path: b, hits: [] }); }
    stop(w, at);
    // 停在自己的顏色：跳到下一個同色格；停在（或跳到）捷徑口：直接飛過去
    let jumped = false, flown = false;
    while (ownCell(at)) {
      if (at === FLY_FROM && !flown) { flown = true; const f = { t: 'fly', path: [at, FLY_TO], hits: [] }; at = FLY_TO; segs.push(f); stop(f, at); }
      else if (!jumped) { jumped = true; const j = { t: 'jump', path: [at, at + JUMP], hits: [] }; at += JUMP; segs.push(j); stop(j, at); }
      else break;
    }
    return { c, k, from: s, to: at, segs, hits };
  }
  /** 目前這個人擲到 d 的所有走法（同一個起點的飛機都列出來） */
  function moves(G, d) { return G.pl[G.turn].map((_, k) => plan(G, G.turn, k, d)).filter(Boolean); }

  /** 記下擲出的點數。有得走 → phase 'move'；沒得走 → 換下一位（擲 6 還是再擲一次） */
  function setDice(G, d) {
    G.dice = d; G.rolls++;
    const ms = moves(G, d);
    if (ms.length) { G.phase = 'move'; G.idle[G.turn] = 0; } else G.idle[G.turn]++;
    return ms;
  }
  function apply(G, m) {
    G.pl[m.c][m.k] = m.to;
    for (const [e, j] of m.hits) G.pl[e][j] = HOME;
    G.cnt[m.c].hit += m.hits.length; if (m.segs.some(x => x.t === 'fly')) G.cnt[m.c].fly++;
    if (doneN(G, m.c) === G.opt.n && !G.ranks.includes(m.c)) G.ranks.push(m.c);
    const left = active(G).filter(c => !G.ranks.includes(c));
    if (G.ranks.length && (G.opt.rank !== 'rank' || left.length <= 1)) {
      left.sort((a, b) => doneN(G, b) - doneN(G, a) || progress(G, b) - progress(G, a));   // 還沒到的照走了多遠排名次
      G.ranks.push(...left); G.over = true;
    }
  }
  /** 這一擲結束：擲 6 再擲一次，不然換下一位 */
  function next(G) {
    G.phase = 'roll'; if (G.over) return;
    if (G.dice === 6 && !G.ranks.includes(G.turn)) return;
    do { G.turn = (G.turn + 1) % 4; } while (!G.seats[G.turn] || G.ranks.includes(G.turn));
  }

  // ---- 電腦 ----
  // 停在外圈 s 這一格有多危險：後面 1～6 格有幾架落單就會撞到我的飛機（疊著的不怕）
  function danger(G, c, s, stack) {
    const i = outer(c, s); if (i < 0 || stack) return 0;
    let r = 0;
    for (const e of active(G)) if (e !== c) for (const q of G.pl[e]) {
      if (q < 0 || q >= LAST) continue;
      for (let d = 1; d <= 6; d++) { const p = plan1(q, d); if (p.some(x => outer(e, x) === i)) { r++; break; } }
    }
    return r;
  }
  const plan1 = (q, d) => {   // 從 q 走 d 格會停過的格子（含跳、飛），只給 danger 用
    let at = q + d; if (at > LAST) return []; const out = [at]; let j = false, f = false;
    while (ownCell(at)) { if (at === FLY_FROM && !f) { f = true; at = FLY_TO; } else if (!j) { j = true; at += JUMP; } else break; out.push(at); }
    return out;
  };
  function score(G, m) {
    const { c, k, from, to } = m, mine = G.pl[c];
    const mate = s => mine.some((q, j) => j !== k && q === s && s >= 1 && s <= LAST);
    let v = (to - Math.max(from, 0));                                             // 走得遠（跳、飛都算在裡面）
    if (from === HOME) v += 22;                                                   // 起飛
    if (to === GOAL) v += 30; else if (to > LAST && from <= LAST) v += 20;        // 到家、進跑道
    if (from > LAST && to !== GOAL) v -= 12;                                      // 已經在跑道裡很安全，不急著動
    for (const [e, j] of m.hits) v += 26 + G.pl[e][j] * 0.9;                      // 撞人，走得越遠的越值得撞
    const gone = m.hits.map(h => h.join()), D = { ...G, pl: G.pl.map((a, e) => a.map((q, j) => gone.includes(e + ',' + j) ? HOME : q)) };
    v += danger(G, c, from, mate(from)) * (4 + from * 0.28) - danger(D, c, to, mate(to)) * (4 + to * 0.28);   // 躲開、別停在危險的地方
    if (mate(to)) v += 6; if (mate(from)) v -= 4;                                 // 疊在一起有護盾
    return v;
  }
  /** lv 0 簡單：多半隨便走；1 普通：挑分數最高的 */
  function choose(G, ms, lv, rnd) {
    const r = rnd || Math.random;
    if (ms.length < 2) return ms[0];
    if (!lv && r() < 0.6) return ms[Math.floor(r() * ms.length)];
    let best = ms[0], bv = -Infinity;
    for (const m of ms) { const v = score(G, m) + r() * 0.5; if (v > bv) { bv = v; best = m; } }
    return best;
  }
  /** 讀回來的存檔是不是好的（壞掉就當作沒有） */
  function valid(G) {
    return !!(G && G.v === 1 && Array.isArray(G.seats) && G.opt && Array.isArray(G.pl) && G.pl.length === 4 && Array.isArray(G.ranks) && Array.isArray(G.idle) && Array.isArray(G.cnt) &&
      active(G).length >= 2 && G.seats[G.turn] && active(G).every(c => Array.isArray(G.pl[c]) && G.pl[c].length === G.opt.n && G.pl[c].every(s => Number.isInteger(s) && s >= HOME && s <= GOAL)));
  }

  const api = { HOME, PAD, LAST, GOAL, RING, FLY_FROM, FLY_TO, JUMP, PRESET, outer, colorOf, ownCell, create, active, doneN, progress, roll, plan, moves, setDice, apply, next, score, choose, valid };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LudoLogic = api;
})(typeof self !== 'undefined' ? self : this);
