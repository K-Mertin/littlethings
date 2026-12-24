// 123 小島 第 8 段（96 起）：分數（平分、二分之一、四分之一、切披薩）、三位數直式加減（進位、借位）
// 用 index.html 的共用元件（frame、choose、simpleAsk、opts3…）、lessons3.js 的 keypadHTML、lessons4.js 的 digitsOf
'use strict';

/* ---------- 分數的圖：披薩（圓形）和蛋糕（長方形），用 SVG 畫 ---------- */
// 披薩：viewBox 200×200，中心 (100,100)，餅皮半徑 95、起司（可以切的部分）半徑 82
// 蛋糕（從上面看）：viewBox 220×160，可以切的部分是 (18,18) 起 184×124
const PZ = { cx: 100, cy: 100, r: 82 }, CK = { x: 18, y: 18, w: 184, h: 124 };
const PEPS = [[72, 58], [128, 62], [100, 100], [58, 118], [142, 116], [92, 148], [124, 140], [100, 40], [44, 84], [156, 88]];
const BERRIES = [[46, 44], [110, 40], [174, 46], [70, 82], [150, 84], [42, 120], [110, 118], [176, 122]];
const fracHTML = n => `<span class="frac"><b>1</b><i></i><b>${n}</b></span>`;
const frPt = (deg, r) => { const a = deg * Math.PI / 180; return `${(PZ.cx + r * Math.sin(a)).toFixed(1)} ${(PZ.cy - r * Math.cos(a)).toFixed(1)}`; };
const frRect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
// 圖形分成幾份：每一份的 path 和面積（佔全部的比例）
function frParts(sp) {
  if (sp.s === 'p') {
    let a0 = sp.o || 0;
    return sp.a.map(deg => {
      const a1 = a0 + deg;
      const d = deg >= 360 ? `M${PZ.cx - PZ.r} ${PZ.cy}a${PZ.r} ${PZ.r} 0 1 0 ${2 * PZ.r} 0a${PZ.r} ${PZ.r} 0 1 0 ${-2 * PZ.r} 0Z`
        : `M${PZ.cx} ${PZ.cy}L${frPt(a0, PZ.r)}A${PZ.r} ${PZ.r} 0 ${deg > 180 ? 1 : 0} 1 ${frPt(a1, PZ.r)}Z`;
      const p = { d, area: deg / 360, a0 }; a0 = a1; return p;
    });
  }
  const out = []; let y = 0;
  for (const hh of sp.h) {
    let x = 0;
    for (const ww of sp.w) { out.push({ d: frRect(CK.x + x * CK.w, CK.y + y * CK.h, ww * CK.w, hh * CK.h), area: ww * hh, x, y }); x += ww; }
    y += hh;
  }
  return out;
}
const isFair = parts => parts.every(p => Math.abs(p.area - parts[0].area) < 1e-6);
let frUid = 0;
// 圖形底下的樣子（餅皮、起司、臘腸；蛋糕、奶油、草莓），切的線另外畫
function frBase(s) {
  return s === 'p'
    ? `<circle cx="100" cy="100" r="95" class="crust"/><circle cx="100" cy="100" r="82" class="cheese"/>${PEPS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" class="pep"/>`).join('')}`
    : `<rect x="8" y="8" width="204" height="144" rx="18" class="sponge"/><rect x="18" y="18" width="184" height="124" rx="10" class="cream"/>${BERRIES.map(([x, y]) => `<path d="M${x} ${y - 7}c7 0 9 6 5 12l-5 5-5-5c-4-6-2-12 5-12z" class="berry"/>`).join('')}`;
}
const frClip = s => s === 'p' ? `<circle cx="100" cy="100" r="82"/>` : `<rect x="18" y="18" width="184" height="124" rx="10"/>`;
// 畫一個圖形：sp 是怎麼分（frParts），shade 是塗了顏色的那幾份
function frSVG(sp, shade = []) {
  const id = 'frc' + (++frUid), parts = frParts(sp), sh = new Set(shade), pz = sp.s === 'p';
  let cuts = '';
  if (parts.length > 1) {
    if (pz) cuts = parts.map(p => `<line x1="100" y1="100" x2="${frPt(p.a0, 95).split(' ')[0]}" y2="${frPt(p.a0, 95).split(' ')[1]}"/>`).join('');
    else {
      let x = 0; for (const ww of sp.w.slice(0, -1)) { x += ww; const X = CK.x + x * CK.w; cuts += `<line x1="${X}" y1="10" x2="${X}" y2="150"/>`; }
      let y = 0; for (const hh of sp.h.slice(0, -1)) { y += hh; const Y = CK.y + y * CK.h; cuts += `<line x1="10" y1="${Y}" x2="210" y2="${Y}"/>`; }
    }
  }
  return `<svg class="frs ${pz ? 'pz' : 'ck'}" viewBox="${pz ? '0 0 200 200' : '0 0 220 160'}" aria-hidden="true"><defs><clipPath id="${id}">${frClip(sp.s)}</clipPath></defs>${frBase(sp.s)}`
    + `<g clip-path="url(#${id})">${parts.map((p, i) => `<path class="fp${sh.has(i) ? ' sh' : ''}" d="${p.d}"/>`).join('')}</g><g class="cuts">${cuts}</g></svg>`;
}
// 平分成 n 份的樣子（v 換一種切法）
function equalSpec(s, n, v = 0) {
  if (s === 'p') return { s, a: range(1, n).map(() => 360 / n), o: n === 4 && v ? 45 : n === 2 && v ? 90 : 0 };
  if (n === 4) return v ? { s, w: [.25, .25, .25, .25], h: [1] } : { s, w: [.5, .5], h: [.5, .5] };
  if (n === 2 && v) return { s, w: [1], h: [.5, .5] };
  return { s, w: range(1, n).map(() => 1 / n), h: [1] };
}
// 沒有平分（大約是 n 份）
function unequalSpec(s, n) {
  if (s === 'p') return n === 2 ? { s, a: pick([[240, 120], [225, 135], [250, 110]]), o: pick([0, 30, -40]) } : { s, a: pick([[140, 40, 100, 80], [150, 70, 70, 70], [120, 50, 130, 60]]), o: pick([0, 20]) };
  return n === 2 ? pick([{ s, w: [.68, .32], h: [1] }, { s, w: [1], h: [.3, .7] }]) : pick([{ s, w: [.42, .13, .29, .16], h: [1] }, { s, w: [.7, .3], h: [.4, .6] }]);   // 不要有哪一份剛好是（或幾乎是）四分之一，不然塗到那一份就真的是 1/4
}
const frSay = (my, ...l) => W(my, say(...l));

/* ---------- 96：平分了嗎（每一份都一樣大嗎） ---------- */
const frKey = q => JSON.stringify(q);
async function fairDemo(my, qa) {
  const ps = [...qa.querySelectorAll('.main .fp')], areas = frParts(qa.__sp).map(p => p.area);
  if (isFair(frParts(qa.__sp))) {
    for (const p of ps) { p.classList.add('hl'); await W(my, sleep(380)); }
    await frSay(my, P.fairN(ps.length), P.fairYes);
  } else {
    const big = areas.indexOf(Math.max(...areas)), small = areas.indexOf(Math.min(...areas));
    ps[big].classList.add('hl'); await frSay(my, P.bigPart);
    ps[small].classList.add('hl2'); await frSay(my, P.smallPart, P.fairNo);
  }
  ps.forEach(p => p.classList.remove('hl', 'hl2'));
}
GEN[96] = {
  plan: mkPlan(96, LISTS.fair, frKey), key: frKey,
  async ask(q, c) {
    const { my } = c, fair = isFair(frParts(q)), ans = fair ? P.fairYes : P.fairNo;
    const qa = frame({
      main: `<div class="card frcard">${frSVG(q)}</div>`,
      opts: `<button class="num tf" data-v="1" aria-label="有平分">⭕</button><button class="num tf" data-v="0" aria-label="沒有平分">❌</button>`,
    }, c.dots);
    qa.__sp = q;
    const btns = [...qa.querySelectorAll('.tf')];
    preload(P.fairQ(q.s), ans, P.bigPart, P.smallPart, P.fairN(q.a ? q.a.length : q.w.length * q.h.length));
    if (c.intro) await W(my, say(c.intro));
    say(P.fairQ(q.s));
    return choose(my, btns, x => (x.dataset.v === '1') === fair,
      async () => { await say(P.together); await fairDemo(my, qa); say(P.tapGlow); },
      async () => { await say(praise(), ans); });
  },
};

/* ---------- 97、98：哪一個是二分之一／四分之一；98 也有看圖說是幾分之幾 ---------- */
// 選項的圖：o 是答案（n 份塗一份），其他是常見的錯：沒有平分、份數不對
function frPicOpt(kind, s, n, v) {
  if (kind === 'ok') { const sp = equalSpec(s, n, v); return { sp, shade: [rand(n)], ok: 1, why: P.frA(n), lab: M.FRN[n] }; }
  if (kind === 'uneq') { const sp = unequalSpec(s, n), k = (sp.a || sp.w).length * (sp.a ? 1 : sp.h.length); return { sp, shade: [rand(k)], ok: 0, why: P.frNotFair, lab: '沒有平分' }; }
  const sp = equalSpec(s, kind, rand(2)); return { sp, shade: [rand(kind)], ok: 0, why: P.frIsOne(kind), lab: M.FRN[kind] };
}
function frPick(id, list) {
  const key = q => `${q.k || 'pick'}${q.n}${q.s}${q.v}`;
  return {
    plan: mkPlan(id, list, key), key,
    ask(q, c) { return q.k === 'name' ? frName(q, c) : frPickAsk(q, c); },
  };
}
async function frPickAsk(q, c) {
  const { my } = c, { n, s, v } = q;
  const wrongs = shuffle(n === 2 ? ['uneq', 4, 3] : ['uneq', 2, 3]).slice(0, 2);
  const opts = shuffle([frPicOpt('ok', s, n, v), ...wrongs.map(k => frPicOpt(k, s, n))]);
  const qa = frame({
    main: `<div class="card frq">${fracHTML(n)}</div>`,
    opts: opts.map(o => `<button class="num frb" data-v="${o.ok}" aria-label="${o.lab}">${frSVG(o.sp, o.shade)}</button>`).join(''),
  }, c.dots, false);
  const btns = [...qa.querySelectorAll('.frb')];
  btns.forEach((b, i) => { b.__why = opts[i].why; b.__o = opts[i]; });   // __o 給測試看
  preload(P.frPickQ(n), P.frA(n), ...opts.map(o => o.why));
  if (c.intro) await W(my, say(c.intro));
  say(P.frPickQ(n));
  const right = btns.find(b => b.dataset.v === '1');
  return choose(my, btns, b => b === right,
    async b => {
      if (b !== right) { b.classList.add('look2'); await say(b.__why); b.classList.remove('look2'); }
      right.classList.add('look'); right.querySelectorAll('.fp.sh').forEach(p => p.classList.add('hl'));
      await say(P.frA(n), ...(n === 2 ? [P.frHalfIs] : []));
      right.classList.remove('look'); right.querySelectorAll('.hl').forEach(p => p.classList.remove('hl'));
      say(P.tapGlow);
    },
    async () => { await say(praise(), P.frA(n)); });
}
// 看圖：塗顏色的是 1/2 還是 1/4？答錯時一份一份數有幾份
async function frName(q, c) {
  const { my } = c, { n, s, v } = q, sp = equalSpec(s, n, v);
  const qa = frame({
    main: `<div class="card frcard">${frSVG(sp, [rand(n)])}</div>`,
    opts: [2, 4].map(k => `<button class="num frn" data-v="${k}" aria-label="${M.FRN[k]}">${fracHTML(k)}</button>`).join(''),
  }, c.dots);
  const btns = [...qa.querySelectorAll('.frn')];
  preload(P.frNameQ, P.frA(n));
  if (c.intro) await W(my, say(c.intro));
  say(P.frNameQ);
  return choose(my, btns, b => +b.dataset.v === n,
    async () => {
      await say(P.together);
      const ps = [...qa.querySelectorAll('.main .fp')];
      for (let i = 0; i < ps.length; i++) { ps[i].classList.add('hl'); stopAll(); await W(my, play(CN(i + 1))); await W(my, sleep(200)); }
      await say(P.frA(n)); ps.forEach(p => p.classList.remove('hl')); say(P.tapGlow);
    },
    async () => { await say(praise(), P.frA(n)); });
}
GEN[97] = frPick(97, LISTS.pickH);
GEN[98] = frPick(98, LISTS.pickQ);

/* ---------- 99：切披薩、切蛋糕（點刀子要切的線；四塊要切兩刀） ---------- */
// 切線：d 是直（v）或橫（h），p 是在圖形的哪裡（0–1）。位置換算成 viewBox 的座標
const cutBox = s => s === 'p' ? { x: 18, y: 18, w: 164, h: 164, W: 200, H: 200 } : { x: CK.x, y: CK.y, w: CK.w, h: CK.h, W: 220, H: 160 };
function cutBtns(s, list) {
  const b = cutBox(s);
  return list.map(ct => {
    const pos = ct.d === 'v' ? (b.x + ct.p * b.w) / b.W : (b.y + ct.p * b.h) / b.H;
    return `<button class="cut ${ct.d}" data-ok="${ct.ok ? 1 : ''}" style="${ct.d === 'v' ? 'left' : 'top'}:${(pos * 100).toFixed(1)}%" aria-label="切這裡"><i></i></button>`;
  }).join('');
}
// 切好以後：一塊一塊分開
function piecesSVG(s, cuts) {
  const b = cutBox(s), mx = b.x + b.w / 2, my = b.y + b.h / 2, V = cuts.includes('v'), H = cuts.includes('h');
  const xs = V ? [[0, mx, -7], [mx, b.W, 7]] : [[0, b.W, 0]], ys = H ? [[0, my, -7], [my, b.H, 7]] : [[0, b.H, 0]];
  const id = 'frc' + (++frUid);
  let defs = '', body = '', k = 0;
  for (const [y0, y1, dy] of ys) for (const [x0, x1, dx] of xs) {
    defs += `<clipPath id="${id}-${k}"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/></clipPath>`;
    body += `<g class="pc" clip-path="url(#${id}-${k})" style="--dx:${dx}px;--dy:${dy}px">${frBase(s)}</g>`; k++;
  }
  return `<svg class="frs ${s === 'p' ? 'pz' : 'ck'}" viewBox="0 0 ${b.W} ${b.H}" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;
}
// 答錯時：照錯的線切切看，兩邊塗不同顏色，看得出一邊大一邊小
function cutPreview(s, ct) {
  const b = cutBox(s), id = 'frc' + (++frUid);
  const [r1, r2] = ct.d === 'v'
    ? [[0, 0, b.x + ct.p * b.w, b.H], [b.x + ct.p * b.w, 0, b.W, b.H]]
    : [[0, 0, b.W, b.y + ct.p * b.h], [0, b.y + ct.p * b.h, b.W, b.H]];
  const rect = ([x0, y0, x1, y1], cls) => `<rect class="${cls}" x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/>`;
  return `<g class="prev"><defs><clipPath id="${id}">${frClip(s)}</clipPath></defs><g clip-path="url(#${id})">${rect(r1, 'pa')}${rect(r2, 'pb')}</g></g>`;
}
GEN[99] = {
  plan: mkPlan(99, LISTS.cut, q => `${q.n}${q.s}${q.v}`), key: q => `${q.n}${q.s}${q.v}`,
  async ask(q, c) {
    const { my } = c, { n, s, v } = q, first = v ? 'h' : 'v', second = v ? 'v' : 'h';
    const qa = frame({ main: `<div class="card frcard"><div class="frbox ${s === 'p' ? 'pz' : 'ck'}">${frSVG({ s, a: [360], w: [1], h: [1] })}</div></div>` }, c.dots, false);
    const box = qa.querySelector('.frbox'), svg = () => box.querySelector('svg');
    preload(P.cutQ(2), P.cutQ(4), P.cutWrong, P.cutMid, P.cutMid4, P.cutDone(n));
    if (c.intro) await W(my, say(c.intro));
    const done = [];
    let ok = true;
    for (const [step, dir] of (n === 2 ? [first] : [first, second]).entries()) {
      // 一條對的線（正中間），兩條錯的線（偏一邊）
      const other = step ? first : second;
      const wrong = shuffle([{ d: dir, p: .27 }, { d: dir, p: .73 }, { d: other, p: step ? .25 : .3 }, { d: other, p: step ? .75 : .7 }]).slice(0, 2);
      const cands = shuffle([{ d: dir, p: .5, ok: 1 }, ...wrong]);
      box.querySelectorAll('.cut').forEach(x => x.remove());
      box.insertAdjacentHTML('beforeend', cutBtns(s, cands));
      const btns = [...box.querySelectorAll('.cut')];
      btns.forEach((x, i) => { x.__ct = cands[i]; });
      say(P.cutQ(step ? 4 : 2));
      const mid = step ? P.cutMid4 : P.cutMid;
      const r = await choose(my, btns, x => x.dataset.ok === '1',
        async x => {
          if (!x.dataset.ok) {
            svg().insertAdjacentHTML('beforeend', cutPreview(s, x.__ct));
            await say(P.cutWrong); svg().querySelector('.prev')?.remove();
          }
          const rb = btns.find(y => y.dataset.ok); rb.classList.add('look'); await say(mid); rb.classList.remove('look');
          say(P.tapGlow);
        },
        async () => {});
      ok = ok && r; live(my);
      done.push(dir);
      // 畫上切好的線
      const b = cutBox(s), L = dir === 'v' ? `x1="${b.W / 2}" y1="0" x2="${b.W / 2}" y2="${b.H}"` : `x1="0" y1="${b.H / 2}" x2="${b.W}" y2="${b.H / 2}"`;
      box.querySelectorAll('.cut').forEach(x => x.remove());
      svg().insertAdjacentHTML('beforeend', `<line class="cutl" ${L}/>`);
      chime(true); await W(my, sleep(350));
    }
    // 切好了：一塊一塊分開
    box.innerHTML = piecesSVG(s, done);
    void box.offsetWidth; await W(my, sleep(30)); box.querySelector('svg').classList.add('split');
    await W(my, say(...(ok ? [praise()] : []), P.cutDone(n)));
    return ok;
  },
};

