/* 圖解（給還不認字的孩子）：每一招畫成一格會動的小圖
   一格 = 上面 100×100 的公園小場景（用遊戲自己的角色、稻草人、木棍、火焰波），下面一條畫出要按的東西和一隻小手：
   觸控畫成螢幕上真的有的搖桿和彩色圓按鈕（攻紅、跳藍、防綠、撿／丟紫、必殺黃），鍵盤畫成 J K L E U、D 這些鍵，手把畫 A B X Y、LT。
   用在兩個地方：「操作說明」最上面的一排小圖（howGrid），和練習場每一步的提示框（drawTutorial 會呼叫 howTile）。
   每 2.4 秒一輪，只有看得到時才畫；系統設定「減少動態」時只畫一張做完的樣子（鍵畫成按著，動作停在最清楚的那一刻）。
   只畫畫面，不碰遊戲的狀態（角色是另外做的假角色，交給 drawFighter 畫）。 */
const HOW_P = 2.4, HOW_H = 126, HOW_F = 144;   // 一輪幾秒、一格多高（寬 100）、一輪幾格動畫（60fps）
const howEase = v => v * v * (3 - 2 * v), howCl = v => v < 0 ? 0 : v > 1 ? 1 : v;
const howReduce = (() => { try { const m = matchMedia('(prefers-reduced-motion: reduce)'); return () => !!m.matches; } catch (e) { return () => false; } })();
let howWarned = false;

