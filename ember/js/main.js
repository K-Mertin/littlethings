// 燼燈 · 主流程：畫面切換、音效、篝火、對話、主迴圈
(() => {
'use strict';
const EM = window.EM;
const { T } = EM;
const $ = id => document.getElementById(id);
const STEP = 1 / 120;
let mode = 'title';   // title | play | map | travel | pause | dialog | finale | ending
let save = EM.loadSave();

// ───────────── 音效（WebAudio 合成） ─────────────
let ac = null, master = null, musicNodes = null;
function audio() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination); } catch (e) { ac = null; } }
  if (ac && ac.state === 'suspended') ac.resume();
  return ac;
}
function muted() { return EM.G ? EM.G.save.mute : (save && save.mute); }
function tone(f, d, type = 'sine', v = 0.12, f2 = null, delay = 0) {
  if (EM.FAST || muted() || !audio()) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g).connect(master); o.start(t); o.stop(t + d + 0.03);
}
function noise(d, v = 0.12, hp = 800, delay = 0) {
  if (EM.FAST || muted() || !audio()) return;
  const t = ac.currentTime + delay, n = Math.floor(ac.sampleRate * d), buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = v;
  s.connect(f).connect(g).connect(master); s.start(t);
}
const SFX = {
  jump: () => tone(300, 0.1, 'triangle', 0.06, 520), djump: () => { tone(420, 0.14, 'triangle', 0.07, 900); noise(0.1, 0.04, 3000); },
  walljump: () => { tone(260, 0.1, 'square', 0.04, 500); noise(0.06, 0.05, 2000); }, dash: () => noise(0.2, 0.1, 1200),
  land: () => noise(0.06, 0.05, 300), slash: () => noise(0.09, 0.07, 3500), hit: () => { tone(160, 0.08, 'square', 0.08, 80); noise(0.05, 0.08, 1500); },
  hitboss: () => { tone(120, 0.1, 'square', 0.09, 60); noise(0.06, 0.1, 1200); }, kill: () => { tone(90, 0.25, 'sawtooth', 0.07, 40); noise(0.2, 0.08, 600); },
  clang: () => { tone(1400, 0.12, 'square', 0.04, 900); tone(2100, 0.1, 'triangle', 0.03); }, parry: () => tone(1800, 0.08, 'triangle', 0.05, 2400),
  hurt: () => { tone(200, 0.25, 'sawtooth', 0.09, 70); noise(0.15, 0.1, 400); }, die: () => tone(300, 1.2, 'sine', 0.12, 40),
  heal: () => [523, 659, 784].forEach((f, i) => tone(f, 0.25, 'sine', 0.06, null, i * 0.06)), pogo: () => tone(500, 0.08, 'triangle', 0.06, 800),
  bounce: () => tone(200, 0.25, 'sine', 0.1, 600), splash: () => noise(0.25, 0.08, 600), swim: () => noise(0.08, 0.03, 900),
  spit: () => tone(300, 0.12, 'sawtooth', 0.04, 600), charge: () => tone(120, 0.3, 'sawtooth', 0.06, 220), thud: () => { tone(70, 0.2, 'sine', 0.15, 40); noise(0.1, 0.08, 200); },
  crumble: () => noise(0.2, 0.06, 400), break: () => { noise(0.4, 0.12, 300); tone(80, 0.3, 'sine', 0.1, 40); },
  item: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.35, 'triangle', 0.06, null, i * 0.08)),
  ability: () => [262, 392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.6, 'triangle', 0.06, null, i * 0.1)),
  rest: () => [330, 392, 494].forEach((f, i) => tone(f, 0.8, 'sine', 0.05, null, i * 0.15)),
  bossintro: () => { tone(55, 1.4, 'sawtooth', 0.08, 50); noise(0.8, 0.05, 200); }, bossdie: () => { tone(80, 1.6, 'sawtooth', 0.1, 30); noise(1.2, 0.12, 200); },
  leap: () => noise(0.15, 0.06, 800), slam: () => { tone(60, 0.35, 'sine', 0.18, 30); noise(0.25, 0.12, 150); },
  bossdash: () => noise(0.3, 0.1, 900), bossslash: () => noise(0.12, 0.09, 2500), roar: () => tone(90, 0.7, 'sawtooth', 0.07, 60),
  summon: () => tone(600, 0.4, 'sine', 0.05, 300), burrow: () => noise(0.6, 0.06, 200), emerge: () => noise(0.4, 0.08, 300),
  orb: () => tone(700, 0.3, 'sine', 0.05, 1000), zap: () => { noise(0.3, 0.08, 3000); tone(1200, 0.25, 'square', 0.03, 300); },
  page: () => tone(800, 0.06, 'triangle', 0.04), ui: () => tone(660, 0.06, 'triangle', 0.04),
  glide: () => { noise(0.22, 0.035, 1800); tone(520, 0.16, 'sine', 0.025, 700); }, moon: () => { tone(980, 0.16, 'triangle', 0.035, 1500); noise(0.08, 0.03, 4000); },
  kite: () => tone(1300, 0.16, 'triangle', 0.035, 1700), chime: () => [1568, 1760, 1568, 1976].forEach((f, i) => tone(f, 0.16, 'sine', 0.03, null, i * 0.18)), ring: () => { tone(880, 0.7, 'sine', 0.07); tone(1320, 0.5, 'sine', 0.035); },
  screech: () => { tone(900, 0.32, 'sawtooth', 0.035, 1500); tone(700, 0.3, 'triangle', 0.04, 1200, 0.05); }, feather: () => noise(0.1, 0.05, 3200), gust: () => { noise(1.6, 0.1, 500); noise(1.2, 0.05, 1500, 0.3); },
  heart: () => { tone(58, 0.3, 'sine', 0.2, 40); tone(52, 0.34, 'sine', 0.15, 36, 0.24); },
  lampin: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 1.4, 'sine', 0.05, null, i * 0.12)); noise(0.9, 0.04, 2500); },
  bloom: () => { [131, 196, 262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, 2.6, i < 2 ? 'triangle' : 'sine', 0.05, null, i * 0.55)); },
  souls: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, 2, 'sine', 0.025, null, i * 0.34)),
  warp: () => { [784, 659, 523, 392].forEach((f, i) => tone(f, 0.4, 'sine', 0.05, null, i * 0.07)); noise(0.5, 0.04, 2500); },
};
EM.sfx = k => { const f = SFX[k]; if (f) f(); };
// 環境音：每一區一組低音
const DRONE = { A: [55, 82.4], B: [61.7, 92.5], C: [49, 73.4], D: [41.2, 61.7], T: [46.2, 69.3], S: [73.4, 110, 164.8] };
let curMusic = '';
EM.music = function (kind) {
  if (EM.FAST || !EM.G) return;
  const area = EM.G.W.rooms[EM.G.roomIdx].area;
  const key = kind === 'boss' ? 'boss' : area;
  if (key === curMusic) return;
  curMusic = key;
  if (!audio()) return;
  if (musicNodes) { const old = musicNodes; old.g.gain.setTargetAtTime(0, ac.currentTime, 0.6); setTimeout(() => old.oscs.forEach(o => { try { o.stop(); } catch (e) {} }), 3000); }
  if (muted()) { musicNodes = null; return; }
  const g = ac.createGain(); g.gain.value = 0; g.connect(master);
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kind === 'boss' ? 900 : 420; f.connect(g);
  const notes = kind === 'boss' ? [55, 58.3, 82.4] : DRONE[area];
  const oscs = notes.map((n, i) => { const o = ac.createOscillator(); o.type = i ? 'triangle' : 'sawtooth'; o.frequency.value = n; o.detune.value = (i - 1) * 6; o.connect(f); o.start(); return o; });
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = kind === 'boss' ? 2 : 0.07; lg.gain.value = kind === 'boss' ? 300 : 160; lfo.connect(lg).connect(f.frequency); lfo.start(); oscs.push(lfo);
  if (area === 'S') {   // 月風高塔：再加一層忽大忽小的風聲
    const n = ac.sampleRate * 3, buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0); let v = 0;
    for (let i = 0; i < n; i++) { v = v * 0.96 + (Math.random() * 2 - 1) * 0.04; ch[i] = v * 6; }
    for (let i = 0; i < 4000; i++) ch[i] = ch[i] * (i / 4000) + ch[n - 4000 + i] * (1 - i / 4000);   // 頭尾接起來，才不會有「喀」一聲
    const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.loopEnd = (n - 4000) / ac.sampleRate;
    const bf = ac.createBiquadFilter(), wg = ac.createGain(), l2 = ac.createOscillator(), l2g = ac.createGain();
    bf.type = 'bandpass'; bf.frequency.value = 520; bf.Q.value = 0.8; wg.gain.value = 1.6; l2.frequency.value = 0.11; l2g.gain.value = 260;
    l2.connect(l2g).connect(bf.frequency); s.connect(bf).connect(wg).connect(g); s.start(); l2.start(); oscs.push(s, l2);
  }
  g.gain.setTargetAtTime(kind === 'boss' ? 0.11 : 0.07, ac.currentTime, 1.2);
  musicNodes = { g, oscs };
};
function stopMusic() { if (musicNodes && ac) { const old = musicNodes; old.g.gain.setTargetAtTime(0, ac.currentTime, 0.3); setTimeout(() => old.oscs.forEach(o => { try { o.stop(); } catch (e) {} }), 1500); } musicNodes = null; curMusic = ''; }