/* ---------- 100：幾個四分之一（數一數、合起來、比大小） ---------- */
GEN[100] = {
  plan: mkPlan(100, LISTS.qtr, q => `${q.t}${q.k || ''}${q.s}`), key: q => `${q.t}${q.k || ''}${q.s}`,
  ask(q, c) {
    if (q.t === 'cmp') return frCmp(q, c);
    const { my } = c, { t, s } = q, m = t === 'hw' ? 2 : 4;
    const r = t === 'cnt' ? q.k : t === 'whole' ? 4 : 2;
    const ask = { cnt: P.qCntQ, half: P.qHalfQ, whole: P.qWholeQ, hw: P.hWholeQ }[t];
    const tail = t === 'half' || (t === 'cnt' && q.k === 2) ? P.twoQHalf : t === 'whole' || (t === 'cnt' && q.k === 4) ? P.fourQWhole : t === 'hw' ? P.twoHWhole : null;
    const ans = t === 'cnt' ? P.qCntA(q.k) : tail;
    // 一塊一塊塗的順序：蛋糕切成田字時，先塗左邊兩塊，才會和左邊的二分之一一樣
    const order = s === 'c' && m === 4 && t !== 'cnt' ? [0, 2, 1, 3] : range(0, m - 1);
    // cnt：一個圖，塗了幾個四分之一；其他：左邊是二分之一或一整個，右邊是切好的，一塊一塊塗上去比比看
    const left = t === 'half' ? { sp: equalSpec(s, 2), shade: [0], lab: fracHTML(2) } : { sp: { s, a: [360], w: [1], h: [1] }, shade: [0], lab: '<span class="frw">1</span>' };
    const pic = (sp, shade, lab) => `<div class="frcol">${frSVG(sp, shade)}<div class="frlab">${lab}</div></div>`;
    const main = t === 'cnt'
      ? `<div class="card frcard">${frSVG(equalSpec(s, 4), range(0, q.k - 1))}</div>`
      : `<div class="card frcard fr2">${pic(left.sp, left.shade, left.lab)}<i class="freq">=</i>${pic(equalSpec(s, m), [], `<span class="qm" data-r>?</span><small>個</small>${fracHTML(m)}`)}</div>`;
    return simpleAsk(q, c, {
      main, opts: opts3(r, 1, 4, 2), r, side: t === 'cnt', ask: [ask], ans,
      demo: async qa => {
        const svgs = qa.querySelectorAll('.main .frs'), ps = order.map(i => [...svgs[svgs.length - 1].querySelectorAll('.fp')][i]);
        for (let i = 0; i < r; i++) { ps[i].classList.add(t === 'cnt' ? 'hl' : 'sh'); await W(my, say(m === 2 ? P.nHalf(i + 1) : P.nQuarter(i + 1))); }
        if (t === 'cnt' && tail) await W(my, say(tail));
      },
      undo: qa => qa.querySelectorAll('.main .fp').forEach(p => { p.classList.remove('hl'); if (t !== 'cnt' && !p.closest('.frcol:first-child')) p.classList.remove('sh'); }),
      good: async qa => { if (t !== 'cnt') { const svgs = qa.querySelectorAll('.main .frs'), ps = [...svgs[svgs.length - 1].querySelectorAll('.fp')]; order.slice(0, r).forEach(i => ps[i].classList.add('sh')); } },
    });
  },
};
// 二分之一和四分之一，哪一個比較大（一樣大的披薩，塗了的那一塊誰大）
async function frCmp(q, c) {
  const { my } = c, { s } = q;
  const opts = shuffle([2, 4]);
  const qa = frame({
    main: `<div class="card frq">${fracHTML(2)}<i class="freq">和</i>${fracHTML(4)}</div>`,
    opts: opts.map(k => `<button class="num frb" data-v="${k}" aria-label="${M.FRN[k]}">${frSVG(equalSpec(s, k), [0])}<span class="frlab">${fracHTML(k)}</span></button>`).join(''),
  }, c.dots, false);
  const btns = [...qa.querySelectorAll('.frb')];
  preload(P.frBigQ, P.frBigWhy, P.frBigA);
  if (c.intro) await W(my, say(c.intro));
  say(P.frBigQ);
  return choose(my, btns, b => b.dataset.v === '2',
    async () => {
      await say(P.frBigWhy);
      btns.forEach(b => b.querySelectorAll('.fp.sh').forEach(p => p.classList.add('hl')));
      await say(P.frBigA);
      btns.forEach(b => b.querySelectorAll('.hl').forEach(p => p.classList.remove('hl')));
      say(P.tapGlow);
    },
    async () => { await say(praise(), P.frBigA); });
}

