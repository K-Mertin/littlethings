// Sunny Circuit 的圖解：給還不認字的孩子看怎麼開車（引擎在 how.js）。每一格是 100×100 的小畫布，從正上方看跑道。
// HowTo.cell.* 是每一格畫什麼；HowTo.rows() 回傳選單和暫停畫面用的三排圖解；HowTo.lesson({…}) 是第一次比賽倒數前的手勢示範。
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  // 三次貝茲曲線連成的車道中線：取樣成點
  function path(...segs) { const o = []; for (const [a, b, c, d] of segs) for (let i = o.length ? 1 : 0; i <= 24; i++) { const t = i / 24, u = 1 - t, f = k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]; o.push([f(0), f(1)]); } return o; }
  const at = (P, k) => { const f = clamp(k, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), t = f - i, [x0, y0] = P[i], [x1, y1] = P[i + 1]; return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, a: Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2 }; };
  const line = (g, P, from = 0, to = 1) => { g.beginPath(); const n = P.length - 1; for (let i = Math.floor(from * n); i <= Math.ceil(to * n); i++) g.lineTo(P[i][0], P[i][1]); };
  function grass(g) { g.fillStyle = '#79c95a'; g.fillRect(0, 0, 100, 100); g.fillStyle = '#6dbd50'; for (let i = 0; i < 5; i += 2) g.fillRect(0, i * 20, 100, 20); }
  function road(g, P) {
    g.save(); g.lineCap = 'butt'; g.lineJoin = 'round';
    line(g, P); g.lineWidth = 42; g.strokeStyle = '#fff'; g.stroke(); g.setLineDash([7, 7]); g.strokeStyle = '#ff5a4a'; g.stroke(); g.setLineDash([]);
    line(g, P); g.lineWidth = 35; g.strokeStyle = '#4b5162'; g.stroke();
    line(g, P); g.lineWidth = 1.8; g.setLineDash([8, 8]); g.strokeStyle = 'rgba(255,255,255,.65)'; g.stroke(); g.restore();
  }
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  // 玩家的小紅車（車頭朝上），steer 前輪轉向、brake 煞車燈、flame 噴火
  function car(g, x, y, a, o = {}) {
    const s = o.s || 1; g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
    g.fillStyle = 'rgba(0,0,0,.22)'; rr(g, -7, -12, 17, 27, 5); g.fill();
    if (o.flame) for (const q of [-3.6, 3.6]) { const L = 12 + 5 * o.flame * Math.random(); g.fillStyle = '#ff8a2a'; g.beginPath(); g.moveTo(q - 3, 12); g.lineTo(q + 3, 12); g.lineTo(q, 12 + L); g.fill(); g.fillStyle = '#ffe66b'; g.beginPath(); g.moveTo(q - 1.6, 12); g.lineTo(q + 1.6, 12); g.lineTo(q, 12 + L * 0.6); g.fill(); }
    g.fillStyle = '#23283a'; for (const [wx, wy, st] of [[-8, -7.5, 1], [8, -7.5, 1], [-8, 7.5, 0], [8, 7.5, 0]]) { g.save(); g.translate(wx, wy); g.rotate(st ? (o.steer || 0) * 0.5 : 0); rr(g, -2, -3.6, 4, 7.2, 1.5); g.fill(); g.restore(); }
    g.fillStyle = '#ff5a4a'; g.strokeStyle = '#8f2720'; g.lineWidth = 1.2; rr(g, -7.6, -13, 15.2, 26, 5.5); g.fill(); g.stroke();
    g.fillStyle = '#2f3b62'; rr(g, -5.4, -5.5, 10.8, 12.5, 3); g.fill(); g.fillStyle = '#ff7a68'; rr(g, -4.6, -1.5, 9.2, 6, 2); g.fill();
    g.fillStyle = '#8f2720'; g.fillRect(-8.6, 10.4, 17.2, 2.6);
    g.fillStyle = '#fff6c8'; g.fillRect(-6, -12.6, 3, 2); g.fillRect(3, -12.6, 3, 2);
    if (o.brake) { g.shadowColor = '#ff2020'; g.shadowBlur = 8; g.fillStyle = '#ff2a2a'; g.fillRect(-7.4, 12.6, 5, 3); g.fillRect(2.4, 12.6, 5, 3); }
    g.restore();
  }
  // 和畫面上一樣的圓按鈕
  function btn(g, x, y, r, on, kind) {
    g.save(); g.fillStyle = 'rgba(34,48,90,.35)'; g.beginPath(); g.arc(x, y + (on ? 1 : 2.5), r, 0, TAU); g.fill();
    g.fillStyle = on ? '#ffcf4a' : kind === 'drift' ? '#ff8fb8' : '#fff'; g.strokeStyle = on ? '#c99500' : 'rgba(34,48,90,.45)'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y + (on ? 1 : 0), r, 0, TAU); g.fill(); g.stroke();
    g.translate(x, y + (on ? 1 : 0)); g.fillStyle = '#22305a'; g.strokeStyle = '#22305a';
    if (kind === 'left' || kind === 'right') { const d = kind === 'left' ? -1 : 1; g.beginPath(); g.moveTo(d * r * 0.5, 0); g.lineTo(-d * r * 0.35, -r * 0.48); g.lineTo(-d * r * 0.35, r * 0.48); g.fill(); }
    else { g.font = `800 ${r * (kind === 'drift' ? 0.6 : 0.52)}px "Fredoka","Trebuchet MS",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(kind === 'drift' ? 'DRIFT' : 'BRAKE', 0, 0.5); }
    g.restore();
  }
  function sparks(g, x, y, a, col, t) { g.save(); g.fillStyle = col; for (let i = 0; i < 8; i++) { const f = (t * 3 + i / 8) % 1, s = i % 2 ? 1 : -1, d = 9 + f * 15, w = s * (6 + f * 5) + Math.sin(i * 7) * 2, r = 2.4 * (1 - f) + 0.6; g.globalAlpha = 1 - f * 0.8; g.beginPath(); g.arc(x - Math.sin(a) * d + Math.cos(a) * w, y + Math.cos(a) * d + Math.sin(a) * w, r, 0, TAU); g.fill(); } g.restore(); }

  const UP = path([[50, 118], [50, 80], [50, 30], [50, -18]]);
  const ESS = path([[62, 112], [62, 82], [27, 84], [29, 56]], [[29, 56], [31, 26], [72, 32], [68, -12]]);
  const BEND = path([[30, 114], [30, 66], [32, 32], [112, 32]]);
  const HAIR = path([[28, 114], [28, 52], [26, 24], [50, 24]], [[50, 24], [74, 24], [72, 52], [72, 114]]);
  const cell = {
    // 綠燈亮了，車子自己會往前開（不用按）
    go(g, H) {
      grass(g); road(g, UP); const p = H.still ? 1 : H.p, green = p > 0.32, k = H.still ? 0.5 : clamp((p - 0.34) / 0.6, 0, 1);
      g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) g.fillRect(33 + i * 5.8, 62 + (i % 2) * 3.4, 5.8, 3.4);
      const y = 78 - 112 * k * k; if (k > 0) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.beginPath(); for (const x of [40, 50, 60]) { g.moveTo(x, y + 18); g.lineTo(x, y + 22 + 16 * k); } g.stroke(); }
      car(g, 50, y, 0);
      g.fillStyle = '#22283c'; rr(g, 72, 8, 20, 40, 7); g.fill(); for (const [i, c, on] of [[0, '#ff4a4a', !green], [1, '#3cff7a', green]]) { g.save(); g.globalAlpha = on ? 1 : 0.22; if (on) { g.shadowColor = c; g.shadowBlur = 10; } g.fillStyle = c; g.beginPath(); g.arc(82, 19 + i * 18, 6.5, 0, TAU); g.fill(); g.restore(); }
      if (H.still) H.arrow(20, 78, 20, 34, { width: 6, head: 12 });
    },
    // 路往左彎按 ◀，往右彎按 ▶
    steer(g, H) {
      grass(g); road(g, ESS); const k = H.still ? 0.3 : clamp((H.p - 0.04) / 0.9, 0, 1), q = at(ESS, k), n = at(ESS, k + 0.09), st = clamp((n.a - q.a) * 4, -1, 1), L = st < -0.12, R = st > 0.12;
      car(g, q.x, q.y, q.a, { steer: st });
      btn(g, 58, 87, 10.5, L, 'left'); btn(g, 86, 87, 10.5, R, 'right');
      if (L || R) H.hand(L ? 60 : 88, 89, { press: 1, size: 0.62 });
    },
    // 轉彎時一直按著 DRIFT：車尾甩出去、噴火花（藍 → 橘）
    drift(g, H) {
      grass(g); road(g, BEND); const k = H.still ? 0.58 : clamp(H.p / 0.95, 0, 1) * 0.92, q = at(BEND, k), sl = clamp((k - 0.16) / 0.2, 0, 1), on = k > 0.16;
      if (on) { g.save(); g.strokeStyle = 'rgba(20,22,32,.55)'; g.lineWidth = 3; for (const s of [-6, 6]) { g.beginPath(); for (let i = 0; i <= 12; i++) { const p = at(BEND, 0.16 + (k - 0.16) * i / 12); g.lineTo(p.x + Math.cos(p.a) * s, p.y + Math.sin(p.a) * s); } g.stroke(); } g.restore(); }
      const a = q.a + sl * 0.55; if (on) sparks(g, q.x, q.y, a, k > 0.5 ? '#ff8a2a' : '#35b6ff', H.still ? 0.3 : H.t);
      car(g, q.x, q.y, a, { steer: on ? -0.8 : 0 });
      btn(g, 72, 76, 16, on, 'drift'); H.hand(76, 79, { press: on ? 1 : 0, size: 0.8 });
    },
    // 放開：咻——加速
    boost(g, H) {
      grass(g); road(g, UP); const go = H.still || H.p > 0.3, k = clamp((H.p - 0.3) / 0.55, 0, 1), y = H.still ? 44 : 66 - 96 * k * k;
      if (go) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 6; i++) { const x = 36 + i * 5.6, yy = ((i * 37 + (H.still ? 0 : H.t * 260)) % 130) - 15; g.moveTo(x, yy); g.lineTo(x, yy + 16); } g.stroke(); }
      else sparks(g, 50, y, 0.3 * (1 - H.p / 0.3), '#ff8a2a', H.t);
      car(g, 50, y, go ? 0 : 0.3 * (1 - H.p / 0.3), { flame: go ? 1 : 0, s: 1.05 });
      btn(g, 80, 78, 15, !go, 'drift'); const l = H.still ? 1 : clamp((H.p - 0.28) / 0.12, 0, 1); H.hand(84 + l * 4, 81 + l * 4, { press: go ? 0 : 1, size: 0.75 });
    },
    // 前面是很急的彎：先按 BRAKE 慢下來
    brake(g, H) {
      grass(g); road(g, HAIR); const p = H.still ? 0.36 : H.p, k = p < 0.25 ? p * 1.05 : p < 0.6 ? 0.2625 + (p - 0.25) * 0.42 : 0.41 + (p - 0.6) * 1.2, on = p > 0.22 && p < 0.6, q = at(HAIR, k);
      car(g, q.x, q.y, q.a, { brake: on });
      btn(g, 50, 74, 13, on, 'brake'); H.hand(53, 77, { press: on ? 1 : 0, size: 0.75 });
    },
  };

  const ROWS = () => [
    ['The car drives by itself. Steer with ◀ ▶', [cell.go, cell.steer]],
    ['Hold DRIFT in a corner, let go for a boost', [cell.drift, cell.boost]],
    ['BRAKE before a tight corner', [cell.brake, '⭐']],
  ];
  function rows() {
    const box = document.createElement('div'); box.className = 'howrows';
    for (const [text, spec] of ROWS()) { const r = document.createElement('div'); r.className = 'howrow'; r.appendChild(root.HowStrip.make(spec, text)); const p = document.createElement('p'); p.textContent = text; r.appendChild(p); box.appendChild(r); }
    return box;
  }

  // 第一次比賽倒數前：◀ ▶ → DRIFT → BRAKE。held() 回傳現在按著哪些鈕（Set）
  function lesson({ held, when, end }) {
    const b = k => document.querySelector(`#touch [data-k="${k}"]`), mid = k => { const r = b(k).getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; };
    const hold = (g, H) => { const d = H.still || (H.p > 0.18 && H.p < 0.8); H.hand(40 + (d ? 0 : 6), 30 + (d ? 0 : 8), { press: d ? 1 : 0, size: 0.95 }); };
    const hit = new Set(); for (const k of ['left', 'right', 'brake']) b(k).addEventListener('pointerdown', () => hit.add(k));   // 點得很快也算
    root.Lesson.start({
      when, end,
      steps: [
        { id: 'steer', label: 'Steer with the left and right buttons', pics: [cell.go, cell.steer], marks: () => [b('left'), b('right')],
          hands: [{ size: 150, at: () => mid((performance.now() / 1200 | 0) % 2 ? 'right' : 'left'), cell: (g, H) => { const q = (H.p * 2) % 1, d = H.still || (q > 0.2 && q < 0.8); H.hand(40 + (d ? 0 : 6), 30 + (d ? 0 : 8), { press: d ? 1 : 0, size: 0.95 }); } }],
          begin: () => hit.clear(), ok: () => hit.has('left') && hit.has('right') },
        { id: 'drift', label: 'Hold DRIFT in a corner, then let go for a boost', pics: [cell.drift, cell.boost], marks: () => [b('drift')], hands: [{ size: 170, at: () => mid('drift'), cell: hold }],
          ok: () => held().has('drift'), hold: 0.45, release: true },
        { id: 'brake', label: 'Press BRAKE to slow down', pics: [cell.brake], marks: () => [b('brake')], hands: [{ size: 150, at: () => mid('brake'), cell: hold }], begin: () => hit.clear(), ok: () => hit.has('brake'), max: 7 },
      ],
    });
  }
  root.HowTo = { cell, rows, lesson };
})(window);
