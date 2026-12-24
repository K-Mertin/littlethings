// 卵石堡（Cobble Keep）的圖解：給還不認字的孩子看怎麼玩（引擎在 how.js）。每一格是 100×100 的小畫布，畫的是從主角眼睛看出去的樣子。
// HowTo.rows() 回傳標題和暫停畫面用的幾排圖解；HowTo.lesson({…}) 是第一次用手指玩第 1 關時的手勢示範（走路 → 轉頭 → 開火）。
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const poly = (g, p, c) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = c; g.fill(); };
  const circ = (g, x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = c; g.fill(); };
  // 走廊：k = 離門多近（0 遠 → 1 貼到門前），open = 門升起多少，door = 門的顏色
  function hall(g, k, open, door = '#6b4526', lock) {
    const w = 13 + 26 * k, h = 15 + 30 * k, x0 = 50 - w, x1 = 50 + w, y0 = 46 - h, y1 = 46 + h;
    poly(g, [0, 0, 100, 0, x1, y0, x0, y0], '#2c2419'); poly(g, [0, 100, 100, 100, x1, y1, x0, y1], '#8a6238');
    poly(g, [0, 0, x0, y0, x0, y1, 0, 100], '#5c4022'); poly(g, [100, 0, x1, y0, x1, y1, 100, 100], '#6b4b29');
    g.strokeStyle = 'rgba(30,18,8,.45)'; g.lineWidth = 1.4; g.beginPath();
    for (const t of [0.25, 0.5, 0.75]) { g.moveTo(0, 100 * t); g.lineTo(x0, y0 + (y1 - y0) * t); g.moveTo(100, 100 * t); g.lineTo(x1, y0 + (y1 - y0) * t); g.moveTo(100 * t, 100); g.lineTo(x0 + (x1 - x0) * t, y1); } g.stroke();
    g.fillStyle = '#4a3320'; g.fillRect(x0, y0, w * 2, h * 2);
    const dw = w * 0.62, dy = y0 + h * 0.3, dh = y1 - dy;
    g.fillStyle = '#a9e2ff'; g.fillRect(50 - dw, dy, dw * 2, dh); g.fillStyle = '#8fd36e'; g.fillRect(50 - dw, dy + dh * 0.6, dw * 2, dh * 0.4);
    g.save(); g.beginPath(); g.rect(50 - dw, dy, dw * 2, dh); g.clip(); g.translate(0, -open * dh);
    g.fillStyle = door; g.fillRect(50 - dw, dy, dw * 2, dh); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(50 - dw, dy + dh * 0.2, dw * 2, dh * 0.09); g.fillRect(50 - dw, dy + dh * 0.7, dw * 2, dh * 0.09);
    g.fillStyle = '#e8c172'; if (lock) { circ(g, 50, dy + dh * 0.45, dw * 0.3, '#e8c172'); g.fillStyle = '#3a2408'; g.fillRect(50 - dw * 0.06, dy + dh * 0.45 - dw * 0.1, dw * 0.12, dw * 0.28); } else circ(g, 50 + dw * 0.6, dy + dh * 0.5, dw * 0.12, '#e8c172');
    g.restore();
  }
  function meadow(g, off = 0) {   // 草地：左右轉頭時橫著捲
    const s = g.createLinearGradient(0, 0, 0, 52); s.addColorStop(0, '#5aa8f0'); s.addColorStop(1, '#d4f0ff'); g.fillStyle = s; g.fillRect(0, 0, 100, 52);
    g.fillStyle = '#7cc25a'; g.fillRect(0, 50, 100, 50); g.fillStyle = '#6bb04c'; g.fillRect(0, 50, 100, 7);
    for (const [x, sz] of [[-52, 1], [-18, 0.7], [30, 0.8], [78, 1.1], [118, 0.8], [150, 1]]) { const q = x - off; g.fillStyle = '#6a4426'; g.fillRect(q - 2.5 * sz, 40, 5 * sz, 16 * sz); circ(g, q, 36, 12 * sz, '#3f8f3c'); circ(g, q - 4 * sz, 33, 7 * sz, '#5cab52'); }
  }
  function goblin(g, x, y, s, o = {}) {
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = o.a == null ? 1 : o.a;
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, 21, 13, 4, 0, 0, TAU); g.fill();
    g.strokeStyle = '#1f2a14'; g.lineWidth = 1.6; g.lineJoin = 'round'; const st = (c) => { g.fillStyle = o.hurt ? '#fff' : c; g.fill(); g.stroke(); };
    g.beginPath(); g.moveTo(-8, 4); g.lineTo(8, 4); g.lineTo(10, 20); g.lineTo(-10, 20); g.closePath(); st('#8a4a2c');
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 9, -6); g.lineTo(d * 23, -13); g.lineTo(d * 11, 2); g.closePath(); st('#7fae3c'); }
    g.beginPath(); g.ellipse(0, -4, 12, 11, 0, 0, TAU); st('#8fc044');
    if (!o.hurt) { for (const d of [-1, 1]) { circ(g, d * 4.6, -5, 3.4, '#fff6b0'); circ(g, d * 4.2, -4.6, 1.6, '#2a1808'); } g.strokeStyle = '#1f2a14'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-9, -11); g.lineTo(-2, -8); g.moveTo(9, -11); g.lineTo(2, -8); g.stroke(); g.fillStyle = '#4a1c10'; g.beginPath(); g.ellipse(0, 2.4, 5, 2.4, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(-3.4, 1, 1.8, 2); g.fillRect(1.6, 1, 1.8, 2); }
    g.restore();
  }
  function wand(g, kick = 0) { g.save(); g.translate(66 + kick * 2, 92 + kick * 4); g.rotate(-0.42); g.fillStyle = '#6a3f22'; g.fillRect(-3.4, -26, 6.8, 34); g.fillStyle = '#dfe6ee'; g.fillRect(-4.4, -34, 8.8, 11); circ(g, 0, -37, 5, '#8fe0ff'); circ(g, -1.4, -38.4, 1.8, '#fff'); g.restore(); }
  function stick(g, x, y, r, dx, dy) { g.save(); g.fillStyle = 'rgba(20,14,28,.45)'; g.strokeStyle = 'rgba(232,193,114,.95)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); circ(g, x + dx, y + dy, r * 0.46, '#f0cd84'); g.restore(); }
  function fireBtn(g, x, y, r, on) { circ(g, x, y + 2, r, 'rgba(0,0,0,.4)'); circ(g, x, y, r, on ? '#e8c172' : '#c43a4a'); g.strokeStyle = '#e8c172'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
  const pop = (g, x, y, k, r) => { if (k <= 0 || k >= 1) return; g.save(); g.globalAlpha = 1 - k; for (let i = 0; i < 9; i++) { const a = i * TAU / 9; circ(g, x + Math.cos(a) * r * (0.3 + k), y + Math.sin(a) * r * (0.3 + k), 4.5 * (1 - k * 0.6), i % 2 ? '#ffd84a' : '#8fe0ff'); } g.restore(); };
  const key = (g, x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 4; g.beginPath(); g.arc(0, -8, 6, 0, TAU); g.stroke(); g.fillRect(-2, -2, 4, 19); g.fillRect(2, 9, 6, 3.4); g.fillRect(2, 14, 5, 3.4); g.restore(); };

  const cell = {
    // 左下角按住往上推：往前走，門會自己打開
    walk(g, H) {
      const k = H.still ? 0.75 : H.k(0.15, 0.8), op = H.still ? 0.6 : clamp((H.p - 0.72) / 0.2, 0, 1); hall(g, k, op);
      const on = H.still || (H.p > 0.12 && H.p < 0.92), up = on ? -9 : 0; stick(g, 27, 74, 17, 0, up); H.hand(27, 75 + up, { press: on ? 1 : 0, size: 0.8 });
    },
    // 右半邊左右滑：轉頭看
    look(g, H) {
      const s = H.still ? 0.4 : Math.sin(H.p * TAU); meadow(g, 34 * s); goblin(g, 50 + 40 - 34 * s - 6, 50, 0.9);
      H.arrow(44, 88, 26, 88, { width: 4, head: 9 }); H.arrow(70, 88, 90, 88, { width: 4, head: 9 }); H.hand(57 + 17 * s, 74, { press: 1, size: 0.8 });
    },
    // 對準怪物，按紅色大鈕
    fire(g, H) {
      const shot = H.still ? 0.5 : clamp((H.p - 0.36) / 0.2, 0, 1), dead = H.still ? 0 : clamp((H.p - 0.56) / 0.34, 0, 1); meadow(g, 0);
      if (dead < 0.12) goblin(g, 44, 42, 1.25, { hurt: dead > 0 }); pop(g, 44, 42, dead, 24); wand(g, shot > 0 && shot < 0.5 ? 1 : 0);
      if (shot > 0 && shot < 1) { const x = 52 - 8 * shot, y = 58 - 16 * shot; circ(g, x, y, 6.5 - 2 * shot, 'rgba(140,220,255,.5)'); circ(g, x, y, 4 - shot, '#e6fbff'); }
      fireBtn(g, 82, 78, 14, H.still || (H.p > 0.33 && H.p < 0.5)); H.tap(83, 79, { at: 0.35, size: 0.75 });
    },
    // 撿到紅色鑰匙
    getKey(g, H) { const k = H.still ? 0.4 : H.k(0.1, 0.7); meadow(g, 0); if (H.still || H.p < 0.72) { circ(g, 50, 54, 12 + 12 * k, 'rgba(255,120,120,.25)'); key(g, 50, 52 + Math.sin(H.t * 4) * 2, 0.8 + 1.1 * k, '#ff4a4a'); } else for (const [x, y] of [[36, 40], [64, 38], [50, 62], [32, 64], [70, 62]]) H.spark(x, y, 9, 1 - (H.p - 0.72) / 0.28); },
    // 紅色的門就打得開
    redDoor(g, H) { const op = H.still ? 0.55 : clamp((H.p - 0.4) / 0.35, 0, 1); hall(g, 0.8, op, '#c8323c', true); key(g, 82, 76, 1, '#ff4a4a'); H.ok(84, 16, (H.p - 0.7) / 0.12); },
    // 走到發光的符文圈：過關
    seal(g, H) { const k = H.still ? 0.7 : H.k(0.1, 0.8), r = 12 + 20 * k; hall(g, 0.55, 0, '#3a2c4c'); g.save(); g.fillStyle = 'rgba(255,216,96,.25)'; g.beginPath(); g.ellipse(50, 78, r * 1.3, r * 0.42, 0, 0, TAU); g.fill(); g.strokeStyle = '#ffd860'; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(255,226,130,.35)'; g.fillRect(50 - r * 0.8, 10, r * 1.6, 68); g.restore(); H.star(50, 46, 9 + 10 * k); },
  };
  const ROWS = {
    en: [['Left thumb walks, right thumb looks around. Doors open by themselves', [cell.walk, cell.look]], ['Face a monster and press the red button', [cell.fire, '⭐']], ['A key opens the door of the same colour. Then walk to the light', [cell.getKey, cell.redDoor, cell.seal]]],
    zh: [['左手推著走，門會自己開；右手左右滑，轉頭看', [cell.walk, cell.look]], ['對準怪物，按紅色大鈕', [cell.fire, '⭐']], ['撿到鑰匙，打開一樣顏色的門，走到發光的地方', [cell.getKey, cell.redDoor, cell.seal]]],
  };
  function rows(lang) {
    const box = document.createElement('div'); box.className = 'howrows';
    for (const [text, spec] of ROWS[lang] || ROWS.en) { const r = document.createElement('div'); r.className = 'howrow'; r.appendChild(root.HowStrip.make(spec, text)); const p = document.createElement('p'); p.textContent = text; r.appendChild(p); box.appendChild(r); }
    return box;
  }
  // 第一次用手指玩：inp() 回傳 { move: 搖桿推多遠, look: 累積滑了多少, fire: 正在開火 }；when() 為假時藏起來
  function lesson({ inp, when, end }) {
    const el = id => document.getElementById(id), mid = id => { const r = el(id).getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; };
    // 真的搖桿出現後，圈圈跟著搖桿走
    const base = () => mid('stick') || mid('stickHint'), side = () => [innerWidth * (innerWidth > innerHeight ? 0.66 : 0.72), innerHeight * 0.42];
    let from = 0, hit = false; const fire = el('tFire'), onFire = () => { hit = true; }; fire.addEventListener('touchstart', onFire, { passive: true });
    root.Lesson.start({
      when, end(...a) { fire.removeEventListener('touchstart', onFire); end(...a); },
      steps: [
        { id: 'walk', label: 'Push the stick to walk', pics: [cell.walk], marks: () => [el('stick').offsetWidth ? el('stick') : el('stickHint')], ok: () => inp().move > 0.35, hold: 0.8, max: 14,
          hands: [{ size: 190, at: base, cell: (g, H) => { const u = H.still ? 1 : H.k(0.2, 0.45) * (1 - H.k(0.85, 0.98)); H.arrow(40, 14, 40, 4, { width: 5, head: 10 }); H.hand(40, 30 - 13 * u, { press: H.still || (H.p > 0.12 && H.p < 0.9) ? 1 : 0, size: 0.8 }); } }] },
        { id: 'look', label: 'Slide on the right side to look around', pics: [cell.look], marks: () => [], begin: () => { from = inp().look; }, ok: () => inp().look - from > 60, max: 12,
          hands: [{ size: 230, at: side, cell: (g, H) => { const s = H.still ? 0 : Math.sin(H.p * TAU); H.arrow(24, 24, 6, 24, { color: '#ffd23f', width: 6, head: 12 }); H.arrow(56, 24, 74, 24, { color: '#ffd23f', width: 6, head: 12 }); H.hand(40 + 22 * s, 32, { press: 1, size: 0.75 }); } }] },
        { id: 'fire', label: 'Press the red button to attack', pics: [cell.fire], marks: () => [fire], begin: () => { hit = false; }, ok: () => hit, max: 10,
          hands: [{ size: 160, at: () => mid('tFire'), cell: (g, H) => { const q = (H.p * 2) % 1, d = H.still || (q > 0.3 && q < 0.65); H.hand(40 + (d ? 0 : 7), 30 + (d ? 0 : 9), { press: d ? 1 : 0, size: 0.95 }); } }] },
      ],
    });
  }
  root.HowTo = { cell, rows, lesson };
})(window);