/* ---------- 101–105：三位數直式加減（數字鍵盤，個位 → 十位 → 百位） ---------- */
// 和 71、72 一樣：先寫個位；進位在前一位上面寫小小的 1；借位把被借的那一位劃掉、上面寫新的數，自己也劃掉寫上加了十的數
function vertical3(id, list) {
  const key = q => `${q.a}${q.op}${q.b}`;
  return {
    plan: mkPlan(id, list, key), key,
    async ask(q, c) {
      const { a, b, op } = q, my = c.my, r = calc(a, op, b), A = digitsOf(a), B = digitsOf(b);
      const qa = frame({
        main: `<div class="card vert v3">
          <div class="vrow mark">${[0, 1, 2].map(i => `<span class="vc"><b class="mk" data-m="${i}"></b></span>`).join('')}</div>
          <div class="vrow"><span class="vop"></span>${A.map((d, i) => `<span class="vc" data-a="${i}">${d}</span>`).join('')}</div>
          <div class="vrow"><span class="vop">${OPS[op]}</span>${B.map(d => `<span class="vc">${d}</span>`).join('')}</div>
          <div class="vline"></div>
          <div class="vrow"><span class="vop"></span>${[0, 1, 2].map(i => `<span class="vc box" data-s="${i}"></span>`).join('')}</div></div>`,
        opts: keypadHTML(),
      }, c.dots);
      qa.querySelector('.opts').classList.add('kopts');
      const keys = [...qa.querySelectorAll('.key')];
      // 上面那一排小字：已經有數的話，舊的劃掉、旁邊寫新的
      const setMark = (i, v) => {
        const mk = qa.querySelector(`[data-m="${i}"]`), old = mk.dataset.v;
        if (old === String(v)) return;
        mk.innerHTML = old ? `<s>${old}</s>${v}` : `${v}`; mk.dataset.v = v;
        mk.classList.remove('on'); void mk.offsetWidth; mk.classList.add('on');
      };
      const cross = i => qa.querySelector(`[data-a="${i}"]`).classList.add('crossed');
      const showBorrow = st => { if (!st.borrow || st.shown) return; st.shown = true; cross(st.col - 1); setMark(st.col - 1, st.lend); cross(st.col); setMark(st.col, st.top); };
      const steps = M.v3Steps(q).map(st => ({
        ...st, box: qa.querySelector(`[data-s="${st.col}"]`), start: [[P.colHund, P.colTens, P.colOnes][st.col]],
        help() { showBorrow(this); return this.help0; }, help0: st.help,
        async after() { if (this.carry) setMark(this.col - 1, 1); showBorrow(this); if (this.after0) await W(my, say(this.after0)); }, after0: st.after,
      }));
      preload(P.eqQ(a, op, b), P.eqA(a, op, b, r), P.colOnes, P.colTens, P.colHund, ...steps.flatMap(st => [...st.help0, st.after0]).filter(Boolean));
      if (c.intro) await W(my, say(c.intro));
      await W(my, say(P.eqQ(a, op, b)));
      let first = true;
      const teach = TEACH;
      if (teach) await W(my, say(P.watchMe));
      for (const st of steps) {
        st.box.classList.add('cur');
        if (teach) {
          await W(my, say(...st.help()));
          const k = keys.find(x => +x.dataset.d === st.want); k.classList.add('glow'); await W(my, sleep(500)); k.classList.remove('glow');
          st.box.textContent = st.want; st.box.classList.remove('cur'); st.box.classList.add('fill'); chime(true);
          await st.after(); continue;
        }
        say(...st.start);
        T.right = () => keys.find(x => +x.dataset.d === st.want); T.wrong = () => keys.find(x => +x.dataset.d !== st.want);
        await new Promise((resolve, reject) => {
          let busy = false, missed = false;
          keys.forEach(k => k.onclick = async () => {
            if (busy) return;
            try {
              if (+k.dataset.d === st.want) {
                busy = true; chime(true); keys.forEach(x => x.classList.remove('glow'));
                st.box.textContent = st.want; st.box.classList.remove('cur', 'no'); st.box.classList.add('fill');
                await st.after(); resolve();
              } else {
                chime(false); st.box.textContent = k.dataset.d; st.box.classList.remove('no'); void st.box.offsetWidth; st.box.classList.add('no');
                if (missed) return;
                missed = true; first = false; busy = true;
                await W(my, say(...st.help()));
                st.box.textContent = ''; keys.find(x => +x.dataset.d === st.want).classList.add('glow'); busy = false;
              }
            } catch (e) { reject(e); }
          });
        });
        live(my);
      }
      keys.forEach(k => k.onclick = null);
      await W(my, say(...(teach ? [] : [praise()]), P.eqA(a, op, b, r)));
      return first;
    },
  };
}
GEN[101] = vertical3(101, [...LISTS.v3add0, ...LISTS.v3addc, ...LISTS.v3addc]);
GEN[102] = vertical3(102, LISTS.v3addcc);
GEN[103] = vertical3(103, [...LISTS.v3sub0, ...LISTS.v3subb, ...LISTS.v3subb]);
GEN[104] = vertical3(104, LISTS.v3subbb);
GEN[105] = vertical3(105, [...LISTS.v3addc, ...LISTS.v3addcc, ...LISTS.v3subb, ...LISTS.v3subbb]);
