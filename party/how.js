'use strict';
/* ---------- 圖解：每款遊戲說明畫面最上面的一排小圖（給還不認字的孩子看怎麼玩） ----------
   做法和「噗噗的遊戲小屋」（minigames/mini.js 的 how）一樣，只是這裡大家看大螢幕、用手機當手把，
   所以多了一支小手機（搖桿＋大按鈕）和六種小動物。

   遊戲定義可以多給 how: [格子, 格子, …, 結果]（2～4 格，格子中間自動加 ➜）
     每一格是 (g, H) => {…}，在 100×100 的小畫布上畫；最後一格可以直接寫 '⭐'（大星星）、'🏆'（獎盃）或 '😀'（大家一起開心）
   H 是小幫手：
     H.k(a, b)            這一輪動畫在 a～b 之間的進度 0→1（緩進緩出）；靜止圖一律是 1（畫「做完的樣子」）
     H.p、H.t、H.still、H.kid   整輪進度 0～1、秒數、是不是靜止圖、小朋友模式
     H.bg(上色, 下色)、H.emoji(字, x, y, 大小)、H.star(x, y, r)、H.spark(x, y, r, 透明)、H.arrow(x0, y0, x1, y1, {color, bend, dash})
     H.critter(x, y, r, 顏色, 動物, {face, happy, stun, hop, walk, squash, rot, alpha})   小動物（walk: true 會走路擺手腳）
     H.hand(x, y, {press, size, alpha})  一隻手（食指指尖在 x, y）
     H.tap(x, y, {at, size})  手點一下（圈圈冒出來）；H.drag([[x, y], …], {a, b, size})、H.swipe(x0, y0, x1, y1)
     H.phone(x, y, {w, btn, press, push:[dx, dy], col, layout})  一支橫拿的手機手把（左邊搖桿、右邊大按鈕），回傳搖桿和按鈕的位置
     H.padStick(x, y, [dx, dy], {btn, a, b, w})   手機＋大拇指把搖桿推過去（a～b 之間推，之後放開）
     H.padTap(x, y, {btn, at, w, hold:[a, b], mash, btnOnly})  手機＋手指按大按鈕（hold 按住一段時間、mash 一直按、btnOnly 整支手機只有一顆按鈕）
     H.tall(x, y, {w}) 直拿的手機、H.tv(x, y, w, h) 大螢幕：都回傳螢幕的範圍 {x, y, w, h}，裡面自己畫
     H.line(點, k, {color, width}) 一條線畫到 k 為止（回傳筆尖）、H.scaled(x, y, 倍數, g => {…}) 放大縮小來畫、H.mark(x, y, 對不對) 打勾／打叉的小圓章
   動畫很輕（約 30fps，只在說明畫面打開時跑）；系統設定「減少動態」時只畫一張靜止圖，手勢改用箭頭表示。
   每一格都包在 try/catch 裡：一格畫壞了，其他格和遊戲都不受影響。 */
