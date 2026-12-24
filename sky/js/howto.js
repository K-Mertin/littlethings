'use strict';
// 空戰的圖解：給還不認字的孩子看怎麼玩（引擎在 how.js），還有第一次起飛時的手勢示範。
// 每一格是 100×100 的小畫布，飛機、敵機、子彈、道具都用遊戲自己的圖（Art.draw）。
(function () {
  const rand = i => hash(i, 7, 3);
  // 背景：第 1 關的田野，往下捲；v = 捲多快
  function field(g, H, v = 26) {
    const y0 = H.still ? 0 : (H.t * v) % 100;
    g.fillStyle = '#5f9a4a'; g.fillRect(0, 0, 100, 100);
    for (let k = -1; k < 1; k++) {
      g.save(); g.translate(0, y0 + k * 100);
      g.fillStyle = '#86b858'; g.fillRect(6, 8, 30, 26); g.fillStyle = '#c9a85a'; g.fillRect(64, 44, 30, 28);
      g.strokeStyle = 'rgba(60,90,30,.35)'; g.lineWidth = 1; g.beginPath();
      for (let i = 1; i < 6; i++) { g.moveTo(6 + i * 5, 8); g.lineTo(6 + i * 5, 34); g.moveTo(64, 44 + i * 4.6); g.lineTo(94, 44 + i * 4.6); } g.stroke();
      for (let i = 0; i < 9; i++) { const x = rand(i) * 96 + 2, y = rand(i + 20) * 96 + 2; circ(g, x, y, 3.2, '#3d7434'); circ(g, x - .8, y - .9, 1.7, '#5b9a49'); }
      g.restore();
    }
  }
  function ship(g, H, x, y, o = {}) {
    const fl = 5 + (H.still ? 3 : 3 * Math.abs(Math.sin(H.t * 40)));
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(110,220,255,.8)';
    for (const s of [-3.2, 3.2]) { g.beginPath(); g.moveTo(x + s - 1.8, y + 15); g.lineTo(x + s + 1.8, y + 15); g.lineTo(x + s, y + 15 + fl); g.fill(); }
    g.restore();
    Art.draw(g, 'player', x, y, 0, 1, .86, .86, o.v || '');
  }
  // 主砲：從飛機一直往上連射；top = 打到哪裡就停
  function shots(g, H, x, y, top = -6, lanes = [0]) {
    const gap = 17, off = H.still ? 4 : (H.t * 150) % gap;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const l of lanes) for (let yy = y - 18 - off; yy > top; yy -= gap) Art.draw(g, 'pb', x + l + (l ? Math.sign(l) * (y - yy) * .06 : 0), yy, 0, 1, .95, .95);
    g.restore();
  }
  function blast(g, x, y, k, r = 17) {       // 爆炸：k 0→1
    if (k <= 0 || k >= 1) return;
    const R = r * (.45 + .75 * k), a = 1 - k * k;
    g.save(); g.globalAlpha = a; circ(g, x, y, R, '#ff7a1e'); circ(g, x, y, R * .72, '#ffc53a'); circ(g, x, y, R * .42, '#fff6cf');
    g.fillStyle = '#ffb347'; for (let i = 0; i < 8; i++) { const an = i * TAU / 8 + .3, d = R * (1 + k * .5); g.beginPath(); g.arc(x + Math.cos(an) * d, y + Math.sin(an) * d, 2.4 * (1 - k * .6), 0, TAU); g.fill(); }
    g.restore();
  }
  const item = (g, H, k, x, y) => { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .35; circ(g, x, y, 15, ITEM_COL[k][0]); g.restore(); Art.draw(g, 'it_' + k, x, y, 0, 1, 1.25, 1.25); };
  const bullet = (g, x, y) => Art.draw(g, 'eb', x, y, 0, 1, 1.35, 1.35);
  const heart = (g, H, x, y, k) => { if (k > 0) H.emoji(k < .3 ? '❤️' : '💔', x, y - 6 * Math.min(1, k), 17); };
  function bombBtn(g, x, y, r, press) {      // 和遊戲右下角的炸彈鈕同一個樣子
    g.save(); g.translate(x, y); const s = press ? .9 : 1; g.scale(s, s);
    circ(g, 0, 0, r, rad(g, -r * .3, -r * .4, r * 1.5, ['#ffbe6e', '#dc5014']), 'rgba(255,255,255,.85)', 2); H_emoji(g, '💣', r); g.restore();
  }
  function H_emoji(g, ch, r) { g.font = `${r * 1.05}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(ch, 0, r * .06); }

  const SC = {
    // 1. 手指按著拖，飛機跟著走
    drag(g, H) {
      field(g, H);
      const pts = [[26, 78], [70, 70], [48, 80]], q = H.still ? { x: 48, y: 80 } : H.along(pts, H.k(.12, .8));
      ship(g, H, q.x, q.y - 34); shots(g, H, q.x, q.y - 34);
      H.drag(pts, { a: .12, b: .8, size: .95 });
    },
    // 子彈自己會射：對準敵機就打得到
    hit(g, H) {
      field(g, H);
      const x = 30 + 34 * H.k(.05, .4), dead = H.still ? .45 : clamp((H.p - .52) / .3, 0, 1);
      if (!dead || H.still) Art.draw(g, 'fighter', 64, 22, 0, 1, 1.15, 1.15, !H.still && H.p > .42 && Math.floor(H.t * 16) % 2 ? 'w' : '');
      shots(g, H, x, 80, !dead && x > 58 ? 28 : -6);
      ship(g, H, x, 80); blast(g, 64, 22, dead, 19);
      if (!H.still && H.p > .7) H.ok(84, 84, (H.p - .7) / .12);
    },
    // 2. 子彈飛過來：不動會被打到／往旁邊閃就沒事
    stay(g, H) {
      field(g, H); const k = H.still ? 1 : clamp(H.p / .5, 0, 1), dead = H.still ? .35 : clamp((H.p - .5) / .4, 0, 1);
      if (k < 1) { bullet(g, 50, 4 + 66 * k); bullet(g, 50, -22 + 66 * k); }
      if (dead < .25) ship(g, H, 50, 74);
      blast(g, 50, 74, dead, 20); heart(g, H, 50, 48, H.still ? 1 : (H.p - .55) * 3);
      H.no(84, 16, (H.p - .55) / .12);
    },
    dodge(g, H) {
      field(g, H); const k = H.still ? .62 : H.p / .72, x = 50 - 27 * H.k(.12, .42);
      for (const d of [0, 26]) { const y = 4 + 92 * k - d; if (y < 108) bullet(g, 50, y); }
      ship(g, H, x, 74);
      if (H.still || H.p < .5) H.arrow(48, 92, 28, 92, { width: 4 });
      H.ok(84, 16, (H.p - .6) / .12);
    },
    // 3. 打下白橘色的運輸機，掉出道具
    carrier(g, H) {
      field(g, H); const dead = H.still ? .4 : clamp((H.p - .42) / .28, 0, 1);
      if (!dead) { Art.draw(g, 'carrier', 50, 24, 0, 1, 1, 1, H.p > .2 && Math.floor(H.t * 16) % 2 ? 'w' : ''); g.save(); g.translate(50, 14); g.rotate(H.t * 22); g.strokeStyle = 'rgba(40,50,60,.55)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-17, 0); g.lineTo(17, 0); g.moveTo(0, -17); g.lineTo(0, 17); g.stroke(); g.restore(); }
      shots(g, H, 50, 82, dead ? -6 : 34); ship(g, H, 50, 82);
      if (dead) item(g, H, 'red', 50, H.still ? 34 : 24 + 22 * clamp((H.p - .45) / .5, 0, 1));
      blast(g, 50, 24, dead, 20);
    },
    // 撿到：火力變大（一排子彈變三排）
    power(g, H) {
      field(g, H); const got = H.still || H.p > .42, x = 28 + 24 * H.k(.1, .42);
      if (!got) item(g, H, 'red', 52, 44 + 20 * H.p);
      shots(g, H, x, 74, -6, got ? [-9, 0, 9] : [0]); ship(g, H, x, 74);
      if (got && !H.still) { const k = clamp((H.p - .42) / .3, 0, 1); g.save(); g.globalAlpha = 1 - k; g.strokeStyle = '#ffe28a'; g.lineWidth = 3; g.beginPath(); g.arc(x, 74, 12 + 26 * k, 0, TAU); g.stroke(); g.restore(); }
      if (got) H.arrow(86, 92, 86, 64, { color: '#ffcc33', width: 6, head: 12 });
    },
    // 4. 子彈太多：按炸彈
    bomb(g, H) {
      field(g, H); const at = .55;
      for (let i = 0; i < 11; i++) { const a = -2.75 + i * .24, d = 18 + ((i * 17) % 3) * 11 + (H.still ? 10 : 12 * H.p); bullet(g, 42 + Math.cos(a) * -d * 1.15, 26 - Math.sin(a) * d * .75); }
      ship(g, H, 38, 82); bombBtn(g, 80, 80, 14, !H.still && H.p > at && H.p < at + .14);
      H.tap(80, 80, { at, size: .85 });
    },
    boom(g, H) {
      field(g, H); const k = H.still ? .45 : H.p;
      Art.draw(g, 'fighter', 22, 24, 0, k < .2 ? 1 : 0); Art.draw(g, 'fighter', 76, 20, 0, k < .2 ? 1 : 0);
      if (k > .2) { blast(g, 22, 24, (k - .2) / .4, 17); blast(g, 76, 20, (k - .2) / .4, 17); }
      g.save(); g.globalCompositeOperation = 'lighter'; const r = Math.min(1, k / .5) * 95;
      g.fillStyle = `rgba(255,140,40,${.4 * Math.max(0, 1 - k * 1.2)})`; g.fillRect(0, 0, 100, 100);
      g.strokeStyle = `rgba(255,225,150,${Math.max(0, 1 - k * 1.1)})`; g.lineWidth = 9 * (1 - k) + 2; g.beginPath(); g.arc(38, 70, r, 0, TAU); g.stroke(); g.restore();
      ship(g, H, 38, 82); H.ok(84, 84, (k - .55) / .12);
    },
    // 5. 紅線亮起來＝雷射要來了、下面有 ❗＝敵機要從後面衝上來
    laser(g, H) {
      field(g, H); const fire = H.still || H.p > .55, x = 56 + 24 * H.k(.18, .48);
      if (!fire) { const a = .4 + .35 * Math.sin(H.t * 30); g.fillStyle = `rgba(255,60,60,${a * .35})`; g.fillRect(42, 0, 24, 100); g.strokeStyle = `rgba(255,80,80,${a + .2})`; g.lineWidth = 1.6; g.setLineDash([6, 5]); g.strokeRect(42, -4, 24, 108); g.setLineDash([]); g.fillStyle = '#ff5050'; g.fillRect(53, 0, 2, 100); }
      ship(g, H, x, 74);
      if (fire) { const f = H.still ? 1 : 1 - clamp((H.p - .85) / .12, 0, 1); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,60,90,.5)'; g.fillRect(54 - 15 * f, 0, 30 * f, 100); g.fillStyle = 'rgba(255,150,175,.95)'; g.fillRect(54 - 9 * f, 0, 18 * f, 100); g.fillStyle = '#fff'; g.fillRect(54 - 3.5 * f, 0, 7 * f, 100); g.restore(); H.ok(18, 16, (H.p - .6) / .12); }
    },
    behind(g, H) {
      field(g, H); const x = 34 + 34 * H.k(.18, .5), go = H.still ? .55 : (H.p - .5) / .42;
      if (go < 0 ? Math.floor(H.t * 10) % 2 === 0 : H.still) { g.fillStyle = '#ff3b3b'; g.beginPath(); g.moveTo(34, 76); g.lineTo(23, 96); g.lineTo(45, 96); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(32.6, 82, 2.8, 7); g.fillRect(32.6, 91, 2.8, 2.6); }
      if (go >= 0) Art.draw(g, 'jet', 34, 118 - 140 * go, 0, 1, 1.15, 1.15);
      ship(g, H, x, 48); H.ok(84, 16, (H.p - .7) / .12);
    },
    // 6. 金色獎章：吃了加分
    medal(g, H) {
      field(g, H); const x = 28 + 44 * H.k(.1, .75), ms = [[28, .1], [42, .32], [57, .5], [72, .72]];
      for (const [mx, t] of ms) if (H.still ? mx > 60 : H.p < t + .06) Art.draw(g, 'medal', mx, 60, 0, 1, 1.5 * (H.still ? 1 : Math.cos(H.t * 5)), 1.5);
      else if (!H.still && H.p < t + .22) H.spark(mx, 60, 10 * (1 - (H.p - t) / .22), 1);
      ship(g, H, x, 68);
    },
  };
  const ROWS = [
    ['手指按著拖，飛機就跟著飛。子彈會自己射', [SC.drag, SC.hit]],
    ['看到子彈就往旁邊閃', [SC.stay, '|', SC.dodge]],
    ['打下白橘色的飛機，撿道具火力變大', [SC.carrier, SC.power]],
    ['子彈太多就按炸彈', [SC.bomb, SC.boom]],
    ['紅色線、紅色 ❗ 亮起來，快離開那裡', [SC.laser, SC.behind]],
    ['金色獎章也要撿', [SC.medal, '⭐']],
  ];
  const list = $('howList');
  for (const [text, spec] of ROWS) {
    const row = document.createElement('div'); row.className = 'hrow';
    row.appendChild(HowStrip.make(spec, text));
    const p = document.createElement('p'); p.textContent = text; row.appendChild(p); list.appendChild(row);
  }
  let from = 'title';
  const open = () => { from = G.state === 'play' ? 'pause' : 'title'; Snd.init(); Snd.play('select'); showOv('howto'); $('howto').scrollTop = 0; HowStrip.wake(); };
  $('btnHow').onclick = open; $('btnHowP').onclick = open;
  $('btnHowBack').onclick = () => { Snd.play('select'); showOv(from); };

  // 第一次起飛：畫面下方有一隻手示範左右拖，真的拖了就收起來（存檔 flown；玩過第 2 關以後的舊存檔不用看）
  const demo = HowStrip.make([(g, H) => {
    const x = H.still ? 50 : 50 + 27 * Math.sin(H.p * TAU);
    H.arrow(38, 26, 12, 26, { color: '#ffcc33', width: 7, head: 14 }); H.arrow(62, 26, 88, 26, { color: '#ffcc33', width: 7, head: 14 });
    H.hand(x, 40, { press: 1, size: 1.35 });
  }], '按住畫面左右拖，飛機就會跟著飛');
  demo.id = 'dragDemo'; demo.hidden = true; $('stage').appendChild(demo);
  let moved = 0;
  updatePlayer = (function (base) {
    return function (dt) {
      if (Input.ptr) moved += Math.abs(Input.ptr.dx) + Math.abs(Input.ptr.dy);
      base(dt);
      const D = Store.data; if (D.flown) return;
      const k = Input.keys, keyed = k.ArrowLeft || k.ArrowRight || k.ArrowUp || k.ArrowDown || k.KeyA || k.KeyD || k.KeyW || k.KeyS || Input.pad.x || Input.pad.y;
      if (moved > 40 || keyed) { D.flown = true; Store.save(); demo.hidden = true; }
    };
  })(updatePlayer);
  setInterval(() => {
    const on = !Store.data.flown && Store.data.reached < 2 && Input.touchUI && G.state === 'play' && !G.paused && G.st > 1 && P.alive;
    if (demo.hidden === on) { demo.hidden = !on; if (on) HowStrip.wake(); }
  }, 250);
})();
