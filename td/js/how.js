// 圖解：一排會動的小圖，一格一格畫出「怎麼玩」（給還不認字的孩子看）。
// 樣子和噗噗的遊戲小屋（minigames/mini.js 的 how）一樣：2～4 格小畫布、格子中間有 ➜、一隻大手示範點一下／滑一下／按住拖，
// 最後一格通常是 ⭐。守塔奇兵自己帶一份（每款遊戲自成一體，不依賴別的資料夾）；內容和砰砰小隊、反彈神射手的 how.js 一樣，
// 只多匯出一個 helpers（第一關指路的小手用同一隻手）。每一格畫什麼在 howto.js。
//
// 用法：HowStrip.make([格子, 格子, …], '給螢幕閱讀器的一句話') → 回傳一個 <div class="how">，放進畫面裡就好。
//   每一格是 (g, H) => {…}，在 100×100 的小畫布上畫；也可以直接寫 '⭐'（大星星）。
//   兩格中間寫 '|' 會用一條細線隔開（不是 ➜），用在「這樣不行｜這樣可以」這種對照。
//   H 是小幫手：H.k(a, b) 這一輪在 a～b 之間的進度（0→1，緩進緩出）、H.p 整輪進度、H.t 秒數、H.still 減少動態時為真（畫「做完的樣子」），
//   H.tap(x, y) 點一下、H.drag([[x, y], …]) 按住拖、H.swipe(…)、H.hand(x, y, { press })、H.arrow(…)、H.star(x, y, r)、H.spark(…)、
//   H.bg(上色, 下色)、H.emoji(字, x, y, 大小)、H.no(x, y) 紅色 ✖ 小圓章、H.ok(x, y) 綠色 ✔ 小圓章。
// HowStrip.wake()：畫面切換後呼叫，看得到的圖解馬上重畫（動畫從頭開始）。
// 動畫每 2.4 秒一輪、約 30fps，只在看得到時跑；系統設定「減少動態」時只畫一張靜止圖，手勢改用箭頭表示。
(function (root) {
  'use strict';
  const PERIOD = 2.4;
  const reduceMotion = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const ease = v => v * v * (3 - 2 * v);

  function helpers(g, p, still) {
    const H = { g, p, still, t: p * PERIOD };
    H.k = (a, b) => still ? 1 : ease(clamp01((p - a) / (b - a)));
    H.bg = (top, bottom) => { if (bottom) { const gr = g.createLinearGradient(0, 0, 0, 100); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; } else g.fillStyle = top; g.fillRect(0, 0, 100, 100); };
    H.emoji = (ch, x, y, size = 20) => { g.save(); g.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(ch, x, y); g.restore(); };
    H.star = (x, y, r, col = '#ffc83d') => {
      g.save(); g.translate(x, y); g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.48 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      g.closePath(); g.fillStyle = col; g.strokeStyle = '#d98a00'; g.lineWidth = Math.max(1.5, r * 0.12); g.lineJoin = 'round'; g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-r * 0.22, -r * 0.25, r * 0.16, r * 0.09, -0.6, 0, 7); g.fill(); g.restore();
    };
    H.spark = (x, y, r, a = 1) => { g.save(); g.globalAlpha = a; g.fillStyle = '#ffd54a'; g.translate(x, y); g.beginPath(); for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, rr = i % 2 ? r * 0.3 : r; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.fill(); g.restore(); };
    // 從 (x0,y0) 指到 (x1,y1) 的箭頭；bend > 0 往上彎
    H.arrow = (x0, y0, x1, y1, o = {}) => {
      const col = o.color || '#ff8a1c', bend = o.bend || 0, mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - bend;
      g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = o.width || 4; g.lineCap = 'round'; g.globalAlpha = o.alpha == null ? 1 : o.alpha;
      if (o.dash) g.setLineDash(o.dash);
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke(); g.setLineDash([]);
      const an = Math.atan2(y1 - my, x1 - mx), s = o.head || 8;
      g.beginPath(); g.moveTo(x1 + Math.cos(an) * 2, y1 + Math.sin(an) * 2); g.lineTo(x1 - Math.cos(an - 0.55) * s, y1 - Math.sin(an - 0.55) * s); g.lineTo(x1 - Math.cos(an + 0.55) * s, y1 - Math.sin(an + 0.55) * s); g.closePath(); g.fill(); g.restore();
    };
    // 卡通小手：食指指尖在 (x, y)，手從右下方伸過來
    H.hand = (x, y, o = {}) => {
      const s = (o.size || 1) * (1 - (o.press || 0) * 0.1), a = o.a == null ? -0.42 : o.a;
      g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.globalAlpha = o.alpha == null ? 1 : o.alpha;
      g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 2.2; g.strokeStyle = '#4a3426'; g.fillStyle = '#fff6ec';
      g.shadowColor = 'rgba(40,30,20,.25)'; g.shadowBlur = 4; g.shadowOffsetY = 2 + (1 - (o.press || 0)) * 2;
      const rr = (x0, y0, w, h, r) => { g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x0 + w, y0, x0 + w, y0 + h, r); g.arcTo(x0 + w, y0 + h, x0, y0 + h, r); g.arcTo(x0, y0 + h, x0, y0, r); g.arcTo(x0, y0, x0 + w, y0, r); g.closePath(); };
      rr(-4.5, 0, 9, 22, 4.5); g.fill(); g.shadowColor = 'transparent'; g.stroke();   // 食指
      g.shadowColor = 'rgba(40,30,20,.25)';
      rr(-6, 13, 22, 20, 8); g.fill(); g.shadowColor = 'transparent'; g.stroke();        // 手掌
      g.beginPath(); g.ellipse(-6.5, 22, 4.2, 7, -0.5, 0, 7); g.fill(); g.stroke();      // 大拇指
      rr(-4.5, 0, 9, 16, 4.5); g.fill();                                                  // 食指蓋在手掌上緣
      g.beginPath(); g.moveTo(-4.5, 14); g.lineTo(-4.5, 4.5); g.arcTo(-4.5, 0, 0, 0, 4.5); g.arcTo(4.5, 0, 4.5, 4.5, 4.5); g.lineTo(4.5, 14); g.stroke();
      g.lineWidth = 1.6; g.beginPath(); for (const fx of [9.5, 14]) { g.moveTo(fx - 4.5, 15.5); g.quadraticCurveTo(fx, 12, fx + 1.5, 17); } g.stroke();   // 彎起來的手指
      g.fillStyle = 'rgba(255,170,150,.5)'; g.beginPath(); g.ellipse(0, 3.2, 2.4, 1.6, 0, 0, 7); g.fill();   // 指甲
      g.restore();
    };
    const ring = (x, y, k, col) => { if (k <= 0 || k >= 1) return; g.save(); g.globalAlpha = 1 - k; g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 4 + k * 14, 0, 7); g.stroke(); g.restore(); };
    // 點一下：手放下來、按一下（冒出圈圈）、再抬起來；at = 按下去的時間點（預設 .35）
    H.tap = (x, y, o = {}) => {
      const at = o.at == null ? 0.35 : o.at, col = o.color || '#ff8a1c';
      if (still) { g.save(); g.strokeStyle = col; g.lineWidth = 3; for (const r of [7, 13]) { g.globalAlpha = r === 7 ? 0.9 : 0.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } g.restore(); H.hand(x, y, { press: 1, size: o.size }); return; }
      const down = clamp01((p - (at - 0.18)) / 0.18), up = clamp01((p - (at + 0.12)) / 0.2), lift = 1 - ease(down) + ease(up) * 0.6;
      ring(x, y, (p - at) / 0.5, col); ring(x, y, (p - at - 0.12) / 0.5, col);
      H.hand(x + lift * 9, y + lift * 11, { press: down >= 1 && up <= 0 ? 1 : 0, size: o.size, alpha: clamp01(Math.min(p / 0.08, (1 - p) / 0.08)) });
    };
    // 滑一下／按住拖：手在 a～b 之間沿著這些點移動，後面留下一道淡淡的線
    const along = (pts, k) => {
      const seg = []; let tot = 0;
      for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); tot += l; }
      let d = k * tot, i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
      const f = seg[i] ? d / seg[i] : 0; return { x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, i };
    };
    H.along = along;
    H.drag = (pts, o = {}) => {
      const a = o.a == null ? 0.15 : o.a, b = o.b == null ? 0.65 : o.b, col = o.color || '#ff8a1c';
      if (still) {
        if (!o.noTrail) {
          g.save(); g.strokeStyle = col; g.globalAlpha = 0.85; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([1, 7]);
          g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore();
          const n = pts.length, [x1, y1] = pts[n - 1], [x0, y0] = pts[n - 2];
          H.arrow(x0 + (x1 - x0) * 0.6, y0 + (y1 - y0) * 0.6, x1, y1, { color: col, head: 9 });
        }
        const [hx, hy] = pts[pts.length - 1];
        H.hand(hx, hy, { press: o.lift ? 0 : 1, size: o.size }); return;
      }
      const k = H.k(a, b), q = along(pts, k);
      if (k > 0 && !o.noTrail) { g.save(); g.strokeStyle = col; g.globalAlpha = 0.45 * (1 - clamp01((p - b) / 0.3)); g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= q.i; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineTo(q.x, q.y); g.stroke(); g.restore(); }
      const pressed = o.lift ? (p > a && p < b) : (p > a - 0.05 && p < b + 0.1);
      H.hand(q.x, q.y, { press: pressed ? 1 : 0, size: o.size, alpha: clamp01(Math.min(p / 0.08, (1 - p) / 0.08)) });
    };
    H.swipe = (x0, y0, x1, y1, o = {}) => H.drag([[x0, y0], [x1, y1]], { a: 0.2, b: 0.55, lift: true, ...o });
    // 小圓章：紅色 ✖（這樣不行）、綠色 ✔（這樣可以）。a = 出現的進度（0→1）
    const badge = (x, y, r, a, fill, edge, draw) => {
      if (a <= 0) return; const s = 0.6 + 0.4 * Math.min(1, a * 1.4);
      g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = Math.min(1, a * 2);
      g.fillStyle = fill; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = r * 0.32; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); draw(r); g.stroke(); g.restore();
    };
    H.no = (x = 84, y = 16, a = 1, r = 11) => badge(x, y, r, still ? 1 : a, '#ef4b3f', '#fff', r2 => { const d = r2 * 0.42; g.moveTo(-d, -d); g.lineTo(d, d); g.moveTo(d, -d); g.lineTo(-d, d); });
    H.ok = (x = 84, y = 16, a = 1, r = 11) => badge(x, y, r, still ? 1 : a, '#3fcf8e', '#fff', r2 => { g.moveTo(-r2 * 0.45, 0); g.lineTo(-r2 * 0.1, r2 * 0.38); g.lineTo(r2 * 0.48, -r2 * 0.36); });
    return H;
  }
  const END = {
    '⭐': (g, H) => { H.bg('#fff8dc', '#ffefb8'); const k = H.still ? 1 : 0.9 + Math.sin(H.p * Math.PI * 2) * 0.1; H.star(50, 52, 30 * k); for (const [x, y, d] of [[18, 22, 0], [82, 26, 0.3], [80, 80, 0.6], [20, 78, 0.45]]) H.spark(x, y, 7, H.still ? 1 : 0.4 + 0.6 * Math.abs(Math.sin((H.p + d) * Math.PI * 2))); },
  };

  const strips = [];
  let running = false, warned = false, io = null;
  if (root.IntersectionObserver) io = new root.IntersectionObserver(es => { for (const e of es) e.target.__how.inView = e.isIntersecting; wake(); });
  function make(spec, label) {
    const el = document.createElement('div');
    el.className = 'how'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', label || '怎麼玩的圖解');
    const panels = [];
    let html = '';
    spec.forEach((f, i) => {
      if (f === '|') { html += '<i class="or" aria-hidden="true"></i>'; return; }
      if (panels.length && spec[i - 1] !== '|') html += '<i aria-hidden="true">➜</i>';
      panels.push(f); html += '<canvas width="200" height="200"></canvas>';
    });
    el.innerHTML = html;
    el.__how = { panels, cvs: [...el.querySelectorAll('canvas')], shown: false, t0: 0, inView: true, seen: false };
    strips.push(el); if (io) io.observe(el);
    return el;
  }
  const visible = el => el.isConnected && !el.closest('[hidden]');
  // 放進畫面過、後來被拿掉的圖解（例如換關時換掉的提示）就不再管它
  function tidy() {
    for (let i = strips.length - 1; i >= 0; i--) { const el = strips[i], st = el.__how; if (el.isConnected) st.seen = true; else if (st.seen) { strips.splice(i, 1); if (io) io.unobserve(el); } }
  }
  function draw(el, p, still) {
    const st = el.__how, dpr = Math.min(2, root.devicePixelRatio || 1);
    st.cvs.forEach((c, i) => {
      const want = Math.max(64, Math.min(320, Math.round((c.clientWidth || 100) * dpr)));
      if (c.width !== want) { c.width = want; c.height = want; }
      const g = c.getContext('2d'); if (!g) return;
      g.setTransform(want / 100, 0, 0, want / 100, 0, 0); g.clearRect(0, 0, 100, 100);
      const f = st.panels[i], fn = typeof f === 'function' ? f : END[f] || END['⭐'];
      g.save(); try { fn(g, helpers(g, p, still)); } catch (e) { if (!warned) { warned = true; console.error(e); } } g.restore();
    });
  }
  // 畫面切換、視窗大小改變後呼叫：看得到的圖解馬上畫（剛出現的從頭開始），需要的話開始動畫
  function wake() {
    const still = reduceMotion(), now = root.performance ? performance.now() : Date.now();
    let any = false; tidy();
    for (const el of strips) {
      const st = el.__how;
      if (!visible(el)) { st.shown = false; continue; }
      if (!st.shown) { st.shown = true; st.t0 = now; draw(el, still ? 0.62 : 0, still); }
      else if (still) draw(el, 0.62, true);
      any = true;
    }
    if (!any) return;
    if (still) { for (const ms of [300, 1000]) setTimeout(() => { for (const el of strips) if (visible(el)) draw(el, 0.62, true); }, ms); return; }
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  let last = -1;
  function tick(now) {
    let any = false;
    const go = now - last >= 33; if (go) last = now;
    for (const el of strips) {
      const st = el.__how;
      if (!visible(el)) { st.shown = false; continue; }
      if (!st.shown) { st.shown = true; st.t0 = now; }
      any = true;
      if (go && st.inView) draw(el, ((now - st.t0) / 1000 / PERIOD) % 1, false);
    }
    if (any) requestAnimationFrame(tick); else { running = false; tidy(); }
  }
  if (root.addEventListener) root.addEventListener('resize', () => wake());
  root.HowStrip = { make, wake, helpers, PERIOD };
})(window);