// ───────────── 篝火、對話 ─────────────
EM.rest = function (bn) {
  const g = EM.G, s = g.save;
  s.bench = bn.id; if (!s.benches.includes(bn.id)) s.benches.push(bn.id);
  g.P.hp = s.maxHp;
  EM.resetEnemies();
  EM.sfx('rest'); EM.burst(bn.x, bn.y - 20, 24, '#ffb84a', 120);
  EM.float(bn.x, bn.y - 70, '休息了・已存檔');
  if (EM.canTravel()) EM.float(bn.x, bn.y - 92, EM.keyText('再按 {up} 可以傳送'), '#c9b8ff');
  EM.persist();
};

// ───────────── 篝火傳送 ─────────────
// travel = { list: 可以去的篝火, sel: 目前選的, from: 現在站的篝火 }
let travel = null;
EM.openTravel = function (from) {
  if (mode !== 'play' || !EM.canTravel()) return false;
  const list = EM.travelTargets();
  const i = list.findIndex(b => b.id === from.id);
  travel = { list, from, sel: (i + 1) % list.length, t: 0 };
  mode = 'travel'; EM.sfx('ui');
  return true;
};
function closeTravel() { travel = null; mode = 'play'; }
function moveTravel(d) { if (!travel) return; travel.sel = (travel.sel + d + travel.list.length) % travel.list.length; EM.sfx('ui'); }
function confirmTravel() {
  if (!travel) return;
  const to = travel.list[travel.sel], from = travel.from;
  closeTravel();
  if (to.id === from.id) return;   // 選的是自己站的這個：等於取消
  travelTo(to);
}
function travelTo(bn) {
  const g = EM.G, s = g.save, old = g.P;
  g.P = EM.makePlayer(bn.x, bn.y);
  g.P.energy = old.energy;
  g.P.face = old.face;
  g.roomIdx = EM.roomAtPx(bn.x, bn.y - 10);
  g.crumbles.clear(); g.proj = [];
  const Rm = g.W.rooms[g.roomIdx];
  if (!s.visited.includes(Rm.id)) s.visited.push(Rm.id);
  if (Rm.area !== g.lastArea) { g.lastArea = Rm.area; const A = EM.AREAS[Rm.area]; g.banner = { title: A.name, sub: A.en, t: 0 }; }
  EM.rest(bn);   // 到了等於在那邊休息：補滿生命、重生敵人、存檔
  g.P.restedAt = bn.id;
  g.flash = 0.5; EM.sfx('warp');
  EM.snapCam();
  curMusic = ''; EM.music('area');
}
EM.travelState = () => travel;
// 觸控：在地圖上直接點篝火（點一下選、再點一下出發）
document.getElementById('cv').addEventListener('pointerdown', e => {
  if (mode !== 'travel' || !travel || !EM.mapPoint) return;
  let best = -1, bd = 30;
  travel.list.forEach((bn, i) => { const p = EM.mapPoint(bn.x, bn.y); const d = Math.hypot(p.x - e.clientX, p.y - 5 - e.clientY); if (d < bd) { bd = d; best = i; } });
  if (best < 0) return;
  e.preventDefault();
  if (best === travel.sel) confirmTravel(); else { travel.sel = best; EM.sfx('ui'); }
});
let dialogQueue = [];
// how：對話框上面放哪一排圖解（howpics.js 的 EM.HOW）
EM.showDialog = function (text, title = '', how = '') {
  if (EM.FAST) return;
  dialogQueue.push({ text: EM.keyText(text), title, how });
  if (mode === 'play') nextDialog();
};
function nextDialog() {
  const d = dialogQueue.shift();
  if (!d) { $('dialog').hidden = true; mode = 'play'; return; }
  $('dTitle').textContent = d.title; $('dTitle').hidden = !d.title;
  $('dText').textContent = d.text;
  $('dHow').replaceChildren(...(d.how && EM.howStrip ? [EM.howStrip(d.how)] : []));
  $('dHint').textContent = { touch: '點一下繼續 ▶', pad: '按 A 繼續', kb: '按 X／點一下 繼續' }[EM.device()];
  $('dialog').hidden = false; mode = 'dialog'; dialogT = 0;
  if (window.HowStrip) HowStrip.wake();
  EM.sfx('page');
}
let dialogT = 0;
EM.totalItems = () => 11;   // 生命碎片 5、燼瓶 3、月晶碎片 3