const PartyHow = (() => {
  const LOOP = 2.4, TAU = Math.PI * 2;   // 每一格動畫一輪幾秒
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const ease = v => v * v * (3 - 2 * v);
  const reduceMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

  function helpers(g, p, still, kid) {
    const H = { g, p, still, kid, t: p * LOOP };
    H.k = (a, b) => still ? 1 : ease(clamp01((p - a) / (b - a)));
    // 進去又回來：a～b 慢慢變 1，c～d 再慢慢回 0（靜止圖停在 1）
    H.kk = (a, b, c, d) => still ? 1 : H.k(a, b) * (1 - H.k(c, d));
    H.bg = (top, bottom) => { if (bottom) { const gr = g.createLinearGradient(0, 0, 0, 100); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; } else g.fillStyle = top; g.fillRect(0, 0, 100, 100); };
    H.emoji = (ch, x, y, size = 20) => { g.save(); g.font = `${size}px ${EMOJI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, x, y); g.restore(); };
    H.star = (x, y, r, col = '#ffc83d') => {
      g.save(); g.translate(x, y); g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.48 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      g.closePath(); g.fillStyle = col; g.strokeStyle = '#d98a00'; g.lineWidth = Math.max(1.2, r * 0.12); g.lineJoin = 'round'; g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-r * 0.22, -r * 0.25, r * 0.16, r * 0.09, -0.6, 0, TAU); g.fill(); g.restore();
    };
    H.spark = (x, y, r, a = 1) => { g.save(); g.globalAlpha *= a; g.fillStyle = '#ffd54a'; g.translate(x, y); g.beginPath(); for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, rr = i % 2 ? r * 0.3 : r; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.fill(); g.restore(); };
    // 從 (x0,y0) 指到 (x1,y1) 的箭頭；bend > 0 往上彎
    H.arrow = (x0, y0, x1, y1, o = {}) => {
      const col = o.color || '#ff8a1c', bend = o.bend || 0, mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - bend;
      g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = o.width || 3.5; g.lineCap = 'round';
      if (o.dash) g.setLineDash(o.dash);
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke(); g.setLineDash([]);
      const an = Math.atan2(y1 - my, x1 - mx), s = o.head || 7;
      g.beginPath(); g.moveTo(x1 + Math.cos(an) * 2, y1 + Math.sin(an) * 2); g.lineTo(x1 - Math.cos(an - 0.55) * s, y1 - Math.sin(an - 0.55) * s); g.lineTo(x1 - Math.cos(an + 0.55) * s, y1 - Math.sin(an + 0.55) * s); g.closePath(); g.fill(); g.restore();
    };
    // 小動物：畫大一點再縮小，線條粗細才會和遊戲裡一樣
    H.critter = (x, y, r, col, animal, o = {}) => {
      const R = 40, s = r / R;
      g.save(); g.translate(x, y); g.scale(s, s);
      drawCritter(g, 0, 0, R, col, animal, { ...o, still: true, step: o.walk && !still ? p * TAU * 5 : 0, moving: !!(o.walk && !still), hop: (o.hop || 0) / s });
      g.restore();
    };
    // 卡通小手：食指指尖在 (x, y)，手從右下方伸過來
    H.hand = (x, y, o = {}) => {
      const s = (o.size || 1) * (1 - (o.press || 0) * 0.1), a = o.a == null ? -0.42 : o.a;
      g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.globalAlpha *= o.alpha == null ? 1 : o.alpha;
      g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 2.2; g.strokeStyle = '#4a3426'; g.fillStyle = '#fff6ec';
      g.shadowColor = 'rgba(40,30,20,.25)'; g.shadowBlur = 4; g.shadowOffsetY = 2 + (1 - (o.press || 0)) * 2;
      const rr = (x0, y0, w, h, r) => { g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x0 + w, y0, x0 + w, y0 + h, r); g.arcTo(x0 + w, y0 + h, x0, y0 + h, r); g.arcTo(x0, y0 + h, x0, y0, r); g.arcTo(x0, y0, x0 + w, y0, r); g.closePath(); };
      rr(-4.5, 0, 9, 22, 4.5); g.fill(); g.shadowColor = 'transparent'; g.stroke();   // 食指
      g.shadowColor = 'rgba(40,30,20,.25)';
      rr(-6, 13, 22, 20, 8); g.fill(); g.shadowColor = 'transparent'; g.stroke();        // 手掌
      g.beginPath(); g.ellipse(-6.5, 22, 4.2, 7, -0.5, 0, TAU); g.fill(); g.stroke();    // 大拇指
      rr(-4.5, 0, 9, 16, 4.5); g.fill();                                                  // 食指蓋在手掌上緣
      g.beginPath(); g.moveTo(-4.5, 14); g.lineTo(-4.5, 4.5); g.arcTo(-4.5, 0, 0, 0, 4.5); g.arcTo(4.5, 0, 4.5, 4.5, 4.5); g.lineTo(4.5, 14); g.stroke();
      g.lineWidth = 1.6; g.beginPath(); for (const fx of [9.5, 14]) { g.moveTo(fx - 4.5, 15.5); g.quadraticCurveTo(fx, 12, fx + 1.5, 17); } g.stroke();   // 彎起來的手指
      g.fillStyle = 'rgba(255,170,150,.5)'; g.beginPath(); g.ellipse(0, 3.2, 2.4, 1.6, 0, 0, TAU); g.fill();   // 指甲
      g.restore();
    };
    const ring = (x, y, k, col, big = 14) => { if (k <= 0 || k >= 1) return; g.save(); g.globalAlpha *= 1 - k; g.strokeStyle = col; g.lineWidth = 2.6; g.beginPath(); g.arc(x, y, 3 + k * big, 0, TAU); g.stroke(); g.restore(); };
    const fade = () => clamp01(Math.min(p / 0.08, (1 - p) / 0.08));
    // 點一下：手放下來、按一下（冒出圈圈）、再抬起來；at = 按下去的時間點（預設 .35）
    H.tap = (x, y, o = {}) => {
      const at = o.at == null ? 0.35 : o.at, col = o.color || '#ff8a1c', sz = o.size || 1;
      if (still) { g.save(); g.strokeStyle = col; g.lineWidth = 2.6; for (const r of [6, 11]) { g.globalAlpha = r === 6 ? 0.9 : 0.5; g.beginPath(); g.arc(x, y, r * Math.max(0.7, sz), 0, TAU); g.stroke(); } g.restore(); H.hand(x, y, { press: 1, size: sz }); return; }
      const down = clamp01((p - (at - 0.18)) / 0.18), up = clamp01((p - (at + 0.12)) / 0.2), lift = 1 - ease(down) + ease(up) * 0.6;
      ring(x, y, (p - at) / 0.5, col, 14 * sz); ring(x, y, (p - at - 0.12) / 0.5, col, 14 * sz);
      H.hand(x + lift * 9 * sz, y + lift * 11 * sz, { press: down >= 1 && up <= 0 ? 1 : 0, size: sz, alpha: fade() });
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
        g.save(); g.strokeStyle = col; g.globalAlpha = 0.85; g.lineWidth = 3.5; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([1, 6]);
        g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore();
        const n = pts.length, [x1, y1] = pts[n - 1], [x0, y0] = pts[n - 2];
        H.arrow(x0 + (x1 - x0) * 0.6, y0 + (y1 - y0) * 0.6, x1, y1, { color: col, head: 8 });
        if (!o.noHand) H.hand(x1, y1, { press: o.lift ? 0 : 1, size: o.size }); return { x: x1, y: y1 };
      }
      const k = H.k(a, b), q = along(pts, k);
      if (k > 0 && !o.noTrail) { g.save(); g.strokeStyle = col; g.globalAlpha = 0.45 * (1 - clamp01((p - b) / 0.3)); g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= q.i; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineTo(q.x, q.y); g.stroke(); g.restore(); }
      const pressed = o.lift ? (p > a && p < b) : (p > a - 0.05 && p < b + 0.1);
      if (!o.noHand) H.hand(q.x, q.y, { press: pressed ? 1 : 0, size: o.size, alpha: fade() });
      return q;
    };
    H.swipe = (x0, y0, x1, y1, o = {}) => H.drag([[x0, y0], [x1, y1]], { a: 0.2, b: 0.55, lift: true, ...o });

    /* 手機手把（橫拿）：左半邊搖桿、右半邊大按鈕，和 pad.html 一樣 */
    H.phone = (x, y, o = {}) => {
      const w = o.w || 50, h = w * 0.56, x0 = x - w / 2, y0 = y - h / 2, C = PARTY_COLORS[o.col == null ? 0 : o.col];
      g.save();
      g.fillStyle = 'rgba(30,20,50,.18)'; g.beginPath(); g.roundRect(x0 + 1, y0 + 2.5, w, h, h * 0.2); g.fill();
      g.fillStyle = '#2b2340'; g.beginPath(); g.roundRect(x0, y0, w, h, h * 0.2); g.fill();
      g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(x0 + w * 0.06, y0 + h * 0.1, w * 0.88, h * 0.8, h * 0.12); g.fill();
      const out = { w, h };
      const layout = o.layout || 'stick';
      const bx = layout === 'tap' ? x : x + w * 0.22, by = y, br = layout === 'tap' ? h * 0.32 : h * 0.27;
      if (layout === 'stick') {
        const sx = x - w * 0.22, sy = y, sr = h * 0.3, push = o.push || [0, 0];
        g.strokeStyle = 'rgba(43,35,64,.35)'; g.lineWidth = Math.max(0.8, w * 0.025); g.setLineDash([w * 0.035, w * 0.03]);
        g.fillStyle = 'rgba(43,35,64,.07)'; g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill(); g.stroke(); g.setLineDash([]);
        const kx = sx + push[0] * sr * 0.6, ky = sy + push[1] * sr * 0.6;
        g.fillStyle = C.c; g.strokeStyle = C.d; g.lineWidth = Math.max(0.8, w * 0.03); g.beginPath(); g.arc(kx, ky, sr * 0.5, 0, TAU); g.fill(); g.stroke();
        out.stick = [sx, sy]; out.knob = [kx, ky];
      }
      if (layout === 'stick' || layout === 'tap') {
        const pr = o.press || 0;
        g.fillStyle = pr ? '#ffb020' : '#ff8a1c'; g.strokeStyle = '#c45d00'; g.lineWidth = Math.max(0.8, w * 0.03);
        g.beginPath(); g.arc(bx, by + pr * 0.8, br * (1 - pr * 0.06), 0, TAU); g.fill(); g.stroke();
        if (o.btn) { g.font = `${br * 1.3}px ${EMOJI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(o.btn, bx, by + pr * 0.8 + br * 0.05); }
        out.btn = [bx, by]; out.br = br;
      }
      g.restore();
      return out;
    };
    // 直拿的手機：畫外框，回傳螢幕的位置 { x, y, w, h }，裡面要畫什麼自己畫（選項按鈕、畫畫板…）
    H.tall = (x, y, o = {}) => {
      const w = o.w || 34, h = w * 1.7, x0 = x - w / 2, y0 = y - h / 2;
      g.save();
      g.fillStyle = 'rgba(30,20,50,.18)'; g.beginPath(); g.roundRect(x0 + 1.5, y0 + 2.5, w, h, w * 0.18); g.fill();
      g.fillStyle = '#2b2340'; g.beginPath(); g.roundRect(x0, y0, w, h, w * 0.18); g.fill();
      const sc = { x: x0 + w * 0.08, y: y0 + h * 0.07, w: w * 0.84, h: h * 0.86 };
      g.fillStyle = o.screen || '#fffaf0'; g.beginPath(); g.roundRect(sc.x, sc.y, sc.w, sc.h, w * 0.1); g.fill();
      g.restore();
      return sc;
    };
    // 大螢幕（電視）：畫外框，回傳畫面的位置
    H.tv = (x, y, w, h, o = {}) => {
      g.save();
      g.fillStyle = '#2b2340'; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 4); g.fill();
      g.fillRect(x - 3, y + h / 2, 6, 4); g.beginPath(); g.roundRect(x - 10, y + h / 2 + 3, 20, 3, 1.5); g.fill();
      const sc = { x: x - w / 2 + 2.5, y: y - h / 2 + 2.5, w: w - 5, h: h - 5 };
      g.fillStyle = o.screen || '#fffaf0'; g.fillRect(sc.x, sc.y, sc.w, sc.h);
      g.restore();
      return sc;
    };
    // 在 (x, y) 放大 s 倍來畫（用遊戲自己畫大圖的函式時很方便）
    H.scaled = (x, y, s, fn) => { g.save(); g.translate(x, y); g.scale(s, s); try { fn(g); } finally { g.restore(); } };
    // 一條線畫到 k（0→1）那裡為止，回傳筆尖的位置；畫畫、描形狀用
    H.line = (pts, k = 1, o = {}) => {
      const q = along(pts, Math.max(0, Math.min(1, k)));
      g.save(); g.strokeStyle = o.color || '#2b2340'; g.lineWidth = o.width || 2.5; g.lineCap = 'round'; g.lineJoin = 'round'; if (o.dash) g.setLineDash(o.dash);
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= q.i; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineTo(q.x, q.y); g.stroke(); g.restore();
      return q;
    };
    // 打勾／打叉的小圓章
    H.mark = (x, y, ok, r = 7) => {
      g.save(); g.fillStyle = ok ? '#22c26a' : '#ff4f58'; g.strokeStyle = '#fff'; g.lineWidth = r * 0.22; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
      g.lineWidth = r * 0.3; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
      if (ok) { g.moveTo(x - r * 0.45, y + r * 0.02); g.lineTo(x - r * 0.1, y + r * 0.38); g.lineTo(x + r * 0.5, y - r * 0.35); }
      else { g.moveTo(x - r * 0.38, y - r * 0.38); g.lineTo(x + r * 0.38, y + r * 0.38); g.moveTo(x + r * 0.38, y - r * 0.38); g.lineTo(x - r * 0.38, y + r * 0.38); }
      g.stroke(); g.restore();
    };
    // 手機＋大拇指推搖桿：a～b 推過去、停一下，之後放開（靜止圖畫成推到底＋箭頭）
    H.padStick = (x, y, dir, o = {}) => {
      const a = o.a == null ? 0.12 : o.a, b = o.b == null ? 0.3 : o.b, rel = o.release == null ? 0.82 : o.release;
      const k = still ? 1 : H.k(a, b) * (1 - H.k(rel, rel + 0.12));
      const ph = H.phone(x, y, { ...o, push: [dir[0] * k, dir[1] * k] });
      const [sx, sy] = ph.stick, [kx, ky] = ph.knob, L = ph.h * 0.42;
      if (still) H.arrow(sx, sy, sx + dir[0] * L, sy + dir[1] * L, { head: 4, width: 2, color: '#ff8a1c' });
      H.hand(kx + 1, ky + 1, { size: o.size || 0.55, press: k > 0.5 ? 1 : 0, alpha: still ? 1 : fade() });
      return { ...ph, k };
    };
    // 手機＋手指按大按鈕：預設在 at 按一下；hold:[a,b] 按住一段時間；mash: true 一直按
    H.padTap = (x, y, o = {}) => {
      const sz = o.size || 0.55;
      let press = 0, lift = 0;
      if (still) press = 1;
      else if (o.hold) { const [a, b] = o.hold; press = p > a && p < b ? 1 : 0; lift = 1 - ease(clamp01((p - (a - 0.12)) / 0.12)) + ease(clamp01((p - b) / 0.15)); }
      else if (o.mash) { const ph = (p * (o.mash === true ? 6 : o.mash)) % 1; press = ph < 0.45 ? 1 : 0; lift = press ? 0 : 0.35 * Math.sin((ph - 0.45) / 0.55 * Math.PI); }
      else { const at = o.at == null ? 0.35 : o.at, down = clamp01((p - (at - 0.15)) / 0.15), up = clamp01((p - (at + 0.1)) / 0.18); press = down >= 1 && up <= 0 ? 1 : 0; lift = 1 - ease(down) + ease(up) * 0.6; }
      const ph = H.phone(x, y, { ...o, press, layout: o.layout || (o.btnOnly ? 'tap' : 'stick') });
      const [bx0, by0] = ph.btn, bx = bx0 + ph.br * 0.45, by = by0 + ph.br * 0.45;   // 指尖按在按鈕右下，圖示才看得到
      if (!still && !o.hold && !o.mash) { const at = o.at == null ? 0.35 : o.at; ring(bx, by, (p - at) / 0.45, '#ff8a1c', 10); }
      if (!still && (o.hold || o.mash) && press) ring(bx, by, (p * 3) % 1, '#ff8a1c', 9);
      if (still) { g.save(); g.strokeStyle = '#ff8a1c'; g.lineWidth = 2; g.globalAlpha = 0.7; g.beginPath(); g.arc(bx, by, ph.br + 3, 0, TAU); g.stroke(); g.restore(); }
      H.hand(bx + lift * 6 * sz / 0.55, by + 1 + lift * 8 * sz / 0.55, { size: sz, press, alpha: still ? 1 : fade() });
      return { ...ph, press };
    };
    return H;
  }

  /* 最後一格可以直接寫的結果圖 */
  const END = {
    '⭐': (g, H) => { H.bg('#fff8dc', '#ffefb8'); const k = H.still ? 1 : 0.9 + Math.sin(H.p * TAU) * 0.1; H.star(50, 52, 30 * k); for (const [x, y, d] of [[18, 22, 0], [82, 26, 0.3], [80, 80, 0.6], [20, 78, 0.45]]) H.spark(x, y, 7, H.still ? 1 : 0.4 + 0.6 * Math.abs(Math.sin((H.p + d) * TAU))); },
    // 獎盃＋跳起來的小動物：比賽型
    '🏆': (g, H) => {
      H.bg('#fff8dc', '#ffe8a8');
      const j = H.still ? 0 : Math.abs(Math.sin(H.p * TAU * 2)) * 6;
      g.fillStyle = '#ffd23f'; g.strokeStyle = '#c98a00'; g.lineWidth = 2; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(55, 18); g.lineTo(87, 18); g.quadraticCurveTo(87, 46, 71, 50); g.quadraticCurveTo(55, 46, 55, 18); g.fill(); g.stroke();
      g.beginPath(); g.arc(55, 28, 6, Math.PI * 0.5, Math.PI * 1.5); g.arc(87, 28, 6, -Math.PI * 0.5, Math.PI * 0.5); g.stroke();
      g.fillRect(68, 50, 6, 10); g.strokeRect(68, 50, 6, 10);
      g.fillStyle = '#b86b2a'; g.beginPath(); g.roundRect(60, 60, 22, 8, 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.65)'; g.beginPath(); g.ellipse(62, 27, 2.5, 6, -0.2, 0, TAU); g.fill();
      H.critter(30, 74 - j, 17, 0, 0, { happy: true, face: 0.3 });
      for (const [x, y, d] of [[14, 22, 0], [92, 76, 0.4], [44, 12, 0.7]]) H.spark(x, y, 6, H.still ? 1 : 0.4 + 0.6 * Math.abs(Math.sin((H.p + d) * TAU)));
    },
    // 大家一起開心：合作型
    '😀': (g, H) => {
      H.bg('#eafbf0', '#d2f3de');
      [[28, 0, 0, 0], [50, 1, 2, 0.33], [72, 5, 3, 0.66]].forEach(([x, c, a, d]) => {
        const j = H.still ? 0 : Math.abs(Math.sin((H.p * 2 + d) * Math.PI)) * 9;
        H.critter(x, 70 - j, 13, c, a, { happy: true });
      });
      for (const [x, y] of [[16, 22], [50, 18], [84, 22]]) H.star(x, y, 8);
    }
  };
  END['😊'] = END['😀'];

  const list = how => { const a = how && (Array.isArray(how) ? how : how.panels); return a && a.length ? a.slice(0, 4) : null; };
  // 圖解的 HTML（還沒開始畫）；label 給螢幕閱讀器
  function html(how, label) {
    const a = list(how); if (!a) return '';
    return `<div class="how" role="img" aria-label="${String(label || '怎麼玩的圖解').replace(/"/g, '&quot;')}">` + a.map((_, i) => (i ? '<i aria-hidden="true">➜</i>' : '') + '<canvas width="200" height="200"></canvas>').join('') + '</div>';
  }
  /* 開始畫：el = .how 那一格；alive() 回傳 false 就停（例如說明畫面關掉了） */
  let warned = false; const stat = { fails: 0 };   // stat.fails：畫壞的次數（測試用）
  function start(el, how, o = {}) {
    const a = list(how); if (!el || !a) return;
    const cvs = [...el.querySelectorAll('canvas')], still = reduceMotion(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const alive = () => el.isConnected && (!o.alive || o.alive());
    const drawAll = p => {
      if (!el.isConnected) return false;
      cvs.forEach((c, i) => {
        const want = Math.max(64, Math.min(360, Math.round((c.clientWidth || 120) * dpr)));
        if (c.width !== want) { c.width = want; c.height = want; }
        const g = c.getContext('2d'); if (!g) return;
        g.setTransform(want / 100, 0, 0, want / 100, 0, 0); g.clearRect(0, 0, 100, 100);
        const f = a[i], fn = typeof f === 'function' ? f : END[f] || END['⭐'];
        g.save(); try { g.beginPath(); g.rect(0, 0, 100, 100); g.clip(); fn(g, helpers(g, p, still, !!o.kid)); } catch (e) { stat.fails++; if (!warned) { warned = true; console.warn('圖解畫不出來', e); } } g.restore();
      });
      return true;
    };
    if (still) { drawAll(0.62); for (const ms of [300, 1000, 2500]) setTimeout(() => drawAll(0.62), ms); return; }   // 再畫幾次：字型晚一點載好也會出現
    const t0 = performance.now(); let last = -1;
    const tick = now => {
      if (!alive()) return;
      requestAnimationFrame(tick);
      if (now - last < 33) return; last = now;
      drawAll(((now - t0) / 1000 / LOOP) % 1);
    };
    drawAll(0); requestAnimationFrame(tick);
  }
  return { html, start, helpers, END, LOOP, stat };
})();
