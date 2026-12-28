// 反彈神射手：畫面、操作、回合流程、存檔
(function () {
  'use strict';
  const Core = window.RicoCore, LEVELS = window.RICO_LEVELS, WORLDS = LEVELS.WORLDS, C = Core.C, Art = window.RicoArt;
  const $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');
  const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
  if (isTouch) document.documentElement.classList.add('touch');

  // ── 存檔：ricochet:v1 = { best: { "<關卡序號 0 起>": 星數 } }（關卡只往後加，序號不變）──
  const SAVE_KEY = 'ricochet:v1';
  let save = { best: {} };
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.best) save = s; } catch (e) {}
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };
  // 換裝：ricochet:look = { hat, gun, shirt, trail }
  let look = { hat: 'cowboy', gun: 'revolver', shirt: 'blue', trail: 'gold' };
  try { const l = JSON.parse(localStorage.getItem('ricochet:look')); if (l) look = Object.assign(look, l); } catch (e) {}
  const totalStars = () => Object.values(save.best).reduce((a, b) => a + (b || 0), 0);
  let muted = false;
  try { muted = localStorage.getItem('ricochet:mute') === '1'; } catch (e) {}

  // ── 聲音（WebAudio 合成，不用音檔）──
  let ac = null;
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, dur, type, vol, slide) {
    if (muted) return; const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq) {
    if (muted) return; const a = audio(); if (!a) return;
    const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'lowpass'; f.frequency.value = freq || 1800; g.gain.value = vol || 0.3;
    s.buffer = buf; s.connect(f).connect(g).connect(a.destination); s.start();
  }
  const sfx = {
    shoot() { noise(0.12, 0.35, 2600); tone(520, 0.1, 'square', 0.06, 180); },
    eshoot() { noise(0.1, 0.25, 1400); tone(300, 0.12, 'sawtooth', 0.06, 120); },
    bounce(kind) { kind === 'mirror' || kind === 'shield' ? tone(1400, 0.12, 'sine', 0.12, 1900) : tone(880, 0.07, 'triangle', 0.12, 660); },
    soft() { tone(200, 0.15, 'sine', 0.15, 90); },
    sizzle() { noise(0.35, 0.25, 4000); },
    glass() { for (let k = 0; k < 4; k++) setTimeout(() => tone(2000 + Math.random() * 1500, 0.08, 'triangle', 0.06), k * 30); noise(0.15, 0.15, 6000); },
    portal() { tone(500, 0.18, 'sine', 0.1, 1500); },
    hit() { tone(300, 0.18, 'square', 0.1, 80); noise(0.1, 0.2, 1200); },
    hurt() { tone(220, 0.12, 'square', 0.1, 160); },
    ouch() { tone(400, 0.25, 'sawtooth', 0.1, 120); },
    boom() { noise(0.6, 0.6, 700); tone(120, 0.5, 'sawtooth', 0.12, 40); },
    step() { tone(160, 0.05, 'triangle', 0.08); },
    revive() { [392, 523, 659].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'sine', 0.1), i * 90)); },
    tick() { tone(1200, 0.025, 'square', 0.03); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.12), i * 110)); },
    lose() { [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.1), i * 150)); },
  };

  // ── 遊戲狀態 ──
  let lvIdx = 0, world = null, def = null;
  let angle = 30;                // 世界角度（0° 朝右、逆時針為正）
  let state = null;              // Core.newState
  let shotsLeft = 0, shotsUsed = 0;
  let phase = 'menu';            // 'aim' 瞄準 | 'shot' 玩家子彈在飛 | 'enemy' 敵人回合 | 'over' 結束 | 'menu' | 'result'
  let bullet = null, trail = [];
  let fx = [];
  let shake = 0, time = 0;
  let enemyAnim = [], knock = [], looks = [], hurtT = [], deadPos = [];
  let hostAnim = [];             // 人質被打到的時間
  let eq = [], moveT = 1, prevTurn = 0, eWait = 0;   // 敵人回合：開槍排隊、移動動畫、等待
  let hintAngle = null, hintUsed = false;
  const hero = { recoil: 0, mood: 'idle', moodT: 0 };
  const playing = () => phase === 'aim' || phase === 'shot' || phase === 'enemy' || phase === 'over';

  // ── 畫面配置：場地 800×560 等比縮放；直式螢幕把場地轉 90°，讓它變高 ──
  let dpr = 1, vw = 0, vh = 0, s = 1, ox = 0, oy = 0, portrait = false;
  const TOP = 64, BOTTOM = isTouch ? 92 : 112;   // 桌機下面多留一行操作說明
  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    vw = innerWidth; vh = innerHeight;
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    // 橫拿的手機：操作列搬到右邊排成一欄，場地就能用滿下面的高度
    const bar = isTouch && vh < 480 && vw > vh * 1.55, cs = getComputedStyle($('menu'));
    const sal = (parseFloat(cs.paddingLeft) || 16) - 16, sar = (parseFloat(cs.paddingRight) || 16) - 16;   // 瀏海的寬度（選關畫面的內距是 16px＋瀏海）
    const RIGHT = bar ? 146 + sar : 0;
    const MG = Art.MARGIN;                                  // 外框寬度也要放得下
    // 上面那排（選關、愛心、子彈…）也可以搬到左邊排成一欄，場地就能從最上面用到最下面；螢幕太窄、搬了反而變小就不搬
    const LW = 140, fit = (w, h) => Math.min(w / (C.W + MG * 2), h / (C.H + MG * 2));
    const sTop = fit(vw - 16 - RIGHT, vh - TOP - 10), sCol = fit(vw - RIGHT - sal - LW - 14, vh - 16);
    const col = bar && sCol > sTop * 1.03;      // 不看這關有沒有提示，才不會這一關排左邊、下一關又跑回上面
    document.body.classList.toggle('sidebar', bar); document.body.classList.toggle('hudcol', col);
    if (col) {
      portrait = false; s = sCol;
      const free = vw - RIGHT - sal - LW - 6 - (C.W + MG * 2) * s;
      ox = sal + LW + 6 + free / 2 + MG * s; oy = (vh - (C.H + MG * 2) * s) / 2 + MG * s;
      $('tip').classList.add('side'); $('tip').classList.remove('tight');
      document.documentElement.style.setProperty('--side', LW + sal + 'px');
      return;
    }
    const aw = vw - 16 - RIGHT, ah = vh - TOP - (bar ? 10 : BOTTOM);
    portrait = ah > aw * 1.1;
    const ww = (portrait ? C.H : C.W) + MG * 2, wh = (portrait ? C.W : C.H) + MG * 2;
    s = Math.min(aw / ww, ah / wh);
    if (bar && def && def.tip) s = Math.min(s, Math.max(aw - 166, 300) / ww);   // 有提示的關卡：左邊留位子放提示
    const free = ah - wh * s, tipped = portrait && def && def.tip && def.how;   // 直拿而且這關有圖解：場地往下靠，圖解放在上面空出來的地方，不會蓋住敵人
    ox = (bar ? vw - RIGHT - 8 - ww * s : (vw - ww * s) / 2) + MG * s; oy = TOP + (tipped ? free : free / 2) + MG * s;
    if (bar && !(def && def.tip)) ox = (vw - RIGHT - ww * s) / 2 + MG * s;
    const side = Math.floor(ox - MG * s) - 16;                // 橫拿的手機：場地左邊夠寬，提示放在左邊，不要蓋住場地
    $('tip').classList.toggle('side', !portrait && vh < 560 && side >= 150);
    $('tip').classList.toggle('tight', !!tipped && free < 130);   // 螢幕比較短的手機：上面空間不夠，圖解縮小、早一點收起來
    document.documentElement.style.setProperty('--side', side + 'px');
  }
  function setWorldTransform(ex, ey) {
    ex = ex || 0; ey = ey || 0;
    if (portrait) ctx.setTransform(0, -s * dpr, s * dpr, 0, (ox + ex) * dpr, (oy + C.W * s + ey) * dpr);
    else ctx.setTransform(s * dpr, 0, 0, s * dpr, (ox + ex) * dpr, (oy + ey) * dpr);
  }
  function toWorld(sx, sy) {
    return portrait ? { x: C.W - (sy - oy) / s, y: (sx - ox) / s } : { x: (sx - ox) / s, y: (sy - oy) / s };
  }
  const norm = a => ((a % 360) + 360) % 360;
  const toShown = a => norm(a + (portrait ? 90 : 0));        // 畫面上看到的角度（直式時場地轉了 90°）
  const shownAngle = () => toShown(angle);
  const worldOf = i => WORLDS.findIndex(w => i >= w.from && i <= w.to);

  // ── 進關 ──
  function load(i) {
    lvIdx = i; def = i === -2 ? customDef : i < 0 ? dailyDef : LEVELS[i]; world = Core.build(def);
    state = Core.newState(world);
    shotsLeft = def.shots; shotsUsed = 0; bullet = null; trail = []; fx = []; shake = 0;
    enemyAnim = world.enemies.map(() => -1);
    knock = world.enemies.map(() => [0, 0]);
    hurtT = world.enemies.map(() => -1);
    deadPos = world.enemies.map(() => null);
    looks = world.enemies.map(e => Art.enemyLook(e.i, i < 0 ? 777 : i + 1, e.type, def.theme));
    hostAnim = world.hostages.map(() => -1);
    eq = []; moveT = 1; prevTurn = 0; eWait = 0;
    hintAngle = null; hintUsed = false; hintId++;
    hero.recoil = 0; hero.mood = 'idle'; hero.moodT = 0;
    // 預設角度：朝場地中間
    angle = Math.round(norm(Math.atan2(-(C.H / 2 - world.player.y), C.W / 2 - world.player.x) * 180 / Math.PI) * 10) / 10;
    if (Math.abs(world.player.x - C.W / 2) < 60 && Math.abs(world.player.y - C.H / 2) < 60) angle = 90;
    phase = 'aim'; if (i === -1) dailyT0 = performance.now();
    $('menu').hidden = true; $('result').hidden = true; $('gallery').hidden = true; $('board').hidden = true;
    $('hud').hidden = false; $('ctrl').hidden = false; $('hint').hidden = false;
    if (i === -2) $('lvName').innerHTML = galleryId ? `<span class="t">🌍 ${esc(galleryAuthor)}</span>${esc(def.name || '玩家關卡')}` : `<span class="t">🛠 自訂</span>${esc(def.name || '自訂關卡')}`;
    else if (i < 0) $('lvName').innerHTML = `<span class="t">📅 ${def.daily.slice(5).replace('-', '/')}</span>${def.name}`;
    else { const w = worldOf(i); $('lvName').innerHTML = `<span class="t">${w + 1}-${i - WORLDS[w].from + 1}</span>${def.name}`; }
    layout(); showTip(def.tip, 0, def.how);
    refresh();
  }
  let tipTimer = 0;
  // 進關提示：how 是圖解的名字（levels.js），有的話文字上面加一排會動的小圖，多留久一點
  function showTip(t, ms, how) {
    const el = $('tip'); clearTimeout(tipTimer);
    if (!t) { el.hidden = true; return; }
    const pic = how && window.RicoHow ? RicoHow.strip(how) : null;
    el.textContent = '';
    if (pic) el.appendChild(pic);
    el.appendChild(document.createTextNode(t));
    el.classList.toggle('pics', !!pic); el.hidden = false; el.classList.remove('fade');
    if (pic) HowStrip.wake();
    tipTimer = setTimeout(() => { el.classList.add('fade'); tipTimer = setTimeout(() => (el.hidden = true), 500); }, ms || (pic ? (el.classList.contains('tight') ? 7000 : 12000) : 5000));
  }
  function refresh() {
    if (!def) return;
    $('angNum').textContent = shownAngle().toFixed(1) + '°';
    let h = '';
    for (let k = 0; k < def.shots; k++) h += `<span class="shell${k < shotsUsed ? ' used' : ''}"></span>`;
    $('ammo').innerHTML = h;
    const maxHp = def.hp || C.HP;
    let hh = '';
    if (innerWidth < 480) hh = `<span class="heart">❤</span><b style="color:var(--ink)">${state.hp}</b>`;
    else for (let k = 0; k < maxHp; k++) hh += `<span class="heart${k < state.hp ? '' : ' lost'}">❤</span>`;
    $('hearts').innerHTML = hh;
    $('fire').disabled = phase !== 'aim' || shotsLeft <= 0;
    $('bHint').disabled = phase !== 'aim';
    $('bMute').textContent = muted ? '🔇' : '🔊';
    $('mMute').textContent = muted ? '🔇 聲音關' : '🔊 聲音開';
  }

  // ── 發射 ──
  function fire() {
    if (phase !== 'aim' || shotsLeft <= 0) return;
    audio();
    bullet = Core.makeBullet(world, angle);
    trail = [[bullet.x, bullet.y]];
    shotsLeft--; shotsUsed++;
    phase = 'shot'; hintAngle = null;
    sfx.shoot(); hero.recoil = 1;
    fx.push({ t: 'flash', x: world.player.x + bullet.vx * 38, y: world.player.y + bullet.vy * 38, life: 0.14, max: 0.14 });
    for (let k = 0; k < 4; k++) fx.push({ t: 'smoke', x: world.player.x + bullet.vx * 40, y: world.player.y + bullet.vy * 40, r: 5 + k * 2, life: 0.5, max: 0.5 });
    showTip(null);
    refresh();
  }
  const HIT_WORDS = ['砰！', '咚！', '啪！', '中！', '耶！'];
  function onEvent(type, d) {
    if (type === 'bounce') {
      sfx.bounce(d.kind);
      const c = d.kind === 'mirror' || d.kind === 'shield' ? '#bfe8ff' : d.kind === 'rock' ? '#d9cbb8' : d.kind === 'vent' ? '#ff9a4a' : '#ffd46b';
      spark(d.x, d.y, c, 9); fx.push({ t: 'ring', x: d.x, y: d.y, r: 4, color: c, life: 0.3, max: 0.3 });
    } else if (type === 'stop') {
      if (d.lava) { sfx.sizzle(); spark(d.x, d.y, '#ffb347', 14); for (let k = 0; k < 3; k++) fx.push({ t: 'smoke', x: d.x, y: d.y - k * 8, r: 5 + k * 2, life: 0.6, max: 0.6 }); fx.push({ t: 'word', x: d.x, y: d.y, text: '滋～', color: '#ff9a4a', life: 0.8, max: 0.8 }); }
      else if (d.soft) { sfx.soft(); spark(d.x, d.y, '#c9b0ff', 12); fx.push({ t: 'word', x: d.x, y: d.y, text: '噗', color: '#c9b0ff', life: 0.7, max: 0.7 }); }
      else if (!d.fizzle) spark(d.x, d.y, '#bbb', 8);
    } else if (type === 'glass') {
      sfx.glass();
      const g = world.glass[d.i];
      for (let k = 0; k < 18; k++) {
        const x = g.box[0] + Math.random() * g.box[2], y = g.box[1] + Math.random() * g.box[3], a = Math.random() * 6.283, v = 60 + Math.random() * 220;
        fx.push({ t: 'shard', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, sz: 4 + Math.random() * 7, life: 0.7 + Math.random() * 0.4, max: 1.1 });
      }
      fx.push({ t: 'word', x: d.x, y: d.y, text: '鏘！', color: '#bfe8ff', life: 0.8, max: 0.8 });
    } else if (type === 'bubble') {
      sfx.portal(); const m = world.bubbles[d.i];
      fx.push({ t: 'ring', x: m.c[0], y: m.c[1], r: 18, color: '#bfe8ff', life: 0.4, max: 0.4 });
      for (let k = 0; k < 6; k++) fx.push({ t: 'p', x: m.c[0], y: m.c[1], vx: (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 80, life: 0.6, max: 0.6, color: '#dff6ff' });
    } else if (type === 'portal') {
      sfx.portal();
      fx.push({ t: 'ring', x: d.x, y: d.y, r: 14, color: portalColor(d.to >> 1), life: 0.4, max: 0.4 });
      const fp = d.from & 1 ? world.portals[d.from >> 1].b : world.portals[d.from >> 1].a;
      fx.push({ t: 'ring', x: fp[0], y: fp[1], r: 14, color: portalColor(d.from >> 1), life: 0.4, max: 0.4 });
    } else if (type === 'hit') {
      sfx.hit(); enemyAnim[d.i] = 0; deadPos[d.i] = [d.x, d.y];
      let vx = d.vx, vy = d.vy;
      if (!vx && !vy) { vx = d.x - world.player.x; vy = d.y - world.player.y; }
      const L = Math.hypot(vx, vy) || 1;
      knock[d.i] = [vx / L, vy / L];
      spark(d.x, d.y, '#7fdc7a', 14); spark(d.x, d.y, '#fff', 6);
      fx.push({ t: 'ring', x: d.x, y: d.y, r: 18, life: 0.45, max: 0.45 });
      const friendly = bullet && bullet.owner !== 'player';
      fx.push({ t: 'word', x: d.x, y: d.y - 24, text: d.how === 'lava' ? '好燙！' : friendly ? '打到自己人！' : world.enemies[d.i].type === 'boss' ? 'KO！' : HIT_WORDS[(d.i + shotsUsed) % HIT_WORDS.length], life: 1, max: 1 });
    } else if (type === 'hurt') {
      sfx.hurt(); hurtT[d.i] = 0; shake = Math.max(shake, 6);
      spark(d.x, d.y, '#fff', 10);
      fx.push({ t: 'word', x: d.x, y: d.y - 40, text: `剩 ${d.hp}！`, color: '#ff7a7a', life: 0.9, max: 0.9 });
    } else if (type === 'barrel') {
      sfx.boom(); shake = Math.max(shake, 16);
      fx.push({ t: 'boom', x: d.x, y: d.y, life: 0.7, max: 0.7 });
      fx.push({ t: 'word', x: d.x, y: d.y - 20, text: '轟！', color: '#ff7a3d', life: 1, max: 1 });
      spark(d.x, d.y, '#ffb347', 30, 420); spark(d.x, d.y, '#7a4a24', 12, 300);
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; fx.push({ t: 'smoke', x: d.x + Math.cos(a) * 30, y: d.y + Math.sin(a) * 30, r: 12, life: 0.9, max: 0.9 }); }
      for (const e of world.enemies) if (enemyAnim[e.i] >= 0 && enemyAnim[e.i] < 0.05) {
        const [x, y] = Core.enemyPos(world, e, state.turn), L = Math.hypot(x - d.x, y - d.y) || 1; knock[e.i] = [(x - d.x) / L, (y - d.y) / L];
      }
    } else if (type === 'erupt') {
      sfx.boom(); shake = Math.max(shake, 14);
      fx.push({ t: 'boom', x: d.x, y: d.y, r: C.ERUPT_R, life: 0.9, max: 0.9 });
      fx.push({ t: 'word', x: d.x, y: d.y - 34, text: '噴發！', color: '#ff7a3d', life: 1.1, max: 1.1 });
      spark(d.x, d.y, '#ffb347', 30, 380); spark(d.x, d.y, '#ff5a1f', 20, 300);
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; fx.push({ t: 'smoke', x: d.x + Math.cos(a) * 24, y: d.y + Math.sin(a) * 24 - 10, r: 12, life: 1, max: 1 }); }
    } else if (type === 'hostage') {
      hostAnim[d.i] = 0; sfx.ouch();
      fx.push({ t: 'word', x: d.x, y: d.y - 26, text: '哎呀！', color: '#ff9ec4', life: 1.2, max: 1.2 });
    } else if (type === 'ouch') {
      sfx.ouch(); hero.mood = 'ouch'; hero.moodT = 0.7; shake = Math.max(shake, 10);
      spark(d.x, d.y, '#ff6b6b', 16);
      fx.push({ t: 'word', x: d.x, y: d.y - 40, text: d.by === 'player' ? '打到自己了！' : d.by === 'lava' ? '好燙！' : '好痛！', color: '#ff7a7a', life: 1.1, max: 1.1 });
      refresh();
    }
  }
  function spark(x, y, color, n, sp) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, v = (sp || 220) * (0.3 + Math.random() * 0.7);
      fx.push({ t: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.35 + Math.random() * 0.3, max: 0.6, color });
    }
  }
  const PORTAL_COLORS = ['#ff8a3d', '#7b6bff', '#2fc6a0'];
  const portalColor = k => PORTAL_COLORS[k % PORTAL_COLORS.length];

  // 玩家子彈飛完
  function afterShot() {
    const r = Core.judge(world, state, shotsLeft);
    if (r !== 'next') return end(r === 'win');
    // 敵人回合：回合數 +1（會動的東西開始走），排隊開槍
    prevTurn = state.turn;
    eq = Core.enemyTurn(world, state, onEvent);
    for (const [h, j] of world.lastRevives || []) revived(h, j);
    moveT = world.movers.length || world.spinners.length || world.gates.length || world.bubbles.some(m => m.step) || world.enemies.some(e => e.path && !state.dead.has(e.i)) ? 0 : 1;
    if (moveT === 0) sfx.step();
    eWait = eq.length ? 0.35 : 0;
    phase = 'enemy';
    refresh();
  }
  // 巫醫救起同伴
  function revived(h, j) {
    enemyAnim[j] = -1; deadPos[j] = null; hurtT[j] = -1;
    const [x, y] = Core.enemyPos(world, world.enemies[j], state.turn), [hx, hy] = Core.enemyPos(world, world.enemies[h], state.turn);
    sfx.revive();
    for (let k = 0; k < 14; k++) { const u = k / 13; fx.push({ t: 'p', x: hx + (x - hx) * u, y: hy + (y - hy) * u, vx: 0, vy: -30, life: 0.6 + u * 0.4, max: 1, color: '#7dffb6' }); }
    fx.push({ t: 'ring', x, y, r: 16, color: '#3fcf8e', life: 0.6, max: 0.6 });
    fx.push({ t: 'word', x, y: y - 26, text: '復活了！', color: '#7dffb6', life: 1.1, max: 1.1 });
  }
  function enemyStep(dt) {
    if (moveT < 1) { moveT = Math.min(1, moveT + dt / 0.45); return; }
    if (bullet) return;
    if (eWait > 0) { eWait -= dt; return; }
    if (state.hp <= 0 || state.hostage) return end(false);
    while (eq.length && state.dead.has(eq[0])) eq.shift();
    if (eq.length) {
      const i = eq.shift(), e = world.enemies[i];
      const from = Core.enemyPos(world, e, state.turn);
      bullet = Core.makeBullet(world, Core.enemyAim(world, state, i), from, i);
      trail = [[bullet.x, bullet.y]];
      sfx.eshoot();
      fx.push({ t: 'flash', x: from[0] + bullet.vx * 30, y: from[1] + bullet.vy * 30, life: 0.14, max: 0.14 });
      eWait = 0.25;
      return;
    }
    if (Core.allDead(world, state)) return end(true);
    phase = 'aim';
    refresh();
  }
  function end(win) {
    phase = 'over';
    hero.mood = win ? 'win' : 'sad'; hero.moodT = 0;
    setTimeout(() => finish(win), win ? 1100 : 1000);
    refresh();
  }
  function finish(win) {
    if (phase !== 'over') return;
    phase = 'result';
    $('rExtra').innerHTML = '';
    if (win) {
      let stars = shotsUsed <= def.par ? 3 : shotsUsed <= def.par + 1 ? 2 : 1;
      if (hintUsed) stars = Math.min(stars, 2);
      if (lvIdx === -2) {}
      else if (lvIdx < 0) { dailyDone(stars); submitDaily(shotsUsed, Math.round(performance.now() - dailyT0)); }
      else { const prev = save.best[lvIdx] || 0; if (stars > prev) { save.best[lvIdx] = stars; persist(); } }
      $('rTitle').textContent = stars === 3 ? '太神啦！' : '過關！';
      $('rStars').innerHTML = '★'.repeat(stars) + '<i>' + '★'.repeat(3 - stars) + '</i>';
      $('rText').textContent = stars === 3 ? `用 ${shotsUsed} 發子彈就清光了！`
        : hintUsed && shotsUsed <= def.par ? '這次有用提示，自己想出來可以拿三顆星喔！'
        : `用了 ${shotsUsed} 發。${def.par} 發${def.par === 1 ? '就' : '內'}清光可以拿三顆星喔！`;
      $('rNext').hidden = lvIdx < 0 || lvIdx >= LEVELS.length - 1;
      if (lvIdx === -1) $('rText').textContent += ` 每日挑戰連續 ${daily.streak} 天！明天會有新的關卡。`;
      sfx.win();
    } else {
      const left = world.enemies.length - state.dead.size;
      if (state.hostage) { $('rTitle').textContent = '打到小雪兔了'; $('rText').textContent = '小雪兔被打到會痛！換條路線繞過牠。'; }
      else if (state.hp <= 0) { $('rTitle').textContent = '愛心用完了'; $('rText').textContent = '小心反彈回來的子彈，還有敵人的反擊！'; }
      else { $('rTitle').textContent = '子彈用完了'; $('rText').textContent = `還剩 ${left} 個敵人。換個角度再試試！`; }
      $('rStars').innerHTML = '<i>★★★</i>';
      $('rNext').hidden = true;
      sfx.lose();
    }
    $('rMenu').textContent = galleryId ? '🌍 回玩家關卡' : customDef && qc && lvIdx === -2 ? '🛠 回編輯器' : '☰ 選關';
    if (galleryId) galleryResult(win);
    $('rRetry').classList.toggle('main', !win);
    $('result').hidden = false;
  }

  // ── 提示：用解題器找這個局面的下一發（在 Worker 裡算，畫面不會卡）──
  let hintWorker = null, hintId = 0;
  function worker() {
    if (!hintWorker) { hintWorker = new Worker('hint-worker.js'); hintWorker.onmessage = e => hintCb[e.data.id] && hintCb[e.data.id](e.data); }
    return hintWorker;
  }
  function hint() {
    if (phase !== 'aim') return;
    const id = ++hintId, lv = lvIdx, shots = shotsLeft, hdef = def;
    const st = { dead: [...state.dead], boom: [...state.boom], glass: [...state.glass], turn: state.turn, hp: state.hp, bossHp: state.bossHp.slice() };
    showTip('💡 想一想…', 20000);
    const done = plan => {
      if (id !== hintId || lv !== lvIdx || hdef !== def || phase !== 'aim' || shots !== shotsLeft) return;   // 局面已經變了
      if (!plan.length) { showTip('這個局面好像過不了了，按 ↻ 重來吧！', 4000); return; }
      hintAngle = plan[0].at; hintUsed = true;
      showTip(`💡 試試看 ${toShown(hintAngle).toFixed(1)}°（金色虛線）。用提示這關最多兩顆星。`, 6000);
    };
    try {
      worker();
      hintCb[id] = m => { delete hintCb[id]; done(m.plan); };
      hintWorker.postMessage({ id, def: hdef, st, shots });
    } catch (e) {                                    // 不支援 Worker：直接算
      setTimeout(() => { const s2 = Core.cloneState(state); done(Core.solve(world, s2, shots, { step: 0.25, minWin: 0.6, maxStates: 200 }).plan); }, 30);
    }
  }
  const hintCb = {};

  // ── 每日挑戰：ricochet:daily = { date, def, stars, streak, lastDone } ──
  let dailyDef = null;
  let daily = { date: '', def: null, stars: 0, streak: 0, lastDone: '' };
  try { const d = JSON.parse(localStorage.getItem('ricochet:daily')); if (d) daily = Object.assign(daily, d); } catch (e) {}
  const saveDaily = () => { try { localStorage.setItem('ricochet:daily', JSON.stringify(daily)); } catch (e) {} };
  const dstr = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => dstr(new Date());
  const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dstr(d); };
  function dailyDone(stars) {
    const t = today();
    if (daily.lastDone !== t) daily.streak = daily.lastDone === yesterday() ? daily.streak + 1 : 1;
    daily.lastDone = t; daily.stars = Math.max(daily.date === t ? daily.stars : 0, stars); daily.date = t;
    saveDaily();
  }
  function startDaily() {
    const t = today();
    if (daily.date === t && daily.def && daily.def.daily === t) { dailyDef = daily.def; audio(); load(-1); return; }
    $('mDaily').querySelector('small').textContent = '正在準備今天的關卡…';
    const go = def => {
      if (!def) { $('mDaily').querySelector('small').textContent = '今天的關卡產生失敗，晚點再試'; return; }
      if (daily.date !== t) daily.stars = 0;
      daily.date = t; daily.def = def; saveDaily();
      dailyDef = def; audio(); load(-1);
    };
    try { const id = ++hintId; worker(); hintCb[id] = m => { delete hintCb[id]; go(m.def); }; hintWorker.postMessage({ type: 'daily', id, date: t }); }
    catch (e) { setTimeout(() => go(window.RicoGen.daily(t)), 30); }
  }
  function dailyLabel() {
    const t = today(), done = daily.lastDone === t;
    const streak = daily.lastDone === t || daily.lastDone === yesterday() ? daily.streak : 0;
    $('mDaily').innerHTML = `<b>📅 每日挑戰</b><span>${t.slice(5).replace('-', '/')}</span><small>${done ? '今天完成了 ' + '★'.repeat(daily.stars) + '☆'.repeat(3 - daily.stars) + '，可以再挑戰三顆星' : '每天一關新的，大家都一樣'}${streak ? `・連續 ${streak} 天 🔥` : ''}</small>`;
  }
  $('mDaily').onclick = startDaily;


  // ── 線上：玩家關卡集、每日挑戰排行榜（/api/ricochet，要有網路；沒網路時顯示提示，遊戲其他部分照常）──
  const API = '/api/ricochet';
  let pid = '', nick = '';
  try {
    pid = localStorage.getItem('ricochet:pid') || '';
    if (!/^[a-z0-9-]{8,40}$/.test(pid)) { pid = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)).toLowerCase(); localStorage.setItem('ricochet:pid', pid); }
    nick = localStorage.getItem('ricochet:nick') || '';
  } catch (e) { pid = 'anon' + Math.random().toString(36).slice(2, 10); }
  const setNick = n => { nick = n.trim().slice(0, 10); try { localStorage.setItem('ricochet:nick', nick); } catch (e) {} };
  async function api(path, body) {
    let r;
    try { r = await fetch(API + path, body === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); }
    catch (e) { throw new Error('需要網路'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || '網路怪怪的，等一下再試');
    return j;
  }
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const secs = ms => (ms / 1000).toFixed(1) + ' 秒';

  // 玩家關卡集
  let galleryId = null, galleryAuthor = '', galleryLikes = 0, gSort = 'new', gPage = 0, gCount = 0;
  function showGallery() {
    phase = 'gallery'; bullet = null; galleryId = null;
    for (const id of ['menu', 'hud', 'ctrl', 'hint', 'tip', 'result', 'board']) $(id).hidden = true;
    $('gallery').hidden = false;
    loadGallery(true);
  }
  async function loadGallery(reset) {
    if (reset) { gPage = 0; gCount = 0; $('gList').innerHTML = ''; }
    $('gMsg').textContent = '載入中…'; $('gMore').hidden = true;
    try {
      const j = await api(gSort === 'mine' ? `/levels?mine=${pid}&page=${gPage}` : `/levels?sort=${gSort}&page=${gPage}`);
      for (const it of j.items) $('gList').appendChild(galleryCard(it, gSort === 'mine'));
      gCount += j.items.length; gPage++;
      $('gMore').hidden = gCount >= j.total;
      $('gMsg').textContent = j.total ? '' : gSort === 'mine' ? '你還沒有上傳過關卡。用「🛠 關卡編輯器」做一關吧！' : gSort === 'featured' ? '還沒有精選關卡。' : '還沒有人上傳關卡。用「🛠 關卡編輯器」做第一關吧！';
    } catch (e) { $('gMsg').textContent = '看不到玩家關卡：' + e.message; }
  }
  function galleryCard(it, mine) {
    const b = document.createElement('button'); b.className = 'gcard';
    const c = document.createElement('canvas'); c.width = 344; c.height = 248;
    thumb(c, it.def);
    b.appendChild(c);
    b.insertAdjacentHTML('beforeend', `<b>${esc(it.name)}</b><small>by ${esc(it.author)}　❤ ${it.likes}　過關 ${it.clears}/${it.plays}${mine && it.hidden ? '　（被檢舉，先藏起來了）' : ''}</small>`);
    if (it.featured) b.insertAdjacentHTML('beforeend', '<span class="badge">⭐ 精選</span>');
    if (mine) {
      const d = document.createElement('span'); d.className = 'del'; d.textContent = '🗑 刪除';
      d.onclick = async ev => {
        ev.stopPropagation();
        if (d.dataset.sure !== '1') { d.dataset.sure = '1'; d.textContent = '再按一次確定刪除'; return; }
        try { await api(`/levels/${it.id}/mydel`, { pid }); b.remove(); } catch (e) { d.textContent = e.message; }
      };
      b.appendChild(d);
    }
    b.onclick = () => playGallery(it);
    return b;
  }
  // 關卡縮圖：場景＋敵人／主角的小圓點
  function thumb(c, d) {
    try {
      const w = Core.build(d), g = c.getContext('2d'), M = Art.MARGIN, sc = c.width / (C.W + M * 2);
      const sceneC = Art.scene(d, w, d.theme || 'camp', 0.5, 3);
      g.drawImage(sceneC, 0, 0, c.width, c.height);
      g.setTransform(sc, 0, 0, sc, M * sc, M * sc);
      const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); };
      for (const m of w.movers) { const b2 = Core.moverBox(m, 0); g.fillStyle = '#5aa846'; g.fillRect(b2[0], b2[1], b2[2], b2[3]); }
      for (const gl of w.glass) { g.fillStyle = 'rgba(200,240,255,.8)'; g.fillRect(gl.box[0], gl.box[1], gl.box[2], gl.box[3]); }
      for (const r of w.rocks) dot(r.x, r.y, r.r, '#8a7d6e');
      for (const v of w.vents) dot(v.x, v.y, C.VENT_R, '#ff7a1f');
      for (const r of w.barrels) dot(r.x, r.y, 16, '#e8473c');
      for (const h of w.hostages) dot(h.x, h.y, 16, '#fff');
      for (const e of w.enemies) dot(e.x, e.y, e.r, e.type === 'boss' ? '#2c6a2a' : '#5bc36a');
      dot(w.player.x, w.player.y, 20, '#3f8de8');
    } catch (e) {}
  }
  function playGallery(it) {
    try { Core.build(it.def); } catch (e) { $('gMsg').textContent = '這一關的資料壞掉了'; return; }
    customDef = it.def; customDef.name = it.name; galleryId = it.id; galleryAuthor = it.author; galleryLikes = it.likes;
    $('gallery').hidden = true; audio(); load(-2);
  }
  function galleryResult(win) {
    api(`/levels/${galleryId}/play`, { cleared: win }).catch(() => {});
    const box = $('rExtra');
    box.innerHTML = `<button class="btn" id="xLike">❤ 喜歡這一關（${galleryLikes}）</button><br><small><a href="#" id="xReport">🚩 內容不適合小朋友？檢舉</a></small>`;
    $('xLike').onclick = async () => {
      $('xLike').disabled = true;
      try { const j = await api(`/levels/${galleryId}/like`, { pid }); galleryLikes = j.likes; $('xLike').textContent = j.already ? `❤ 按過讚了（${j.likes}）` : `❤ 謝謝！（${j.likes}）`; }
      catch (e) { $('xLike').textContent = e.message; }
    };
    $('xReport').onclick = async ev => {
      ev.preventDefault();
      try { await api(`/levels/${galleryId}/report`, { pid }); $('xReport').textContent = '收到了，謝謝你！'; } catch (e) { $('xReport').textContent = e.message; }
    };
  }

  // 每日挑戰排行榜
  let dailyT0 = 0;
  async function submitDaily(shots, ms) {
    const box = $('rExtra');
    const send = async () => {
      box.innerHTML = '<small>送出成績中…</small>';
      try {
        const j = await api(`/daily/${daily.date}`, { pid, name: nick, shots, ms });
        box.innerHTML = `<small>🏆 你用 ${shots} 發、${secs(ms)}，今天第 <b>${j.me ? j.me.rank : '?'}</b> 名（共 ${j.total} 人）</small><button class="btn" id="xBoard">看排行榜</button>`;
        $('xBoard').onclick = showBoard;
      } catch (e) { box.innerHTML = `<small>排行榜：${esc(e.message)}</small>`; }
    };
    if (nick) return send();
    box.innerHTML = `<div class="nick"><span>上排行榜的名字</span><input id="xNick" maxlength="10" placeholder="例如：小明"><button class="btn" id="xSend">送出</button></div><small>不要寫真實姓名喔！</small>`;
    $('xSend').onclick = () => { const v = $('xNick').value.trim(); if (!v) { $('xNick').focus(); return; } setNick(v); send(); };
  }
  async function showBoard() {
    const back = phase;
    $('board').hidden = false; $('bList').innerHTML = ''; $('bInfo').textContent = '載入中…'; $('bNick').value = nick;
    $('bClose').onclick = () => { $('board').hidden = true; if (back === 'menu') showMenu(); };
    try {
      const j = await api(`/daily/${daily.date || today()}?pid=${pid}`);
      $('bInfo').textContent = j.total ? `今天 ${j.total} 人挑戰。子彈越少越前面，一樣多就比時間。` + (j.me ? `你是第 ${j.me.rank} 名！` : '') : '今天還沒有人上榜，快來當第一名！';
      $('bList').innerHTML = j.top.map(r => `<li class="${r.me ? 'me' : ''}">${esc(r.name)}<span>${r.shots} 發・${secs(r.ms)}</span></li>`).join('');
    } catch (e) { $('bInfo').textContent = '看不到排行榜：' + e.message; }
  }
  $('bNickSave').onclick = () => { const v = $('bNick').value.trim(); if (v) { setNick(v); $('bNickSave').textContent = '✓'; setTimeout(() => ($('bNickSave').textContent = '存'), 1200); } };
  $('mGallery').onclick = showGallery;
  $('mBoard').onclick = showBoard;
  $('gBack').onclick = showMenu;
  $('gMore').onclick = () => loadGallery(false);
  $('gTabs').querySelectorAll('button').forEach(b => b.onclick = () => { gSort = b.dataset.s; $('gTabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); loadGallery(true); });

  // ── 選關畫面 ──
  function unlocked(i) { return i === 0 || (save.best[i - 1] || 0) > 0; }
  { const hm = $('howMenu'), pic = hm && window.RicoHow ? RicoHow.strip('shot') : null; if (pic) { pic.id = 'howMenu'; pic.hidden = true; hm.replaceWith(pic); } }
  function showMenu() {
    phase = 'menu'; bullet = null;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#f6efe0'; ctx.fillRect(0, 0, cv.width, cv.height);
    $('hud').hidden = true; $('ctrl').hidden = true; $('hint').hidden = true; $('tip').hidden = true; $('result').hidden = true; $('gallery').hidden = true; $('board').hidden = true;
    galleryId = null;
    const g = $('grid'); g.innerHTML = '';
    const next = LEVELS.findIndex((_, i) => !save.best[i]);
    WORLDS.forEach((W, wi) => {
      let got = 0; for (let i = W.from; i <= W.to; i++) got += save.best[i] || 0;
      const open = unlocked(W.from);
      const h = document.createElement('div');
      h.className = 'wh ' + W.theme + (open ? '' : ' lock');
      h.innerHTML = `<b>第 ${wi + 1} 世界</b>${W.name}<span>★ ${got} / ${(W.to - W.from + 1) * 3}</span>`;
      g.appendChild(h);
      for (let i = W.from; i <= W.to; i++) {
        const L = LEVELS[i], b = document.createElement('button');
        const st = save.best[i] || 0, op = unlocked(i);
        b.className = 'lv ' + W.theme + (op ? '' : ' lock') + (i === next && op ? ' next' : '');
        b.innerHTML = `<div class="n">${wi + 1}-${i - W.from + 1}</div><div class="nm">${L.name}</div><div class="st">${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i></div>`;
        if (op) b.onclick = () => { audio(); load(i); };
        g.appendChild(b);
      }
    });
    $('menu').hidden = false;
    // 選關上面的圖解（拖曳瞄準 → 按發射 → 反彈打中）：剛開始玩（星星還不到 6 顆）時才顯示
    const hm = $('howMenu'); if (hm) { hm.hidden = totalStars() >= 6; if (window.HowStrip) HowStrip.wake(); }
    dailyLabel();
    $('mMute').textContent = muted ? '🔇 聲音關' : '🔊 聲音開';
    // 捲到下一關
    const nx = g.querySelector('.next');
    // 捲到下一關；剛開始玩（星星還不到 6 顆）停在最上面，標題下的圖解才看得到
    if (totalStars() < 6) $('menu').scrollTop = 0; else if (nx && nx.scrollIntoView) setTimeout(() => nx.scrollIntoView({ block: 'center' }), 0);
  }

  // ── 衣櫃 ──
  let cTab = 'hat';
  const TAB_NAMES = { hat: '帽子', gun: '槍', shirt: '衣服', trail: '子彈軌跡' };
  function showCloset() {
    phase = 'closet';
    $('menu').hidden = true; $('closet').hidden = false;
    renderCloset();
  }
  function renderCloset() {
    const stars = totalStars();
    $('cStars').textContent = `你有 ★ ${stars} 顆星星。過關拿越多星星，解鎖越多裝扮！`;
    $('cTabs').innerHTML = '';
    for (const k in TAB_NAMES) {
      const b = document.createElement('button'); b.textContent = TAB_NAMES[k]; b.className = k === cTab ? 'on' : '';
      b.onclick = () => { cTab = k; renderCloset(); }; $('cTabs').appendChild(b);
    }
    $('cItems').innerHTML = '';
    for (const [id, name, need] of Art.WARDROBE[cTab]) {
      const b = document.createElement('button'), open = stars >= need;
      b.className = (look[cTab] === id ? 'on' : '') + (open ? '' : ' lock');
      b.innerHTML = `${name}<small>${open ? (look[cTab] === id ? '穿著中' : '可以換') : '🔒 ★' + need}</small>`;
      if (open) b.onclick = () => { look[cTab] = id; try { localStorage.setItem('ricochet:look', JSON.stringify(look)); } catch (e) {} sfx.tick(); renderCloset(); };
      $('cItems').appendChild(b);
    }
  }
  const pcv = $('cPrev'), pctx = pcv.getContext('2d');
  let demoB = null;
  function drawCloset(dt) {
    const k = Math.min(2, window.devicePixelRatio || 1);
    if (pcv.width !== 360 * k) { pcv.width = 360 * k; pcv.height = 150 * k; }
    pctx.setTransform(k, 0, 0, k, 0, 0); pctx.clearRect(0, 0, 360, 150);
    Art.use(pctx, false);
    // 示範：每隔一下開一槍，讓你看軌跡
    if (!demoB || demoB.x > 380) demoB = { x: 95, y: 92, hist: [], t0: time };
    demoB.x += dt * 260; demoB.y = 92 - Math.sin((demoB.x - 95) / 60) * 18;
    demoB.hist.push([demoB.x, demoB.y]); if (demoB.hist.length > 14) demoB.hist.shift();
    if (demoB.hist.length > 1) trailArt(pctx, demoB.hist, look.trail, time);
    pctx.fillStyle = '#fff6cf'; pctx.beginPath(); pctx.arc(demoB.x, demoB.y, 6, 0, 7); pctx.fill();
    Art.hero(60, 100, 8, Object.assign({ t: time, recoil: Math.max(0, 1 - (time - demoB.t0) * 6), mood: 'idle', blink: (time % 4.2) < 0.13 }, look));
  }
  $('mCloset').onclick = showCloset;
  $('cDone').onclick = () => { $('closet').hidden = true; showMenu(); };

  // ── 操作 ──
  function setAngle(a, quiet) {
    const na = Math.round(norm(a) * 10) / 10;
    if (na !== angle) { angle = na; if (!quiet) sfx.tick(); refresh(); }
  }
  function aimAt(sx, sy) {
    const p = toWorld(sx, sy);
    const dx = p.x - world.player.x, dy = p.y - world.player.y;
    if (dx * dx + dy * dy < 16) return;
    setAngle(Math.atan2(-dy, dx) * 180 / Math.PI, true);
  }
  let dragging = false;
  cv.addEventListener('pointerdown', e => {
    if (phase !== 'aim') return;
    dragging = true; cv.setPointerCapture(e.pointerId); aimAt(e.clientX, e.clientY);
    $('tip').classList.add('dim');      // 瞄準時提示變淡，看得到下面的場地
  });
  cv.addEventListener('pointermove', e => { if (dragging && phase === 'aim') aimAt(e.clientX, e.clientY); });
  const endDrag = () => { dragging = false; $('tip').classList.remove('dim'); };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);

  // 微調按鈕：點一下 0.2°，按住越轉越快
  function holdButton(el, dir) {
    let t1 = 0, t2 = 0, n = 0;
    const step = () => { n++; setAngle(angle + dir * (n > 25 ? 2 : n > 10 ? 1 : 0.2)); };
    const stop = () => { clearTimeout(t1); clearInterval(t2); el.classList.remove('on'); };
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); if (phase !== 'aim') return; audio();
      n = 0; step(); el.classList.add('on');
      t1 = setTimeout(() => { t2 = setInterval(step, 70); }, 380);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(k => el.addEventListener(k, stop));
  }
  holdButton($('bCCW'), +1);
  holdButton($('bCW'), -1);
  $('fire').onclick = fire;
  $('bRetry').onclick = () => load(lvIdx);
  $('bHint').onclick = hint;
  const backOut = () => (galleryId ? showGallery() : customDef && qc ? toEditor() : showMenu());
  $('bMenu').onclick = () => backOut();
  $('bMute').onclick = $('mMute').onclick = () => { muted = !muted; try { localStorage.setItem('ricochet:mute', muted ? '1' : '0'); } catch (e) {} refresh(); $('mMute').textContent = muted ? '🔇 聲音關' : '🔊 聲音開'; };
  $('rMenu').onclick = () => backOut();
  $('rRetry').onclick = () => load(lvIdx);
  $('rNext').onclick = () => load(Math.min(lvIdx + 1, LEVELS.length - 1));

  addEventListener('keydown', e => {
    if (phase === 'menu') { if (e.key === 'Escape') location.href = '../index.html'; return; }
    if (phase === 'gallery') { if (e.key === 'Escape') showMenu(); return; }
    if (phase === 'closet') { if (e.key === 'Escape' || e.key === 'Enter') $('cDone').click(); return; }
    if (phase === 'result') {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (!$('rNext').hidden ? $('rNext') : $('rRetry')).click(); }
      else if (e.key === 'r' || e.key === 'R') load(lvIdx);
      else if (e.key === 'Escape') backOut();
      return;
    }
    const fine = e.shiftKey ? 0.1 : 0.5;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); if (phase === 'aim') setAngle(angle + fine); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); if (phase === 'aim') setAngle(angle - fine); }
    else if (e.key === ' ' || e.key === 'Enter' || e.key === 'f' || e.key === 'F') { e.preventDefault(); fire(); }
    else if (e.key === 'h' || e.key === 'H') hint();
    else if (e.key === 'r' || e.key === 'R') load(lvIdx);
    else if (e.key === 'Escape') backOut();
  });
  addEventListener('resize', () => { layout(); refresh(); });

  // ── 更新 ──
  function update(dt) {
    if (bullet) {
      Core.advance(world, bullet, C.SPEED * dt, state, onEvent);
      trail.push([bullet.x, bullet.y]);
      if (trail.length > 14) trail.shift();
      // 傳送：軌跡斷開
      const P = bullet.path; if (P.length >= 2 && P[P.length - 2] === null) trail = [[bullet.x, bullet.y]];
      if (bullet.dead) {
        const mine = bullet.owner === 'player';
        bullet = null;
        if (mine && phase === 'shot') afterShot();
      }
    } else if (trail.length) trail.shift();
    if (phase === 'enemy') enemyStep(dt);
    for (const f of fx) {
      f.life -= dt;
      if (f.t === 'p' || f.t === 'shard') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.9; f.vy *= 0.9; if (f.rot != null) f.rot += f.vr * dt; }
    }
    fx = fx.filter(f => f.life > 0);
    for (let i = 0; i < enemyAnim.length; i++) { if (enemyAnim[i] >= 0) enemyAnim[i] += dt; if (hurtT[i] >= 0) hurtT[i] += dt; }
    for (let i = 0; i < hostAnim.length; i++) if (hostAnim[i] >= 0) hostAnim[i] += dt;
    shake = Math.max(0, shake - dt * 40);
    hero.recoil = Math.max(0, hero.recoil - dt * 7);
    if (hero.mood === 'ouch') { hero.moodT -= dt; if (hero.moodT <= 0 && phase !== 'over') hero.mood = 'idle'; }
  }

  // ── 繪圖 ──
  let sceneCv = null, sceneKey = '', bgCv = null, bgKey = '';
  const forceTheme = new URLSearchParams(location.search).get('theme');   // 測試用：?theme=ice
  const themeOf = () => forceTheme || (def && def.theme) || 'camp';
  function ensureCaches() {
    const res = Math.min(3, Math.max(1, Math.ceil(s * dpr * 2) / 2));
    const sk = lvIdx + '|' + (def.daily || '') + '|' + res + '|' + themeOf();
    if (sk !== sceneKey) { sceneKey = sk; sceneCv = Art.scene(def, world, themeOf(), res, lvIdx * 13 + 7); }
    const bk = vw + 'x' + vh + '|' + dpr + '|' + themeOf();
    if (bk !== bgKey) { bgKey = bk; bgCv = Art.backdrop(themeOf(), vw, vh, dpr, 11); }
  }
  const ease = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  // 畫面上的位置（回合之間有移動動畫）
  function shownEnemyPos(e) {
    const b = Core.enemyPos(world, e, state.turn);
    if (moveT >= 1 || !e.path) return b;
    const a = Core.enemyPos(world, e, prevTurn), k = ease(moveT);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  }
  function shownMoverBox(m) {
    const b = Core.moverBox(m, state.turn);
    if (moveT >= 1) return b;
    const a = Core.moverBox(m, prevTurn), k = ease(moveT);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, b[2], b[3]];
  }
  function shieldAt(e, x, y) {
    const P = Core.shieldPts(world, e, state.turn), [px, py] = Core.enemyPos(world, e, state.turn);
    return P.map(q => [q[0] + x - px, q[1] + y - py]);
  }
  function polyBox(P) { const xs = P.map(q => q[0]), ys = P.map(q => q[1]); const x = Math.min(...xs), y = Math.min(...ys); return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]; }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!world) { ctx.fillStyle = '#e9dfc8'; ctx.fillRect(0, 0, vw, vh); return; }
    ensureCaches();
    ctx.drawImage(bgCv, 0, 0, vw, vh);
    const sx = shake ? (Math.random() - 0.5) * shake : 0, sy = shake ? (Math.random() - 0.5) * shake : 0;
    setWorldTransform(sx, sy);
    Art.use(ctx, portrait);
    const MG = Art.MARGIN, th = themeOf();
    ctx.fillStyle = 'rgba(20,10,30,.25)'; Art.rr(ctx, -MG + 6, -MG + 10, C.W + MG * 2, C.H + MG * 2, 14); ctx.fill();
    ctx.drawImage(sceneCv, -MG, -MG, C.W + MG * 2, C.H + MG * 2);
    const aiming = phase === 'aim';
    // 傳送門
    world.portals.forEach((p, k) => { Art.portal(p.a[0], p.a[1], portalColor(k), time, 0); Art.portal(p.b[0], p.b[1], portalColor(k), time, 1); });
    // 會動的牆（瞄準時顯示下一回合的位置）
    for (const m of world.movers) {
      if (aiming) Art.moverGhost(Core.moverBox(m, state.turn + 1));
      Art.mover(shownMoverBox(m), th, m.kind, m.path.some(q => Math.abs(q[0]) > Math.abs(q[1])));
    }
    // 方向泡泡
    world.bubbles.forEach(m => Art.bubble(m.c[0], m.c[1], Core.bubbleDir(m, state.turn), m.step && aiming ? Core.bubbleDir(m, state.turn + 1) : null, time + m.i));
    // 隕石、能量門
    world.rocks.forEach(r => Art.rock(r.x, r.y, r.r, r.i + lvIdx));
    // 岩漿池冒泡、火山口（上面的數字是再打幾發就噴發）
    world.polys.forEach((p, k) => { if (p.lava) Art.lava(polyBox(p.pts), time, k); });
    world.vents.forEach(v => Art.vent(v.x, v.y, phase === 'over' ? 0 : Core.turnsUntilErupt(world, state, v.i), time + v.i, C.ERUPT_R));
    world.gates.forEach(g => Art.gate(g.box, Core.gateOn(g, state.turn), Core.gateOn(g, state.turn + 1), time + g.i));
    // 轉轉鏡（瞄準時顯示下一回合的角度）
    for (const m of world.spinners) {
      if (aiming) Art.spinnerGhost(Core.spinnerSeg(m, state.turn + 1));
      let seg = Core.spinnerSeg(m, state.turn);
      if (moveT < 1) { const a0 = Core.spinnerSeg(m, prevTurn); const k = ease(moveT); const ang = (m.a + m.step * (prevTurn + (state.turn - prevTurn) * k)) * Math.PI / 180, dx = Math.cos(ang) * m.len / 2, dy = -Math.sin(ang) * m.len / 2; seg = [m.c[0] - dx, m.c[1] - dy, m.c[0] + dx, m.c[1] + dy]; void a0; }
      Art.spinner(seg, m.c, m.step, time + m.i);
    }
    // 玻璃
    for (const g of world.glass) if (!state.glass.has(g.i)) Art.glass(g.box, time);
    for (const r of world.barrels) if (!state.boom.has(r.i)) Art.barrel(r.x, r.y, time + r.i);
    world.hostages.forEach(h => Art.hostage(h.x, h.y, { t: time + h.i, hurt: hostAnim[h.i], happy: phase === 'over' && hero.mood === 'win', scared: !!bullet }));
    // 敵人：先畫倒下的，再畫活著的
    const lp = world.player;
    for (const pass of [0, 1]) for (const e of world.enemies) {
      const t = enemyAnim[e.i];
      if ((t >= 0) !== (pass === 0)) continue;
      const [x, y] = t >= 0 ? (deadPos[e.i] || Core.enemyPos(world, e, state.turn)) : shownEnemyPos(e);
      if (pass === 1 && aiming && e.path) Art.walkGhost(Core.enemyPos(world, e, state.turn + 1), [x, y]);
      const kd = knock[e.i] || [0, 0];
      const L = Math.hypot(lp.x - x, lp.y - y) || 1;
      Art.enemy(x, y, looks[e.i], {
        t: time, dead: t, kx: kd[0], ky: kd[1], lookX: (lp.x - x) / L, lookY: (lp.y - y) / L, scared: !!bullet && bullet.owner === 'player',
        type: e.type, shield: e.face != null && t < 0 ? shieldAt(e, x, y) : null, hp: state.bossHp[e.i], maxHp: e.hp, hurt: hurtT[e.i], cd: e.every && t < 0 ? Core.turnsUntilFire(world, state, e.i) : 0, heal: e.heal && t < 0 ? Core.turnsUntilHeal(world, state, e.i) : 0, hidden: Core.crabHidden(e, state.turn), hideNext: e.hide && aiming && !Core.crabHidden(e, state.turn) && Core.crabHidden(e, state.turn + 1), moving: moveT < 1 && !!e.path,
      });
    }
    // 射手的警告線：下一發就會開槍的
    if (aiming) for (const e of world.enemies) {
      if (state.dead.has(e.i) || !e.every || Core.turnsUntilFire(world, state, e.i) !== 1) continue;
      // 敵人是在「下一回合」開槍：用下一回合的位置和牆來預測
      const ns = Core.cloneState(state); ns.turn++;
      const from = Core.enemyPos(world, e, ns.turn);
      const r = Core.aimPath(world, Core.enemyAim(world, ns, e.i), e.smart ? 3 : 1, 120, ns, from, e.i);
      drawPath(r.segs, '#ff3b3b', 4, [8, 7], 0.8);
    }
    if (aiming && world.enemies.some(e => e.heal && !state.dead.has(e.i) && Core.turnsUntilHeal(world, state, e.i) === 1)) {
      const ns = Core.cloneState(state); Core.enemyTurn(world, ns);
      for (const [h, j] of world.lastRevives) {
        const a = Core.enemyPos(world, world.enemies[h], ns.turn), b = deadPos[j] || Core.enemyPos(world, world.enemies[j], ns.turn);
        drawPath([[a, b]], '#3fcf8e', 4, [6, 7], 0.85);
      }
      world.lastRevives = [];
    }
    if (aiming && hintAngle != null) drawPath(Core.aimPath(world, hintAngle, 2, 120, state).segs, '#ffc23d', 5, [3, 9], 0.9);
    if (aiming) drawAim();
    if (aiming || phase === 'shot') Art.protractor(lp.x, lp.y, shownAngle(), portrait ? Math.PI / 2 : 0);
    Art.hero(lp.x, lp.y, shownAngle(), Object.assign({ t: time, recoil: hero.recoil, mood: hero.mood, blink: (time % 4.2) < 0.13 }, look));
    drawTrail();
    if (bullet) drawBullet(bullet.x, bullet.y, bullet.owner !== 'player');
    drawFx();
  }
  function drawPath(segs, color, w, dash, alpha) {
    ctx.save(); ctx.lineCap = 'round'; ctx.setLineDash(dash); ctx.lineDashOffset = -(time * 40) % (dash[0] + dash[1]);
    ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = w;
    for (const P of segs) { if (P.length < 2) continue; ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.stroke(); }
    ctx.restore();
  }
  function drawAim() {
    const segs = Core.aimPath(world, angle, 1, 150, state).segs;
    ctx.save(); ctx.lineCap = 'round';
    const dash = 14, gap = 10, off = -(time * 60) % (dash + gap);
    let n = 0;
    segs.forEach((P, si) => {
      for (let i = 1; i < P.length; i++, n++) {
        const a = P[i - 1], b = P[i], last = si === segs.length - 1 && i === P.length - 1 && n > 0;
        ctx.globalAlpha = last ? 0.5 : 0.95;
        ctx.setLineDash([dash, gap]); ctx.lineDashOffset = off;
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = last ? 6 : 8;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        ctx.strokeStyle = '#ef4b3f'; ctx.lineWidth = last ? 3 : 4;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        if (!last && (i < P.length - 1 || si === segs.length - 1)) {
          ctx.setLineDash([]); ctx.globalAlpha = 1;
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b[0], b[1], 8, 0, 7); ctx.fill();
          ctx.fillStyle = '#ef4b3f'; ctx.beginPath(); ctx.arc(b[0], b[1], 5, 0, 7); ctx.fill();
        }
      }
    });
    ctx.restore();
  }
  function drawTrail() {
    if (trail.length < 2) return;
    const enemy = bullet && bullet.owner !== 'player';
    trailArt(ctx, trail, enemy ? 'enemy' : look.trail, time);
  }
  // 子彈軌跡（換裝可以換樣式）。P：由舊到新的點
  function trailArt(c, P, kind, t) {
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    const n = P.length;
    if (kind === 'gold' || kind === 'enemy' || kind === 'rainbow' || kind === 'fire') {
      for (let i = 1; i < n; i++) {
        const k = i / n;
        let glow = '#fff3b0', core = '#ffab3d';
        if (kind === 'enemy') { glow = '#ffb0b0'; core = '#e8473c'; }
        else if (kind === 'rainbow') { const h = (i * 26 + t * 200) % 360; glow = `hsl(${h},100%,85%)`; core = `hsl(${h},90%,55%)`; }
        else if (kind === 'fire') { glow = i % 2 ? '#ffd36b' : '#ff8a3d'; core = k > 0.6 ? '#fff1a8' : '#ff4b2b'; }
        const wob = kind === 'fire' ? Math.sin(t * 40 + i) * 2 : 0;
        c.globalAlpha = k * 0.35; c.strokeStyle = glow; c.lineWidth = 4 + k * (kind === 'fire' ? 18 : 12) + wob;
        c.beginPath(); c.moveTo(P[i - 1][0], P[i - 1][1]); c.lineTo(P[i][0], P[i][1]); c.stroke();
        c.globalAlpha = k * 0.9; c.strokeStyle = core; c.lineWidth = 2 + k * 5;
        c.beginPath(); c.moveTo(P[i - 1][0], P[i - 1][1]); c.lineTo(P[i][0], P[i][1]); c.stroke();
      }
    } else {
      for (let i = 0; i < n; i += 2) {
        const k = (i + 1) / n, [x, y] = P[i];
        c.globalAlpha = k;
        if (kind === 'hearts') { c.fillStyle = '#ff5c8a'; Art.use(c, c === ctx && portrait); Art.upright(x, y, () => { const r = 3 + k * 4; c.beginPath(); c.moveTo(0, r * 0.9); c.bezierCurveTo(-r * 1.6, -r * 0.2, -r * 0.7, -r * 1.3, 0, -r * 0.45); c.bezierCurveTo(r * 0.7, -r * 1.3, r * 1.6, -r * 0.2, 0, r * 0.9); c.fill(); }); }
        else if (kind === 'stars') { c.fillStyle = i % 4 ? '#ffd34d' : '#fff'; c.save(); c.translate(x, y); c.rotate(t * 4 + i); Art.use(c, c === ctx && portrait); Art.star(0, 0, 3 + k * 5); c.restore(); }
        else if (kind === 'bubble') { c.strokeStyle = '#7fd6ff'; c.lineWidth = 2; c.beginPath(); c.arc(x + Math.sin(i + t * 5) * 3, y, 2 + k * 6, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x - 1.5, y - 1.5, 1.2, 0, 7); c.fill(); }
      }
    }
    c.restore();
  }
  function drawBullet(x, y, enemy) {
    const g = ctx.createRadialGradient(x, y, 1, x, y, 16);
    g.addColorStop(0, enemy ? 'rgba(255,150,150,.9)' : 'rgba(255,240,170,.9)'); g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fill();
    ctx.fillStyle = enemy ? '#ff6b5e' : '#fff6cf'; ctx.beginPath(); ctx.arc(x, y, C.BULLET_R + 1.5, 0, 7); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = enemy ? '#8f1f17' : '#d0841a'; ctx.stroke();
  }
  function drawFx() {
    for (const f of fx) {
      const k = f.life / f.max;
      if (f.t === 'p') { ctx.globalAlpha = Math.min(1, k * 1.5); ctx.fillStyle = f.color; ctx.beginPath(); ctx.arc(f.x, f.y, 1.5 + 3 * k, 0, 7); ctx.fill(); }
      else if (f.t === 'shard') {
        ctx.globalAlpha = Math.min(1, k * 1.6); ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
        ctx.fillStyle = 'rgba(210,240,255,.9)'; ctx.strokeStyle = 'rgba(90,170,220,.9)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, -f.sz); ctx.lineTo(f.sz * 0.7, f.sz * 0.5); ctx.lineTo(-f.sz * 0.6, f.sz * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      else if (f.t === 'smoke') { ctx.globalAlpha = k * 0.5; ctx.fillStyle = '#6b6478'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.6 - k * 0.6), 0, 7); ctx.fill(); }
      else if (f.t === 'boom') {
        const q = 1 - k, BR = f.r || C.BLAST_R;
        ctx.globalAlpha = k; const g = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, BR * (0.5 + q * 0.6));
        g.addColorStop(0, '#fff6c0'); g.addColorStop(0.4, '#ffb347'); g.addColorStop(0.8, 'rgba(239,75,63,.7)'); g.addColorStop(1, 'rgba(239,75,63,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, BR * (0.5 + q * 0.6), 0, 7); ctx.fill();
        ctx.globalAlpha = k * 0.9; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5 * k + 1; ctx.beginPath(); ctx.arc(f.x, f.y, BR * (0.3 + q * 0.8), 0, 7); ctx.stroke();
      } else if (f.t === 'ring') {
        ctx.globalAlpha = k; ctx.strokeStyle = f.color || '#fff'; ctx.lineWidth = 4 * k + 1; ctx.beginPath(); ctx.arc(f.x, f.y, (f.r || 20) + (1 - k) * 26, 0, 7); ctx.stroke();
      } else if (f.t === 'flash') {
        ctx.globalAlpha = k; ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(f.x, f.y, 16 * (0.6 + k), 0, 7); ctx.fill();
        ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(f.x, f.y, 8 * k + 2, 0, 7); ctx.fill();
      } else if (f.t === 'word') { ctx.globalAlpha = 1; Art.comic(f.x, f.y, f.text, 1 - k, f.color); }
      ctx.globalAlpha = 1;
    }
  }

  // 選關畫面上方的小橫幅：阿彈對上三隻哥布林
  const bcv = $('banner'), bctx = bcv.getContext('2d');
  const bLooks = [0, 1, 2].map(i => Art.enemyLook(i, 42));
  function drawBanner() {
    const k = Math.min(2, window.devicePixelRatio || 1);
    if (bcv.width !== 420 * k) { bcv.width = 420 * k; bcv.height = 120 * k; }
    bctx.setTransform(k, 0, 0, k, 0, 0); bctx.clearRect(0, 0, 420, 120);
    Art.use(bctx, false);
    const aim = 8 + Math.sin(time * 1.3) * 10;
    bctx.save(); bctx.setLineDash([8, 7]); bctx.lineDashOffset = -time * 40; bctx.strokeStyle = 'rgba(239,75,63,.6)'; bctx.lineWidth = 3;
    bctx.beginPath(); bctx.moveTo(95, 78); bctx.lineTo(215, 14); bctx.lineTo(330, 70); bctx.stroke(); bctx.restore();
    bctx.fillStyle = '#ef4b3f'; bctx.beginPath(); bctx.arc(215, 14, 4, 0, 7); bctx.fill();
    Art.hero(70, 82, aim, Object.assign({ t: time, recoil: 0, mood: 'idle', blink: (time % 4.2) < 0.13 }, look));
    [[300, 84], [345, 66], [385, 90]].forEach(([x, y], i) => Art.enemy(x, y, bLooks[i], { t: time + i, dead: -1, lookX: -1, lookY: 0 }));
  }

  // ── 主迴圈 ──
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    time += dt;
    if (playing()) update(dt);
    else for (let i = 0; i < enemyAnim.length; i++) if (enemyAnim[i] >= 0) enemyAnim[i] += dt;
    if (phase === 'menu') drawBanner(); else if (phase === 'closet') drawCloset(dt); else draw();
    requestAnimationFrame(frame);
  }
  layout();
  showMenu();
  // 自訂關卡（關卡編輯器的試玩、分享連結）：?custom=<編碼>
  let customDef = null;
  const qc = new URLSearchParams(location.search).get('custom');
  if (qc) {
    try {
      customDef = JSON.parse(decodeURIComponent(escape(atob(qc.replace(/-/g, '+').replace(/_/g, '/')))));
      Core.build(customDef);
      customDef.shots = Math.max(1, Math.min(8, customDef.shots | 0 || 3)); customDef.par = Math.max(1, customDef.par | 0 || 1);
    } catch (e) { customDef = null; }
  }
  const toEditor = () => { location.href = 'editor.html#' + qc; };
  if (customDef) {
    $('bMenu').title = '回關卡編輯器'; $('bMenu').textContent = '🛠'; $('rMenu').textContent = '🛠 回編輯器';
    load(-2);
  }
  // 分享的玩家關卡：?level=ID
  const ql = new URLSearchParams(location.search).get('level');
  if (ql && /^[0-9A-Z]{6}$/.test(ql)) api('/levels/' + ql).then(playGallery).catch(e => { showMenu(); $('mGallery').querySelector('small').textContent = '找不到分享的關卡：' + e.message; });
  // 網址帶 ?lv=3 直接進第 3 關（測試用）
  const q = new URLSearchParams(location.search).get('lv');
  if (q && LEVELS[+q - 1]) load(+q - 1);
  requestAnimationFrame(frame);

  // 給測試用
  window.__rico = {
    showGallery, showBoard, get galleryId() { return galleryId; },
    startDaily, get daily() { return daily; },
    get angle() { return angle; }, setAngle: a => setAngle(a, true), fire, load, hint,
    get phase() { return phase; }, get mode() { return phase === 'result' ? 'result' : phase === 'menu' ? 'menu' : 'play'; },
    get dead() { return state && state.dead.size; }, get shotsLeft() { return shotsLeft; }, get hp() { return state && state.hp; }, get hintAngle() { return hintAngle; },
  };
})();