// ───────────── 開始、重生 ─────────────
function computeOpenings(Wd) {
  const solid = (x, y) => { if (x < 0 || y < 0 || x >= Wd.W || y >= Wd.H) return true; const t = Wd.grid[y * Wd.W + x]; return t === EM.TL.ROCK || t === EM.TL.SIGIL || t === EM.TL.GLASS || t === EM.TL.SKY; };
  for (const R of Wd.rooms) {
    R.openings = [];
    for (let x = R.x; x < R.x + R.w; x++) {
      if (!solid(x, R.y) && !solid(x, R.y - 1)) R.openings.push([x, R.y, true]);
      if (!solid(x, R.y + R.h - 1) && !solid(x, R.y + R.h)) R.openings.push([x, R.y + R.h, true]);
    }
    for (let y = R.y; y < R.y + R.h; y++) {
      if (!solid(R.x, y) && !solid(R.x - 1, y)) R.openings.push([R.x, y, false]);
      if (!solid(R.x + R.w - 1, y) && !solid(R.x + R.w, y)) R.openings.push([R.x + R.w, y, false]);
    }
  }
}
function startGame(s) {
  save = s;
  const g = EM.initGame(s);
  computeOpenings(g.W);
  g.lastArea = g.W.rooms[g.roomIdx].area;
  if (!s.visited.includes(g.W.rooms[g.roomIdx].id)) s.visited.push(g.W.rooms[g.roomIdx].id);
  EM.snapCam();
  mode = 'play';
  showScreen(null);
  document.body.classList.add('playing');
  const A = EM.AREAS[g.lastArea];
  g.banner = { title: A.name, sub: A.en, t: 0 };
  EM.music('area');
  if (!s.bench && !EM.FAST) EM.showDialog('灰燼城的火還在地底燃燒。\n帶著燼燈往下走，找到火的心臟。', '燼燈', 'start');
}
function respawn() {
  const g = EM.G, s = g.save;
  s.deaths++;
  const bn = s.bench && g.W.benches.find(b => b.id === s.bench);
  const sp = bn || g.W.spawn;
  g.P = EM.makePlayer(sp.x, sp.y);
  g.roomIdx = EM.roomAtPx(sp.x, sp.y - 10);
  g.crumbles.clear();
  EM.resetEnemies();
  EM.snapCam();
  EM.persist();
  curMusic = ''; EM.music('area');
}