/* 假角色：drawFighter 需要的欄位都給預設值 */
function howFighter(id, o) {
  const d = CHARS[id] || CHARS.rex;
  return Object.assign({ id, def: d, look: d.look, x: 0, y: 0, z: 0, face: 1, state: 'idle', st: 0, clock: 0, vx: 0, vy: 0, hold: null, atk: null, skill: null, hp: 1, maxHp: 1 }, o);
}
/* 角色第一招丟出去的東西（火焰波、冰球、星星…）；找不到就用火焰 */
function howProjKind(id) {
  const d = CHARS[id] || CHARS.rex, S = SKILLS[d.skills && d.skills[0]];
  const m = S && S.tick && /spawnProj\(f, '(\w+)'/.exec(String(S.tick));
  return m ? m[1] : 'fire';
}

/* 每一格的劇本：run(S) 在 S.p（0→1）這一刻擺好角色、稻草人和按鍵。
   S.k(a, b) 緩進緩出的進度、S.on(a, b) 這段時間按著、S.fr(a) 從 a 開始過了幾格動畫（60fps）。still 是「減少動態」時停在哪一刻 */
const HOW_TILES = {
  walk: { name: '走路', still: 0.5, run(S) {
    const k = S.lin(0.05, 0.8), walking = S.p > 0.05 && S.p < 0.8;
    S.hero({ x: 30 + 100 * k, state: walking ? 'walk' : 'idle' });
    S.input('move', S.on(0.05, 0.8) ? 0.6 : 0);
  } },
  run: { name: '跑步', still: 0.55, run(S) {
    const k = S.lin(0.22, 0.85), running = S.p > 0.22 && S.p < 0.85;
    S.hero({ x: 20 + 140 * k, state: running ? 'run' : 'idle', clock: S.fr(0) * 1.2 });
    if (running) for (let i = 0; i < 3; i++) S.dust(20 + 140 * k - 18 - i * 14, (S.fr(0) + i * 7) % 20 / 20);
    S.input('run', S.p > 0.05 && S.p < 0.85 ? 1 : 0, { taps: [[0.05, 0.11], [0.15, 0.85]] });
  } },
  jump: { name: '跳', still: 0.42, run(S) {
    const a = 0.2, b = 0.62, f = howCl((S.p - a) / (b - a)), up = S.p > a && S.p < b;
    S.hero({ x: 75, state: up ? 'jump' : S.p >= b && S.p < b + 0.06 ? 'land' : 'idle', y: up ? 62 * 4 * f * (1 - f) : 0, vy: f < 0.5 ? 1 : -1, st: up ? S.fr(a) : S.fr(b) });
    S.input('jmp', S.on(0.15, 0.24));
  } },
  attack: { name: '攻擊', still: 0.5, run(S) {
    // 連按三下：拳、拳、踢，第三下把稻草人打倒
    const hits = [[0.08, 'jab'], [0.24, 'cross'], [0.42, 'kick']];
    let cur = null; for (const [t, a] of hits) if (S.p >= t) cur = [t, a];
    const A = cur && ATK[cur[1]], st = cur ? S.fr(cur[0]) : 0, inAtk = A && st < A.dur;
    S.hero({ x: 92, state: inAtk ? 'atk' : 'idle', atk: inAtk ? A : null, st });
    const kd = S.fr(0.47);
    S.dummy({ x: 132, state: S.p >= 0.47 ? (kd < 16 ? 'fall' : 'lying') : (cur && st > (A ? A.on : 0) && st < 20 ? 'hurt' : 'idle'), st: kd, flash: cur && st > 4 && st < 10 ? 1 : 0 });
    if (S.p >= 0.47 && S.p < 0.6) S.boom(124, 60, S.lin(0.47, 0.6));
    S.input('atk', hits.some(([t]) => S.p >= t - 0.04 && S.p < t + 0.04), { count: hits.filter(([t]) => S.p >= t - 0.04).length, of: 3 });
  } },
  defend: { name: '防禦', still: 0.5, run(S) {
    // 稻草人丟球過來，按住「防」擋住（擋到冒星星）
    const holding = S.on(0.12, 0.8);
    S.hero({ x: 50, state: holding ? 'defend' : 'idle', st: S.fr(0.12) });
    S.dummy({ x: 140, face: -1 });
    const f = S.lin(0.18, 0.48);
    if (S.p >= 0.18 && S.p < 0.48) S.proj({ kind: 'ball', x: 125 - 50 * f, y: 46, face: -1, t: S.fr(0.18) });
    else if (S.p >= 0.48 && S.p < 0.7) { const g = S.lin(0.48, 0.7); S.proj({ kind: 'ball', x: 75 + 30 * g, y: 46 + 50 * g * (1 - g) * 2 - 30 * g * g, face: 1, t: 0 }); S.boom(70, 46, S.lin(0.48, 0.62), true); }
    S.input('def', holding, { hold: true, hp: S.lin(0.12, 0.8) });
  } },
  roll: { name: '翻滾', still: 0.52, run(S) {
    // 跑起來，再按「防」就會翻滾（翻滾時打不到你）
    const k = S.lin(0.08, 0.36), r = S.p >= 0.38 && S.p < 0.72;
    const x = 18 + 60 * k + 70 * S.lin(0.38, 0.72);
    S.hero({ x, state: r ? 'roll' : S.p > 0.08 && S.p < 0.38 ? 'run' : 'idle', st: S.fr(0.38) * (22 / (0.34 * HOW_F)) * 1.6, clock: S.fr(0) * 1.2 });
    if (r) S.whoosh(x, S.lin(0.38, 0.72));
    S.input('run', S.p > 0.06 && S.p < 0.72 ? 1 : 0);
    S.input('def', S.on(0.36, 0.46));
  } },
  pickup: { name: '撿東西', still: 0.5, run(S) {
    const k = S.lin(0.06, 0.36), got = S.p >= 0.44;
    S.hero({ x: 28 + 62 * k, state: S.p > 0.06 && S.p < 0.36 ? 'walk' : S.p >= 0.38 && S.p < 0.5 ? 'pickup' : 'idle', hold: got ? { kind: 'stick' } : null });
    if (!got) S.item({ kind: 'stick', x: 112 });
    else if (S.p < 0.6) S.spark(108, 44, S.lin(0.44, 0.6));
    S.input('move', S.on(0.06, 0.36) ? 0.6 : 0);
    S.input('item', S.on(0.37, 0.46));
  } },
  throw: { name: '拿著打、丟出去', still: 0.62, run(S) {
    // 拿著木棍按「攻」是用它打，按「丟」把它丟出去
    const sw = S.p >= 0.08 && S.p < 0.3, th = S.p >= 0.45 && S.p < 0.6, gone = S.p >= 0.49;
    S.hero({ x: 66, state: sw ? 'atk' : th ? 'throw' : 'idle', atk: sw ? ATK.swing1 : null, st: sw ? S.fr(0.08) : S.fr(0.45), hold: gone ? null : { kind: 'stick' } });
    const fl = S.lin(0.49, 0.62), down = S.p >= 0.62;
    if (S.p >= 0.49 && S.p < 0.62) S.item({ kind: 'stick', x: 90 + 40 * fl, y: 50, fly: true, spin: fl * 9 });
    S.dummy({ x: 140, state: down ? (S.fr(0.62) < 16 ? 'fall' : 'lying') : S.p >= 0.14 && S.p < 0.26 ? 'hurt' : 'idle', st: S.fr(0.62), flash: S.p >= 0.14 && S.p < 0.18 ? 1 : 0 });
    if (down) S.item({ kind: 'stick', x: 150, y: 0 });
    if (S.p >= 0.62 && S.p < 0.75) S.boom(132, 54, S.lin(0.62, 0.75));
    S.input('atk', S.on(0.06, 0.14));
    S.input('item', S.on(0.43, 0.51), { throwing: true });
  } },
  skill: { name: '必殺技', still: 0.42, run(S) {
    const id = S.heroId, d = CHARS[id] || CHARS.rex, sk = d.skills && d.skills[0], cast = S.p >= 0.1 && S.p < 0.4;
    S.hero({ x: 40, state: cast ? 'skill' : 'idle', skill: cast ? sk : null, st: S.fr(0.1), auraT: cast ? Math.max(0, 22 - S.fr(0.1)) : 0 });
    const f = S.lin(0.24, 0.52), down = S.p >= 0.52;
    if (S.p >= 0.24 && S.p < 0.52) S.proj({ kind: S.projKind, x: 66 + 64 * f, y: 42, face: 1, t: S.fr(0.24), owner: { look: d.look, def: d } });
    S.dummy({ x: 140, state: down ? (S.fr(0.52) < 16 ? 'fall' : 'lying') : 'idle', st: S.fr(0.52) });
    if (down && S.p < 0.66) S.boom(132, 50, S.lin(0.52, 0.66));
    S.input('s1', S.on(0.06, 0.16));
  } },
};
/* 練習場每一步對到哪一格 */
const HOW_TUT = { '走路': 'walk', '跳躍': 'jump', '跑步': 'run', '翻滾': 'roll', '攻擊': 'attack', '防禦': 'defend', '必殺技': 'skill', '撿道具': 'pickup', '拿著打、丟出去': 'throw' };

/* 小手（食指指尖在 x, y），和遊戲小屋的圖解是同一隻 */
function howHand(c, x, y, press, size = 1) {
  const s = size * (1 - press * 0.1);
  c.save(); c.translate(x, y); c.rotate(-0.42); c.scale(s, s);
  c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 2.2; c.strokeStyle = '#4a3426'; c.fillStyle = '#fff6ec';
  const r2 = (x0, y0, w, h, r) => { c.beginPath(); c.moveTo(x0 + r, y0); c.arcTo(x0 + w, y0, x0 + w, y0 + h, r); c.arcTo(x0 + w, y0 + h, x0, y0 + h, r); c.arcTo(x0, y0 + h, x0, y0, r); c.arcTo(x0, y0, x0 + w, y0, r); c.closePath(); };
  r2(-4.5, 0, 9, 22, 4.5); c.fill(); c.stroke();
  r2(-6, 13, 22, 20, 8); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(-6.5, 22, 4.2, 7, -0.5, 0, 7); c.fill(); c.stroke();
  r2(-4.5, 0, 9, 16, 4.5); c.fill();
  c.beginPath(); c.moveTo(-4.5, 14); c.lineTo(-4.5, 4.5); c.arcTo(-4.5, 0, 0, 0, 4.5); c.arcTo(4.5, 0, 4.5, 4.5, 4.5); c.lineTo(4.5, 14); c.stroke();
  c.lineWidth = 1.6; c.beginPath(); for (const fx of [9.5, 14]) { c.moveTo(fx - 4.5, 15.5); c.quadraticCurveTo(fx, 12, fx + 1.5, 17); } c.stroke();
  c.fillStyle = 'rgba(255,170,150,.5)'; c.beginPath(); c.ellipse(0, 3.2, 2.4, 1.6, 0, 0, 7); c.fill();
  c.restore();
}
/* 下面那一條：要按的東西。dev = touch／kb／pad */
const HOW_BTN = {   // 觸控按鈕的顏色和字（和螢幕上的一樣）
  atk: ['rgba(255,77,61,.92)', '#ffb3a9', '攻'], jmp: ['rgba(63,169,255,.92)', '#b5dcff', '跳'], def: ['rgba(56,211,159,.92)', '#b2f0da', '防'],
  item: ['rgba(176,122,255,.92)', '#dcc6ff', '撿'], s1: ['rgba(255,196,40,.95)', '#ffe59a', '']
};
const HOW_KEY = { atk: 'J', jmp: 'K', def: 'L', item: 'E', s1: 'U' };
const HOW_PAD = { atk: ['X', '#3f7fe0'], jmp: ['A', '#38b36a'], def: ['B', '#e0483a'], s1: ['Y', '#f0b020'], item: ['LT', '#6b6880'] };
function howInputs(c, S, dev) {
  c.fillStyle = dev === 'kb' ? '#f3ecdc' : '#3b3858'; c.fillRect(0, 100, 100, HOW_H - 100);
  c.fillStyle = 'rgba(28,26,46,.35)'; c.fillRect(0, 100, 100, 1.5);
  const font = s => `900 ${s}px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif`;
  const hands = [];
  for (const it of S.inputs) {
    const dn = it.down ? 1 : 0;
    if (it.name === 'move' || it.name === 'run') {
      const run = it.name === 'run';
      if (dev === 'kb') {
        // 鍵盤：D 往右走；連按兩下 D 跑起來（旁邊兩個小點）
        const x = 8, y = 104, w = 17, h = 16;
        c.fillStyle = '#5c5672'; c.beginPath(); c.roundRect(x, y + 2.5, w, h, 4); c.fill();
        c.fillStyle = dn ? '#ffd88a' : '#f4f1fa'; c.beginPath(); c.roundRect(x, y + dn * 2, w, h, 4); c.fill();
        c.fillStyle = '#2b2340'; c.font = font(11); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('D', x + w / 2, y + h / 2 + dn * 2 + 0.5);
        if (run && it.o.taps) it.o.taps.forEach(([a], i) => { c.fillStyle = S.p >= a || S.still ? '#ff8a1c' : 'rgba(43,35,64,.2)'; c.beginPath(); c.arc(x + w + 5, y + 4 + i * 8, 2.6, 0, 7); c.fill(); });
        if (dn) hands.push([x + w * 0.72, y + h * 0.8]);
      } else {
        // 搖桿：往右推（推到底就是跑，底座變黃）
        const cx = 18, cy = 113, R = 10, push = it.amount;
        c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(cx, cy, R + 1, 0, 7); c.fill();
        c.strokeStyle = run && push > 0.9 ? '#ffcc33' : 'rgba(255,255,255,.45)'; c.lineWidth = 1.8; c.stroke();
        const kx = cx + push * R * 0.85;
        c.fillStyle = run && push > 0.9 ? '#ffcc33' : 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(kx, cy, 5.2, 0, 7); c.fill();
        if (push > 0) { c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(cx + R + 4, cy - 3.5); c.lineTo(cx + R + 9, cy); c.lineTo(cx + R + 4, cy + 3.5); c.fill(); }
        if (push > 0) hands.push([kx + 1, cy + 2]);
      }
      continue;
    }
    // 按鈕／按鍵：放在右邊（和螢幕上一樣），用到兩顆時排成一列
    const slot = S.inputs.filter(q => q.name !== 'move' && q.name !== 'run').indexOf(it), n = S.inputs.filter(q => q.name !== 'move' && q.name !== 'run').length;
    const cx = n > 1 && slot === 0 ? 58 : 82, cy = 113;
    if (dev === 'touch') {
      const [bg, ring, ch] = HOW_BTN[it.name], r = it.name === 'atk' ? 10.5 : 9;
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(cx, cy + 1.6, r, 0, 7); c.fill();
      c.globalAlpha = dn ? 1 : 0.78; c.fillStyle = bg; c.beginPath(); c.arc(cx, cy + dn, r * (dn ? 0.94 : 1), 0, 7); c.fill(); c.globalAlpha = 1;
      c.strokeStyle = ring; c.lineWidth = 1.6; c.stroke();
      if (it.name === 's1') { c.save(); c.translate(cx, cy + dn); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 2.4 : 5.4; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); c.restore(); }
      else { c.fillStyle = '#fff'; c.font = font(r * 1.05); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(it.name === 'item' && it.o.throwing ? '丟' : ch, cx, cy + dn + 0.5); }
    } else if (dev === 'pad') {
      const [lab, col] = HOW_PAD[it.name], pill = lab.length > 1;
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); pill ? c.roundRect(cx - 11, cy - 6 + 1.6, 22, 13, 6) : c.arc(cx, cy + 1.6, 8.5, 0, 7); c.fill();
      c.fillStyle = dn ? col : '#2b2a3c'; c.beginPath(); pill ? c.roundRect(cx - 11, cy - 6 + dn, 22, 13, 6) : c.arc(cx, cy + dn, 8.5, 0, 7); c.fill();
      c.strokeStyle = col; c.lineWidth = 1.6; c.stroke();
      c.fillStyle = dn ? '#fff' : col; c.font = font(pill ? 8 : 10); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(lab, cx, cy + dn + 0.5);
    } else {
      const w = 17, h = 16, x = cx - w / 2, y = 104;
      c.fillStyle = '#5c5672'; c.beginPath(); c.roundRect(x, y + 2.5, w, h, 4); c.fill();
      c.fillStyle = dn ? '#ffd88a' : '#f4f1fa'; c.beginPath(); c.roundRect(x, y + dn * 2, w, h, 4); c.fill();
      c.fillStyle = '#2b2340'; c.font = font(11); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(HOW_KEY[it.name], cx, y + h / 2 + dn * 2 + 0.5);
    }
    // 連按幾下：旁邊的小點一顆一顆亮起來
    if (it.o.of) for (let i = 0; i < it.o.of; i++) { c.fillStyle = i < (S.still ? it.o.of : it.o.count) ? '#ff8a1c' : (dev === 'kb' ? 'rgba(43,35,64,.2)' : 'rgba(255,255,255,.25)'); c.beginPath(); c.arc(cx - 26 + i * 7, cy - 1, 2.6, 0, 7); c.fill(); }
    // 按住：旁邊一圈慢慢畫滿
    if (it.o.hold && dn) { c.strokeStyle = '#ff8a1c'; c.lineWidth = 2.4; c.beginPath(); c.arc(cx, cy, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (S.still ? 1 : it.o.hp || 0)); c.stroke(); }
    if (dn) hands.push([cx + 5, cy + 6]);
  }
  for (const [x, y] of hands) howHand(c, x, y, 1, 0.62);
}
/* 畫一格：在 (x, y)，寬 size（高 size × 1.26）。kind 是 HOW_TILES 的名字 */
function howTile(c, kind, x, y, size, p, still, dev, heroId) {
  const T = HOW_TILES[kind]; if (!T) return;
  if (still) p = T.still;
  c.save(); c.translate(x, y); c.scale(size / 100, size / 100);
  c.save(); c.beginPath(); c.roundRect(0, 0, 100, HOW_H, 12); c.clip();
  try {
    const K = 0.56, frame = p * HOW_F;
    const S = {
      p, still, heroId: CHARS[heroId] ? heroId : 'rex', inputs: [], layers: [],
      k: (a, b) => still ? 1 : howEase(howCl((p - a) / (b - a))),
      lin: (a, b) => howCl((p - a) / (b - a)),
      on: (a, b) => still ? true : p >= a && p < b,
      fr: a => Math.max(0, (p - a) * HOW_F),
      input(name, v, o = {}) { const amount = typeof v === 'number' ? (still && name !== 'move' && name !== 'run' ? 1 : still ? Math.max(v, name === 'run' ? 1 : 0.6) : v) : 0; S.inputs.push({ name, down: typeof v === 'number' ? amount > 0 : (still || !!v), amount, o }); },
      hero(o) { S.layers.push(['f', howFighter(S.heroId, Object.assign({ clock: frame }, o))]); },
      dummy(o) { S.layers.push(['f', howFighter('dummy', Object.assign({ face: -1, clock: frame }, o))]); },
      proj(o) { S.layers.push(['p', Object.assign({ z: 0, y: 0, t: 0, owner: null }, o)]); },
      item(o) { S.layers.push(['i', Object.assign({ z: 0, y: 0 }, o)]); },
      dust(x, k) { S.layers.push(['fn', () => { c.fillStyle = `rgba(200,180,140,${0.6 * (1 - k)})`; c.beginPath(); c.arc(x, FLOOR_TOP - 6 - k * 10, 5 + k * 6, 0, TAU); c.fill(); }]); },
      boom(x, h, k, blue) { if (still) k = 0.35; S.layers.push(['fn', () => { c.save(); c.translate(x, FLOOR_TOP - h); c.globalAlpha = 1 - k; c.fillStyle = blue ? '#bff0ff' : '#fff27a'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = (i % 2 ? 9 : 20) * (0.7 + k * 0.6); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.restore(); }]); },
      spark(x, h, k) { S.layers.push(['fn', () => { c.save(); c.globalAlpha = 1 - k; for (const [dx, dy] of [[-14, -10], [12, -16], [16, 8]]) drawStar(c, x + dx * (0.6 + k), FLOOR_TOP - h + dy * (0.6 + k), 6, '#ffd34d'); c.restore(); }]); },
      whoosh(x, k) { S.layers.push(['fn', () => { c.save(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.globalAlpha = 0.8 - i * 0.2; c.beginPath(); c.moveTo(x - 30 - i * 6, FLOOR_TOP - 20 - i * 12); c.lineTo(x - 60 - i * 6, FLOOR_TOP - 20 - i * 12); c.stroke(); } c.restore(); }]); },
    };
    S.projKind = howProjKind(S.heroId);
    T.run(S);
    // 公園：天空、遠山、草地和步道（和練習場同一套顏色）
    const sky = c.createLinearGradient(0, 0, 0, 88); sky.addColorStop(0, '#6ec2ff'); sky.addColorStop(0.7, '#b2e1ff'); sky.addColorStop(1, '#e8f8e0');
    c.fillStyle = sky; c.fillRect(0, 0, 100, 100);
    c.fillStyle = '#9fd08a'; c.beginPath(); c.moveTo(0, 74); for (let x2 = 0; x2 <= 100; x2 += 10) c.lineTo(x2, 66 - Math.sin(x2 * 0.07 + 1) * 5); c.lineTo(100, 80); c.lineTo(0, 80); c.fill();
    c.fillStyle = '#86c873'; c.fillRect(0, 76, 100, 24); c.fillStyle = '#d9cfb8'; c.fillRect(0, 86, 100, 14);
    c.fillStyle = 'rgba(90,70,40,.18)'; for (let x2 = 6; x2 < 100; x2 += 28) c.fillRect(x2, 86, 1.2, 14);
    // 場景的座標：遊戲世界的單位，地面（FLOOR_TOP）在格子的 y = 92
    c.save(); c.translate(0, 92); c.scale(K, K); c.translate(0, -FLOOR_TOP);
    for (const [t, o] of S.layers) {
      c.save();
      try {
        if (t === 'f') drawFighter(c, o);
        else if (t === 'p') { try { drawProj(c, o); } catch (e) { c.restore(); c.save(); drawProj(c, Object.assign({}, o, { kind: 'fire' })); } }   // 有些招式的圖要讀戰鬥中的狀態，畫不出來就用火焰波
        else if (t === 'i') drawHowItem(c, Object.assign({ spin: 0 }, o));
        else o();
      } finally { c.restore(); }
    }
    c.restore();
    howInputs(c, S, dev);
  } catch (e) { if (!howWarned) { howWarned = true; console.error(e); } }
  c.restore();
  c.strokeStyle = 'rgba(255,204,51,.9)'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(0, 0, 100, HOW_H, 12); c.stroke();
  c.restore();
}
/* 地上的木棍（和 drawItem 一樣的畫法；drawItem 會讀 W.t，選單裡沒有 W，所以這裡自己畫） */
function drawHowItem(c, it) {
  const x = it.x, gy = FLOOR_TOP + it.z, y = gy - it.y;
  if (!it.fly) { c.fillStyle = 'rgba(20,16,40,.25)'; c.beginPath(); c.ellipse(x, gy, 14, 4, 0, 0, TAU); c.fill(); }
  c.save(); c.translate(x, y - (it.y > 0 ? 0 : 4)); c.lineCap = 'round'; c.rotate(it.fly ? it.spin : 0);
  seg(c, [P2(-22, 0), P2(22, 0)], 5, '#b07a3d'); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-16, -1.5, 30, 1.5);
  c.restore();
}

