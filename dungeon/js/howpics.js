'use strict';
// 深淵地牢：圖解的每一格（給還不認字的孩子看），動畫引擎在 how.js。
// 場景是一小塊真正的地磚（Terr 的畫法），主角、怪物、道具、按鈕圖示都用遊戲自己的圖，看到的和玩的時候一樣。
// HowPics.P：每一格 (g, H) => {…}；HowPics.grid()：說明頁最上面的一格一格。

const HowPics = (() => {
  const CELLS = 3.5, S = 100 / CELLS, Z = S / 16;      // 一格地磚在 100×100 小畫布上的大小
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  // ── 示範用的小地圖：先畫好一張，之後每格開一個小窗 ──
  const MAP = ['##########', '#........#', '#........#', '#........#', '#....>...#', '#........#', '##########'];
  let floor = null;
  function floorImg() {
    if (floor) return floor;
    const F = { w: 10, h: 7, biome: 0, t: new Uint8Array(70), deco: new Uint8Array(70), seen: new Uint8Array(70).fill(1), torches: [[2, 0], [6, 0]] };
    MAP.forEach((r, y) => [...r].forEach((c, x) => { F.t[y * 10 + x] = c === '#' ? T.WALL : c === '>' ? T.STAIRS : T.FLOOR; }));
    // 借地形的畫法畫一張，再把遊戲正在用的那一份放回去
    const keep = [Terr.F, Terr.c, Terr.x, Terr.sig], bi = TEX.biome;
    Terr.F = Terr.c = Terr.x = Terr.sig = null;
    Terr.update(F, 0, 0, 9, 6); floor = Terr.c;
    [Terr.F, Terr.c, Terr.x, Terr.sig] = keep; if (bi >= 0) TEX.build(bi);
    return floor;
  }
  // 小窗的左上角是地圖的第 (wx, wy) 格
  function scene(g, wx, wy, light) {
    g.imageSmoothingEnabled = false; g.fillStyle = '#0b0a12'; g.fillRect(0, 0, 100, 100);
    g.drawImage(floorImg(), -wx * S, -wy * S, 160 * Z, 112 * Z);
    const [lx, ly] = light || [50, 45], gr = g.createRadialGradient(lx, ly, 10, lx, ly, 78);
    gr.addColorStop(0, 'rgba(255,190,110,.16)'); gr.addColorStop(0.5, 'rgba(20,12,30,.05)'); gr.addColorStop(1, 'rgba(8,5,16,.62)'); g.fillStyle = gr; g.fillRect(0, 0, 100, 100);
  }
  // 一個角色站在小窗的第 (x, y) 格（可以是小數）
  function put(g, s, x, y, o = {}) {
    const X = (x + 0.5) * S, Y = (y + 1) * S - 2 * Z;
    g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(X, Y, S * 0.32, 2.6, 0, 0, TAU); g.fill();
    g.save(); g.translate(X, Y + Z - (o.hop || 0) * 4); if (o.face < 0) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha = o.alpha;
    g.drawImage(o.flash ? s.w : s.c, -s.ax * Z, -s.ay * Z, s.c.width * Z, s.c.height * Z); g.restore();
  }
  const cls = () => G && !G.demo && CLASSES[G.cls] ? G.cls : 'warrior';
  const beat = (H, n) => H.still ? 0 : (H.t * n | 0) % 2;
  function hero(g, H, x, y, o = {}) {
    const gear = Object.assign({}, UI.heroGear(cls()), o.w ? { w: o.w } : null);
    const f = o.atk ? (o.atk < 0.4 ? FR.atk0 : FR.atk1) : o.walk ? (beat(H, 9) ? FR.walk1 : FR.walk0) : beat(H, 2) ? FR.idle1 : FR.idle0;
    put(g, Spr.hero(cls(), f, gear), x, y, { face: o.face || 1, hop: o.walk ? Math.abs(Math.sin(H.t * 14)) : 0 });
  }
  function rat(g, H, x, y, hp, o = {}) {
    if (hp <= 0) return;
    put(g, Spr.mon('rat', beat(H, 3) ? FR.idle1 : FR.idle0), x, y, { face: -1, flash: o.flash });
    const X = (x + 0.5) * S, Y = y * S + 2;
    g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(X - 11, Y - 1, 22, 5); g.fillStyle = hp > 0.5 ? '#6fe06a' : '#ffc040'; g.fillRect(X - 10, Y, 20 * hp, 3);
  }
  function item(g, it, x, y, size = 16, a = 1) { g.save(); g.globalAlpha = a; g.imageSmoothingEnabled = false; g.drawImage((it.c === 'potion' ? Art.sprite('potion', { L: '#e0344a', g: '#cfe2ee' }) : Art.itemSprite(it)).c, x - size / 2, y - size / 2, size, size); g.restore(); }
  function mark(g, x, y, on) {       // 點到的那一格亮起來
    if (!on) return; g.strokeStyle = '#ffd75a'; g.lineWidth = 2; g.strokeRect(x * S + 2, y * S + 2, S - 4, S - 4);
  }
  function slash(g, x, y, k) { if (k <= 0 || k >= 1) return; g.save(); g.globalAlpha = 1 - k; g.strokeStyle = '#fff'; g.lineWidth = 4 * (1 - k) + 1; g.lineCap = 'round'; g.beginPath(); g.arc((x - 0.1) * S, (y + 0.6) * S, S * 0.75, -0.9 + k, 0.5 + k); g.stroke(); g.restore(); }
  function puff(g, x, y, k) { if (k <= 0 || k >= 1) return; g.save(); g.globalAlpha = 1 - k; g.fillStyle = '#ffd0a0'; for (let i = 0; i < 7; i++) { const a = i * 0.9; g.fillRect((x + 0.5) * S + Math.cos(a) * 18 * k - 2, (y + 0.6) * S + Math.sin(a) * 14 * k - 2, 4, 4); } g.restore(); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function hpBar(g, k, x = 8, y = 6, w = 84) {
    rr(g, x, y, w, 9, 3); g.fillStyle = 'rgba(0,0,0,.75)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = k < 0.35 ? '#ff5a4a' : '#e0344a'; g.fillRect(x + 1.5, y + 1.5, (w - 3) * k, 6); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x + 1.5, y + 1.5, (w - 3) * k, 2);
  }

  // ── 下面那排按鈕：圖示直接拿動作列的 svg ──
  const ICON = {};
  function icon(a) {
    if (ICON[a]) return ICON[a];
    const im = ICON[a] = new Image(), b = document.querySelector('#bar [data-a="' + a + '"] svg');
    if (b) im.src = 'data:image/svg+xml,' + encodeURIComponent(b.outerHTML.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"').replace(/currentColor/g, a === 'ctx' ? '#fff3c8' : '#efe6d6'));
    return im;
  }
  function band(g) { g.fillStyle = 'rgba(10,8,16,.95)'; g.fillRect(0, 68, 100, 32); g.fillStyle = 'rgba(255,226,180,.25)'; g.fillRect(0, 68, 100, 1); }
  function btn(g, a, x, o = {}) {
    const w = o.w || 27, y = 71 + (o.press ? 1.5 : 0), ab = a === 'ab0' || a === 'ab1';
    rr(g, x - w / 2, y, w, 26, 6); g.fillStyle = o.hot ? '#6a5320' : ab ? '#4a3420' : '#2a2636'; g.fill(); g.strokeStyle = o.hot ? '#ffd75a' : ab ? '#c98a3a' : 'rgba(255,226,180,.35)'; g.lineWidth = o.hot ? 2 : 1.2; g.stroke();
    const im = icon(a); g.imageSmoothingEnabled = true; if (im.complete && im.naturalWidth) { g.save(); if (o.dim) g.globalAlpha = 0.25; g.drawImage(im, x - 10, y + 3, 20, 20); g.restore(); }
    if (o.n) { g.fillStyle = '#fff'; g.font = '700 15px ui-monospace,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.n, x, y + 14); }
  }
  const pressed = (H, at) => !H.still && H.p > at - 0.02 && H.p < at + 0.12;

  const P = {
    walk(g, H) {
      const k = H.still ? 0.45 : H.k(0.36, 0.8), go = !H.still && H.p > 0.36 && H.p < 0.8;
      scene(g, 1, 1.5, [30 + k * 40, 50]); mark(g, 2.05, 1.2, H.still || H.p > 0.24);
      hero(g, H, 0.2 + k * 1.85, 1.2, { walk: go });
      if (H.still) H.arrow(26, 34, 62, 34, { bend: 8 });
      H.tap(74, 54, { at: 0.24, size: 0.9 });
    },
    fight(g, H) {
      const a1 = 0.26, a2 = 0.6, hit = a => H.p > a + 0.06, k1 = (H.p - a1) / 0.14, k2 = (H.p - a2) / 0.14, atk = !H.still && (k1 > 0 && k1 < 1 ? k1 : k2 > 0 && k2 < 1 ? k2 : 0);
      scene(g, 1, 1.5);
      const hp = H.still ? 0.5 : hit(a2) ? 0 : hit(a1) ? 0.5 : 1;
      rat(g, H, 1.7, 1.2, hp, { flash: !H.still && hit(a1) && H.p < a1 + 0.12 });
      hero(g, H, 0.7 + (atk ? Math.sin(atk * Math.PI) * 0.25 : 0), 1.2, { atk: H.still ? 0.8 : atk });
      if (H.still) slash(g, 1.7, 1.2, 0.4); else { slash(g, 1.7, 1.2, k1); slash(g, 1.7, 1.2, k2); puff(g, 1.7, 1.2, (H.p - a2 - 0.06) / 0.25); }
      if (H.still) H.tap(66, 54, { size: 0.9 });
      else { const near = cl(Math.min(H.p / 0.12, (0.86 - H.p) / 0.1)), dn = Math.max(0, 1 - Math.min(Math.abs(H.p - a1), Math.abs(H.p - a2)) / 0.09); for (const a of [a1, a2]) { const q = (H.p - a) / 0.35; if (q > 0 && q < 1) { g.save(); g.globalAlpha = 1 - q; g.strokeStyle = '#ff8a1c'; g.lineWidth = 3; g.beginPath(); g.arc(66, 54, 4 + q * 14, 0, 7); g.stroke(); g.restore(); } } if (near > 0) H.hand(66 + (1 - dn) * 7, 54 + (1 - dn) * 9, { press: dn > 0.5 ? 1 : 0, size: 0.9, alpha: near }); }
    },
    pick(g, H) {
      const k = H.still ? 0.35 : H.k(0.32, 0.62), go = !H.still && H.p > 0.32 && H.p < 0.62, got = !H.still && H.p > 0.62, f = cl((H.p - 0.62) / 0.22);
      scene(g, 1, 1.5); btnBag(g, got && f >= 1 ? 1 + 0.25 * (1 - cl((H.p - 0.84) / 0.1)) : 1);
      hero(g, H, 0.2 + k * 1.9, 1.2, { walk: go });
      const it = { k: 'axe', c: 'weapon', n: 1 };
      if (!got) item(g, it, 2.6 * S, 2.0 * S, 24); else if (f < 1) item(g, it, 2.6 * S + (86 - 2.6 * S) * f, 2.0 * S + (14 - 2.0 * S) * f - Math.sin(f * Math.PI) * 10, 24 - 8 * f);
      if (H.still) H.arrow(28, 34, 62, 40, { bend: 6 });
      H.tap(76, 60, { at: 0.2, size: 0.9 });
    },
    bag(g, H) {
      scene(g, 1, 1.5); hero(g, H, 1.25, 0.95); band(g);
      const op = H.still ? 1 : H.k(0.42, 0.55);
      btn(g, 'inv', 20, { press: pressed(H, 0.32) }); btn(g, 'ab0', 50); btn(g, 'ab1', 80);
      if (op > 0) { g.save(); g.translate(50, 70); g.scale(op, op); g.translate(-50, -70); bagBox(g, 8, 6, 84, 58, 0); g.restore(); }
      H.tap(22, 80, { at: 0.32, size: 0.8 });
    },
    equip(g, H) {
      const sel = H.still || H.p > 0.2, done = H.still ? false : H.p > 0.62, k = (H.p - 0.62) / 0.25;
      g.fillStyle = '#17132a'; g.fillRect(0, 0, 100, 100);
      bagBox(g, 40, 5, 56, 56, sel ? 1 : 0);
      g.fillStyle = 'rgba(255,190,110,.12)'; g.beginPath(); g.ellipse(20, 52, 18, 7, 0, 0, 7); g.fill(); g.imageSmoothingEnabled = false;
      g.save(); g.translate(20 - 0.5 * S, 22); hero(g, H, 0, 0, { w: done ? 'axe' : 'dagger' }); g.restore();
      if (sel) { rr(g, 16, 68 + (pressed(H, 0.58) ? 2 : 0), 68, 24, 7); g.fillStyle = '#f2a541'; g.fill(); item(g, { k: 'axe', c: 'weapon', n: 1 }, 37, 80, 20); H.arrow(50, 80, 66, 80, { color: '#2a1600', width: 3.5, head: 7 }); }
      if (k > 0 && k < 1) for (let i = 0; i < 6; i++) H.spark(20 + Math.cos(i * 1.05) * (8 + k * 16), 36 + Math.sin(i * 1.05) * (8 + k * 16), 5, 1 - k);
      if (H.still) H.tap(62, 82, { size: 0.8 });
      else { // 先點東西，再點橘色按鈕
        const m = H.k(0.32, 0.5), x = 70 + (62 - 70) * m, y = 21 + (81 - 21) * m, dn = H.p < 0.4 ? 1 - Math.min(1, Math.abs(H.p - 0.2) / 0.08) : 1 - Math.min(1, Math.abs(H.p - 0.6) / 0.08);
        for (const [a, rx, ry] of [[0.2, 70, 21], [0.6, 62, 81]]) { const q = (H.p - a) / 0.3; if (q > 0 && q < 1) { g.save(); g.globalAlpha = 1 - q; g.strokeStyle = '#ff8a1c'; g.lineWidth = 3; g.beginPath(); g.arc(rx, ry, 4 + q * 14, 0, 7); g.stroke(); g.restore(); } }
        H.hand(x + (1 - dn) * 5, y + (1 - dn) * 6, { press: dn > 0.4 ? 1 : 0, size: 0.8, alpha: cl(Math.min(H.p / 0.08, (0.95 - H.p) / 0.1)) });
      }
    },
    skill(g, H) {
      const at = 0.36, k = H.still ? 0.4 : (H.p - at) / 0.22, dead = !H.still && H.p > at + 0.1;
      scene(g, 1, 1.5); rat(g, H, 2.25, 0.9, H.still ? 0.5 : dead ? 0 : 1); rat(g, H, 0.25, 0.9, H.still ? 0.5 : dead ? 0 : 1);
      hero(g, H, 1.25, 0.95, { atk: k > 0 && k < 1 ? k : 0, face: k > 0.5 && k < 1 ? -1 : 1 });
      if (k > 0 && k < 1) { g.save(); g.translate(50, 48); g.scale(1, 0.55); g.strokeStyle = 'rgba(255,240,200,.95)'; g.lineWidth = 5; g.lineCap = 'round'; for (const o of [0, Math.PI]) { g.beginPath(); g.arc(0, 0, 30, k * 9 + o, k * 9 + o + 2.2); g.stroke(); } g.restore(); }
      if (dead) { puff(g, 2.25, 0.9, (H.p - at - 0.1) / 0.3); puff(g, 0.25, 0.9, (H.p - at - 0.1) / 0.3); }
      band(g); btn(g, 'inv', 20); btn(g, 'ab0', 50, { press: pressed(H, at - 0.04), dim: dead, n: dead ? '9' : '' }); btn(g, 'ab1', 80);
      H.tap(52, 80, { at: at - 0.04, size: 0.8 });
    },
    rest(g, H) {
      const at = 0.28, k = H.still ? 0.8 : 0.25 + 0.75 * H.k(at + 0.08, 0.88), on = H.still || (H.p > at + 0.04 && H.p < 0.9);
      scene(g, 1, 1.5); hero(g, H, 1.25, 0.95); hpBar(g, k);
      if (on) { g.fillStyle = '#cfe6ff'; g.font = '900 13px system-ui,sans-serif'; g.textAlign = 'center'; for (let i = 0; i < 3; i++) { const q = H.still ? i / 3 : (H.t * 0.8 + i / 3) % 1; g.globalAlpha = 1 - q; g.fillText('z', 64 + q * 14, 38 - q * 18); } g.globalAlpha = 1; H.emoji('❤️', 30, 34 - (H.still ? 0 : (H.t * 2 % 1) * 6), 13); }
      band(g); btn(g, 'explore', 20); btn(g, 'rest', 50, { press: pressed(H, at) }); btn(g, 'wait', 80);
      H.tap(52, 80, { at, size: 0.8 });
    },
    explore(g, H) {
      const at = 0.2, k = H.still ? 0.6 : cl((H.p - at - 0.06) / 0.62), go = H.still || k > 0 && k < 1, pts = [[1, 3], [1, 2], [2.5, 1.2], [4.2, 1.6], [5, 3]];
      const q = H.along(pts, k), wx = q.x - 1.25, wy = q.y - 0.95;
      scene(g, wx, wy); hero(g, H, 1.25, 0.95, { walk: go && !H.still });
      const it = (x, y, o) => { if (Math.hypot(q.x - x, q.y - y) > 0.5 && q.x < x) item(g, o, (x - wx + 0.5) * S, (y - wy + 0.75) * S, 18); };
      it(2.5, 1.2, { k: 'gold', c: 'gold', n: 9 }); it(4.2, 1.6, { k: 'p_heal', c: 'potion', n: 1 });
      if (H.still) H.arrow(58, 44, 88, 34, { bend: 6 });
      band(g); btn(g, 'explore', 20, { press: pressed(H, at) }); btn(g, 'rest', 50); btn(g, 'wait', 80);
      H.tap(22, 80, { at, size: 0.8 });
    },
    stairs(g, H) {
      const at = 0.5, on = H.still || H.p > 0.3, dn = H.still ? 0 : H.k(at + 0.06, at + 0.2), k = H.still ? 1 : H.k(0.06, 0.3);
      scene(g, 3.75, 2.95); if (dn < 1) hero(g, H, 0.05 + k * 1.2, 1.05, { walk: !H.still && k > 0 && k < 1 });
      if (dn > 0) { g.fillStyle = `rgba(4,3,8,${dn})`; g.fillRect(0, 0, 100, 68); g.save(); g.globalAlpha = dn; g.fillStyle = '#f2a541'; g.font = '700 26px ui-monospace,Menlo,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('B2', 50, 30); H.arrow(50, 44, 50, 60, { color: '#ffd75a' }); g.restore(); }
      band(g); btn(g, 'rest', 20); btn(g, 'wait', 50); btn(g, 'ctx', 80, { hot: on, dim: !on, press: pressed(H, at) });
      H.tap(82, 80, { at, size: 0.8 });
    },
  };
  // 右上角的背包（撿到的東西飛進去）
  function btnBag(g, z) { g.save(); g.translate(86, 14); g.scale(z, z); rr(g, -11, -11, 22, 22, 6); g.fillStyle = '#2a2636'; g.fill(); g.strokeStyle = '#ffd75a'; g.lineWidth = 1.5; g.stroke(); const im = icon('inv'); g.imageSmoothingEnabled = true; if (im.complete && im.naturalWidth) g.drawImage(im, -8, -8.5, 16, 16); g.restore(); g.imageSmoothingEnabled = false; }
  // 打開的背包：三樣東西，on = 選到第一樣
  function bagBox(g, x, y, w, h, on) {
    rr(g, x, y, w, h, 7); g.fillStyle = '#1c1830'; g.fill(); g.strokeStyle = 'rgba(255,226,180,.5)'; g.lineWidth = 1.5; g.stroke();
    [{ k: 'axe', c: 'weapon' }, { k: 'p_heal', c: 'potion' }, { k: 'ration', c: 'food' }].forEach((o, i) => {
      const yy = y + 4 + i * (h - 6) / 3, hh = (h - 6) / 3 - 2;
      rr(g, x + 4, yy, w - 8, hh, 4); g.fillStyle = !i && on ? 'rgba(242,165,65,.35)' : 'rgba(255,255,255,.07)'; g.fill(); if (!i && on) { g.strokeStyle = '#f2a541'; g.lineWidth = 1.5; g.stroke(); }
      item(g, Object.assign({ n: 1 }, o), x + 14, yy + hh / 2, 15); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + 25, yy + hh / 2 - 2, (w - 34) * [0.9, 0.6, 0.75][i], 4);
    });
  }

  const GRID = [
    [['walk'], '點地上：走過去'], [['fight'], '點怪物：打牠'], [['pick'], '走過去就撿起來'], [['explore'], '自己找路'],
    [['bag', 'equip'], '打開背包，點東西，再點橘色按鈕'], [['skill'], '技能'], [['rest'], '休息，補血'], [['stairs'], '下樓梯'],
  ];
  function grid() {
    const box = document.createElement('div'); box.className = 'howGrid';
    for (const [ks, name] of GRID) {
      const f = document.createElement('figure'), c = document.createElement('figcaption'); c.textContent = name; if (ks.length > 1) f.className = 'two';
      f.append(HowStrip.make(ks.map(k => P[k]), '圖解：' + name), c); box.append(f);
    }
    return box;
  }
  return { P, grid, icon };
})();