// ───────────── 每一步 ─────────────
function step(dt) {
  const g = EM.G;
  if (g.freeze > 0) { g.freeze -= dt; return; }
  g.t += dt; g.save.time += dt;
  EM.stepPlayer(dt);
  EM.hitTerrain();
  EM.stepActors(dt);
  EM.stepCrumbles(dt);
  EM.stepInteract(dt);
  for (const f of g.fx) { f.t += dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.k === 'spark' ? 0 : 200) * dt; } }
  if (g.fx.length) g.fx = g.fx.filter(f => f.t < f.life);
  for (const f of g.floats) f.t += dt;
  if (g.floats.length) g.floats = g.floats.filter(f => f.t < 1.2);
  if (g.banner) { g.banner.t += dt; if (g.banner.t > 3.4) g.banner = null; }
  g.shake = Math.max(0, g.shake - dt * 1.5); g.flash = Math.max(0, g.flash - dt * 2);
  if (g.P.dead && g.P.deadT > 2.2) respawn();
  if (g.ending) {
    g.ending.t += dt;
    // 王倒下以後，地上的燼一點一點往上飄，等結局出來
    if (!EM.FAST && g.ending.t > 0.6 && Math.random() < dt * 34) g.fx.push({ k: 'spark', x: g.P.x + (Math.random() - 0.5) * 900, y: g.P.y - Math.random() * 40, vx: (Math.random() - 0.5) * 24, vy: -40 - Math.random() * 70, t: 0, life: 1.6 + Math.random() * 1.4, c: Math.random() < 0.5 ? '#ffd27a' : '#ff9a4a' });
    if (g.ending.t > 3.5 && mode === 'play' && !EM.FAST) startFinale();
  }
}