/* 「操作說明」最上面的一排小圖（暫停畫面的說明是複製這一份，也會動） */
const HOW_HELP = ['walk', 'run', 'jump', 'attack', 'defend', 'roll', 'pickup', 'throw', 'skill'];
(function howHelp() {
  const help = document.getElementById('help'); if (!help) return;
  const box = document.createElement('div'); box.className = 'howGrid'; box.setAttribute('role', 'img'); box.setAttribute('aria-label', '怎麼玩的圖解：走路、跑步、跳、攻擊、防禦、翻滾、撿東西、丟東西、必殺技');
  box.innerHTML = HOW_HELP.map(k => `<figure data-how="${k}"><canvas width="200" height="252"></canvas><figcaption>${HOW_TILES[k].name}</figcaption></figure>`).join('');
  help.insertBefore(box, help.firstChild);
  let t0 = performance.now(), last = 0;
  const devNow = () => typeof isTouch !== 'undefined' && isTouch ? 'touch' : typeof lastDevice !== 'undefined' && lastDevice === 'pad' ? 'pad' : 'kb';
  const heroNow = () => (typeof running !== 'undefined' && running && typeof W !== 'undefined' && W && W.player && W.player.def) ? Object.keys(CHARS).find(k => CHARS[k] === W.player.def) || 'rex' : (typeof menuState !== 'undefined' && menuState.heroes && menuState.heroes[0]) || 'rex';
  const draw = (cv, p, still) => {
    const g = cv.getContext('2d'); if (!g) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(60, Math.round((cv.clientWidth || 100) * dpr));
    if (cv.width !== w) { cv.width = w; cv.height = Math.round(w * HOW_H / 100); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    howTile(g, cv.parentNode.dataset.how, 0, 0, cv.width, p, still, devNow(), heroNow());
  };
  const visible = el => el.isConnected && !el.closest('[hidden]');
  let wasOpen = new Set();
  const tick = now => {
    requestAnimationFrame(tick);
    if (now - last < 33) return;
    const grids = [...document.querySelectorAll('.howGrid')].filter(visible);
    const open = new Set(grids);
    for (const g of grids) if (!wasOpen.has(g)) t0 = now;   // 剛打開：從頭開始
    wasOpen = open;
    if (!grids.length) return;
    const still = howReduce();
    if (still && now - last < 500) return;   // 靜止圖不用一直重畫
    last = now;
    const p = ((now - t0) / 1000 / HOW_P) % 1;
    for (const g of grids) for (const cv of g.querySelectorAll('canvas')) draw(cv, p, still);
  };
  requestAnimationFrame(tick);
})();
