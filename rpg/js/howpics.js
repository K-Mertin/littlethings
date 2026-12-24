'use strict';
// 曉鐘傳說：圖解的每一格（給還不認字的孩子看），動畫引擎在 how.js。
// 上面是遊戲裡真正的楓葉村（LocalBake 烘出來的同一張地圖）和戰鬥背景，人物、怪物用遊戲自己的圖；下面是要按的鍵：
// 觸控畫方向盤和 A／B，鍵盤畫鍵帽（照現在的裝置）。HowPics.P：每一格 (g, H)；HowPics.grid()：「怎麼玩」頁面的一格一格。

const HowPics = (() => {
  const TOP = 66, S = 29, K = S / 16;          // 場景的高、一格地圖在 100×100 小畫布上的大小
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  // 楓葉村的地圖：另外開一個 Field 的分身來烘，不動到正在玩的那一張
  let town = null;
  function maple() {
    if (town) return town;
    const f = Object.create(Field), rows = MAP_ROWS.maple;
    f.id = 'maple'; f.def = MAPS.maple; f.h = rows.length; f.w = Math.max(...rows.map(r => r.length)); f.grid = rows.map(r => r.padEnd(f.w, '#').split('')); f.npcs = [];
    const r = LocalBake.bake(f);
    return (town = { img: r.frames[0], props: r.props, builds: r.builds });
  }
  // 小窗左上角是地圖的 (wx, wy)；ents：{ y, draw } 和樹、桌子一起照前後排；roof：要不要畫屋頂
  function scene(g, wx, wy, ents, roof) {
    const m = maple(); g.save(); g.beginPath(); g.rect(0, 0, 100, TOP); g.clip(); g.imageSmoothingEnabled = false;
    g.fillStyle = '#06040c'; g.fillRect(0, 0, 100, TOP);
    const X = -wx * S, Y = -wy * S; g.drawImage(m.img, X, Y, m.img.width * K, m.img.height * K);
    const all = ents.slice(), near = (x, y) => x > wx - 3 && x < wx + 7 && y > wy - 2 && y < wy + 6;
    for (const p of m.props) if (near(p.x, p.y)) all.push({ y: p.y + 0.02, draw: () => g.drawImage(p.img, X + p.ox * K, Y + p.oy * K, p.img.width * K, p.img.height * K) });
    if (roof) for (const b of m.builds) all.push({ y: b.key, draw: () => g.drawImage(b.img, X + b.ox * K, Y + b.oy * K, b.img.width * K, b.img.height * K) });
    all.sort((a, b) => a.y - b.y).forEach(e => e.draw()); g.restore();
  }
  const man = (g, id, dir, x, y, wx, wy, step) => ({ y, draw: () => {
    const X = (x - wx) * S, Y = (y - wy) * S;
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(X + S / 2, Y + S * 0.94, S * 0.32, S * 0.1, 0, 0, TAU); g.fill();
    if (LOOKS[id]) drawWalker(g, id, dir, step || 0, X, Y - S * 0.06, S); else g.drawImage(sheet(id), 0, { down: 0, up: 1, left: 2, right: 3 }[dir] * 16, 16, 16, X, Y - S * 0.12, S, S);
  } });
  const step = (H, on) => on ? (H.t * 9 | 0) % 4 : 0;

  // ── 按鍵 ──
  function round(g, x, y, r, c0, c1, ch, on) {
    const d = on ? 1.5 : 0;
    g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(x, y + 2.5, r, 0, 7); g.fill();
    const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.4 + d, 1, x, y + d, r); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.beginPath(); g.arc(x, y + d, r, 0, 7); g.fill();
    g.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.6)'; g.lineWidth = on ? 2 : 1.2; g.stroke();
    g.fillStyle = '#fff'; g.font = `900 ${r * 1.15}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, x, y + d + 0.5);
  }
  function capKey(g, x, y, w, ch, on) {
    const d = on ? 1.5 : 0; rr(g, x - w / 2, y - 6 + 2, w, 13, 3); g.fillStyle = '#8a8fb0'; g.fill();
    rr(g, x - w / 2, y - 6 + d, w, 12, 3); g.fillStyle = on ? '#ffe08a' : '#eef0fa'; g.fill();
    g.fillStyle = '#1a2050'; g.font = `800 8px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, x, y + d + 0.5);
  }
  const tri = (g, x, y, d, r) => { const a = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 }[d]; g.beginPath(); for (const o of [0, 2.4, -2.4]) g.lineTo(x + Math.cos(a + o) * r, y + Math.sin(a + o) * r); g.closePath(); g.fill(); };
  const PADX = 23, KY = 83, AX = 85, AY = 79, BX = 62, BY = 87;
  const keyAt = k => {
    if (Input.touchMode) return k === 'A' ? [AX, AY] : k === 'B' ? [BX, BY] : [PADX + (DIRS[k][0] * 10.5), KY + (DIRS[k][1] * 10.5)];
    return k === 'A' ? [84, 83] : k === 'B' ? [62, 83] : k === 'up' ? [PADX, 76] : [PADX + DIRS[k][0] * 13, 90];
  };
  // press：現在按著的鍵（'up'…、'A'、'B'），沒有就空的
  function keys(g, press) {
    const lg = g.createLinearGradient(0, TOP, 0, 100); lg.addColorStop(0, '#141c4a'); lg.addColorStop(1, '#070a1c'); g.fillStyle = lg; g.fillRect(0, TOP, 100, 34); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(0, TOP, 100, 1);
    if (!Input.touchMode) {
      for (const d in DIRS) { const [x, y] = keyAt(d); capKey(g, x, y, 12, '', press === d); g.fillStyle = '#1a2050'; tri(g, x, y + (press === d ? 1.5 : 0), d, 3.2); }
      capKey(g, 84, 83, 14, 'Z', press === 'A'); capKey(g, 62, 83, 14, 'X', press === 'B'); return;
    }
    g.fillStyle = 'rgba(255,255,255,.08)'; g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.beginPath(); g.arc(PADX, KY, 16, 0, 7); g.fill(); g.stroke();
    for (const d in DIRS) { const [x, y] = keyAt(d); rr(g, x - 5, y - 5, 10, 10, 2.5); g.fillStyle = press === d ? '#ffcf5a' : 'rgba(255,255,255,.25)'; g.fill(); g.fillStyle = press === d ? '#3a1a00' : '#fff'; tri(g, x, y, d, 3); }
    round(g, AX, AY, 10, '#ffd77a', '#e0902a', 'A', press === 'A'); round(g, BX, BY, 10, '#8ab0ff', '#3a5ad8', 'B', press === 'B');
  }
  // 手按某顆鍵：ats 每個時間點按一下（hold：按住多久）
  function hand(g, H, k, ats, hold = 0.1) {
    const [x, y] = keyAt(k), on = H.still || ats.some(a => H.p >= a && H.p < a + hold);
    const near = H.still ? 1 : cl(Math.min((H.p - ats[0] + 0.16) / 0.14, (ats[ats.length - 1] + hold + 0.16 - H.p) / 0.14));
    if (!H.still) for (const a of ats) { const q = (H.p - a) / 0.35; if (q > 0 && q < 1) { g.save(); g.globalAlpha = 1 - q; g.strokeStyle = '#ffd23f'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 8 + q * 9, 0, 7); g.stroke(); g.restore(); } }
    if (near > 0) H.hand(x + 1 + (on ? 0 : 3) + (1 - near) * 6, y + 1 + (on ? 0 : 4) + (1 - near) * 8, { press: on ? 1 : 0, size: 0.62, alpha: near });
  }
  const at = (H, a, hold = 0.1) => !H.still && H.p >= a && H.p < a + hold;

  // ── 視窗 ──
  function win(g, x, y, w, h) {
    rr(g, x, y, w, h, 4); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#24306e'); gr.addColorStop(1, '#0b1030'); g.fillStyle = gr; g.fill(); g.strokeStyle = '#0a0a1a'; g.lineWidth = 2.4; g.stroke(); g.strokeStyle = '#e8d6a0'; g.lineWidth = 1.4; g.stroke();
  }
  const line = (g, x, y, w, k = 1, col = 'rgba(255,255,255,.8)') => { g.fillStyle = col; g.fillRect(x, y, w * cl(k), 3); };
  const cur = (g, H, x, y) => { g.fillStyle = '#ffd76a'; g.strokeStyle = '#1a1020'; g.lineWidth = 1; const b = H.still ? 0 : Math.sin(H.t * 10) * 0.8; g.beginPath(); g.moveTo(x + b, y - 4); g.lineTo(x + 6 + b, y); g.lineTo(x + b, y + 4); g.closePath(); g.fill(); g.stroke(); };
  function talkBox(g, H, id, k) {
    if (k <= 0) return; win(g, 4, 38, 92, 25); g.imageSmoothingEnabled = false; const im = portrait(id); if (im) g.drawImage(im, 7, 41, 19, 19);
    line(g, 31, 44, 56, k * 2.4); line(g, 31, 50.5, 48, k * 2.4 - 0.9); line(g, 31, 57, 30, k * 2.4 - 1.7);
  }
  const heart = (g, H, x, y, s = 13) => H.emoji('❤️', x, y, s);

  const P = {
    walk(g, H) {
      const a = 0.16, b = 0.84, k = H.still ? 0.4 : cl((H.p - a) / (b - a)), go = !H.still && k > 0 && k < 1, x = 2.4 + k * 4.2, wx = x - 1.22, wy = 8.1;
      scene(g, wx, wy, [man(g, 'hero', 'right', x, 9, wx, wy, step(H, go))], 1);
      if (H.still) H.arrow(62, 36, 86, 36, { color: '#ffcf5a' });
      keys(g, H.still || go ? 'right' : ''); hand(g, H, 'right', [a], b - a);
    },
    talk(g, H) {
      const a = 0.26; scene(g, 3.8, 8.1, [man(g, 'hero', 'right', 4.55, 9, 3.8, 8.1), man(g, 'girl', H.still || H.p > a ? 'left' : 'down', 5.6, 9, 3.8, 8.1)], 1);
      talkBox(g, H, 'girl', H.still ? 1 : (H.p - a - 0.04) / 0.5);
      keys(g, H.still || at(H, a) ? 'A' : ''); hand(g, H, 'A', [a]);
    },
    menu(g, H) {
      const a = 0.26, k = H.still ? 1 : H.k(a + 0.03, a + 0.13);
      scene(g, 3.8, 8.1, [man(g, 'hero', 'down', 6, 9, 3.8, 8.1)], 1);
      if (k > 0) { g.save(); g.translate(5, 4); g.scale(k, k); win(g, 0, 0, 56, 58); ['🎒', '✨', '🗡️', '📖'].forEach((e, i) => { H.emoji(e, 19, 9.5 + i * 13.4, 10); line(g, 28, 8 + i * 13.4, [20, 16, 22, 14][i]); }); cur(g, H, 5, 9.5); g.restore(); }
      keys(g, H.still || at(H, a) ? 'B' : ''); hand(g, H, 'B', [a]);
    },
    fight(g, H) {
      // 按 A 選「攻擊」→ 再按 A 選怪物 → 衝過去砍
      const a = 0.18, b = 0.44, run = H.still ? 0.9 : H.k(b + 0.08, b + 0.2), back = H.still ? 0 : H.k(b + 0.34, b + 0.46), hit = !H.still && H.p > b + 0.24, dead = !H.still && H.p > b + 0.3;
      g.save(); g.beginPath(); g.rect(0, 0, 100, TOP); g.clip(); BBG.draw(g, 'field', { x: 0, y: 0, w: 100, h: TOP }, 0); g.imageSmoothingEnabled = false;
      const art = MonArt.get(MONS.mush), gone = dead ? cl((H.p - b - 0.3) / 0.12) : 0, w = 34;
      g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(25, 60, 14, 3, 0, 0, 7); g.fill();
      if (gone < 1) { g.globalAlpha = 1 - gone; g.drawImage(hit && H.p < b + 0.29 ? art.white : art.img, 25 - w / 2, 62 - w + Math.sin(H.t * 5), w, w); g.globalAlpha = 1; }
      const X = 78 - (run - back) * 30, sp = battleSprites('hero'), pose = H.still ? 'atk1' : run > 0.9 && back < 0.1 ? (hit ? 'atk2' : 'atk0') : run > 0 && run < 1 ? 'ready' : back >= 1 ? 'win0' : (H.t * 2 | 0) % 2 ? 'idle1' : 'idle0', im = sp[pose];
      g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(X, 60, 10, 2.6, 0, 0, 7); g.fill(); g.drawImage(im, X - im.width * 0.75, 62 - im.height * 1.5, im.width * 1.5, im.height * 1.5);
      if (H.still || hit && H.p < b + 0.36) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(36, 32); g.quadraticCurveTo(18, 40, 16, 58); g.stroke(); }
      if (dead) for (let i = 0; i < 6; i++) H.spark(25 + Math.cos(i) * gone * 20, 46 + Math.sin(i * 1.7) * gone * 16, 4, 1 - gone);
      g.restore();
      if (!H.still && H.p < b + 0.06) {
        if (H.p < a + 0.05) { win(g, 42, 4, 54, 28); H.emoji('⚔️', 61, 12, 10); line(g, 70, 10.5, 18); line(g, 58, 21.5, 30, 1, 'rgba(255,255,255,.4)'); cur(g, H, 47, 12); }
        else { g.fillStyle = '#ffd76a'; g.strokeStyle = '#1a1020'; g.lineWidth = 1; const q = Math.sin(H.t * 10); g.beginPath(); g.moveTo(19, 15 + q); g.lineTo(31, 15 + q); g.lineTo(25, 24 + q); g.closePath(); g.fill(); g.stroke(); }
      }
      keys(g, H.still || at(H, a) || at(H, b) ? 'A' : ''); hand(g, H, 'A', [a, b]);
    },
    inn(g, H) {
      const a = 0.24, night = H.still ? 0 : Math.min(H.k(a + 0.1, a + 0.22), 1 - H.k(0.66, 0.78)), full = H.still || H.p > 0.7;
      scene(g, 11.9, 11.75, [man(g, 'hero', 'right', 12.7, 13, 11.9, 11.75), man(g, 'man2', 'left', 14.4, 13, 11.9, 11.75)]);
      if (night > 0) { g.fillStyle = `rgba(6,8,30,${night * 0.86})`; g.fillRect(0, 0, 100, TOP); g.save(); g.globalAlpha = night; H.emoji('🌙', 74, 16, 15); g.fillStyle = '#cfe0ff'; g.font = `900 14px ${FONT}`; g.textAlign = 'center'; for (let i = 0; i < 3; i++) g.fillText('z', 42 + i * 9, 34 - i * 7 + Math.sin(H.t * 4 + i) * 2); g.restore(); }
      win(g, 4, 4, 38, 11); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(8, 8, 30, 3.5); const v = full ? 1 : 0.2; g.fillStyle = v < 0.3 ? '#ff6a5a' : '#6fe07a'; g.fillRect(8, 8, 30 * v, 3.5);
      if (full) { heart(g, H, 34, 30 - (H.still ? 0 : (H.p - 0.7) * 20)); }
      keys(g, H.still || at(H, a) ? 'A' : ''); hand(g, H, 'A', [a]);
    },
    save(g, H) {
      const a = 0.24, k = H.still ? 1 : H.k(a + 0.05, a + 0.17);
      scene(g, 20.1, 12.1, [man(g, 'hero', 'right', 20.2, 13.1, 20.1, 12.1), man(g, 'priest', 'left', 21.3, 13.1, 20.1, 12.1)]);
      if (k > 0) { g.save(); g.translate(79, 27); g.scale(k, k); win(g, -19, -20, 38, 40); H.emoji('📖', 0, -3, 22); const w = H.still ? 1 : cl((H.p - 0.45) / 0.2); if (w > 0) { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-13, 12, 26, 3); g.fillStyle = '#6fe07a'; g.fillRect(-13, 12, 26 * w, 3); } g.restore(); H.ok(89, 13, (H.p - 0.66) * 6, 9); }
      keys(g, H.still || at(H, a) ? 'A' : ''); hand(g, H, 'A', [a]);
    },
  };
  const GRID = [['walk', '走路'], ['talk', '說話、下一頁'], ['menu', '打開選單，再按一次關掉'], ['fight', '戰鬥：選攻擊，再選怪物'], ['inn', '旅店：睡一覺，補滿體力'], ['save', '教會：記錄冒險']];
  function grid() {
    const box = document.createElement('div'); box.className = 'howGrid';
    for (const [k, name] of GRID) { const f = document.createElement('figure'), c = document.createElement('figcaption'); c.textContent = name; f.append(HowStrip.make([P[k]], '圖解：' + name), c); box.append(f); }
    return box;
  }
  // 打開「怎麼玩」；回傳的 Promise 在關掉時完成（遊戲中打開時，先用一層空的視窗擋住操作）
  function open() {
    const ov = document.getElementById('howto'), slot = document.getElementById('howGrid');
    if (!slot.firstChild) slot.append(grid());
    const field = Game.scene !== 'title';
    if (!field) { Game.showOv('howto'); HowStrip.wake(); return Promise.resolve(); }
    return new Promise(res => {
      const lay = { modal: true, draw() { }, update() { if (Input.pressed.cancel || Input.pressed.ok) close(); } };
      const close = () => { ov.hidden = true; document.getElementById('howBack').onclick = null; Snd.play('cancel'); UI.remove(lay); Input.consume(); res(); };
      UI.push(lay); ov.hidden = false; ov.scrollTop = 0; document.getElementById('howBack').onclick = close; HowStrip.wake();
    });
  }
  return { P, grid, open };
})();