// ───────────── 畫面 ─────────────
function showScreen(id) { for (const s of ['title', 'pause', 'help', 'ending']) $(s).hidden = s !== id; if (id === 'help') buildHelp(); if (window.HowStrip) HowStrip.wake(); }
// 「操作說明」上面的圖解：打開時才做，畫現在這種裝置的按鍵
function buildHelp() { if (EM.howGrid) $('hHow').replaceChildren(...EM.howGrid()); $('help').scrollTop = 0; }
function fmt(t) { const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = Math.floor(t % 60); return (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(s).padStart(2, '0'); }
function buildTitle() {
  save = EM.loadSave();
  $('tNew').dataset.sure = ''; $('tNew').textContent = '新的旅程';   // 每次回到標題，要清存檔都要重新按兩下
  $('tContinue').hidden = !save || save.done && !save.bench;
  assistPref = !!(save && save.assist);
  $('tInfo').textContent = save ? `${save.visited.length} 個房間・${save.items.length} / ${EM.totalItems()} 收集・印記 ${save.sigils} / 3・${fmt(save.time)}${save.done ? '・已通關' : ''}` : '';
  if (matchMedia('(pointer: coarse)').matches && innerHeight > innerWidth) $('tInfo').textContent += (save ? '\n' : '') + '把手機橫過來玩，視野比較大';
  showScreen('title'); mode = 'title'; document.body.classList.remove('playing');
  syncAssist();
}
let endingT = 0;
// 結局：先演「把燈放進爐心」（finale.js），演完或跳過才出文字。replay＝通關後走回爐心再看一次，看完可以留在王座
let finaleT = 0, replay = false;
function startFinale(again = false) {
  replay = again;
  mode = 'finale'; finaleT = 0; showScreen(null); stopMusic();
  document.body.classList.add('finale');
  $('fSkip').hidden = false;
  EM.finale.start();
}
EM.replayFinale = () => { if (mode === 'play' && !EM.FAST) startFinale(true); };
function endFinale() { $('fSkip').hidden = true; EM.finale.skip(); showEnding(); }
function leaveFinale() { document.body.classList.remove('finale'); EM.finale.stop(); }
function showEnding() {
  const g = EM.G, s = g.save;
  s.done = true; EM.persist();
  const rooms = g.W.rooms.length;
  $('eStats').innerHTML = `<span>時間 ${fmt(s.time)}</span><span>倒下 ${s.deaths} 次</span><span>收集 ${s.items.length} / ${EM.totalItems()}</span><span>探索 ${Math.round(s.visited.length / rooms * 100)}%</span>`;
  // 還沒去過月風高塔：給一點線索；打倒望月者的話，結局多一句
  $('eMore').textContent = s.bosses.includes('owl') ? '風把灰吹走了。三百年來第一次，月光照進了城裡。' : '聽說在沉沒水道最高的瀑布頂端，有風吹進來⋯⋯\n（可以「繼續旅程」回去看看）';
  $('eBack').hidden = !replay;
  showScreen('ending'); $('ending').scrollTop = 0; mode = 'ending'; endingT = 0; stopMusic();
}
function setPause(on) {
  if (on && mode === 'play') { mode = 'pause'; showScreen('pause'); $('pInfo').textContent = `${EM.AREAS[EM.G.W.rooms[EM.G.roomIdx].area].name}・收集 ${EM.G.save.items.length} / ${EM.totalItems()}・印記 ${EM.G.save.sigils} / 3・${fmt(EM.G.save.time)}`; syncMute(); syncAssist(); }
  else if (!on && mode === 'pause') { mode = 'play'; showScreen(null); }
}
// 輕鬆一點（輔助模式）：標題和暫停都可以切換，存在存檔裡
let assistPref = false;   // 標題畫面上的選擇（還沒有存檔時用在新的旅程）
function curAssist() { return EM.G && mode !== 'title' ? !!EM.G.save.assist : assistPref; }
function syncAssist() {
  const on = curAssist();
  for (const id of ['tAssist', 'pAssist']) { $(id).textContent = on ? '輕鬆一點：開' : '輕鬆一點：關'; $(id).classList.toggle('on', on); }
  $('pAssistNote').textContent = on ? '現在是「輕鬆一點」：碰到尖刺、岩漿不扣生命，只會回到剛剛站穩的地方；頭目血量少三成。' : '想輕鬆一點可以打開：碰到尖刺、岩漿不扣生命，頭目血量少三成。隨時可以關掉。';
}
function setAssist(on) {
  if (EM.G && mode !== 'title') { EM.G.save.assist = on; EM.applyAssist(); EM.persist(); }
  else { assistPref = on; if (save) { save.assist = on; EM.writeSave(save); } }
  syncAssist(); EM.sfx('ui');
}
function syncMute() { const m = EM.G ? EM.G.save.mute : save && save.mute; $('pMute').textContent = m ? '聲音：關' : '聲音：開'; }

$('tNew').onclick = () => {
  if (save && !confirmNew()) return;
  EM.clearSave(); audio(); const ns = EM.newSave(); ns.assist = assistPref; startGame(ns);
};
function confirmNew() { return $('tNew').dataset.sure === '1' || (($('tNew').dataset.sure = '1'), ($('tNew').textContent = '再按一次：清除存檔重新開始'), false); }
$('tContinue').onclick = () => { audio(); startGame(EM.loadSave()); };
$('tHelp').onclick = () => { showScreen('help'); helpFrom = 'title'; };
$('pResume').onclick = () => setPause(false);
$('tAssist').onclick = () => setAssist(!curAssist());
$('pAssist').onclick = () => setAssist(!curAssist());
$('pMap').onclick = () => { mode = 'map'; showScreen(null); };
$('pHelp').onclick = () => { showScreen('help'); helpFrom = 'pause'; };
$('pMute').onclick = () => { const s = EM.G.save; s.mute = !s.mute; EM.persist(); syncMute(); if (s.mute) stopMusic(); else { curMusic = ''; EM.music('area'); } };
$('pTitle').onclick = () => { stopMusic(); buildTitle(); };
$('hBack').onclick = () => { if (helpFrom === 'title') showScreen('title'); else showScreen('pause'); };
$('eTitle').onclick = () => { leaveFinale(); buildTitle(); };
$('eBack').onclick = () => { leaveFinale(); showScreen(null); mode = 'play'; EM.music('area'); };
$('eAgain').onclick = () => startFinale(replay);
$('fSkip').onclick = () => { if (mode === 'finale') { EM.sfx('ui'); endFinale(); } };
$('dialog').addEventListener('pointerdown', e => { e.preventDefault(); if (dialogT > 0.25) nextDialog(); });
let helpFrom = 'title';

// 觸控按鈕
const markTouch = () => document.body.classList.add('touch');
if (matchMedia('(pointer: coarse)').matches) markTouch();
addEventListener('touchstart', markTouch, { passive: true });
// 動作鍵（跳、砍、衝刺、回復）：手指按著可以滑到旁邊的鍵（例如從衝刺滑到跳），不用抬起來重按
const SLIDE = new Set(['jump', 'attack', 'dash', 'heal']);
const ptr = new Map();   // pointerId → 目前按著的動作鍵
const press = (btn, on) => { const k = btn.dataset.k; EM.touch[k] = on; if (on) EM.tapped[k] = true; btn.classList.toggle('on', on); };
document.querySelectorAll('[data-k]').forEach(btn => {
  const k = btn.dataset.k;
  if (SLIDE.has(k)) {
    btn.addEventListener('pointerdown', e => { e.preventDefault(); ptr.set(e.pointerId, btn); press(btn, true); audio(); });
  } else {
    const down = e => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (err) {} EM.touch[k] = true; EM.tapped[k] = true; btn.classList.add('on'); audio(); };
    const up = e => { e.preventDefault(); EM.touch[k] = false; btn.classList.remove('on'); };
    btn.addEventListener('pointerdown', down); btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('lostpointercapture', up);
  }
  btn.addEventListener('contextmenu', e => e.preventDefault());
});
addEventListener('pointermove', e => {
  const was = ptr.get(e.pointerId); if (!was) return;
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const now = el && el.closest && el.closest('.tb[data-k]');
  if (now && now !== was && SLIDE.has(now.dataset.k)) {
    // 原本的鍵：如果沒有別的手指按著才放開
    if (![...ptr].some(([id, b]) => id !== e.pointerId && b === was)) press(was, false);
    ptr.set(e.pointerId, now); press(now, true);
  }
}, { passive: true });
const lift = e => {
  const was = ptr.get(e.pointerId); if (!was) return;
  ptr.delete(e.pointerId);
  if (![...ptr.values()].includes(was)) press(was, false);
};
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);

