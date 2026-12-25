// 噗噗的遊戲小屋 — tiny shared helpers for every mini game (no libraries)
'use strict';
const MG = (() => {
  // 版號：每次合併更新時一起改（修正 → 第三碼 +1；新遊戲／新功能 → 第二碼 +1）
  const VERSION = '1.156.0', BUILT = '2026/12/25';
  const LS = 'puputown.';
  const store = {
    get(k, d) { try { const v = localStorage.getItem(LS + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch {} },
  };

  // ---------- top bar ----------
  const stats = {};
  function init({ id, title, stats: list = [] }) {
    document.body.classList.add('game');
    const bar = document.createElement('header');
    bar.className = 'mg-bar';
    bar.innerHTML = `<a class="back" href="index.html" aria-label="回遊戲小屋" title="回遊戲小屋"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M3.5 11.2 12 4l8.5 7.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10v9.2c0 .5.4.8.8.8H10v-5.2h4V20h3.2c.4 0 .8-.3.8-.8V10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg></a><h1></h1>` +
      list.map(s => `<span class="stat" data-s="${s}"></span>`).join('') +
      `<button type="button" class="bigb" aria-label="大字模式" title="👓 大字模式">👓</button><button type="button" class="mute" aria-label="音效開關"></button>`;
    // 遊戲名字放在 h1 裡的小 span：上面那條擠的時候先換成兩行、再慢慢變小（mini.css），不會整個不見
    // --m = 換成兩行時一行要放多寬（以字為單位：中文字、emoji 算 1 個字寬，英文數字算 0.6）
    { const h1 = bar.querySelector('h1'), tt = document.createElement('span'), name = heroText(title);
      tt.className = 'mg-tt'; tt.textContent = name; h1.append(tt);
      const w = [...name].reduce((a, ch) => a + (ch.codePointAt(0) > 255 ? 1.04 : 0.6), 0);
      h1.style.setProperty('--m', Math.max(1.2, w / 2 + 0.55).toFixed(2)); }
    document.body.prepend(bar);
    list.forEach(s => stats[s] = bar.querySelector(`[data-s="${s}"]`));
    const mb = bar.querySelector('.mute');
    const showMute = () => mb.textContent = muted ? '🔇' : '🔊';
    mb.onclick = () => { muted = !muted; store.set('muted', muted); showMute(); };
    showMute();
    const bb = bar.querySelector('.bigb'), showBig = () => bb.setAttribute('aria-pressed', big);
    bb.onclick = () => { setBig(!big); showBig(); sfx('click'); toast(big ? '👓 大字模式' : '大字模式關閉'); };
    addEventListener('mg-big', showBig); showBig();
    // remember the game was played (the hub shows a "玩過" mark)
    const seen = store.get('seen', {}); seen[id] = Date.now(); store.set('seen', seen);
    // how many times each game was opened (the hub dresses 噗噗 from this)
    const plays = store.get('plays', {}); plays[id] = (plays[id] || 0) + 1; store.set('plays', plays);
    document.title = heroText(title + ' · 噗噗的遊戲小屋');
  }
  // 第 8 關 → 🚩 8 (a big number reads better than words, esp. in 大字模式)
  function stat(name, text) {
    if (!stats[name]) return;
    const m = /^第\s*(\d+)\s*(關|天)$/.exec(String(text).trim());
    stats[name].textContent = m ? `${m[2] === '天' ? '☀️' : '🚩'} ${m[1]}` : text;
    if (m) stats[name].setAttribute('aria-label', text);
  }

  // ---------- canvas fit ----------
  const BORDER = 3, MAX_PIX = 2.1e6;   // about 1800×1170 real pixels
  // w,h can be numbers, or w can be a function(stageW, stageH) returning [w, h] so the game can pick a layout
  const FITTED = new Set();
  // …and every frame, before the game draws, put the base scale back if anything changed it
  function guardCanvases() {
    for (const c of FITTED) {
      const g = c.getContext('2d'), px = c._mgScale; if (!g || !px || !g.getTransform) continue;
      const m = g.getTransform();
      if (Math.abs(m.a - px) > 1e-3 || Math.abs(m.d - px) > 1e-3 || m.b || m.c || Math.abs(m.e) > 1e-3 || Math.abs(m.f) > 1e-3) g.setTransform(px, 0, 0, px, 0, 0);
      if (c.width !== Math.round(c.lw * px)) { const r = c._mgRefit; if (r) r(); }
    }
  }
  function fit(canvas, w0, h0) {
    const stage = canvas.parentElement;
    let w = w0, h = h0;
    const doFit = () => {
      if (typeof w0 === 'function') { [w, h] = w0(stage.clientWidth, stage.clientHeight); }
      canvas.lw = w; canvas.lh = h;
      const cs = getComputedStyle(stage);
      const aw = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - BORDER * 2;
      const ah = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - BORDER * 2;
      const s = Math.max(0.1, Math.min(aw / w, ah / h));
      canvas.style.width = Math.floor(w * s) + 'px';
      canvas.style.height = Math.floor(h * s) + 'px';
      // backing store: match the screen's real pixels, but cap the total so big tablets stay smooth
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      let px = s * dpr;
      if (w * h * px * px > MAX_PIX) px = Math.sqrt(MAX_PIX / (w * h));
      px = Math.max(1, Math.min(px, s * dpr), Math.min(s, 1.5));
      px = Math.round(px * 100) / 100;
      canvas.width = Math.round(w * px); canvas.height = Math.round(h * px);
      canvas.getContext('2d').setTransform(px, 0, 0, px, 0, 0);
      canvas._mgScale = px;
      if (canvas.onfit) canvas.onfit();
    };
    addEventListener('resize', doFit);
    addEventListener('orientationchange', () => setTimeout(doFit, 120));
    // iPad Safari can throw away a canvas's drawing state (memory pressure, coming back from another app):
    // the scale is lost and the whole game shrinks into the top-left corner. Re-fit when that happens…
    canvas.addEventListener('contextrestored', doFit);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(doFit, 60); });
    addEventListener('pageshow', () => setTimeout(doFit, 60));
    FITTED.add(canvas);
    doFit();
    canvas._mgRefit = doFit;
    canvas.logical = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left - BORDER) * w / (r.width - BORDER * 2), y: (e.clientY - r.top - BORDER) * h / (r.height - BORDER * 2) };
    };
    return doFit;
  }

  // ---------- start / result panel ----------
  let over;
  // ---------- menu size: bigger on tablets, plus the kid/parent's A− A＋ choice ----------
  const ZS = [0.85, 1, 1.15, 1.3, 1.5];
  let zi = Math.max(0, Math.min(ZS.length - 1, store.get('uiZoom', 1) | 0));
  // 👓 大字模式 (for grandparents / weaker eyes): bigger words and buttons everywhere, stronger contrast, calmer motion
  let HERO = store.get('hero', 'pupu') === 'niu' ? 'niu' : 'pupu';
  let big = !!store.get('bigMode', false);
  function applyUI() {
    const m = Math.min(innerWidth, innerHeight), auto = Math.max(1, Math.min(1.3, m / 680));
    document.documentElement.style.setProperty('--ui', (auto * ZS[zi] * (big ? 1.3 : 1)).toFixed(3));
    document.documentElement.classList.toggle('mg-big', big);
    document.documentElement.classList.toggle('hero-niu', HERO === 'niu');
  }
  function setBig(v) { big = !!v; store.set('bigMode', big); applyUI(); dispatchEvent(new Event('mg-big')); dispatchEvent(new Event('resize')); }
  applyUI(); addEventListener('resize', applyUI);
  // offline: a service worker keeps a copy of every page so the games also work without internet (sw.js)
  const swReady = ('serviceWorker' in navigator) && (location.protocol === 'https:' || location.hostname === 'localhost')
    ? navigator.serviceWorker.register(new URL('sw.js', document.currentScript ? document.currentScript.src : location.href).href).catch(() => null) : Promise.resolve(null);
  function zoomRow() {
    const row = document.createElement('div'); row.className = 'mg-zoom';
    row.innerHTML = '<span>字的大小</span><button type="button" data-z="-1" aria-label="字變小">A−</button><button type="button" data-z="1" aria-label="字變大">A＋</button>';
    const sync = () => { row.querySelector('[data-z="-1"]').disabled = zi === 0; row.querySelector('[data-z="1"]').disabled = zi === ZS.length - 1; };
    row.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      { zi = Math.max(0, Math.min(ZS.length - 1, zi + +b.dataset.z)); store.set('uiZoom', zi); applyUI(); }
      sync(); sfx('click');
    };
    sync(); row.insertAdjacentHTML('beforeend', `<span class="mg-ver">v${VERSION}</span>`); return row;
  }
  // ---------- 圖解：開始畫面最上面的一排小圖（給還不認字的孩子看怎麼玩） ----------
  // how = [panel, panel, …, result]（2～4 格，格子中間自動加 ➜）；每格是 (g, H) => {…}，在 100×100 的格子裡畫
  //   g = 畫布（已縮放成 100×100），H = 小幫手：H.tap(x,y) 點一下、H.swipe(x0,y0,x1,y1) 滑一下、H.drag([[x,y],…]) 按住拖、
  //   H.hand(x,y,{press}) 一隻手、H.arrow(…)、H.star(x,y,r)、H.pupu(x,y,r,mood,opts)、H.bg(色)、H.emoji(字,x,y,大小)、H.k(a,b) 動畫進度 0→1
  //   最後一格可以直接寫 '⭐'（大星星）或 '😀'（開心的噗噗）。也可以給 { panels: [...], label: '說明' }
  // 動畫很輕（約 30fps、只在選單打開時跑）；系統設定「減少動態」時只畫一張靜止圖，手勢改用箭頭表示
  const HOW_P = 2.4;   // 每一格動畫一輪幾秒
  const howList = how => { const a = how && (Array.isArray(how) ? how : how.panels); return a && a.length ? { panels: a.slice(0, 4), label: (how && how.label) || '怎麼玩的圖解' } : null; };
  const howHTML = hw => `<div class="mg-how" role="img" aria-label="${hw.label}">` + hw.panels.map((_, i) => (i ? '<i aria-hidden="true">➜</i>' : '') + '<canvas width="200" height="200"></canvas>').join('') + '</div>';
  const reduceMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const ease = v => v * v * (3 - 2 * v);
  function howHelpers(g, p, still) {
    const H = { g, p, still, t: p * HOW_P };
    // 這一輪在 a～b 之間的進度（緩進緩出）；靜止圖一律是 1：畫「做完的樣子」，手勢改用箭頭
    H.k = (a, b) => still ? 1 : ease(clamp01((p - a) / (b - a)));
    H.bg = (top, bottom) => { if (bottom) { const gr = g.createLinearGradient(0, 0, 0, 100); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; } else g.fillStyle = top; g.fillRect(0, 0, 100, 100); };
    H.pupu = (x, y, r, mood = 'happy', o = {}) => puPu(g, x, y, r, mood, o.squash || 0, o);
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
      g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = o.width || 4; g.lineCap = 'round';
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
    H.drag = (pts, o = {}) => {
      const a = o.a == null ? 0.15 : o.a, b = o.b == null ? 0.65 : o.b, col = o.color || '#ff8a1c';
      if (still) {
        g.save(); g.strokeStyle = col; g.globalAlpha = 0.85; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([1, 7]);
        g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore();
        const n = pts.length, [x1, y1] = pts[n - 1], [x0, y0] = pts[n - 2];
        H.arrow(x0 + (x1 - x0) * 0.6, y0 + (y1 - y0) * 0.6, x1, y1, { color: col, head: 9 });
        H.hand(x1, y1, { press: o.lift ? 0 : 1, size: o.size }); return;
      }
      const k = H.k(a, b), q = along(pts, k);
      if (k > 0) { g.save(); g.strokeStyle = col; g.globalAlpha = 0.45 * (1 - clamp01((p - b) / 0.3)); g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i <= q.i; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineTo(q.x, q.y); g.stroke(); g.restore(); }
      const pressed = o.lift ? (p > a && p < b) : (p > a - 0.05 && p < b + 0.1);
      H.hand(q.x, q.y, { press: pressed ? 1 : 0, size: o.size, alpha: clamp01(Math.min(p / 0.08, (1 - p) / 0.08)) });
    };
    H.swipe = (x0, y0, x1, y1, o = {}) => H.drag([[x0, y0], [x1, y1]], { a: 0.2, b: 0.55, lift: true, ...o });
    return H;
  }
  const HOW_END = {
    '⭐': (g, H) => { H.bg('#fff8dc', '#ffefb8'); const k = H.still ? 1 : 0.9 + Math.sin(H.p * Math.PI * 2) * 0.1; H.star(50, 52, 30 * k); for (const [x, y, d] of [[18, 22, 0], [82, 26, 0.3], [80, 80, 0.6], [20, 78, 0.45]]) H.spark(x, y, 7, H.still ? 1 : 0.4 + 0.6 * Math.abs(Math.sin((H.p + d) * Math.PI * 2))); },
    '😀': (g, H) => { H.bg('#eafbf0', '#d2f3de'); const j = H.still ? 0 : Math.abs(Math.sin(H.p * Math.PI * 2)) * 8; H.pupu(50, 60 - j, 25, 'yay', { arms: 'up', squash: j ? 0 : 0.06 }); for (const [x, y] of [[16, 22], [84, 22]]) H.star(x, y, 8); },
  };
  HOW_END['😊'] = HOW_END['😀'];
  function howStart(el, hw) {
    if (!el) return;
    const cvs = [...el.querySelectorAll('canvas')], still = reduceMotion(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const drawAll = p => {
      if (!el.isConnected) return false;
      cvs.forEach((c, i) => {
        const want = Math.max(64, Math.min(320, Math.round((c.clientWidth || 100) * dpr)));
        if (c.width !== want) { c.width = want; c.height = want; }
        const g = c.getContext('2d'); if (!g) return;
        g.setTransform(want / 100, 0, 0, want / 100, 0, 0); g.clearRect(0, 0, 100, 100);
        const f = hw.panels[i], fn = typeof f === 'function' ? f : HOW_END[f] || HOW_END['⭐'];
        g.save(); try { fn(g, howHelpers(g, p, still)); } catch (e) { if (!howStart.warned) { howStart.warned = true; console.error(e); } } g.restore();
      });
      return true;
    };
    if (still) { drawAll(0.62); const re = () => { if (!drawAll(0.62)) removeEventListener('resize', re); }; addEventListener('resize', re); for (const ms of [300, 1000, 2500]) setTimeout(() => drawAll(0.62), ms); return; }   // 再畫幾次：圖片晚一點載好也會出現
    const t0 = performance.now(); let last = -1;
    const tick = now => {
      if (!el.isConnected || !over || over.hidden) return;
      requestAnimationFrame(tick);
      if (now - last < 33) return; last = now;
      drawAll(Math.max(0, (now - t0) / 1000 / HOW_P) % 1);   // rAF 的時間可能比 t0 早一點點：進度不能是負的
    };
    drawAll(0); requestAnimationFrame(tick);
  }
  function panel({ title, html = '', buttons = [], keys = '', how = null }) {
    // a fresh overlay every time it reopens: some tablets (iPad Safari) keep a stale, unscrollable layer for an overlay that was hidden and shown again
    if (over && over.hidden) { over.remove(); over = null; }
    if (!over) { over = document.createElement('div'); over.className = 'mg-over'; document.body.append(over); }
    const hw = howList(how);
    over.innerHTML = `<div class="mg-card" role="dialog" aria-modal="true"><h2></h2><div class="mg-body">${hw ? howHTML(hw) : ''}${heroText(html)}</div><div class="mg-btns"></div>` +
      (keys ? `<div class="mg-keys">${keys}</div>` : '') + `</div>`;
    over.querySelector('h2').textContent = heroText(title);
    over.querySelector('.mg-card').append(zoomRow());
    const box = over.querySelector('.mg-btns');
    buttons.forEach((b, i) => {
      const el = document.createElement('button');
      el.type = 'button'; el.className = 'mg-btn' + (b.alt ? ' alt' : ''); el.textContent = b.label;
      el.onclick = () => { sfx('click'); unlock(); b.on(); };
      box.append(el);
      if (i === 0) setTimeout(() => el.focus({ preventScroll: true }), 30);
    });
    over.hidden = false;
    if (hw) howStart(over.querySelector('.mg-how'), hw);
    stuckWatch();
  }
  // 按鈕列黏在畫面底下（mini.css）：只有真的有內容捲到它後面時才加一點陰影（放得下、或捲到底就沒有）
  let stuckRO = null;
  function stuckUpd() {
    if (!over || over.hidden) return;
    const b = over.querySelector('.mg-btns'); if (!b) return;
    const on = over.scrollHeight > over.clientHeight + 1 && b.getBoundingClientRect().bottom > over.getBoundingClientRect().bottom - 3;
    if (b.classList.contains('mg-stuck') !== on) b.classList.toggle('mg-stuck', on);
  }
  function stuckWatch() {
    if (!over._mgStuck) { over._mgStuck = 1; over.addEventListener('scroll', stuckUpd, { passive: true }); }
    if (stuckRO) stuckRO.disconnect();
    if (typeof ResizeObserver === 'function') { stuckRO = new ResizeObserver(stuckUpd); stuckRO.observe(over); stuckRO.observe(over.querySelector('.mg-card')); }
    stuckUpd();
  }
  function hide() { if (over) over.hidden = true; paused = null; }
  const panelOpen = () => over && !over.hidden;

  // ---------- finger scrolling fallback for the menu ----------
  // after a game some tablets stop scrolling the menu natively (the game's touch handling / pointer capture leaves the page "locked").
  // We watch one-finger drags on the overlay; if the browser didn't move it, we move it ourselves.
  {
    let ts = null;
    const opt = { passive: true, capture: true };
    addEventListener('touchstart', e => {
      const o = e.target.closest && e.target.closest('.mg-over');
      ts = o && e.touches.length === 1 ? { o, y: e.touches[0].clientY, st: o.scrollTop, on: false } : null;
    }, opt);
    addEventListener('touchmove', e => {
      if (!ts || e.touches.length !== 1) { ts = null; return; }
      const dy = e.touches[0].clientY - ts.y;
      if (!ts.on && Math.abs(dy) < 8) return;
      ts.on = true;
      const o = ts.o, max = Math.max(0, o.scrollHeight - o.clientHeight), want = Math.max(0, Math.min(max, ts.st - dy));
      requestAnimationFrame(() => { if (ts && ts.o === o && Math.abs(o.scrollTop - want) > 24) o.scrollTop = want; });
    }, opt);
    const end = () => { ts = null; };
    addEventListener('touchend', end, opt); addEventListener('touchcancel', end, opt);
  }

  // ---------- taps on menu buttons while another finger rests on the screen ----------
  // touch screens make no 'click' when a second finger is down (a kid's other hand on the piano, the board…),
  // so the menu looked frozen. A short touch on a menu / top-bar button clicks it right away; the late native click is dropped.
  let tapDown = null, synth = null;
  const tapTarget = el => el && el.closest && el.closest('.mg-over button, .mg-bar button, .mg-bar a');
  addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; const b = tapTarget(e.target); if (b) tapDown = { b, id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
  addEventListener('pointercancel', e => { if (tapDown && tapDown.id === e.pointerId) tapDown = null; }, true);
  addEventListener('pointerup', e => {
    if (!tapDown || tapDown.id !== e.pointerId) return;
    const d = tapDown; tapDown = null;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14 || performance.now() - d.t > 900) return;   // a scroll or a long press, not a tap
    const under = document.elementFromPoint(e.clientX, e.clientY);
    if (!d.b.isConnected || d.b.disabled || tapTarget(under) !== d.b) return;
    synth = { b: d.b, t: performance.now() };
    d.b.click();
  }, true);
  addEventListener('click', e => {
    if (!synth || !e.isTrusted) return;
    if (performance.now() - synth.t < 800 && (e.target === synth.b || synth.b.contains(e.target) || tapTarget(e.target) === synth.b || !synth.b.isConnected)) { e.preventDefault(); e.stopImmediatePropagation(); }
    synth = null;
  }, true);

  // ---------- 👻 視窗被手指關掉後，晚到的 click 不能落到底下 ----------
  // 手指點視窗裡的按鈕（「好！」、選圖、畫廊的畫…），上面在放開時就先按了它，視窗跟著關掉（或換成別的內容）；
  // 接著瀏覽器自己的 mousedown／mouseup／click 才到，這時手指底下已經是遊戲的工具按鈕或畫布，於是被誤按。
  // 記下這一下手指從哪顆視窗按鈕開始：它被拿掉或藏起來以後 400ms 內，落在別處的這三種事件都吃掉。
  // 只管手指／觸控筆（滑鼠的 click 本來就落在按鈕上）；鍵盤的 click（detail 0）不管；手指一按下新的一下就放行，連點也不會被吃。
  let ghost = null;
  const ghostGone = el => {
    if (!el.isConnected || !el.getClientRects().length) return true;
    const cs = getComputedStyle(el);
    return cs.visibility === 'hidden' || cs.pointerEvents === 'none';
  };
  addEventListener('pointerdown', e => {
    ghost = null;
    if (e.pointerType === 'mouse') return;
    const o = e.target.closest && e.target.closest('.mg-over');
    if (o && !o.hidden) ghost = { el: tapTarget(e.target) || e.target, id: e.pointerId, t: 0 };
  }, true);
  addEventListener('pointerup', e => { if (ghost && ghost.id === e.pointerId) ghost.t = performance.now(); }, true);
  addEventListener('pointercancel', e => { if (ghost && ghost.id === e.pointerId) ghost = null; }, true);
  for (const type of ['mousedown', 'mouseup', 'click']) addEventListener(type, e => {
    if (!ghost || !ghost.t || !e.isTrusted || e.detail === 0) return;
    if (performance.now() - ghost.t > 400) { ghost = null; return; }
    if (!ghostGone(ghost.el) || ghost.el.contains(e.target)) return;   // 視窗還在：照常
    e.preventDefault(); e.stopImmediatePropagation();
    if (type === 'click') ghost = null;
  }, true);

  // ---------- best scores ----------
  function best(id) { return store.get('best.' + id, null); }
  function record(id, score, lowerIsBetter = false) {
    const old = best(id);
    const isNew = old == null || (lowerIsBetter ? score < old : score > old);
    if (isNew) store.set('best.' + id, score);
    return { best: isNew ? score : old, isNew, old };
  }

  // ---------- sounds (WebAudio blips) ----------
  let ac = null, muted = store.get('muted', false);
  function unlock() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; } }
    if (ac && ac.state === 'suspended') ac.resume();
  }
  addEventListener('pointerdown', unlock, { once: true });
  addEventListener('keydown', unlock, { once: true });
  function tone(f0, f1, dur, type = 'square', vol = 0.12, delay = 0) {
    if (!ac || muted) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const SFX = {
    click: () => tone(660, 880, 0.06, 'square', 0.06),
    pop: () => tone(520, 1040, 0.09, 'square', 0.09),
    good: () => { tone(660, 660, 0.08, 'square', 0.08); tone(990, 990, 0.12, 'square', 0.08, 0.08); },
    bad: () => tone(220, 90, 0.25, 'sawtooth', 0.1),
    hit: () => tone(180, 60, 0.12, 'square', 0.12),
    jump: () => tone(300, 700, 0.12, 'triangle', 0.14),
    step: () => tone(240, 200, 0.04, 'triangle', 0.08),
    flip: () => tone(420, 520, 0.05, 'triangle', 0.1),
    place: () => tone(300, 240, 0.06, 'triangle', 0.12),
    tick: () => tone(900, 900, 0.025, 'triangle', 0.04),
    clear: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.09, 'square', 0.07, i * 0.06)); },
    over: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.98, 0.16, 'triangle', 0.13, i * 0.14)); },
    win: () => { [523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.12, 'square', 0.07, i * 0.1)); },
    // --- softer, "juicier" sounds for matches and rewards (n = combo / chain size, bigger = higher & richer) ---
    match: (n = 1) => { const k = Math.min(n, 8), base = 660 * Math.pow(2, (k - 1) / 12 * 2); [0, 4, 7, 12].forEach((st, i) => bell(base * Math.pow(2, st / 12), 0.35, 0.09, i * 0.045)); if (k >= 3) sparkle(0.16); },
    combo: (n = 2) => { const k = Math.min(n, 10); for (let i = 0; i < Math.min(k, 6); i++) bell(523 * Math.pow(2, (i * 2 + k) / 12), 0.22, 0.07, i * 0.05); },
    sparkle: () => sparkle(0),
    coin: () => { tone(988, 988, 0.07, 'square', 0.05); tone(1319, 1319, 0.22, 'square', 0.05, 0.07); },
    boing: () => { if (!ac || muted) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.08); o.frequency.exponentialRampToValueAtTime(260, t + 0.22); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.3); },
    whoosh: () => noise(0.25, 400, 3000, 0.08),
    yay: () => { [523, 659, 784, 1046, 1319].forEach((f, i) => bell(f, 0.5, 0.08, i * 0.07)); noise(0.35, 2000, 6000, 0.03, 0.3); },
    perfect: () => { bell(1046, 0.3, 0.08); bell(1568, 0.3, 0.06, 0.03); },
    miss: () => tone(200, 150, 0.12, 'sine', 0.08),
  };
  // a soft bell: sine + quiet octave partial with a fast attack and long-ish decay
  function bell(f, dur = 0.3, vol = 0.08, delay = 0) {
    if (!ac || muted) return;
    const t = ac.currentTime + delay;
    for (const [mul, v] of [[1, 1], [2, 0.35], [3.01, 0.12]]) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * mul, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
    }
  }
  let noiseBuf = null;
  function noise(dur, f0, f1, vol = 0.06, delay = 0) {
    if (!ac || muted) return;
    if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = ac.currentTime + delay, src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf; bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    src.connect(bp).connect(g).connect(ac.destination); src.start(t); src.stop(t + dur + 0.02);
  }
  function sparkle(delay = 0) { for (let i = 0; i < 5; i++) bell(1800 + Math.random() * 1600, 0.18, 0.025, delay + i * 0.035); }
  // 牛牛's bell: a soft 叮噹 on top of every jump
  // a single soft musical note (bell timbre) — for games that play a tune note by note
  function note(f, dur = 0.5, vol = 0.1, delay = 0) { bell(f, dur, vol, delay); }
  function sfx(name, arg) { if (SFX[name]) SFX[name](arg); if (HERO === 'niu' && name === 'jump') { tone(1568, 1568, 0.18, 'sine', 0.05, 0.02); tone(1175, 1175, 0.22, 'sine', 0.045, 0.12); } }

  // ---------- short feedback words: English + emoji so kids who can't read Chinese yet still get them ----------
  // praise(level): 1 Good → 5 Fantastic ; JUDGE: rhythm-style hit words
  const PRAISE = ['Good! 👍', 'Great! ✨', 'Super! ⭐', 'Amazing! 🌟', 'Fantastic! 🎉'];
  function praise(level = 1) { if (HERO === 'niu' && level >= 3 && Math.random() < 0.3) return 'Moo! 🐮'; return PRAISE[Math.max(0, Math.min(PRAISE.length - 1, level - 1))]; }
  const WORDS = { perfect: 'Perfect! 🌟', great: 'Great! ✨', good: 'Good! 👍', miss: 'Miss 💨', oops: 'Oops! 🙈', tryAgain: 'Try again! 🔁', yes: 'Yes! ✅', no: 'No ❌', combo: n => `Combo ×${n} 🔥`, chain: n => `Chain ×${n} ⚡`, bonus: n => `+${n} ⭐`, levelUp: 'Level up! 🚀', clear: 'Clear! 🎉', wait: 'Wait… ⏳', full: 'Full! 🈵', hint: '💡', stuck: 'No moves 🔄' };

  // 上面那條（不算 iPhone 瀏海的安全區）正中間：要放進去的 el 的 top 要設多少（沒有上面那條就是 null）
  // sized = 先套上放在上面那條時的樣式再量高度
  function barMid(el, sized) {
    const bar = document.querySelector('.mg-bar'); if (!bar) return null;
    if (sized) el.classList.add('mg-stamp-bar');
    const r = bar.getBoundingClientRect(), pt = parseFloat(getComputedStyle(bar).paddingTop) || 0, h = el.offsetHeight;
    return Math.round(r.top + pt + (r.height - pt - h) / 2);
  }
  // ---------- toast ----------
  let toastEl, toastT;
  function toast(text, ms = 1200) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'mg-toast'; document.body.append(toastEl); }
    toastEl.textContent = heroText(text);
    // 開始／過關視窗開著時：小提示放進上面那條（不要蓋住視窗的標題）；遊戲中照舊在上面那條下面
    const bt = panelOpen() && barMid(toastEl);
    toastEl.style.top = bt == null ? '' : bt + 'px';
    toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), ms);
  }

  // ---------- main loop (dt in seconds, paused while the tab is hidden) ----------
  function loop(fn) {
    let last = performance.now(), running = true;
    const tick = (now) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      requestAnimationFrame(tick);         // keep going even if one frame throws
      if (paused) return;                  // frozen while the pause menu is open
      try { guardCanvases(); } catch {}
      try { fn(dt, now / 1000); } catch (err) { if (!loop.warned) { loop.warned = true; console.error(err); } }
    };
    document.addEventListener('visibilitychange', () => { last = performance.now(); });
    requestAnimationFrame(tick);
    return { stop() { running = false; } };
  }

  const rand = (a, b) => a + Math.random() * (b - a);
  const randi = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };

  // Jelly colour palettes: [highlight, light, mid, dark, outline]
  const JELLY = {
    green: ['#c8ffc9', '#6fdc83', '#3cb85a', '#2a9447', '#1f6e35'],
    pink: ['#ffe0ec', '#ff9cc2', '#f06a9e', '#cf4a80', '#9a2f5d'],
    blue: ['#dff1ff', '#8fcaff', '#4c9cf0', '#2f78cf', '#1d4f9e'],
    yellow: ['#fff8cf', '#ffe36b', '#ffc93a', '#e8a400', '#a87400'],
    purple: ['#efe2ff', '#c3a2ff', '#9a72f0', '#7a52d0', '#4f2f9a'],
    orange: ['#ffe9d4', '#ffb877', '#ff8c3a', '#e06a1c', '#a04510'],
    red: ['#ffe0dc', '#ff8f84', '#f2564a', '#d03a30', '#8e2018'],
    mint: ['#e0fff6', '#8ff0d6', '#3fd2b0', '#22ad8e', '#147a62'],
  };

  // Draw the mascot 噗噗 — a glossy green jelly with a leaf on top.
  // mood: 'happy' | 'ouch' | 'wow' | 'sleep'; squash: >0 flattens, <0 stretches; opts.look: -1..1 eye direction, opts.arms

  // ---------- 主角：噗噗 or 牛牛 (picked on the 遊戲小屋 hub; every game follows) ----------
  const heroName = () => HERO === 'niu' ? '牛牛' : '噗噗';
  // 噗噗 → 牛牛 in names and menus (the pink friend stays 粉紅噗噗; 「綠色噗噗」 is just 牛牛 now)
  const heroText = t => HERO === 'niu' && typeof t === 'string' ? t.replace(/綠色噗噗/g, '牛牛').replace(/(粉紅|粉紅色|電腦)?噗噗/g, (m, pre) => pre ? m : '牛牛') : t;
  // 牛牛 mode: words drawn on canvases and written into the page follow the hero too
  if (HERO === 'niu') {
    for (const k of ['fillText', 'strokeText', 'measureText']) {
      const orig = CanvasRenderingContext2D.prototype[k];
      CanvasRenderingContext2D.prototype[k] = function (t, ...a) { return orig.call(this, typeof t === 'string' && t.includes('噗噗') ? heroText(t) : t, ...a); };
    }
    const fix = n => { const el = n.nodeType === 3 ? n.parentElement : n; if (el && el.closest && el.closest('[data-keep]')) return; if (n.nodeType === 3) { if (n.data.includes('噗噗')) { const v = heroText(n.data); if (v !== n.data) n.data = v; } } else if (n.nodeType === 1 && n.tagName !== 'SCRIPT' && n.tagName !== 'STYLE') { for (const c of n.childNodes) fix(c); for (const at of ['aria-label', 'title', 'alt']) { const v = n.getAttribute(at); if (v && v.includes('噗噗') && heroText(v) !== v) n.setAttribute(at, heroText(v)); } } };
    const start = () => { fix(document.body); new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(fix); } }).observe(document.body, { childList: true, subtree: true, characterData: true }); };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  }
  function setHero(v) { HERO = v === 'niu' ? 'niu' : 'pupu'; store.set('hero', HERO); applyUI(); }
  // 牛牛, drawn from one shape list (SVG coords 0..200 × 0..220, ground at y≈194) so the hub's SVGs and the games' canvas match
  const NIU_C = { body: '#fffbf3', spot: '#dba06c', line: '#6b4a35', pink: '#ffc2cf', horn: '#fff0c4', hornL: '#c9a058', ink: '#2a1f1a', snout: '#ffe1dc', snoutL: '#e7a9a4', nos: '#c97f86', ribbon: '#ff5d7a', bell: '#ffc83d', bellL: '#b07a00' };
  const NIU_BODY = 'M22 168 C12 140 16 92 46 74 C64 63 82 60 100 60 C118 60 136 63 154 74 C184 92 188 140 178 168 C170 188 130 194 100 194 C70 194 30 188 22 168Z';
  const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
  const C = NIU_C;
  const NIU_BACK = [
    { d: 'M178 156 Q196 150 192 128', s: C.line, w: 4 },
    { d: 'M192 128 q-8 -4 -6 -12 q6 2 8 -2 q4 8 -2 14z', f: C.spot, s: C.line, w: 2.5 },
    { d: 'M48 82 C38 72 16 70 6 82 C10 98 32 102 48 94 Z', f: C.body, s: C.line, w: 4 },
    { d: 'M42 85 C34 79 20 78 14 85 C18 93 32 95 42 91 Z', f: C.pink },
    { d: 'M152 82 C162 72 184 70 194 82 C190 98 168 102 152 94 Z', f: C.body, s: C.line, w: 4 },
    { d: 'M158 85 C166 79 180 78 186 85 C182 93 168 95 158 91 Z', f: C.pink },
    { d: 'M64 70 C61 58 63 46 72 44 C81 43 84 55 82 66 Z', f: C.horn, s: C.hornL, w: 3.5, horn: 1 },
    { d: ell(70, 52, 3, 4), f: 'rgba(255,255,255,.85)', horn: 1 },
    { d: 'M136 70 C139 58 137 46 128 44 C119 43 116 55 118 66 Z', f: C.horn, s: C.hornL, w: 3.5, horn: 1 },
    { d: ell(126, 52, 3, 4), f: 'rgba(255,255,255,.85)', horn: 1 },
  ];
  const NIU_SPOTS = [ell(152, 90, 22, 22), 'M48 160 C39 154 36 147 41 143.5 C44.5 141.5 47.5 143.5 48 146 C48.5 143.5 51.5 141.5 55 143.5 C60 147 57 154 48 160Z', ell(160, 150, 6, 6)];
  const NIU_FRONT = [
    { d: NIU_BODY, s: C.line, w: 4 },
    { d: 'M92 62 C90 50 104 46 106 54 C108 60 100 62 100 57', s: C.line, w: 3.5 },
    { d: ell(54, 132, 10, 6), f: 'rgba(255,120,150,.4)' }, { d: ell(146, 132, 10, 6), f: 'rgba(255,120,150,.4)' },
  ];
  const NIU_MUZZLE = [
    { d: 'M62 138 C62 128 80 125 100 125 C120 125 138 128 138 138 C138 146 120 149 100 149 C80 149 62 146 62 138Z', f: C.snout, s: C.snoutL, w: 3 },
    { d: 'M78.6 134.2 q2.6 -1 3.2 2.6 q0.4 3.4 -2.2 3.8 q-2.4 0 -2.4 -3 q0 -2.6 1.4 -3.4z', f: C.nos },
    { d: 'M121.4 134.2 q-2.6 -1 -3.2 2.6 q-0.4 3.4 2.2 3.8 q2.4 0 2.4 -3 q0 -2.6 -1.4 -3.4z', f: C.nos },
  ];
  const NIU_RIBBON = [
    { d: 'M34 170 Q100 192 166 170', s: C.ribbon, w: 8 },
    { d: ell(100, 184, 9, 9), f: C.bell, s: C.bellL, w: 3 },
    { d: 'M95 186 h10', s: '#8a5a00', w: 2.5 }, { d: ell(100, 189.5, 1.8, 1.8), f: '#8a5a00' },
  ];
  function niuFace(mood, ex = 0, blink = false) {
    const I = C.ink, out = [];
    const openEyes = () => { for (const x0 of [77, 123]) { out.push({ d: ell(x0 + ex, 108, 9, 12), f: I }, { d: ell(x0 + 3 + ex, 103, 3.6, 3.6), f: '#fff' }, { d: ell(x0 - 2.5 + ex, 113, 1.7, 1.7), f: '#fff' }); } };
    const arcs = up => out.push({ d: up ? `M${68 + ex} 108 Q${78 + ex} 96 ${88 + ex} 108 M${112 + ex} 108 Q${122 + ex} 96 ${132 + ex} 108` : `M${68 + ex} 106 Q${78 + ex} 114 ${88 + ex} 106 M${112 + ex} 106 Q${122 + ex} 114 ${132 + ex} 106`, s: I, w: 4 });
    let mouth = 'smile';
    if (mood === 'wow') { for (const x0 of [78, 122]) out.push({ d: ell(x0 + ex, 104, 11, 11), f: '#fff', s: I, w: 3 }, { d: ell(x0 + ex + (x0 < 100 ? 1 : -1), 105, 6, 6), f: I }); mouth = 'open'; }
    else if (mood === 'ouch') { out.push({ d: 'M70 98 L84 106 L70 114 M130 98 L116 106 L130 114', s: I, w: 4 }); mouth = 'wavy'; }
    else if (mood === 'love') { out.push({ d: 'M78 116 C64 106 66 94 74 94 C77 94 78 97 78 99 C78 97 79 94 82 94 C90 94 92 106 78 116Z', f: '#ff4d7a' }, { d: 'M122 116 C108 106 110 94 118 94 C121 94 122 97 122 99 C122 97 123 94 126 94 C134 94 136 106 122 116Z', f: '#ff4d7a' }); }
    else if (mood === 'sleep') arcs(false);
    else if (mood === 'proud' || mood === 'yay') { arcs(true); mouth = 'grin'; }
    else if (mood === 'wink') { out.push({ d: ell(77 + ex, 108, 9, 12), f: I }, { d: ell(80 + ex, 103, 3.6, 3.6), f: '#fff' }, { d: `M${112 + ex} 108 Q${122 + ex} 96 ${132 + ex} 108`, s: I, w: 4 }); mouth = 'grin'; }
    else if (blink) arcs(true);
    else { openEyes(); if (mood === 'grin') mouth = 'grin'; else if (mood === 'open') mouth = 'open'; }
    if (mood === 'tongue') mouth = 'tongue';
    const M = { smile: [{ d: 'M92 158 Q100 165 108 158', s: C.line, w: 3 }], open: [{ d: ell(100, 161, 5, 4.5), f: '#8a2f45' }], wavy: [{ d: 'M90 160 q3 -3 6 0 q3 3 6 0 q3 -3 6 0', s: C.line, w: 3 }],
      grin: [{ d: 'M89 156 Q100 169 111 156 Z', f: '#8a2f45', s: C.line, w: 2.5 }], tongue: [{ d: 'M92 158 Q100 165 108 158', s: C.line, w: 3 }, { d: 'M97 161 q3 8 6 0z', f: '#ff6f8a' }] };
    return { eyes: out, mouth: M[mouth] };
  }
  // SVG markup of 牛牛 in its 200×220 box (the hub's banner, 我的牛牛 and thumbnails use this)
  function niuSVG(mood = 'happy', o = {}) {
    const sh = x => `<path d="${x.d}"${x.f ? ` fill="${x.f}"` : ' fill="none"'}${x.s ? ` stroke="${x.s}" stroke-width="${x.w}" stroke-linecap="round" stroke-linejoin="round"` : ''}/>`;
    const id = 'nb' + Math.random().toString(36).slice(2, 7), face = niuFace(mood, o.ex || 0, false);
    return (o.noShadow ? '' : `<ellipse cx="100" cy="200" rx="74" ry="9" fill="rgba(60,40,30,.15)"/>`) + NIU_BACK.filter(x => !(o.noHorns && x.horn)).map(sh).join('') +
      `<defs><clipPath id="${id}"><path d="${NIU_BODY}"/></clipPath><radialGradient id="${id}g" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${C.body}"/></radialGradient></defs>` +
      `<path d="${NIU_BODY}" fill="url(#${id}g)"/><g clip-path="url(#${id})">${NIU_SPOTS.map(d => `<path d="${d}" fill="${C.spot}"/>`).join('')}</g>` +
      NIU_FRONT.map(sh).join('') + `<ellipse cx="62" cy="86" rx="13" ry="6" fill="rgba(255,255,255,.85)" transform="rotate(-28 62 86)"/>` +
      face.eyes.map(sh).join('') + NIU_MUZZLE.map(sh).join('') + face.mouth.map(sh).join('') + (o.noRibbon ? '' : NIU_RIBBON.map(sh).join(''));
  }
  const P2D = new Map(); const p2 = d => { let q = P2D.get(d); if (!q) { q = new Path2D(d); P2D.set(d, q); } return q; };
  // canvas 牛牛 with MG.puPu's signature: (cx, cy) centre, r ≈ half width, squash, opts.look / arms / noLeaf (= hat on: hide the horns)
  function niuDraw(ctx, cx, cy, r, mood = 'happy', squash = 0, opts = {}) {
    const now = performance.now() / 1000, seed = (cx * 7.3 + cy * 3.1) % 5;
    const blink = (mood === 'happy' || !mood) && ((now + seed) % 3.6) < 0.12;
    const k = r / 84, ex = (opts.look ?? 0) * 6;
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(60,40,30,.16)'; ctx.beginPath(); ctx.ellipse(0, r * 0.98, r * (0.95 + squash * 0.4), r * 0.2, 0, 0, 7); ctx.fill();
    ctx.translate(0, r * 0.9); ctx.scale(1 + squash, 1 - squash); ctx.translate(0, -r * 0.9);
    ctx.translate(0, r * 0.97); ctx.scale(k, k); ctx.translate(-100, -194);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const SP = opts.spot || C.spot;
    const draw = x => { const q = p2(x.d); if (x.f) { ctx.fillStyle = x.f === C.spot ? SP : x.f; ctx.fill(q); } if (x.s) { ctx.strokeStyle = x.s; ctx.lineWidth = x.w; ctx.stroke(q); } };
    if (opts.arms) for (const sd of [-1, 1]) { const up = opts.arms === 'up'; ctx.save(); ctx.translate(100 + sd * 82, up ? 112 : 150); ctx.rotate(sd * (up ? -0.9 : 0.4)); ctx.beginPath(); ctx.ellipse(0, 0, 16, 12, 0, 0, 7); ctx.fillStyle = C.body; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); }
    for (const x of NIU_BACK) if (!(opts.hideHorns && x.horn)) draw(x);
    const g = ctx.createRadialGradient(70, 90, 4, 100, 130, 110); g.addColorStop(0, '#ffffff'); g.addColorStop(1, C.body);
    ctx.fillStyle = g; ctx.fill(p2(NIU_BODY));
    ctx.save(); ctx.clip(p2(NIU_BODY)); ctx.fillStyle = SP; for (const d of NIU_SPOTS) ctx.fill(p2(d)); ctx.restore();
    for (const x of NIU_FRONT) draw(x);
    ctx.save(); ctx.translate(62, 86); ctx.rotate(-0.49); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(0, 0, 13, 6, 0, 0, 7); ctx.fill(); ctx.restore();
    const face = niuFace(mood, ex, blink);
    for (const x of face.eyes) draw(x);
    for (const x of NIU_MUZZLE) draw(x);
    for (const x of face.mouth) draw(x);
    if (!opts.noRibbon) for (const x of NIU_RIBBON) draw(x);
    if (mood === 'ouch') { ctx.fillStyle = 'rgba(120,200,255,.9)'; ctx.beginPath(); ctx.moveTo(156, 92); ctx.quadraticCurveTo(166, 110, 156, 116); ctx.quadraticCurveTo(146, 110, 156, 92); ctx.fill(); }
    if (mood === 'sleep') { ctx.fillStyle = '#7a8ce0'; ctx.font = '900 20px sans-serif'; ctx.fillText('z', 150, 58); ctx.font = '900 15px sans-serif'; ctx.fillText('z', 164, 42); }
    ctx.restore();
  }
  function puPu(ctx, cx, cy, r, mood = 'happy', squash = 0, opts = {}) {
    if (HERO === 'niu' && !opts.jelly && (!opts.pal || opts.pal === JELLY.green)) return niuDraw(ctx, cx, cy, r, mood, squash, opts);
    const now = performance.now() / 1000, seed = (cx * 7.3 + cy * 3.1) % 5;
    const blink = mood === 'happy' && ((now + seed) % 3.6) < 0.12;
    const look = opts.look ?? 0, pal = opts.pal || JELLY.green;
    ctx.save(); ctx.translate(cx, cy);
    // ground shadow (not squashed)
    ctx.fillStyle = 'rgba(30,40,20,.18)'; ctx.beginPath(); ctx.ellipse(0, r * 0.98, r * (0.95 + squash * 0.4), r * 0.2, 0, 0, 7); ctx.fill();
    ctx.translate(0, r * 0.9); ctx.scale(1 + squash, 1 - squash); ctx.translate(0, -r * 0.9);
    const body = () => {
      ctx.beginPath();
      ctx.moveTo(-r * 0.98, r * 0.62);
      ctx.bezierCurveTo(-r * 1.1, -r * 0.25, -r * 0.62, -r * 0.98, 0, -r * 0.98);
      ctx.bezierCurveTo(r * 0.62, -r * 0.98, r * 1.1, -r * 0.25, r * 0.98, r * 0.62);
      ctx.bezierCurveTo(r * 0.98, r * 0.92, r * 0.6, r * 0.98, 0, r * 0.97);
      ctx.bezierCurveTo(-r * 0.6, r * 0.98, -r * 0.98, r * 0.92, -r * 0.98, r * 0.62);
      ctx.closePath();
    };
    // stubby arms behind the body
    if (opts.arms) {
      ctx.fillStyle = pal[2]; ctx.strokeStyle = pal[4]; ctx.lineWidth = Math.max(1, r * 0.07);
      for (const sd of [-1, 1]) { const up = opts.arms === 'up'; ctx.beginPath(); ctx.ellipse(sd * r * 0.98, up ? -r * 0.15 : r * 0.35, r * 0.22, r * 0.16, sd * (up ? -1.1 : 0.5), 0, 7); ctx.fill(); ctx.stroke(); }
    }
    // body gradient + outline
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.08, 0, r * 0.1, r * 1.15);
    g.addColorStop(0, pal[0]); g.addColorStop(0.35, pal[1]); g.addColorStop(0.8, pal[2]); g.addColorStop(1, pal[3]);
    ctx.fillStyle = g; body(); ctx.fill();
    // inner belly glow + translucent lower part (jelly look)
    ctx.save(); body(); ctx.clip();
    const bg = ctx.createRadialGradient(0, r * 0.55, r * 0.05, 0, r * 0.55, r * 0.7); bg.addColorStop(0, 'rgba(220,255,200,.55)'); bg.addColorStop(1, 'rgba(220,255,200,0)');
    ctx.fillStyle = bg; ctx.fillRect(-r, 0, r * 2, r);
    ctx.fillStyle = 'rgba(20,90,40,.18)'; ctx.beginPath(); ctx.ellipse(r * 0.5, r * 0.55, r * 0.7, r * 0.5, 0, 0, 7); ctx.fill();   // core shade
    for (const [bx, by, br] of [[-r * 0.45, r * 0.45, r * 0.06], [r * 0.15, r * 0.65, r * 0.045], [r * 0.55, r * 0.25, r * 0.035]]) {   // bubbles
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = pal[4]; ctx.lineWidth = Math.max(1.2, r * 0.075); body(); ctx.stroke();
    // rim light on the right edge
    ctx.strokeStyle = 'rgba(230,255,220,.55)'; ctx.lineWidth = Math.max(1, r * 0.06); ctx.beginPath(); ctx.arc(0, r * 0.05, r * 0.85, -0.6, 0.6); ctx.stroke();
    if (!opts.noLeaf) {
    // leaf with stem and vein
    ctx.strokeStyle = '#7a5520'; ctx.lineWidth = Math.max(1, r * 0.06); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -r * 0.95); ctx.quadraticCurveTo(r * 0.02, -r * 1.12, r * 0.08, -r * 1.16); ctx.stroke();
    ctx.save(); ctx.translate(r * 0.22, -r * 1.16); ctx.rotate(-0.45 + Math.sin(now * 2.2 + seed) * 0.08);
    const lg = ctx.createLinearGradient(0, -r * 0.14, 0, r * 0.14); lg.addColorStop(0, opts.leaf ? opts.leaf : '#ffd25a'); lg.addColorStop(1, opts.leaf ? opts.leaf : '#f39a12');
    ctx.fillStyle = lg; ctx.strokeStyle = '#b86d00'; ctx.lineWidth = Math.max(0.8, r * 0.05);
    ctx.beginPath(); ctx.moveTo(-r * 0.16, 0); ctx.quadraticCurveTo(r * 0.02, -r * 0.2, r * 0.2, 0); ctx.quadraticCurveTo(r * 0.02, r * 0.2, -r * 0.16, 0); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(184,109,0,.7)'; ctx.beginPath(); ctx.moveTo(-r * 0.12, 0); ctx.lineTo(r * 0.15, 0); ctx.stroke();
    ctx.restore();
    }
    // big glossy highlight
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(-r * 0.47, -r * 0.48, r * 0.17, r * 0.1, -0.75, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(-r * 0.22, -r * 0.66, r * 0.05, 0, 7); ctx.fill();
    // face
    const ink = '#18261a', lw = Math.max(1.2, r * 0.08), ex = look * r * 0.06;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (mood === 'ouch') {
      ctx.strokeStyle = ink; ctx.lineWidth = lw;
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * r * 0.44, -r * 0.2); ctx.lineTo(sd * r * 0.24, -r * 0.08); ctx.lineTo(sd * r * 0.44, r * 0.04); ctx.stroke(); }
      ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(0, r * 0.32, r * 0.13, r * 0.11, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff8aa0'; ctx.beginPath(); ctx.ellipse(0, r * 0.37, r * 0.07, r * 0.04, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(120,200,255,.9)'; ctx.beginPath(); ctx.moveTo(r * 0.62, -r * 0.45); ctx.quadraticCurveTo(r * 0.72, -r * 0.28, r * 0.62, -r * 0.22); ctx.quadraticCurveTo(r * 0.52, -r * 0.28, r * 0.62, -r * 0.45); ctx.fill();   // sweat drop
    } else if (mood === 'wink' || mood === 'love' || mood === 'tongue') {
      ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = lw;
      if (mood === 'love') for (const sd of [-1, 1]) {
        const hx = sd * r * 0.32 + ex, hy = -r * 0.08, hs = r * 0.15;
        ctx.fillStyle = '#ff4f7a'; ctx.beginPath(); ctx.moveTo(hx, hy + hs * 0.9);
        ctx.bezierCurveTo(hx - hs * 1.4, hy - hs * 0.2, hx - hs * 0.6, hy - hs * 1.3, hx, hy - hs * 0.4);
        ctx.bezierCurveTo(hx + hs * 0.6, hy - hs * 1.3, hx + hs * 1.4, hy - hs * 0.2, hx, hy + hs * 0.9); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(hx - hs * 0.45, hy - hs * 0.45, hs * 0.22, 0, 7); ctx.fill();
      } else {
        // left eye open, right eye closed (wink) or both open (tongue)
        ctx.beginPath(); ctx.ellipse(-r * 0.32 + ex, -r * 0.08, r * 0.11, r * 0.16, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-r * 0.32 + ex - r * 0.035, -r * 0.15, r * 0.05, 0, 7); ctx.fill(); ctx.fillStyle = ink;
        if (mood === 'wink') { ctx.beginPath(); ctx.moveTo(r * 0.2 + ex, -r * 0.06); ctx.quadraticCurveTo(r * 0.32 + ex, -r * 0.18, r * 0.44 + ex, -r * 0.06); ctx.stroke(); }
        else { ctx.beginPath(); ctx.ellipse(r * 0.32 + ex, -r * 0.08, r * 0.11, r * 0.16, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(r * 0.32 + ex - r * 0.035, -r * 0.15, r * 0.05, 0, 7); ctx.fill(); }
      }
      ctx.strokeStyle = ink; ctx.lineWidth = lw;
      if (mood === 'tongue') {
        ctx.beginPath(); ctx.moveTo(-r * 0.18, r * 0.2); ctx.lineTo(r * 0.18, r * 0.2); ctx.stroke();
        ctx.fillStyle = '#ff6f8a'; ctx.beginPath(); ctx.moveTo(-r * 0.09, r * 0.2); ctx.lineTo(r * 0.09, r * 0.2); ctx.quadraticCurveTo(r * 0.1, r * 0.4, 0, r * 0.4); ctx.quadraticCurveTo(-r * 0.1, r * 0.4, -r * 0.09, r * 0.2); ctx.fill();
        ctx.strokeStyle = '#d04a66'; ctx.lineWidth = Math.max(0.8, lw * 0.5); ctx.beginPath(); ctx.moveTo(0, r * 0.24); ctx.lineTo(0, r * 0.34); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(-r * 0.16, r * 0.17); ctx.quadraticCurveTo(0, r * 0.38, r * 0.16, r * 0.17); ctx.closePath(); ctx.fillStyle = '#7a2a33'; ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,110,140,.5)'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * r * 0.6 + ex * 0.5, r * 0.14, r * 0.14, r * 0.08, 0, 0, 7); ctx.fill(); }
    } else if (mood === 'sleep') {
      ctx.strokeStyle = ink; ctx.lineWidth = lw;
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(sd * r * 0.32, -r * 0.08, r * 0.11, 0.2, Math.PI - 0.2); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(0, r * 0.26, r * 0.06, r * 0.05, 0, 0, 7); ctx.stroke();
    } else {
      if (blink) { ctx.strokeStyle = ink; ctx.lineWidth = lw; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(sd * r * 0.32 + ex, -r * 0.04, r * 0.11, Math.PI + 0.3, -0.3); ctx.stroke(); } }
      else for (const sd of [-1, 1]) {
        const ey = -r * 0.08, big = mood === 'wow' ? 1.25 : 1;
        ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(sd * r * 0.32 + ex, ey, r * 0.11 * big, r * 0.16 * big, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sd * r * 0.32 + ex - r * 0.035, ey - r * 0.07, r * 0.05 * big, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(sd * r * 0.32 + ex + r * 0.04, ey + r * 0.06, r * 0.022, 0, 7); ctx.fill();
      }
      ctx.strokeStyle = ink; ctx.lineWidth = lw;
      if (mood === 'wow') { ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(0, r * 0.3, r * 0.1, r * 0.13, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ff8aa0'; ctx.beginPath(); ctx.ellipse(0, r * 0.36, r * 0.06, r * 0.05, 0, 0, 7); ctx.fill(); }
      else {
        ctx.beginPath(); ctx.moveTo(-r * 0.16, r * 0.17); ctx.quadraticCurveTo(0, r * 0.38, r * 0.16, r * 0.17); ctx.closePath();
        ctx.fillStyle = '#7a2a33'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff8aa0'; ctx.beginPath(); ctx.ellipse(0, r * 0.27, r * 0.07, r * 0.035, 0, 0, 7); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,110,140,.45)'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * r * 0.6 + ex * 0.5, r * 0.14, r * 0.14, r * 0.08, 0, 0, 7); ctx.fill(); }
    }
    ctx.restore();
  }

  // Simple particle pool: MG.fx.burst(x, y, {n, colors, speed, up, size, life, grav, shape}); MG.fx.step(dt); MG.fx.draw(ctx)
  const fx = (() => {
    let ps = [];
    return {
      burst(px, py, o = {}) {
        const n = o.n ?? 10, cols = o.colors ?? ['#fff'];
        for (let i = 0; i < n; i++) {
          const a = o.angle != null ? o.angle + rand(-(o.spread ?? 3.2) / 2, (o.spread ?? 3.2) / 2) : rand(0, Math.PI * 2), sp = rand(0.4, 1) * (o.speed ?? 160);
          ps.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up ?? 60), g: o.grav ?? 500, life: rand(0.6, 1) * (o.life ?? 0.7), max: o.life ?? 0.7,
            s: rand(0.6, 1) * (o.size ?? 4), col: pick(cols), shape: o.shape ?? 'dot', rot: rand(0, 6), vr: rand(-8, 8) });
        }
      },
      step(dt) { for (const p of ps) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= Math.pow(0.4, dt); p.rot += p.vr * dt; p.life -= dt; } ps = ps.filter(p => p.life > 0); },
      draw(ctx) {
        for (const p of ps) {
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * 1.6)); ctx.fillStyle = p.col;
          if (p.shape === 'star') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? p.s * 0.45 : p.s; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.fill(); ctx.restore(); }
          else if (p.shape === 'sq') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); ctx.restore(); }
          else { ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill(); }
        }
        ctx.globalAlpha = 1;
      },
      clear() { ps = []; },
    };
  })();

  // ---------- pause menu: a "選關" button in the bar that works in the middle of a game ----------
  // paused = the function that puts the game back exactly as it was (null when not paused)
  let paused = null;
  function resume() { const r = paused; if (!r) return; paused = null; hide(); r(); }
  // o = { label, playing() → true while a round is running, open(isPause) → shows the menu panel, returns an optional restore fn,
  //       onPause() → optional, called right when a running game gets paused (e.g. to suspend its music) }
  function addResume() {
    const card = over && !over.hidden && over.querySelector('.mg-card');
    if (!card || card.querySelector('.mg-resume')) return;
    const h = card.querySelector('h2');
    h.insertAdjacentHTML('afterend', '<p class="mg-paused">— 遊戲暫停中 —</p>');
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mg-btn mg-resume'; b.textContent = '▶ 繼續玩';
    b.onclick = () => { sfx('click'); resume(); };
    h.nextElementSibling.after(b);
    setTimeout(() => b.focus({ preventScroll: true }), 40);
  }
  function pauseMenu(o) {
    const btn = barButton(o.label || '☰ 選關', () => {
      if (paused) return resume();                 // second tap = keep playing
      const was = !!o.playing();
      if (was) paused = () => {};                  // freeze first, so the menu can see we're paused
      if (was && o.onPause) o.onPause();
      const restore = o.open(was);
      if (!was) return;
      if (typeof restore === 'function') paused = restore;
      addResume();
    });
    const [ic, ...rest] = (o.label || '☰ 選關').split(' ');
    btn.el.innerHTML = `${ic}<span class="mg-bl"> ${rest.join(' ')}</span>`;
    btn.el.setAttribute('aria-label', rest.join(' ') || ic);
    btn.el.classList.add('mg-menu');
    btn.show(true);
    return btn;
  }
  // while paused the game must not see keys or touches (key-ups still go through so held keys get released)
  addEventListener('keydown', e => {
    if (!paused) return;
    if (e.key === 'Escape') { e.preventDefault(); resume(); }
    e.stopImmediatePropagation();
  }, true);
  for (const t of ['pointerdown', 'pointermove']) addEventListener(t, e => { if (paused && !(e.target.closest && e.target.closest('.mg-over,.mg-bar'))) e.stopImmediatePropagation(); }, true);

  // ---------- start screen with a mode choice and (optionally) a level choice ----------
  // o = { id, title, html, how（圖解，見上面 howHelpers）, keys, modes: [{ id, label, sub }], picks: [{ key, title, options: [{ id, label, sub }] }],
  //       levels: { count, max, label? }, start(mode, level, picks), playing?, restore?, onPause? }
  let chooseMenu = null;
  function choose(o) {
    const isPause = !!paused;
    if (o.playing && !chooseMenu) chooseMenu = pauseMenu({ label: o.menuLabel || (o.levels ? '☰ 選關' : '☰ 換模式'), playing: o.playing, onPause: o.onPause, open: () => { choose(o); return o.restore; } });
    let mode = store.get(o.id + '.pickMode', o.modes ? o.modes[0].id : null);
    if (o.modes && !o.modes.some(m => m.id === mode)) mode = o.modes[0].id;
    let lvl = Math.min(store.get(o.id + '.pickLevel', 1), o.levels ? Math.max(1, o.levels.max) : 1);
    const lvLabel = (o.levels && o.levels.label) || (n => `第 ${n} 關`);
    // many levels: a compact grid of small buttons (number or a short name) and one line underneath that spells out the chosen level
    const plain = h => String(h).replace(/<[^>]*>/g, '').trim();
    const many = o.levels && o.levels.count > 12;
    const lvShort = n => o.levels.short ? o.levels.short(n) : o.levels.label && plain(lvLabel(n)).length <= 6 ? lvLabel(n) : String(n);
    // 🆕 levels / ways of playing the kid hasn't tried yet get a little red dot (levels.fresh(n), mode.fresh, option.fresh)
    const triedSet = new Set(store.get('tried.' + o.id, []));
    const isFresh = n => !!(o.levels && o.levels.fresh && o.levels.fresh(n) && !triedSet.has('L' + n));
    const nw = (f) => f ? ' mg-new' : '';
    const lvGrid = () => {
      const N = Array.from({ length: o.levels.count }, (_, i) => i + 1);
      if (!many) return `<div class="mg-levels">${N.map(n => `<button type="button" class="mg-lv${nw(isFresh(n))}" data-lv="${n}" ${n > o.levels.max ? 'disabled' : ''}>${n > o.levels.max ? '🔒' : lvLabel(n)}</button>`).join('')}</div>`;
      const w = Math.max(...N.map(n => [...plain(lvShort(n))].reduce((a, ch) => a + (ch.charCodeAt(0) > 255 ? 1 : 0.6), 0)));
      return `<div class="mg-levels mg-lvgrid" style="--lvw:${Math.max(3, w + 1.4).toFixed(1)}em">${N.map(n => `<button type="button" class="mg-lv${nw(isFresh(n))}" data-lv="${n}" ${n > o.levels.max ? 'disabled' : ''}>${n > o.levels.max ? '🔒' : lvShort(n)}</button>`).join('')}</div><p class="mg-lvsel" aria-live="polite"></p>`;
    };
    const picks = {};
    for (const pk of o.picks || []) { let v = store.get(o.id + '.pick.' + pk.key, pk.def || pk.options[0].id); if (!pk.options.some(q => q.id === v)) v = pk.options[0].id; picks[pk.key] = v; }
    // a mode can say it needs no level list (noLevels) or hide some picks (hide: ['pace', …]); then the mode question comes first
    const modeOf = id => (o.modes || []).find(m => m.id === id) || {};
    const modesFirst = o.modesFirst || (o.modes || []).some(m => m.noLevels || m.hide);
    const picksHtml = (o.picks || []).map(pk => `<div class="mg-pkwrap" data-pkwrap="${pk.key}"><p class="mg-pick-h">${pk.title}</p><div class="mg-pick">${pk.options.map(q => `<button type="button" class="mg-opt${nw(q.fresh && !triedSet.has('P' + pk.key + '=' + q.id))}" data-pk="${pk.key}" data-pv="${q.id}">${q.label}<small>${q.sub || ''}</small></button>`).join('')}</div></div>`).join('');
    // 有「不用選關」的玩法（自由蓋、自由模式…）時，選到它關卡列表會藏起來、看不到新關卡的小紅點：
    // 有關卡的那個玩法只要還有沒玩過的新關卡，也點上小紅點（例如上次玩「自由蓋」的人也看得到「照著蓋」有新圖案）
    const lvFresh = !!(o.levels && o.levels.fresh) && (o.modes || []).some(m => m.noLevels) &&
      Array.from({ length: Math.min(o.levels.count, o.levels.max) }, (_, i) => i + 1).some(isFresh);
    const modeNew = m => (m.fresh && !triedSet.has('M' + m.id)) || (lvFresh && !m.noLevels);
    const modesHtml = o.modes ? `${o.picks ? `<p class="mg-pick-h">${o.modesTitle || '要不要計時？'}</p>` : ''}<div class="mg-pick">${o.modes.map(m => `<button type="button" class="mg-opt${nw(modeNew(m))}" data-mode="${m.id}">${m.label}<small>${m.sub || ''}</small></button>`).join('')}</div>` : '';
    const html = (o.html || '') + (modesFirst ? modesHtml + picksHtml : picksHtml + modesHtml) +
      (o.levels ? `<div class="mg-lvwrap"><p class="mg-pick-h">${o.levelsTitle || '從哪一關開始？'}</p>` + lvGrid() + '</div>' : '');
    panel({ title: o.title, html, how: o.how, keys: o.keys, buttons: [{ label: isPause ? '重新開始' : '開始', alt: !!isPause, on: () => { store.set(o.id + '.pickMode', mode); store.set(o.id + '.pickLevel', lvl); for (const k in picks) store.set(o.id + '.pick.' + k, picks[k]); stampTry(o, mode, lvl, picks); o.start(mode, lvl, picks); } }, ...(o.extra || [])] });
    const sync = () => {
      const mo = modeOf(mode), lw = over.querySelector('.mg-lvwrap');
      if (lw) lw.hidden = !!mo.noLevels;
      over.querySelectorAll('.mg-pkwrap').forEach(w => { w.hidden = !!(mo.hide && mo.hide.includes(w.dataset.pkwrap)); });
      over.querySelectorAll('.mg-opt[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
      over.querySelectorAll('.mg-opt[data-pk]').forEach(b => b.setAttribute('aria-pressed', picks[b.dataset.pk] === b.dataset.pv));
      over.querySelectorAll('.mg-lv').forEach(b => b.setAttribute('aria-pressed', +b.dataset.lv === lvl));
      const sel = over.querySelector('.mg-lvsel'); if (sel) { const full = lvLabel(lvl), shown = plain(lvShort(lvl)); sel.innerHTML = (isFresh(lvl) ? '🆕 ' : '') + (!o.levels.label || plain(full) === String(lvl) ? `第 ${lvl} 關` : plain(full).startsWith(String(lvl)) ? `第 ${lvl} 關 ${String(full).replace(String(lvl), '').trim()}` : `${lvl}. ${full}`); void shown; }
    };
    over.querySelectorAll('.mg-opt[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; sfx('click'); unlock(); sync(); });
    over.querySelectorAll('.mg-opt[data-pk]').forEach(b => b.onclick = () => { picks[b.dataset.pk] = b.dataset.pv; sfx('click'); unlock(); sync(); });
    over.querySelectorAll('.mg-lv').forEach(b => b.onclick = () => { lvl = +b.dataset.lv; sfx('click'); unlock(); sync(); });
    sync();
    if (paused) addResume();
  }
  // ---------- 🎟️ 新玩法印章: every level / mode / way of playing tried for the first time stamps the card ----------
  // tried.<game> = ['L3', 'Mrelax', 'Pstyle=fall', …]; stamps = how many in all (the hub shows the stamp card)
  let stampEl = null, stampT = 0;
  function stampTry(o, mode, lvl, picks) {
    const keys = [], mo = (o.modes || []).find(m => m.id === mode) || {};
    if (o.levels && !mo.noLevels) keys.push('L' + lvl);
    if (o.modes) keys.push('M' + mode);
    for (const pk of o.picks || []) if (!(mo.hide && mo.hide.includes(pk.key))) keys.push('P' + pk.key + '=' + picks[pk.key]);
    stamp(o.id, keys);
  }
  // MG.stamp(gameId, key | [keys]) — games with their own menus can call it too; returns how many were new
  function stamp(id, keys) {
    keys = [].concat(keys).filter(Boolean).map(String);
    const have = new Set(store.get('tried.' + id, [])), fresh = keys.filter(k => !have.has(k));
    if (!fresh.length) return 0;
    fresh.forEach(k => have.add(k)); store.set('tried.' + id, [...have]);
    const n = store.get('stamps', 0) + fresh.length; store.set('stamps', n);
    const log = store.get('stampLog', []); log.unshift({ g: id, t: Date.now(), k: fresh.length }); store.set('stampLog', log.slice(0, 30));
    setTimeout(() => {
      if (!stampEl) { stampEl = document.createElement('div'); stampEl.className = 'mg-stamp'; stampEl.setAttribute('aria-live', 'polite'); document.body.append(stampEl); }
      const full = `<b>🎟️</b><span>New! +${fresh.length}</span><small>${n}</small>`;
      stampEl.innerHTML = full;
      // 印章蓋在上面那條的遊戲名字上（小小的、斜斜的），不會蓋住遊戲右上角的計分、或說明視窗的標題和圖；
      // 名字的位置太窄（手機直拿）就先拿掉總數、再拿掉「New!」，盡量不蓋到旁邊的計分
      const h1 = document.querySelector('.mg-bar h1'), top = h1 && barMid(stampEl, true);
      stampEl.classList.toggle('mg-stamp-bar', top != null);
      if (top != null) {
        const hr = h1.getBoundingClientRect(), room = hr.width + 12;
        for (const v of [`<b>🎟️</b><span>New! +${fresh.length}</span>`, `<b>🎟️</b><span>+${fresh.length}</span>`]) { if (stampEl.offsetWidth <= room) break; stampEl.innerHTML = v; }
        stampEl.style.top = barMid(stampEl, true) + 'px'; stampEl.style.left = Math.max(4, Math.round(hr.left) - 4) + 'px';
      } else stampEl.style.top = stampEl.style.left = '';
      stampEl.classList.remove('on'); void stampEl.offsetWidth; stampEl.classList.add('on');
      bell(1319, 0.25, 0.05); bell(1760, 0.35, 0.05, 0.09);
      clearTimeout(stampT); stampT = setTimeout(() => stampEl.classList.remove('on'), 2200);
    }, 450);
    return fresh.length;
  }
  // extra button in the top bar (e.g. "休息一下" to end an untimed round)
  function barButton(label, onClick) {
    const bar = document.querySelector('.mg-bar'), b = document.createElement('button');
    b.type = 'button'; b.className = 'mg-barbtn'; b.textContent = label; b.hidden = true;
    b.onclick = () => { sfx('click'); onClick(); };
    bar.insertBefore(b, bar.querySelector('.mute'));
    return { show(v) { b.hidden = !v; }, el: b };
  }

  // how far (× r) a hat drawn for 噗噗's taller head has to come down to sit on 牛牛
  return { swReady, get hatDrop() { return HERO === 'niu' ? 0.34 : 0; }, get hero() { return HERO; }, get heroName() { return heroName(); }, heroText, setHero, niuSVG, niuDraw, VERSION, BUILT, get big() { return big; }, setBig, get textScale() { return big ? 1.3 : 1; }, praise, WORDS, choose, stamp, note, get stamps() { return store.get('stamps', 0); }, pauseMenu, resume, barButton, init, stat, fit, panel, hide, panelOpen, best, record, sfx, toast, loop, rand, randi, pick, shuffle, store, puPu, fx, unlock, JELLY };
})();