// 觸控鈕跟著情況變：提示說到的鈕會一閃一閃（按過就不閃了）、還沒拿到衝刺時衝刺鈕是暗的
const padBtn = {}; document.querySelectorAll('.tb[data-k]').forEach(b => { padBtn[b.dataset.k] = b; });
const used = new Set();   // 這次玩已經按過的鈕
let padT = 0;
function syncPad(dt) {
  if ((padT -= dt) > 0 || !document.body.classList.contains('touch')) return;
  padT = 0.12;
  const g = EM.G, P = g.P, s = g.save, want = mode === 'play' ? EM.hintKeys() : new Set();
  for (const k in padBtn) if (EM.touch[k]) used.add(k);
  for (const k of used) want.delete(k);
  if (mode === 'travel') { want.add('left'); want.add('right'); want.add('jump'); }   // 選篝火：左右選、跳出發
  else if (mode !== 'play') want.clear();
  else if (P.interact && P.restedAt !== P.interact.ref.id) want.add('up');             // 站在篝火、石碑、爐心旁邊
  if (mode === 'play' && P.hp < s.maxHp && P.energy >= 33 && P.grounded && !g.fight && !used.has('heal')) want.add('heal');   // 受傷了、燼也夠：可以回復
  for (const k in padBtn) padBtn[k].classList.toggle('hot', want.has(k) && !P.dead);
  padBtn.dash.classList.toggle('off', !s.abil.dash);
}

// ───────────── 主迴圈 ─────────────
let last = performance.now(), acc = 0, hold = false;
const pend = {};
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  EM.pollInput();
  const IN = EM.IN;
  if (mode === 'play') {
    if (IN.pressed.pause) setPause(true);
    else if (IN.pressed.map) mode = 'map';
    else if (!hold) {
      acc += dt;
      // 按鍵「剛按下」要留到下一次物理步驟才用掉（高更新率螢幕一幀可能沒有步驟）
      for (const k in IN.pressed) if (IN.pressed[k]) pend[k] = true;
      while (acc >= STEP) {
        for (const k in IN.pressed) IN.pressed[k] = !!pend[k];
        step(STEP); acc -= STEP;
        for (const k in pend) pend[k] = false;
        if (mode !== 'play') break;
      }
      EM.stepCam(dt);
    }
  } else if (mode === 'map') {
    if (IN.pressed.map || IN.pressed.pause || IN.pressed.attack) mode = 'play';
  } else if (mode === 'travel') {
    // ←→／↑↓ 選篝火；跳（X、空白、Enter、手把 A）出發；砍／衝刺／Esc／M（手把 X、B、Start、Back）取消
    travel.t += dt;
    if (IN.pressed.left || IN.pressed.up) moveTravel(-1);
    else if (IN.pressed.right || IN.pressed.down) moveTravel(1);
    else if (IN.pressed.jump || IN.pressed.ok) confirmTravel();
    else if (IN.pressed.attack || IN.pressed.dash || IN.pressed.pause || IN.pressed.map) { closeTravel(); EM.sfx('ui'); }
  } else if (mode === 'dialog') {
    dialogT += dt; EM.G.flash = Math.max(0, EM.G.flash - dt * 2);   // 拿到能力的白光要退掉，不然對話框開著時整個畫面一直是白的
    if (dialogT > 0.25 && (IN.pressed.jump || IN.pressed.attack || IN.pressed.up || IN.pressed.ok)) nextDialog();
  } else if (mode === 'pause') {
    if (IN.pressed.pause) setPause(false);
  } else if (mode === 'finale') {   // 剛開始的一秒內不算，免得打完王還在按跳就跳過
    finaleT += dt;
    if (EM.finale.step(dt) || finaleT > 1 && (IN.pressed.ok || IN.pressed.jump || IN.pressed.pause)) endFinale();
  } else if (mode === 'ending') {   // 鍵盤、手把也能離開結局；剛出現的一秒內不算，免得還在按跳就跳過
    endingT += dt;
    if (endingT > 1 && (IN.pressed.ok || IN.pressed.jump)) $(replay ? 'eBack' : 'eTitle').click();
    EM.finale.rest(dt);
  } else if (mode === 'title') {
    if (IN.pressed.ok || IN.pressed.jump) { if (!$('tContinue').hidden) $('tContinue').click(); else $('tNew').click(); }
  }
  if (EM.G && mode !== 'title') {
    syncPad(dt);
    if (EM.finale.on) EM.finale.draw(); else EM.render(dt);
    if (mode === 'map') EM.drawMap();
    else if (mode === 'travel') EM.drawMap(travel);
  } else EM.renderTitle(dt);
  requestAnimationFrame(frame);
}

// 標題背景：慢慢飄的燼
const tcv = document.getElementById('cv'), tctx = tcv.getContext('2d');
let tt = 0;
EM.renderTitle = function (dt) {
  tt += dt;
  const w = tcv.width, h = tcv.height;
  tctx.setTransform(1, 0, 0, 1, 0, 0);
  const gr = tctx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#05040a'); gr.addColorStop(1, '#1a0d10');
  tctx.fillStyle = gr; tctx.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h * 0.62;
  const glow = tctx.createRadialGradient(cx, cy, 4, cx, cy, Math.min(w, h) * 0.5);
  glow.addColorStop(0, `rgba(255,170,80,${0.32 + 0.04 * Math.sin(tt * 3)})`); glow.addColorStop(1, 'rgba(255,120,40,0)');
  tctx.fillStyle = glow; tctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 80; i++) {
    const s = (i * 9301 + 49297) % 233280 / 233280, s2 = (i * 4271 + 1231) % 9973 / 9973;
    const x = (s * w + Math.sin(tt * 0.5 + i) * 30) % w, y = h - ((tt * (20 + s2 * 40) + s2 * h) % h);
    tctx.fillStyle = `rgba(255,${140 + (i % 5) * 20},60,${0.3 + 0.4 * s})`; tctx.fillRect(x, y, 2 * (window.devicePixelRatio || 1), 2 * (window.devicePixelRatio || 1));
  }
};

// ───────────── 測試用的小把手 ─────────────
window.__ember = {
  get G() { return EM.G; }, get mode() { return mode; }, IN: EM.IN, touch: EM.touch,
  set hold(v) { hold = v; }, set fast(v) { EM.FAST = v; },
  start: (s) => { EM.NOSAVE = true; startGame(Object.assign(EM.newSave(), s || {})); },
  step: n => { for (let i = 0; i < n; i++) step(STEP); }, STEP,
  press: (k, v) => { EM.touch[k] = v; }, poll: () => EM.pollInput(),
  get travel() { return travel; }, openTravel: () => { const P = EM.G.P; return P.interact && P.interact.kind === 'bench' ? EM.openTravel(P.interact.ref) : false; },
  travelSel: d => moveTravel(d), travelGo: () => confirmTravel(), travelCancel: () => closeTravel(),
  setAssist: on => setAssist(on), pause: on => setPause(on),
  snap: () => EM.snapCam(), closeDialog: () => { dialogQueue = []; $('dialog').hidden = true; mode = 'play'; },
  goto: (roomId, x, y) => { const g = EM.G, R = g.W.rooms.find(r => r.id === roomId); g.P.x = (R.x + x) * T + T / 2; g.P.y = (R.y + y + 1) * T; g.P.vx = g.P.vy = 0; g.roomIdx = R.idx; EM.snapCam(); },
};

buildTitle();
requestAnimationFrame(frame);
})();
