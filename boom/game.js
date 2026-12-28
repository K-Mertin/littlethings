// 砰砰小隊 · 畫面、操作、選單、音效、存檔（規則在 core.js）
(function () {
'use strict';
const C = BoomCore, W = C.W, H = C.H, IT = C.IT;
const $ = id => document.getElementById(id);
const cv = $('cv'); let c = cv.getContext('2d');

// ───────── 存檔 ─────────
const SAVE_KEY = 'boom:v1';
const save = Object.assign({ stars: [], best: 0, bestKid: 0, look: { c: 0, hat: 0 }, look2: { c: 1, hat: 0 }, daily: { date: '', best: 0, streak: 0, last: '' }, st: { kill: {}, crate: 0, item: 0, wins: 0 }, kid: false, mute: false, music: true, bt: { h: 1, b: 3, l: 1, w: 2 } }, (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; } })());
if (!Array.isArray(save.stars)) save.stars = [];
if (!save.st || typeof save.st !== 'object') save.st = {}; save.st = Object.assign({ kill: {}, crate: 0, item: 0, wins: 0 }, save.st); if (!save.st.kill || typeof save.st.kill !== 'object') save.st.kill = {};
if (!save.daily || typeof save.daily !== 'object') save.daily = { date: '', best: 0, streak: 0, last: '' };
for (const k of ['look', 'look2']) if (!save[k] || typeof save[k] !== 'object') save[k] = { c: k === 'look' ? 0 : 1, hat: 0 };
let achReady = false;   // 成就通知：等圖鑑和成就清單載好之後才開始比對（見 checkAchs）
function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} if (achReady) checkAchs(); }

// ───────── 狀態 ─────────
const S = { scene: 'menu', G: null, paused: false, intro: 0, match: null, stage: 0, shownOver: false, fast: false };
window.__boom = S;
// 手機連線對戰的狀態（流程在「手機連線對戰」那一段）
const OL = {};
S.ol = OL; olReset();
// 造型：顏色與帽子。need 是要幾顆星，end 是無盡迷宮要過第幾層
const SKINS = [
  { name: '紅', col: '#ef4b3f', dark: '#b02a21', light: '#ffd9d4' }, { name: '藍', col: '#4a9dff', dark: '#2767c2', light: '#d9eaff' },
  { name: '綠', col: '#3fcf8e', dark: '#22915f', light: '#d5f7e6' }, { name: '黃', col: '#ffc23d', dark: '#c98a0f', light: '#fff0c4' },
  { name: '粉紅', col: '#ff8fc0', dark: '#c9558a', light: '#ffe3f0', need: 6 }, { name: '紫', col: '#a47bff', dark: '#6b45c4', light: '#ebe0ff', need: 15 },
  { name: '橘', col: '#ff9442', dark: '#c4601a', light: '#ffe6d0', need: 30 }, { name: '青', col: '#37c8d6', dark: '#1a8a96', light: '#d3f6f9', need: 50 },
];
const HATS = [{ name: '沒有', icon: '🚫' }, { name: '蝴蝶結', icon: '🎀', need: 3 }, { name: '棒球帽', icon: '🧢', need: 9 }, { name: '皇冠', icon: '👑', need: 20 },
  { name: '魔法帽', icon: '🧙', need: 36 }, { name: '光環', icon: '😇', end: 5 }, { name: '小花', icon: '🌸', need: 60 }, { name: '廚師帽', icon: '👨‍🍳', end: 10 }];
const COLORS = SKINS.slice(0, 4).map(k => k.col), DARK = SKINS.slice(0, 4).map(k => k.dark), LIGHT = SKINS.slice(0, 4).map(k => k.light), PHAT = [0, 0, 0, 0];
function starTotal() { return save.stars.reduce((a, b) => a + (b || 0), 0); }
function lookOk(o) { return o.end ? save.best >= o.end : starTotal() >= (o.need || 0); }
// 1P（兩個人玩時還有 2P）用自己選的造型，其他角色依序拿沒被用掉的預設顏色
function resolveLook(L) { let lc = L ? L.c | 0 : 0, lh = L ? L.hat | 0 : 0; if (!SKINS[lc] || !lookOk(SKINS[lc])) lc = 0; if (!HATS[lh] || !lookOk(HATS[lh])) lh = 0; return { c: lc, hat: lh }; }
function applyLooks(custom) {
  if (custom && OL.on && OL.looks) { olSetLooks(OL.looks); return; }
  const duoM = custom && S.match && S.match.humans > 1;
  const a = custom ? resolveLook(save.look) : { c: 0, hat: 0 }, b = duoM ? resolveLook(save.look2) : null;
  const ids = [a.c];
  if (b) ids.push(b.c !== a.c ? b.c : [1, 0, 2, 3].find(k => k !== a.c));
  for (const k of [0, 1, 2, 3]) if (ids.length < 4 && !ids.includes(k)) ids.push(k);
  for (let k = 0; k < 4; k++) { const sk = SKINS[ids[k]]; COLORS[k] = sk.col; DARK[k] = sk.dark; LIGHT[k] = sk.light; PHAT[k] = k === 0 ? a.hat : k === 1 && b ? b.hat : 0; }
}
const FONT = '"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif';
const NAMES = ['阿砰', '小藍', '阿綠', '黃黃'];
const PAL = {
  grass: { out: '#dff0c2', f1: '#c3e596', f2: '#b6dc86', hard: '#a3adbf', top: '#c4ccda', sh: '#737e93', cr: '#d9a05f', crD: '#a8733b', crL: '#efc488' },
  snow: { out: '#e3f1fa', f1: '#f2f9fd', f2: '#e2f0f9', hard: '#6f8fb5', top: '#93b4d9', sh: '#4f6d91', cr: '#ffffff', crD: '#a5c5e0', crL: '#d9ecf9' },
  castle: { out: '#2a2540', f1: '#9089ad', f2: '#837ca1', hard: '#3f3860', top: '#5b5488', sh: '#262040', cr: '#bf8f5c', crD: '#7a5530', crL: '#dbb283' },
  lava: { out: '#3a2c33', f1: '#6d5863', f2: '#614d58', hard: '#35272e', top: '#4f3d46', sh: '#1e151a', cr: '#cf6f3e', crD: '#8f4322', crL: '#ec9862' },
  // 玩具工廠：石柱是冷色的積木（bricks 輪流換色），木箱是暖色的禮物盒，一眼分得出炸不炸得開
  toy: { out: '#cfe9f5', f1: '#fff3d6', f2: '#fde8c0', hard: '#5a8fe0', top: '#7fadf0', sh: '#33599c', cr: '#ff8f7a', crD: '#c9503f', crL: '#ffb3a3',
    bricks: [['#5a8fe0', '#7fadf0', '#33599c'], ['#8f74d8', '#ad97ea', '#5b459c'], ['#35a9a4', '#5fc7c2', '#1c6f6c']] },
};
let cw = 0, ch = 0, dpr = 1, ts = 40, ox = 0, oy = 0, hudH = 54, padH = 0, touch = matchMedia('(pointer:coarse)').matches;
let bg = null, bgDirty = true, tNow = 0, shake = 0;
const parts = [], floats = [], scorch = new Float32Array(C.N);
let hitStop = 0, lastSec = -1;

// ───────── 音效 ─────────
let ac = null;
function au() { if (save.mute) return null; try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { return null; } return ac; }
function tone(f, d, type, vol, slide, delay) {
  const a = au(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (delay || 0);
  o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.linearRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(vol || .07, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .02);
}
let nbuf = null, lastBoom = 0;
function noise(d, vol, lp) {
  const a = au(); if (!a) return;
  if (!nbuf) { nbuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const ch0 = nbuf.getChannelData(0); for (let i = 0; i < ch0.length; i++) ch0[i] = Math.random() * 2 - 1; }
  const s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter(), t = a.currentTime;
  s.buffer = nbuf; f.type = 'lowpass'; f.frequency.setValueAtTime(lp, t); f.frequency.exponentialRampToValueAtTime(120, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + d);
}
const sfx = {
  place() { tone(260, .07, 'triangle', .12, -80); },
  boom() { if (tNow - lastBoom < .06) return; lastBoom = tNow; noise(.45, .32, 1400); tone(95, .32, 'sine', .28, -55); },
  item() { tone(660, .07, 'square', .06); tone(990, .12, 'square', .06, 0, .07); },
  hurt() { tone(240, .28, 'sawtooth', .09, -150); },
  die() { tone(330, .5, 'sawtooth', .09, -260); },
  mdie() { tone(520, .1, 'square', .06, 200); tone(780, .12, 'square', .05, 0, .08); },
  kick() { tone(180, .08, 'square', .08, 120); },
  open() { [523, 659, 784].forEach((f, i) => tone(f, .14, 'triangle', .09, 0, i * .09)); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .2, 'triangle', .1, 0, i * .12)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, .25, 'triangle', .09, 0, i * .16)); },
  go() { tone(784, .25, 'triangle', .1); },
  tick() { tone(440, .08, 'triangle', .07); },
  alarm() { tone(880, .14, 'square', .06); tone(660, .14, 'square', .06, 0, .16); },
  crush() { noise(.15, .18, 500); },
  freeze() { tone(1200, .3, 'sine', .08, -700); tone(1500, .25, 'triangle', .05, -900, .05); },
  curse() { tone(180, .35, 'sawtooth', .08, -90); },
  tp() { tone(500, .18, 'sine', .09, 700); },
  vent() { noise(.25, .14, 900); },
  flip() { tone(300, .1, 'square', .07, 260); tone(620, .14, 'square', .06, -260, .1); },
  hop() { tone(240, .16, 'sine', .07, 420); },
  wind() { for (let k = 0; k < 4; k++) tone(900 + k * 60, .03, 'square', .022, 0, k * .08); },
  leap() { tone(200, .4, 'sine', .12, 700); tone(880, .12, 'square', .05, 0, .2); },
  stomp() { noise(.4, .3, 700); tone(80, .35, 'sine', .28, -40); },
  ui() { tone(520, .05, 'triangle', .05); },
};

// ───────── 背景音樂（WebAudio 合成，每個世界一段 4 小節的旋律）─────────
const N_ = null;
const SONGS = {
  grass: { root: 72, wave: 'square', vol: .022, lead: [0, N_, 4, 7, 12, 7, 4, N_, 2, N_, 5, 9, 12, 9, 5, N_, 4, N_, 7, 11, 12, 11, 7, 4, 5, 7, 9, 7, 4, 2, 0, N_], bass: [0, 0, 5, 5, 4, 4, 5, 7] },
  snow: { root: 69, wave: 'triangle', vol: .04, lead: [0, 3, 7, N_, 12, N_, 7, 3, 5, 8, 12, N_, 8, N_, 5, N_, 3, 7, 10, N_, 7, N_, 3, N_, 2, 5, 8, 7, 5, 3, 2, N_], bass: [0, 0, 5, 5, 3, 3, -2, -2] },
  lava: { root: 74, wave: 'sawtooth', vol: .016, lead: [0, 0, 3, 0, 5, 0, 3, N_, 0, 0, 3, 0, 7, 5, 3, N_, -2, -2, 2, -2, 5, 2, -2, N_, 0, 3, 5, 7, 8, 7, 5, 3], bass: [0, 0, 0, 0, -2, -2, 0, 0] },
  castle: { root: 76, wave: 'triangle', vol: .04, lead: [0, N_, 7, N_, 6, N_, 3, N_, 0, 3, 7, N_, 10, N_, 7, N_, -1, N_, 5, N_, 3, N_, 2, N_, 0, 2, 3, 7, 6, 3, 2, N_], bass: [0, 0, 0, 0, -4, -4, -5, -5] },
  toy: { root: 79, wave: 'triangle', vol: .034, lead: [0, 4, 7, 4, 9, 7, 4, N_, 5, 9, 12, 9, 7, N_, 7, N_, 2, 5, 9, 5, 11, 9, 5, N_, 7, 5, 4, 2, 0, N_, 0, N_], bass: [0, 0, 5, 0, 2, 5, 7, 0] },
};
const mus = { on: false, step: 0, next: 0 }; S.mus = mus;
function mnote(t, midi, d, type, vol) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02);
}
function musTick(want, fast) {
  if (!want || save.mute || !save.music) { mus.on = false; return; }
  const a = au(); if (!a || a.state !== 'running') return;
  if (!mus.on) { mus.on = true; mus.next = a.currentTime + .08; mus.step = 0; }
  if (mus.next < a.currentTime - .5) mus.next = a.currentTime + .05;      // 分頁切走回來：不要補播
  const song = SONGS[S.G.world] || SONGS.grass, spb = 60 / (fast ? 168 : 132) / 2;
  while (mus.next < a.currentTime + .2) {
    const i = mus.step % 32, n = song.lead[i];
    if (n != null) mnote(mus.next, song.root + n, spb * .92, song.wave, song.vol);
    if (i % 4 === 0) mnote(mus.next, song.root - 24 + song.bass[i >> 2], spb * 3.6, 'triangle', .06);
    if (i % 4 === 2) mnote(mus.next, song.root - 12 + song.bass[i >> 2], spb * 1.2, 'triangle', .03);
    mus.step++; mus.next += spb;
  }
}

// ───────── 版面 ─────────
function layout() {
  dpr = Math.min(window.devicePixelRatio || 1, 2); cw = innerWidth; ch = innerHeight;
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  const inGame = S.scene === 'play';
  hudH = inGame ? Math.round($('hud').getBoundingClientRect().bottom || 50) + 6 : 0;
  const portrait = ch > cw;
  padH = inGame && touch && portrait ? Math.min(240, Math.round(ch * .3)) : 0;
  ts = Math.max(12, Math.floor(Math.min(cw / W, (ch - hudH - padH - 4) / H)));
  ox = Math.floor((cw - ts * W) / 2); oy = hudH + Math.floor((ch - hudH - padH - ts * H) / 2);
  bgDirty = true; stickHome();
}
function duoTouch() { return !OL.on && touch && S.scene === 'play' && S.G && S.G.mode === 'battle' && S.match && S.match.humans > 1; }
function stickHome() {
  const dt = duoTouch(), narrow = cw < 700;
  document.body.classList.toggle('duo', !!dt);
  sticks.forEach((st, k) => {
    if (st.id != null) return;
    const x = k === 0 ? (dt ? (narrow ? 75 : 95) : Math.max(95, Math.min(ox / 2, 160))) : cw - (narrow ? 75 : 95);
    const y = padH ? ch - Math.min(padH / 2, dt && narrow ? 82 : 999) : ch - 115;
    st.el.style.left = x + 'px'; st.el.style.top = y + 'px'; st.el.firstElementChild.style.transform = '';
    st.el.classList.add('idle');
  });
}
addEventListener('resize', layout);

function rr(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function buildBg(G) {
  if (!bg) bg = document.createElement('canvas');
  bg.width = W * ts * dpr; bg.height = H * ts * dpr;
  const b = bg.getContext('2d'), P = PAL[G.world]; b.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) paintTile(b, x, y, ts, P, G.grid[y * W + x] === C.HARD, G.grid[(y - 1) * W + x] === C.HARD);
  bgDirty = false;
}
// 一格地板或石柱（場地背景和圖解共用）；under = 正上方是石柱（畫一點影子）
function paintTile(b, x, y, s, P, hard, under) {
  const px = x * s, py = y * s;
  b.fillStyle = (x + y) & 1 ? P.f1 : P.f2; b.fillRect(px, py, s, s);
  if (hard) {
    if (P.bricks) { paintBrick(b, x, y, s, P.bricks[(x * 5 + y * 3) % P.bricks.length]); return; }
    b.fillStyle = P.sh; b.beginPath(); b.roundRect(px + .5, py + .5, s - 1, s - 1, s * .16); b.fill();
    b.fillStyle = P.hard; b.beginPath(); b.roundRect(px + .5, py + .5, s - 1, s * .84, s * .16); b.fill();
    b.fillStyle = P.top; b.beginPath(); b.roundRect(px + s * .12, py + s * .1, s * .76, s * .56, s * .12); b.fill();
  } else if (under) { b.fillStyle = 'rgba(0,0,0,.1)'; b.fillRect(px, py, s, s * .14); }
}
function paintBrick(b, x, y, s, [hard, top, sh]) {      // 積木：上面有四顆圓點
  const px = x * s, py = y * s;
  b.fillStyle = sh; b.beginPath(); b.roundRect(px + .5, py + .5, s - 1, s - 1, s * .1); b.fill();
  b.fillStyle = hard; b.beginPath(); b.roundRect(px + .5, py + .5, s - 1, s * .84, s * .1); b.fill();
  for (const [u, v] of [[.28, .24], [.72, .24], [.28, .62], [.72, .62]]) {
    b.fillStyle = sh; b.beginPath(); b.arc(px + s * u, py + s * (v + .035), s * .145, 0, 7); b.fill();
    b.fillStyle = top; b.beginPath(); b.arc(px + s * u, py + s * v, s * .14, 0, 7); b.fill();
  }
}

// ───────── 畫東西 ─────────
function drawCrate(px, py, P, world, burn) {
  const k = burn > 0 ? burn / C.BURN_T : 1, s = ts, m = s * .04 + (1 - k) * s * .18;
  c.fillStyle = P.crD; rr(px + m, py + m, s - 2 * m, s - 2 * m, s * .14); c.fill();
  c.fillStyle = P.cr; rr(px + m, py + m, s - 2 * m, (s - 2 * m) * .86, s * .14); c.fill();
  c.strokeStyle = P.crD; c.lineWidth = Math.max(1, s * .05);
  if (world === 'grass') {
    c.fillStyle = P.crL; rr(px + s * .16, py + s * .14, s * .68, s * .56, s * .06); c.fill();
    c.beginPath(); c.moveTo(px + s * .18, py + s * .16); c.lineTo(px + s * .82, py + s * .68); c.moveTo(px + s * .82, py + s * .16); c.lineTo(px + s * .18, py + s * .68); c.stroke();
  } else if (world === 'castle') {          // 木桶
    c.fillStyle = P.crL; rr(px + s * .2, py + s * .1, s * .6, s * .62, s * .1); c.fill();
    c.beginPath(); c.moveTo(px + s * .08, py + s * .26); c.lineTo(px + s * .92, py + s * .26); c.moveTo(px + s * .08, py + s * .58); c.lineTo(px + s * .92, py + s * .58); c.stroke();
  } else if (world === 'toy') {             // 禮物盒：黃色緞帶和蝴蝶結
    c.fillStyle = P.crL; rr(px + s * .1, py + s * .1, s * .8, s * .2, s * .07); c.fill();
    c.fillStyle = '#ffd23d'; c.fillRect(px + s * .42, py + m, s * .16, (s - 2 * m) * .86); c.fillRect(px + m, py + s * .42, s - 2 * m, s * .14);
    c.strokeStyle = '#c98a0f'; c.lineWidth = Math.max(1, s * .03);
    for (const d of [-1, 1]) { c.fillStyle = '#ffe07a'; c.beginPath(); c.ellipse(px + s * (.5 + d * .13), py + s * .2, s * .13, s * .08, d * .5, 0, 7); c.fill(); c.stroke(); }
    c.fillStyle = '#ffc23d'; c.beginPath(); c.arc(px + s * .5, py + s * .24, s * .06, 0, 7); c.fill(); c.stroke();
  } else if (world === 'snow') {
    c.fillStyle = P.crL; rr(px + s * .16, py + s * .44, s * .68, s * .28, s * .08); c.fill();
    c.fillStyle = 'rgba(111,143,181,.5)'; c.beginPath(); c.arc(px + s * .3, py + s * .28, s * .05, 0, 7); c.arc(px + s * .66, py + s * .34, s * .035, 0, 7); c.fill();
  } else {
    c.fillStyle = P.crL; rr(px + s * .16, py + s * .13, s * .5, s * .2, s * .08); c.fill();
    c.beginPath(); c.moveTo(px + s * .3, py + s * .42); c.lineTo(px + s * .48, py + s * .56); c.lineTo(px + s * .42, py + s * .74); c.moveTo(px + s * .48, py + s * .56); c.lineTo(px + s * .7, py + s * .5); c.stroke();
  }
  if (burn > 0) { c.globalAlpha = .75 * (1 - k * .4); c.fillStyle = k > .5 ? '#fff3b0' : '#ff8a2a'; rr(px + m, py + m, s - 2 * m, s - 2 * m, s * .14); c.fill(); c.globalAlpha = 1; }
}
const ICON = { 1: '💣', 2: '🔥', 3: '👟', 4: '🥾', 5: '🛡️', 6: '❤️', 7: '🌟', 8: '❄️', 10: '💀' }, ICOL = { 1: '#2b2340', 2: '#ef4b3f', 3: '#4a9dff', 4: '#9b6bff', 5: '#3fcf8e', 6: '#ff7aa8', 7: '#ffc23d', 8: '#6fc3ff', 10: '#6d6787' };
const CURSE = { slow: '變慢了', rev: '方向相反', leak: '炸彈亂掉' };
function drawItem(px, py, it, i) {
  const bob = Math.sin(tNow * 4 + i) * ts * .03, s = ts;
  c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.ellipse(px + s / 2, py + s * .86, s * .28, s * .07, 0, 0, 7); c.fill();
  c.fillStyle = '#fff'; rr(px + s * .14, py + s * .12 + bob, s * .72, s * .72, s * .2); c.fill();
  c.strokeStyle = ICOL[it]; c.lineWidth = Math.max(2, s * .07); c.stroke();
  c.font = `${Math.round(s * .44)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000';
  c.fillText(ICON[it], px + s / 2, py + s * .5 + bob);
}
function drawDoor(px, py, open) {
  const s = ts;
  c.fillStyle = '#4a3b2f'; rr(px + s * .1, py + s * .1, s * .8, s * .8, s * .14); c.fill();
  if (open) {
    const g = c.createRadialGradient(px + s / 2, py + s / 2, 1, px + s / 2, py + s / 2, s * .42);
    g.addColorStop(0, '#fff8c9'); g.addColorStop(.6, '#ffc23d'); g.addColorStop(1, '#ff8a2a');
    c.fillStyle = g; rr(px + s * .18, py + s * .18, s * .64, s * .64, s * .1); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = Math.max(2, s * .05);
    c.beginPath(); c.arc(px + s / 2, py + s / 2, s * (.2 + .12 * ((tNow * 1.2) % 1)), 0, 7); c.stroke();
    c.globalAlpha = .35 + .25 * Math.sin(tNow * 6); c.strokeStyle = '#ffc23d'; c.lineWidth = s * .08; c.beginPath(); c.arc(px + s / 2, py + s / 2, s * .62, 0, 7); c.stroke(); c.globalAlpha = 1;
  } else {
    c.fillStyle = '#2e241c'; rr(px + s * .18, py + s * .18, s * .64, s * .64, s * .1); c.fill();
    c.fillStyle = '#6b5644'; for (let k = 0; k < 3; k++) c.fillRect(px + s * (.24 + k * .06), py + s * (.56 - k * .14), s * (.52 - k * .12), s * .08);
    c.font = `${Math.round(s * .3)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🔒', px + s * .68, py + s * .32);
  }
}
function drawPortal(px, py, pair) {
  const s = ts, cx = px + s / 2, cy = py + s / 2, col = pair ? ['#ff7ac8', '#ffd0ec'] : ['#4a9dff', '#cfe6ff'];
  c.fillStyle = 'rgba(43,35,64,.25)'; c.beginPath(); c.ellipse(cx, cy + s * .04, s * .42, s * .36, 0, 0, 7); c.fill();
  for (let k = 0; k < 3; k++) {
    c.strokeStyle = k & 1 ? col[1] : col[0]; c.lineWidth = Math.max(2, s * .07);
    const a = tNow * (2.4 - k * .5) + k * 2; c.beginPath(); c.ellipse(cx, cy, s * (.38 - k * .11), s * (.32 - k * .09), 0, a, a + 4.4); c.stroke();
  }
  c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, cy, s * .05, 0, 7); c.fill();
}
function drawVent(v) {
  const s = ts, cx = ox + (v.i % W + .5) * s, cy = oy + (((v.i / W) | 0) + .5) * s, warn = v.t < 1.3 ? 1 - v.t / 1.3 : 0;
  c.fillStyle = '#1e151a'; c.beginPath(); c.ellipse(cx, cy, s * .36, s * .3, 0, 0, 7); c.fill();
  c.fillStyle = warn ? `rgba(255,${Math.round(150 - warn * 90)},40,${.5 + warn * .5})` : '#7a2f1c';
  c.beginPath(); c.ellipse(cx, cy, s * (.24 + warn * .08 * (1 + Math.sin(tNow * 30))), s * (.19 + warn * .06), 0, 0, 7); c.fill();
  if (warn) { c.fillStyle = '#fff3b0'; c.beginPath(); c.ellipse(cx, cy, s * .1 * warn, s * .08 * warn, 0, 0, 7); c.fill();
    c.fillStyle = '#ffc23d'; c.font = `900 ${Math.round(s * .4)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (Math.floor(tNow * 8) % 2) c.fillText('!', cx, cy - s * .5); }
}
// 玩具工廠：輸送帶（黃色箭頭往送的方向一直跑，速度和真的一樣）、轉向鈕
function drawBelt(px, py, d, sp) {
  const s = ts;
  c.save(); c.translate(px + s / 2, py + s / 2); c.rotate(Math.atan2(d[1], d[0]));
  c.fillStyle = '#59627a'; c.fillRect(-s / 2 - .5, -s / 2, s + 1, s); c.fillStyle = '#6d7791'; c.fillRect(-s / 2 - .5, -s * .36, s + 1, s * .72);
  c.beginPath(); c.rect(-s / 2, -s / 2, s, s); c.clip();
  c.strokeStyle = 'rgba(43,35,64,.2)'; c.lineWidth = Math.max(1, s * .03);
  const u = (tNow * sp) % .5;
  for (let k = -1; k < 3; k++) { const x = (k * .5 - .5 + u) * s; c.beginPath(); c.moveTo(x, -s * .36); c.lineTo(x, s * .36); c.stroke(); }
  c.strokeStyle = '#ffd23d'; c.lineWidth = Math.max(2, s * .1); c.lineCap = 'round'; c.lineJoin = 'round';
  for (let k = -1; k < 3; k++) { const x = (k * .5 - .25 + u) * s; c.beginPath(); c.moveTo(x - s * .1, -s * .16); c.lineTo(x + s * .04, 0); c.lineTo(x - s * .1, s * .16); c.stroke(); }
  c.restore();
}
function drawBtn(px, py, on) {
  const s = ts, cx = px + s / 2, cy = py + s / 2, h = on ? .02 : .09;
  c.fillStyle = 'rgba(43,35,64,.22)'; c.beginPath(); c.ellipse(cx, cy + s * .12, s * .42, s * .34, 0, 0, 7); c.fill();
  c.fillStyle = '#ffd23d'; c.beginPath(); c.ellipse(cx, cy + s * .06, s * .42, s * .36, 0, 0, 7); c.fill(); c.strokeStyle = '#c98a0f'; c.lineWidth = Math.max(1.5, s * .035); c.stroke();
  c.fillStyle = '#b02a21'; c.beginPath(); c.ellipse(cx, cy + s * .05, s * .31, s * .26, 0, 0, 7); c.fill();
  c.fillStyle = on ? '#ff7a6e' : '#ef4b3f'; c.beginPath(); c.ellipse(cx, cy + s * (.05 - h), s * .31, s * .26, 0, 0, 7); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, s * .055); c.lineCap = c.lineJoin = 'round';
  for (const q of [-1, 1]) { const y = cy + s * (.05 - h) + q * s * .08; c.beginPath(); c.moveTo(cx - q * s * .15, y); c.lineTo(cx + q * s * .15, y); c.moveTo(cx + q * s * .07, y - s * .055); c.lineTo(cx + q * s * .15, y); c.lineTo(cx + q * s * .07, y + s * .055); c.stroke(); }
}
// 跳在半空中的（驚喜盒、發條大王）會落在哪裡：大王畫紅色的十字，驚喜盒畫一個小圈
function drawLanding(m, G) {
  const J = m.jump, s = ts, k = J.t / J.T, cx = ox + (J.x1 + .5) * s, cy = oy + (J.y1 + .5) * s;
  if (m.type === 'boss') {
    c.fillStyle = `rgba(239,75,63,${(.34 + .14 * Math.sin(tNow * 16)).toFixed(3)})`;
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { if (G && G.grid[(J.y1 + dy) * W + J.x1 + dx] === C.HARD) continue; rr(cx + (dx - .46) * s, cy + (dy - .46) * s, s * .92, s * .92, s * .16); c.fill(); }
    c.strokeStyle = '#ef4b3f'; c.lineWidth = Math.max(2, s * .07); c.beginPath(); c.arc(cx, cy, s * (1.5 - k * 1.1), 0, 7); c.stroke();
  } else { c.strokeStyle = 'rgba(155,75,200,.75)'; c.lineWidth = Math.max(2, s * .05); c.setLineDash([s * .1, s * .1]); c.beginPath(); c.ellipse(cx, cy + s * .1, s * .34, s * .26, 0, 0, 7); c.stroke(); c.setLineDash([]); }
}
function drawBomb(b) {
  const s = ts, px = ox + (b.tx + b.ox + .5) * s, py = oy + (b.ty + b.oy + .5) * s;
  const urgency = 1 - Math.max(0, b.t) / C.FUSE, pulse = 1 + Math.sin((tNow - b.born) * (8 + urgency * 14)) * (.05 + urgency * .05), r = s * .33 * pulse;
  c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(px, py + s * .34, s * .3, s * .09, 0, 0, 7); c.fill();
  c.fillStyle = urgency > .7 && Math.floor(tNow * 14) % 2 ? '#7a2c2c' : '#2b2340'; c.beginPath(); c.arc(px, py + s * .04, r, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(px - r * .35, py + s * .04 - r * .4, r * .28, r * .18, -.6, 0, 7); c.fill();
  c.fillStyle = COLORS[b.owner] || '#fff'; c.beginPath(); c.arc(px + r * .45, py + s * .04 + r * .4, r * .16, 0, 7); c.fill();
  c.strokeStyle = '#8a6a3c'; c.lineWidth = Math.max(2, s * .06); c.lineCap = 'round';
  c.beginPath(); c.moveTo(px + r * .3, py + s * .04 - r * .85); c.quadraticCurveTo(px + r * .7, py - r * 1.5, px + r * .95, py - r * 1.15); c.stroke();
  c.fillStyle = Math.floor(tNow * 20) % 2 ? '#ffd23d' : '#ff6a2a'; c.beginPath(); c.arc(px + r * .95, py - r * 1.15, s * (.07 + Math.random() * .04), 0, 7); c.fill();
}
function reach(G, b) {
  const out = [b.ty * W + b.tx];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1; k <= b.range; k++) {
    const i = (b.ty + dy * k) * W + b.tx + dx * k, g = G.grid[i];
    if (g === C.HARD) break;
    out.push(i);
    if ((g === C.SOFT && !b.pierce) || G.bombAt[i]) break;
  }
  return out;
}
function drawFlames(G) {
  const s = ts, lay = [['#ff6a1a', .78], ['#ffc23d', .5], ['#fff6c8', .24]];
  for (const [col, wd] of lay) {
    c.fillStyle = col;
    for (let i = 0; i < C.N; i++) {
      const t = G.flameT[i]; if (t <= 0) continue;
      const k = Math.min(1, t / C.FLAME_T * 2.2), th = s * wd * (.35 + .65 * k) * (1 + Math.sin(tNow * 30 + i) * .06), d = G.flameDir[i];
      const x = i % W, y = (i / W) | 0, px = ox + x * s, py = oy + y * s, cx = px + s / 2, cy = py + s / 2;
      const on = j => G.flameT[j] > 0;
      if (d & 1) { const l = on(i - 1) && (G.flameDir[i - 1] & 1) ? 0 : s * .14, r = on(i + 1) && (G.flameDir[i + 1] & 1) ? 0 : s * .14; rr(px + l - .5, cy - th / 2, s - l - r + 1, th, [l ? th / 2 : 0, r ? th / 2 : 0, r ? th / 2 : 0, l ? th / 2 : 0]); c.fill(); }
      if (d & 2) { const u = on(i - W) && (G.flameDir[i - W] & 2) ? 0 : s * .14, dn = on(i + W) && (G.flameDir[i + W] & 2) ? 0 : s * .14; rr(cx - th / 2, py + u - .5, th, s - u - dn + 1, [u ? th / 2 : 0, u ? th / 2 : 0, dn ? th / 2 : 0, dn ? th / 2 : 0]); c.fill(); }
    }
  }
}
function drawHat(h, x, y, s, fx) {
  c.lineWidth = Math.max(1.5, s * .035);
  if (h === 1) { const bx = x + s * .2, by = y + s * .02; c.fillStyle = '#ff6fa8'; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - s * .16, by - s * .1); c.lineTo(bx - s * .16, by + s * .1); c.closePath(); c.moveTo(bx, by); c.lineTo(bx + s * .16, by - s * .1); c.lineTo(bx + s * .16, by + s * .1); c.closePath(); c.fill(); c.fillStyle = '#d94886'; c.beginPath(); c.arc(bx, by, s * .045, 0, 7); c.fill(); }
  else if (h === 2) { c.fillStyle = '#3d7fe0'; c.beginPath(); c.arc(x, y + s * .06, s * .26, Math.PI, 0); c.closePath(); c.fill(); c.fillStyle = '#2b5cab'; rr(x + (fx < 0 ? -s * .44 : fx > 0 ? s * .1 : -s * .17), y + s * .02, s * .34, s * .07, s * .03); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y - s * .19, s * .035, 0, 7); c.fill(); }
  else if (h === 3) { c.fillStyle = '#ffc23d'; c.strokeStyle = '#c98a0f'; c.beginPath(); c.moveTo(x - s * .2, y + s * .06); c.lineTo(x - s * .22, y - s * .16); c.lineTo(x - s * .1, y - s * .06); c.lineTo(x, y - s * .2); c.lineTo(x + s * .1, y - s * .06); c.lineTo(x + s * .22, y - s * .16); c.lineTo(x + s * .2, y + s * .06); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ef4b3f'; c.beginPath(); c.arc(x, y - s * .03, s * .035, 0, 7); c.fill(); }
  else if (h === 4) { c.fillStyle = '#6b45c4'; c.beginPath(); c.moveTo(x - s * .22, y + s * .06); c.lineTo(x + s * .04, y - s * .42); c.lineTo(x + s * .22, y + s * .06); c.closePath(); c.fill(); c.beginPath(); c.ellipse(x, y + s * .06, s * .32, s * .07, 0, 0, 7); c.fill(); c.fillStyle = '#ffd23d'; c.beginPath(); c.arc(x + s * .02, y - s * .12, s * .045, 0, 7); c.fill(); }
  else if (h === 5) { c.strokeStyle = '#ffd23d'; c.lineWidth = Math.max(2, s * .06); c.beginPath(); c.ellipse(x, y - s * .14 + Math.sin(tNow * 4) * s * .015, s * .2, s * .06, 0, 0, 7); c.stroke(); }
  else if (h === 6) { const bx = x - s * .2, by = y + s * .0; c.fillStyle = '#ff9ec7'; for (let k = 0; k < 5; k++) { const a = k * 1.2566 + .3; c.beginPath(); c.arc(bx + Math.cos(a) * s * .07, by + Math.sin(a) * s * .07, s * .055, 0, 7); c.fill(); } c.fillStyle = '#ffd23d'; c.beginPath(); c.arc(bx, by, s * .045, 0, 7); c.fill(); }
  else if (h === 7) { c.fillStyle = '#fff'; c.strokeStyle = '#c9cfdb'; c.beginPath(); c.arc(x - s * .12, y - s * .14, s * .12, 0, 7); c.arc(x + s * .12, y - s * .14, s * .12, 0, 7); c.arc(x, y - s * .2, s * .13, 0, 7); c.fill(); rr(x - s * .17, y - s * .12, s * .34, s * .18, s * .03); c.fill(); c.stroke(); }
}
function drawBuddy(p) {
  const s = ts, id = p.id; let px = ox + (p.x + .5) * s, py = oy + (p.y + .5) * s;
  c.save();
  if (!p.alive) { if (p.deadT > 1) { c.restore(); return; } c.globalAlpha = 1 - p.deadT; py -= p.deadT * s * .7; c.translate(px, py); c.rotate(p.deadT * 3); c.translate(-px, -py); }
  else if (p.inv > 0 && Math.floor(tNow * 14) % 2) c.globalAlpha = .4;
  const bob = p.moving ? Math.sin(tNow * 16) * s * .035 : 0, step = p.moving ? Math.sin(tNow * 16) : 0;
  c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(px, py + s * .38, s * .28, s * .08, 0, 0, 7); c.fill();
  c.fillStyle = DARK[id];
  c.beginPath(); c.ellipse(px - s * .14, py + s * .33 - Math.max(0, step) * s * .05, s * .1, s * .06, 0, 0, 7); c.ellipse(px + s * .14, py + s * .33 - Math.max(0, -step) * s * .05, s * .1, s * .06, 0, 0, 7); c.fill();
  // 耳朵
  c.fillStyle = COLORS[id]; c.beginPath(); c.arc(px - s * .23, py - s * .28 + bob, s * .11, 0, 7); c.arc(px + s * .23, py - s * .28 + bob, s * .11, 0, 7); c.fill();
  c.fillStyle = LIGHT[id]; c.beginPath(); c.arc(px - s * .23, py - s * .28 + bob, s * .055, 0, 7); c.arc(px + s * .23, py - s * .28 + bob, s * .055, 0, 7); c.fill();
  // 身體
  c.fillStyle = COLORS[id]; c.beginPath(); c.arc(px, py - s * .02 + bob, s * .33, 0, 7); c.fill();
  c.strokeStyle = DARK[id]; c.lineWidth = Math.max(1.5, s * .04); c.stroke();
  if (p.fy < 0) { c.fillStyle = LIGHT[id]; c.beginPath(); c.arc(px, py + s * .2 + bob, s * .07, 0, 7); c.fill(); }
  else {
    const fx = p.fx * s * .1, fy = p.fy * s * .03;
    c.fillStyle = LIGHT[id]; c.beginPath(); c.ellipse(px + fx * .6, py + s * .1 + bob, s * .2, s * .16, 0, 0, 7); c.fill();
    c.fillStyle = '#2b2340';
    if (p.alive) { c.beginPath(); c.ellipse(px + fx - s * .11, py - s * .07 + fy + bob, s * .045, s * .06, 0, 0, 7); c.ellipse(px + fx + s * .11, py - s * .07 + fy + bob, s * .045, s * .06, 0, 0, 7); c.fill(); }
    else { c.font = `900 ${Math.round(s * .2)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('× ×', px, py - s * .06); }
    c.fillStyle = '#fff'; c.beginPath(); c.arc(px + fx - s * .095, py - s * .09 + fy + bob, s * .016, 0, 7); c.arc(px + fx + s * .125, py - s * .09 + fy + bob, s * .016, 0, 7); c.fill();
    c.fillStyle = '#2b2340'; c.beginPath(); c.arc(px + fx, py + s * .06 + bob, s * .03, 0, Math.PI); c.fill();
  }
  if (PHAT[id] && p.fy >= 0 || PHAT[id] > 1) drawHat(PHAT[id], px, py - s * .3 + bob, s, p.fx);
  if (p.frozen > 0) { c.fillStyle = 'rgba(140,205,255,.55)'; rr(px - s * .42, py - s * .44, s * .84, s * .88, s * .14); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, s * .04); c.stroke(); }
  if (p.curse && p.alive) { c.font = `${Math.round(s * .34)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText('💀', px, py - s * .56 + Math.sin(tNow * 8) * s * .03); }
  if (p.shield) { c.strokeStyle = 'rgba(63,207,142,.85)'; c.lineWidth = Math.max(2, s * .07); c.beginPath(); c.arc(px, py, s * (.46 + Math.sin(tNow * 6) * .015), 0, 7); c.stroke(); }
  c.restore();
}
function drawMon(m) {
  const s = ts * (m.type === 'boss' ? 1.3 : m.type === 'mini' ? .62 : m.type === 'split' ? 1.12 : 1), px = ox + (m.x + .5) * ts; let py = oy + (m.y + .5) * ts;
  c.save();
  if (!m.alive) { if (m.deadT > .4) { c.restore(); return; } const k = 1 - m.deadT / .4; c.globalAlpha = k; c.translate(px, py); c.scale(k, k); c.translate(-px, -py); }
  const frozen = m.alive && S.G && S.G.freezeT > 0, tSave = tNow; if (frozen) tNow = m.id;      // 凍住：動畫停格
  if (m.jump && m.alive) py -= Math.sin(Math.min(1, m.jump.t / m.jump.T) * Math.PI) * ts * (m.type === 'boss' ? 2 : .9);
  const flash = m.inv > 0 && Math.floor(tNow * 14) % 2, wob = Math.sin(tNow * 7 + m.id * 2);
  c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(px, oy + (m.y + .5) * ts + ts * .38, s * .28, s * .08, 0, 0, 7); c.fill();
  const eyes = (ey, sp, r, col) => {
    c.fillStyle = '#fff'; c.beginPath(); c.arc(px - sp, ey, r, 0, 7); c.arc(px + sp, ey, r, 0, 7); c.fill();
    c.fillStyle = col || '#2b2340'; c.beginPath(); c.arc(px - sp + m.dx * r * .4, ey + m.dy * r * .4, r * .55, 0, 7); c.arc(px + sp + m.dx * r * .4, ey + m.dy * r * .4, r * .55, 0, 7); c.fill();
  };
  if (m.type === 'windup' || m.boss === 'stomp') drawRobot(m, px, py, s, flash);
  else if (m.type === 'hopper') drawJack(m, px, py, s, flash, eyes);
  else if (m.type === 'slime' || m.type === 'boss' || m.type === 'split' || m.type === 'mini') {
    const boss = m.type === 'boss', rx = s * .34 * (1 + wob * .06), ry = s * .3 * (1 - wob * .06), by = py + s * .32;
    const teal = m.type === 'split' || m.type === 'mini';
    const BC = { summon: ['#8a4fd6', '#5a2c9c'], dash: ['#5fb8f2', '#2a6fa8'], bomb: ['#f0673a', '#9c2f14'], blink: ['#4b4a8f', '#23225a'] }[m.boss] || ['#8a4fd6', '#5a2c9c'];
    c.fillStyle = flash ? '#fff' : boss ? BC[0] : teal ? '#35c2c9' : '#58c95a';
    c.beginPath(); c.moveTo(px - rx, by); c.bezierCurveTo(px - rx, by - ry * 2.3, px + rx, by - ry * 2.3, px + rx, by); c.closePath(); c.fill();
    c.strokeStyle = boss ? BC[1] : teal ? '#1b8088' : '#2f8f3a'; c.lineWidth = Math.max(1.5, s * .04); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(px - rx * .4, by - ry * 1.25, rx * .2, ry * .22, -.5, 0, 7); c.fill();
    eyes(by - ry * .75, rx * .36, s * .075);
    if (m.type === 'split') { c.strokeStyle = '#1b8088'; c.setLineDash([s * .06, s * .06]); c.beginPath(); c.moveTo(px, by - ry * 1.7); c.lineTo(px, by - ry * 1.05); c.stroke(); c.setLineDash([]); }
    if (boss) {
      c.fillStyle = '#ffc23d'; c.beginPath(); const cy = by - ry * 1.72;
      c.moveTo(px - s * .2, cy); c.lineTo(px - s * .2, cy - s * .2); c.lineTo(px - s * .1, cy - s * .1); c.lineTo(px, cy - s * .24); c.lineTo(px + s * .1, cy - s * .1); c.lineTo(px + s * .2, cy - s * .2); c.lineTo(px + s * .2, cy); c.closePath(); c.fill();
      c.strokeStyle = '#c98a0f'; c.stroke();
      c.strokeStyle = '#2b2340'; c.lineWidth = Math.max(2, s * .04); c.beginPath(); c.moveTo(px - rx * .6, by - ry * 1.12); c.lineTo(px - rx * .15, by - ry * .98); c.moveTo(px + rx * .6, by - ry * 1.12); c.lineTo(px + rx * .15, by - ry * .98); c.stroke();
      if (m.tele > 0 && Math.floor(tNow * 12) % 2) { c.fillStyle = '#ef4b3f'; c.font = `900 ${Math.round(ts * .6)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', px + m.dx * ts * .8, py + m.dy * ts * .8 - ts * .1); }
      for (let k = 0; k < m.maxHp; k++) { c.fillStyle = k < m.hp ? '#ef4b3f' : 'rgba(43,35,64,.25)'; c.beginPath(); c.arc(px + (k - (m.maxHp - 1) / 2) * ts * .2, py - s * .62, ts * .07, 0, 7); c.fill(); }
    }
  } else if (m.type === 'bomber') {       // 炸彈怪：長腳的小炸彈
    const hop = Math.abs(Math.sin(tNow * 9 + m.id)) * s * .04, soon = m.bombT < .8 && Math.floor(tNow * 10) % 2; py -= hop;
    c.fillStyle = '#5a3a2a'; c.beginPath(); c.ellipse(px - s * .13, py + s * .32 + hop, s * .09, s * .05, 0, 0, 7); c.ellipse(px + s * .13, py + s * .32 + hop, s * .09, s * .05, 0, 0, 7); c.fill();
    c.fillStyle = flash ? '#fff' : soon ? '#ff8a2a' : '#f2a03d'; c.beginPath(); c.arc(px, py + s * .04, s * .28, 0, 7); c.fill(); c.strokeStyle = '#a8601a'; c.lineWidth = Math.max(1.5, s * .04); c.stroke();
    c.strokeStyle = '#5a3a2a'; c.lineWidth = Math.max(2, s * .05); c.beginPath(); c.moveTo(px, py - s * .24); c.quadraticCurveTo(px + s * .12, py - s * .42, px + s * .2, py - s * .36); c.stroke();
    c.fillStyle = Math.floor(tNow * 16) % 2 ? '#ffd23d' : '#ff5a2a'; c.beginPath(); c.arc(px + s * .2, py - s * .36, s * .06, 0, 7); c.fill();
    eyes(py + s * .02, s * .1, s * .065);
    c.strokeStyle = '#2b2340'; c.lineWidth = Math.max(2, s * .04); c.beginPath(); c.moveTo(px - s * .18, py - s * .1); c.lineTo(px - s * .04, py - s * .05); c.moveTo(px + s * .18, py - s * .1); c.lineTo(px + s * .04, py - s * .05); c.stroke();
  } else if (m.type === 'bat') {
    const fl = Math.sin(tNow * 18 + m.id) * s * .14; py += Math.sin(tNow * 5 + m.id) * s * .04 - s * .04;
    c.fillStyle = flash ? '#fff' : '#7d5bd0';
    c.beginPath(); c.moveTo(px - s * .12, py); c.lineTo(px - s * .44, py - s * .12 + fl); c.lineTo(px - s * .34, py + s * .06); c.lineTo(px - s * .42, py + s * .16 + fl * .4); c.lineTo(px - s * .1, py + s * .14); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(px + s * .12, py); c.lineTo(px + s * .44, py - s * .12 + fl); c.lineTo(px + s * .34, py + s * .06); c.lineTo(px + s * .42, py + s * .16 + fl * .4); c.lineTo(px + s * .1, py + s * .14); c.closePath(); c.fill();
    c.beginPath(); c.arc(px, py + s * .02, s * .2, 0, 7); c.fill();
    c.beginPath(); c.moveTo(px - s * .17, py - s * .1); c.lineTo(px - s * .15, py - s * .3); c.lineTo(px - s * .04, py - s * .15); c.moveTo(px + s * .17, py - s * .1); c.lineTo(px + s * .15, py - s * .3); c.lineTo(px + s * .04, py - s * .15); c.fill();
    eyes(py, s * .08, s * .055, '#b02a21');
  } else if (m.type === 'ghost') {
    py += Math.sin(tNow * 3 + m.id) * s * .05; c.globalAlpha *= .88;
    c.fillStyle = flash ? '#ffd9d4' : '#f4f6ff'; c.strokeStyle = '#a9b3d6'; c.lineWidth = Math.max(1.5, s * .04);
    c.beginPath(); c.moveTo(px - s * .28, py + s * .3); c.lineTo(px - s * .28, py - s * .05); c.arc(px, py - s * .05, s * .28, Math.PI, 0); c.lineTo(px + s * .28, py + s * .3);
    for (let k = 0; k < 4; k++) c.quadraticCurveTo(px + s * (.21 - k * .14), py + s * (.18 + (k & 1 ? .04 : 0) + wob * .02), px + s * (.14 - k * .14), py + s * .3);
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#2b2340'; c.beginPath(); c.ellipse(px - s * .1 + m.dx * s * .03, py - s * .06, s * .045, s * .07, 0, 0, 7); c.ellipse(px + s * .1 + m.dx * s * .03, py - s * .06, s * .045, s * .07, 0, 0, 7); c.ellipse(px + m.dx * s * .03, py + s * .1, s * .04, s * .05, 0, 0, 7); c.fill();
  } else {   // 小惡魔
    const hop = Math.abs(Math.sin(tNow * 10 + m.id)) * s * .05; py -= hop;
    c.fillStyle = flash ? '#fff' : '#e2504a';
    c.beginPath(); c.moveTo(px - s * .24, py - s * .16); c.lineTo(px - s * .3, py - s * .42); c.lineTo(px - s * .1, py - s * .26); c.moveTo(px + s * .24, py - s * .16); c.lineTo(px + s * .3, py - s * .42); c.lineTo(px + s * .1, py - s * .26); c.fill();
    c.beginPath(); c.arc(px, py + s * .02, s * .3, 0, 7); c.fill(); c.strokeStyle = '#8f231f'; c.lineWidth = Math.max(1.5, s * .04); c.stroke();
    eyes(py - s * .02, s * .11, s * .07);
    c.strokeStyle = '#2b2340'; c.lineWidth = Math.max(2, s * .045); c.beginPath(); c.moveTo(px - s * .2, py - s * .15); c.lineTo(px - s * .05, py - s * .08); c.moveTo(px + s * .2, py - s * .15); c.lineTo(px + s * .05, py - s * .08); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(px - s * .08, py + s * .14); c.lineTo(px - s * .04, py + s * .21); c.lineTo(px, py + s * .14); c.lineTo(px + s * .04, py + s * .21); c.lineTo(px + s * .08, py + s * .14); c.fill();
  }
  if (frozen) { tNow = tSave; const blink = S.G.freezeT < 1.2 && Math.floor(tNow * 10) % 2; if (!blink) { c.fillStyle = 'rgba(140,205,255,.5)'; rr(px - s * .42, oy + (m.y + .5) * ts - s * .46, s * .84, s * .9, s * .14); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, s * .04); c.stroke(); } }
  c.restore();
}
// 發條機器人（方方的鐵皮身體，頭上一支發條鑰匙：上發條時鑰匙一直轉、旁邊的箭頭是等一下要衝的方向）；發條大王是大一號、戴皇冠的
function drawRobot(m, px, py, s, flash) {
  const boss = m.type === 'boss', A = boss ? ['#e8568f', '#a32a5c', '#ff8fb8'] : ['#8fa3bf', '#54678a', '#c3d0e2'], wind = m.wind > 0 && m.wait > 0, run = m.alive && !m.wait && !m.jump && (m.dx || m.dy);
  const st = run ? Math.sin(tNow * 22) : 0, shk = wind ? Math.sin(tNow * 40) * s * .012 : 0, x = px + shk;
  c.fillStyle = '#3c4660'; rr(x - s * .24, py + s * .25 - Math.max(0, st) * s * .06, s * .19, s * .13, s * .05); c.fill(); rr(x + s * .05, py + s * .25 - Math.max(0, -st) * s * .06, s * .19, s * .13, s * .05); c.fill();
  if (!boss) {      // 發條鑰匙
    const kx = Math.cos(wind ? tNow * 9 : .4); c.fillStyle = '#ffc23d'; c.strokeStyle = '#a8750c'; c.lineWidth = Math.max(1, s * .03);
    c.fillRect(x - s * .025, py - s * .42, s * .05, s * .14);
    for (const q of [-1, 1]) { c.beginPath(); c.ellipse(x + q * s * .11 * kx, py - s * .44, Math.max(s * .025, s * .1 * Math.abs(kx)), s * .085, 0, 0, 7); c.fill(); c.stroke(); }
  }
  c.fillStyle = A[1]; rr(x - s * .3, py - s * .29, s * .6, s * .6, s * .12); c.fill();
  c.fillStyle = flash ? '#fff' : A[0]; rr(x - s * .3, py - s * .29, s * .6, s * .54, s * .12); c.fill();
  c.fillStyle = flash ? '#fff' : A[2]; rr(x - s * .22, py - s * .2, s * .44, s * .22, s * .08); c.fill();
  c.fillStyle = A[1]; for (const q of [-1, 1]) { c.beginPath(); c.arc(x + q * s * .22, py + s * .17, s * .025, 0, 7); c.fill(); }
  c.fillStyle = '#2b2340'; rr(x - s * .12, py + s * .09, s * .24, s * .08, s * .02); c.fill(); c.fillStyle = '#fff'; for (let k = 0; k < 3; k++) c.fillRect(x + s * (-.1 + k * .075), py + s * .105, s * .05, s * .05);
  if (m.dizzy > 0 && m.wait > 0) {      // 頭暈：眼睛打叉、星星繞圈
    c.strokeStyle = '#2b2340'; c.lineWidth = Math.max(2, s * .04); c.lineCap = 'round';
    for (const q of [-1, 1]) { const ex = x + q * s * .11, ey = py - s * .09, r = s * .05; c.beginPath(); c.moveTo(ex - r, ey - r); c.lineTo(ex + r, ey + r); c.moveTo(ex + r, ey - r); c.lineTo(ex - r, ey + r); c.stroke(); }
  } else {
    c.fillStyle = '#fff'; for (const q of [-1, 1]) { c.beginPath(); c.arc(x + q * s * .11, py - s * .09, s * .075, 0, 7); c.fill(); }
    c.fillStyle = boss ? '#a3121f' : '#2b2340'; for (const q of [-1, 1]) { c.beginPath(); c.arc(x + q * s * .11 + m.dx * s * .03, py - s * .09 + m.dy * s * .03, s * .042, 0, 7); c.fill(); }
    if (boss) { c.strokeStyle = '#2b2340'; c.lineWidth = Math.max(2, s * .04); c.beginPath(); c.moveTo(x - s * .2, py - s * .2); c.lineTo(x - s * .05, py - s * .15); c.moveTo(x + s * .2, py - s * .2); c.lineTo(x + s * .05, py - s * .15); c.stroke(); }
  }
  if (wind && (m.dx || m.dy)) { const a = Math.atan2(m.dy, m.dx), r = s * (.5 + .06 * Math.sin(tNow * 12)); c.save(); c.translate(px + Math.cos(a) * r, py + Math.sin(a) * r); c.rotate(a); c.fillStyle = '#ff8a1c'; c.strokeStyle = '#fff'; c.lineWidth = Math.max(1, s * .03); c.beginPath(); c.moveTo(s * .13, 0); c.lineTo(-s * .06, -s * .13); c.lineTo(-s * .06, s * .13); c.closePath(); c.fill(); c.stroke(); c.restore(); }
  if (boss) {
    const cy = py - s * .27; c.fillStyle = '#ffc23d'; c.beginPath(); c.moveTo(x - s * .2, cy); c.lineTo(x - s * .22, cy - s * .2); c.lineTo(x - s * .1, cy - s * .1); c.lineTo(x, cy - s * .24); c.lineTo(x + s * .1, cy - s * .1); c.lineTo(x + s * .22, cy - s * .2); c.lineTo(x + s * .2, cy); c.closePath(); c.fill(); c.strokeStyle = '#c98a0f'; c.lineWidth = Math.max(1.5, s * .03); c.stroke();
    if (m.dizzy > 0 && m.wait > 0) for (let k = 0; k < 3; k++) { const a = tNow * 5 + k * 2.09; c.font = `${Math.round(s * .2)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText('⭐', px + Math.cos(a) * s * .36, py - s * .42 + Math.sin(a) * s * .09); }
    for (let k = 0; k < m.maxHp; k++) { c.fillStyle = k < m.hp ? '#ef4b3f' : 'rgba(43,35,64,.25)'; c.beginPath(); c.arc(px + (k - (m.maxHp - 1) / 2) * ts * .2, py - s * .62, ts * .07, 0, 7); c.fill(); }
  }
}
// 驚喜盒：箱子裡彈出一個小丑頭，跳起來時彈簧拉長
function drawJack(m, px, py, s, flash, eyes) {
  const J = m.jump, k = J ? Math.min(1, J.t / J.T) : 0, soon = !J && m.wait > 0 && m.wait < .35, up = J ? .5 + .5 * Math.sin(k * Math.PI) : soon ? 0 : .32 + .08 * Math.sin(tNow * 6 + m.id), hy = py - s * (.02 + up * .3);
  c.strokeStyle = '#7b8496'; c.lineWidth = Math.max(1.5, s * .045); c.lineJoin = 'round'; c.beginPath(); const n = 6; for (let i = 0; i <= n; i++) c.lineTo(px + (i & 1 ? 1 : -1) * s * .08, py + s * .08 + (hy - py - s * .08) * i / n); c.stroke();
  c.fillStyle = '#6d3fa8'; rr(px - s * .27, py + s * .02, s * .54, s * .34, s * .06); c.fill();
  c.fillStyle = flash ? '#fff' : '#a566e0'; rr(px - s * .27, py + s * .02, s * .54, s * .29, s * .06); c.fill();
  c.fillStyle = '#ffd23d'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = s * (i & 1 ? .045 : .1); c.lineTo(px + Math.cos(a) * r, py + s * .17 + Math.sin(a) * r); } c.closePath(); c.fill();
  c.fillStyle = flash ? '#fff' : '#ffe3cc'; c.beginPath(); c.arc(px, hy, s * .2, 0, 7); c.fill(); c.strokeStyle = '#b97a4e'; c.lineWidth = Math.max(1.2, s * .03); c.stroke();
  c.fillStyle = '#35b36f'; c.beginPath(); c.moveTo(px - s * .15, hy - s * .13); c.lineTo(px + s * .02, hy - s * .4); c.lineTo(px + s * .15, hy - s * .13); c.closePath(); c.fill(); c.fillStyle = '#ffd23d'; c.beginPath(); c.arc(px + s * .02, hy - s * .4, s * .05, 0, 7); c.fill();
  eyes(hy - s * .02, s * .08, s * .045);
  c.fillStyle = '#ef4b3f'; c.beginPath(); c.arc(px, hy + s * .06, s * .045, 0, 7); c.fill();
}
function puff(x, y, n, col, sp, size, life) {
  for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, v = (sp || 2) * (.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: (life || .5) * (.6 + Math.random() * .6), col, size: (size || .12) * (.6 + Math.random() * .8) }); }
}
function onEvents(G, quiet) {
  const P = PAL[G.world], count = S.scene === 'play' && (OL.guest || !G.players[0].bot);      // 圖鑑和成就的統計：只算真的有人在玩的時候
  if (OL.host && S.scene === 'play' && G === S.G && OL.evq.length < 300) for (const e of G.ev) OL.evq.push(e);      // 連線對戰：事件也送給客人（音效、煙霧）
  for (const e of G.ev) {
    if (count) {
      if (e.t === 'mdie') { const k = e.type === 'boss' ? 'boss-' + e.boss : e.type; save.st.kill[k] = (save.st.kill[k] || 0) + 1; statDirty = true; }
      else if (e.t === 'crate' && G.mode === 'adv') { save.st.crate++; statDirty = true; }
      else if (e.t === 'item' && G.players[e.id] && (OL.on ? e.id === OL.me : G.players[e.id].human)) { save.st.item++; statDirty = true; }
    }
    switch (e.t) {
      case 'place': if (!quiet) sfx.place(); break;
      case 'boom': puff(e.x, e.y, 6, 'rgba(90,80,90,.55)', 1.2, .2, .7); rings.push({ x: e.x, y: e.y, life: 0 }); shake = Math.min(.3, shake + .12); if (!quiet) sfx.boom(); break;
      case 'crate': puff(e.x, e.y, 7, P.crD, 3, .1, .5); puff(e.x, e.y, 4, P.cr, 2.5, .1, .5); break;
      case 'item': puff(e.x, e.y, 8, '#ffd23d', 2.5, .07, .45); floats.push({ x: e.x, y: e.y - .3, text: '+' + ICON[e.it], life: 0 }); if (!quiet) sfx.item(); break;
      case 'summon': puff(e.x, e.y, 10, '#c9a6ff', 3, .09, .5); if (!quiet) sfx.tp(); break;
      case 'tele': if (!quiet) sfx.alarm(); break;
      case 'freeze': banner(G.mode === 'adv' ? '❄️ 怪物被凍住了！' : '❄️ 冰凍！', 1.2); if (!quiet) sfx.freeze(); break;
      case 'curse': floats.push({ x: e.x, y: e.y - .5, text: '💀 ' + CURSE[e.type], life: -0.6 }); if (!quiet) sfx.curse(); break;
      case 'itemburn': puff(e.x, e.y, 5, '#888', 1.5, .08, .4); break;
      case 'hurt': puff(e.x, e.y, 8, '#ef4b3f', 3, .08, .4); shake = .3; hitStop = .09; if (!quiet) sfx.hurt(); break;
      case 'shield': puff(e.x, e.y, 10, '#3fcf8e', 3, .08, .5); if (!quiet) sfx.kick(); break;
      case 'die': puff(e.x, e.y, 14, COLORS[e.id], 3.5, .1, .7); shake = .35; hitStop = .12; if (!quiet) sfx.die(); break;
      case 'mdie': puff(e.x, e.y, 12, '#fff', 3, .1, .5); puff(e.x, e.y, 6, '#ffd23d', 2, .07, .6); if (!quiet) sfx.mdie(); break;
      case 'mhurt': puff(e.x, e.y, 8, '#fff', 3, .08, .4); if (!quiet) sfx.hurt(); break;
      case 'kick': if (!quiet) sfx.kick(); break;
      case 'door': puff(e.x, e.y, 10, '#ffc23d', 2, .07, .7); break;
      case 'open': puff(e.x, e.y, 14, '#ffc23d', 3, .08, .9); banner('出口打開了！', 1.6); if (!quiet) sfx.open(); break;
      case 'tp': puff(e.fx, e.fy, 8, '#cfe6ff', 2.5, .08, .4); puff(e.x, e.y, 10, '#fff', 3, .08, .5); if (!quiet) sfx.tp(); break;
      case 'vent': puff(e.x, e.y, 6, '#ff8a2a', 2.5, .1, .5); if (!quiet) sfx.vent(); break;
      case 'flip': puff(e.x, e.y, 10, '#ffd23d', 3, .08, .5); if (!quiet) sfx.flip(); break;
      case 'wind': if (!quiet) sfx.wind(); break;
      case 'hop': if (!quiet) sfx.hop(); break;
      case 'leap': puff(e.x, e.y, 8, '#fff', 2.5, .1, .5); if (!quiet) sfx.leap(); break;
      case 'stomp': puff(e.x, e.y, 16, 'rgba(120,110,130,.6)', 3.5, .18, .6); rings.push({ x: e.x, y: e.y, life: 0 }); shake = .35; if (!quiet) sfx.stomp(); break;
      case 'crush': puff(e.x, e.y, 5, P.sh, 2, .12, .4); shake = Math.min(.25, shake + .08); bgDirty = true; if (!quiet) sfx.crush(); break;
      case 'sudden': banner('⚠️ 場地開始縮小！', 2); if (!quiet) sfx.alarm(); break;
    }
  }
  G.ev.length = 0;
}
let bannerText = '', bannerT = 0, statDirty = false;
const rings = [];
function banner(t, d) { if (S.scene !== 'play') return; bannerText = t; bannerT = d; }

function draw(G, dim) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const P = PAL[G.world];
  c.fillStyle = P.out; c.fillRect(0, 0, cw, ch);
  if (bgDirty) buildBg(G);
  const sx = shake > 0 ? (Math.random() - .5) * shake * ts * .5 : 0, sy = shake > 0 ? (Math.random() - .5) * shake * ts * .5 : 0;
  c.save(); c.translate(sx, sy);
  c.fillStyle = 'rgba(0,0,0,.18)'; rr(ox - 3, oy - 1, ts * W + 6, ts * H + 8, ts * .2); c.fill();
  c.drawImage(bg, ox, oy, ts * W, ts * H);
  for (let i = 0; i < C.N; i++) if (scorch[i] > 0 && G.grid[i] === C.FLOOR) { c.fillStyle = `rgba(30,20,25,${(.28 * Math.min(1, scorch[i])).toFixed(3)})`; c.beginPath(); c.ellipse(ox + (i % W + .5) * ts, oy + (((i / W) | 0) + .5) * ts, ts * .4, ts * .34, 0, 0, 7); c.fill(); }
  if (G.belt) for (let i = 0; i < C.N; i++) { const d = C.beltDir(G, i); if (d) drawBelt(ox + (i % W) * ts, oy + ((i / W) | 0) * ts, d, G.beltSp); }
  if (G.btns) for (const b of G.btns) drawBtn(ox + (b.i % W) * ts, oy + ((b.i / W) | 0) * ts, b.on);
  for (const v of G.vents) if (G.grid[v.i] === C.FLOOR) drawVent(v);
  G.portals.forEach((pr, k) => { for (const i of pr) if (G.grid[i] === C.FLOOR) drawPortal(ox + (i % W) * ts, oy + ((i / W) | 0) * ts, k); });
  for (let i = 0; i < C.N; i++) {
    const x = i % W, y = (i / W) | 0, px = ox + x * ts, py = oy + y * ts;
    if (G.items[i] === IT.DOOR) drawDoor(px, py, G.doorOpen);
    else if (G.items[i]) drawItem(px, py, G.items[i], i);
    if (G.grid[i] === C.SOFT) {
      drawCrate(px, py, P, G.world, G.burnT[i]);
      if (G.doorOpen && !G.doorShown && i === G.doorI) {      // 怪物清光了還沒找到門：提示在哪個箱子
        c.fillStyle = '#ffc23d'; c.font = `${Math.round(ts * .4)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.globalAlpha = .6 + .4 * Math.sin(tNow * 6); c.fillText('✨', px + ts / 2, py + ts * .42); c.globalAlpha = 1;
      }
    }
  }
  if (!dim && G.mode === 'adv' && (G.kid || (!G.endless && !G.daily && S.stage < 3))) {      // 小朋友模式和前三關：先畫出火焰會到哪裡
    c.fillStyle = `rgba(239,75,63,${(.16 + .08 * Math.sin(tNow * 8)).toFixed(3)})`;
    for (const b of G.bombs) for (const i of reach(G, b)) { rr(ox + (i % W) * ts + ts * .1, oy + ((i / W) | 0) * ts + ts * .1, ts * .8, ts * .8, ts * .16); c.fill(); }
  }
  for (const m of G.mons) if (m.alive && m.jump) drawLanding(m, G);
  for (const b of G.bombs) drawBomb(b);
  drawFlames(G);
  for (const m of G.mons) if (!m.jump) drawMon(m);
  for (const p of G.players.slice().sort((a, b) => a.y - b.y)) drawBuddy(p);
  for (const m of G.mons) if (m.jump) drawMon(m);      // 跳在半空中的蓋在最上面
  for (const p of parts) { const k = 1 - p.life / p.max; c.globalAlpha = k; c.fillStyle = p.col; c.beginPath(); c.arc(ox + (p.x + .5) * ts, oy + (p.y + .5) * ts, p.size * ts * (.5 + k * .5), 0, 7); c.fill(); }
  for (const r of rings) { const k = r.life / .3; c.globalAlpha = (1 - k) * .7; c.strokeStyle = '#fff'; c.lineWidth = ts * .1 * (1 - k); c.beginPath(); c.arc(ox + (r.x + .5) * ts, oy + (r.y + .5) * ts, ts * (.3 + k * .9), 0, 7); c.stroke(); }
  c.globalAlpha = 1;
  c.font = `900 ${Math.round(ts * .42)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const f of floats) { c.globalAlpha = Math.min(1, 1 - f.life / .9); c.fillStyle = '#000'; c.fillText(f.text, ox + (f.x + .5) * ts, oy + (f.y + .5 - f.life * .8) * ts); }
  c.globalAlpha = 1; c.restore();
  if (dim) return;
  // 兩人對戰：頭上標 1P／2P
  if (G.mode === 'battle' && S.match && G.time < 4) for (const p of G.players) if (p.alive) {
    const label = OL.on ? (p.id === OL.me ? '你' : p.human ? (p.id + 1) + 'P' : '') : p.human ? (S.match.humans > 1 ? (p.id + 1) + 'P' : '你') : '';
    if (!label) continue;
    c.font = `900 ${Math.round(ts * .34)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const px = ox + (p.x + .5) * ts, py = oy + (p.y - .25) * ts - Math.abs(Math.sin(tNow * 5)) * ts * .1;
    c.fillStyle = COLORS[p.id]; rr(px - ts * .32, py - ts * .22, ts * .64, ts * .44, ts * .14); c.fill(); c.fillStyle = '#fff'; c.fillText(label, px, py + 1);
  }
  if (G.mode === 'adv' && !G.endless && !G.daily && S.stage === 0 && !G.over && S.intro <= 0) {
    const p = G.players[0];
    const tip = G.doorOpen ? (G.doorShown ? '走進發亮的出口！' : '出口藏在閃 ✨ 的木箱底下，把它炸開') : G.bombs.length ? '快躲到轉角後面，別站在紅色格子上！' : G.time < 12 && !p.lost ? (touch ? '走到木箱旁邊，按 💣 放炸彈' : '走到木箱旁邊，按空白鍵放炸彈') : '用炸彈把怪物全部炸掉';
    const fs = Math.round(Math.max(13, Math.min(ts * .42, 22)));
    c.font = `900 ${fs}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(tip).width + fs * 1.6, y = oy + ts * (H - .5);
    c.fillStyle = 'rgba(255,255,255,.93)'; rr(cw / 2 - w / 2, y - fs * .95, w, fs * 1.9, fs * .95); c.fill();
    c.fillStyle = '#2b2340'; c.fillText(tip, cw / 2, y + 1);
  }
  let text = '';
  if (S.intro > 0) text = S.intro > .45 ? '預備…' : '開始！';
  else if (bannerT > 0) text = bannerText;
  else if (OL.guest && (!OL.hostUp || OL.conn !== 'open')) text = olStatusText();
  else if (OL.guest && OL.pz) text = '房主暫停了';
  else if (S.fast) text = '電腦們還在打…（快轉中）';
  else if (OL.guest && OL.me < 1 && !G.over) text = '這一場你先看，下一場一起玩';
  if (text) {
    const fs = Math.round(Math.min(ts * .9, cw * .075));
    c.font = `900 ${fs}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(text).width + fs * 1.2, y = oy + ts * H * .5;
    c.fillStyle = 'rgba(43,35,64,.82)'; rr(cw / 2 - w / 2, y - fs * .85, w, fs * 1.7, fs * .5); c.fill();
    c.fillStyle = '#fff'; c.fillText(text, cw / 2, y + 2);
  }
}

// ───────── HUD ─────────
const hudCache = {};
function setHtml(id, html) { if (hudCache[id] !== html) { hudCache[id] = html; $(id).innerHTML = html; } }
function fmt(t) { t = Math.max(0, Math.ceil(t)); return ((t / 60) | 0) + ':' + String(t % 60).padStart(2, '0'); }
function updateHud(G) {
  if (G.mode === 'adv') {
    const p = G.players[0], w = (S.stage / C.PER_WORLD) | 0, max = G.kid ? 5 : 3;
    setHtml('cTitle', G.daily ? `<span class="t">每日挑戰</span>${+G.daily.slice(5, 7)}/${+G.daily.slice(8)}` : G.endless ? `<span class="t">無盡迷宮</span>第 ${G.endless} 層` : `<span class="t">${C.WORLDS[w].name}</span>${w + 1}-${S.stage % C.PER_WORLD + 1}`);
    let h = ''; for (let k = 0; k < Math.max(max, p.hearts); k++) h += k < p.hearts ? '♥' : '<span class="lost">♥</span>';
    setHtml('cHearts', h);
    setHtml('cKit', `<span>💣${p.bombsMax}</span><span>🔥${p.range}</span><i class="${p.shoes ? 'on' : ''}">👟${p.shoes || ''}</i><i class="${p.kick ? 'on' : ''}">🥾</i><i class="${p.shield ? 'on' : ''}">🛡️</i>${p.pierce ? '<span>🌟</span>' : ''}`);
    const left = G.mons.filter(m => m.alive).length;
    setHtml('cTime', (left ? `👾 ${left}　` : '🚪　') + '⏱ ' + (G.timeLeft === Infinity ? fmt(G.time) : fmt(G.timeLeft)));
    $('cTime').classList.toggle('low', G.timeLeft < 30);
  } else {
    const M = S.match;
    setHtml('cTitle', `<span class="t">先贏 ${M.target} 回合</span>第 ${M.round} 回合`);
    setHtml('cScore', G.players.map(p => `<span class="${p.alive ? '' : 'out'}"><b style="background:${COLORS[p.id]}"></b>${M.wins[p.id]}</span>`).join(''));
    const left = G.sd.start - G.time;
    setHtml('cTime', left > 0 ? '⏱ ' + fmt(left) : '⚠️ 縮小中');
    $('cTime').classList.toggle('low', left < 10);
  }
}

// ───────── 操作 ─────────
const stacks = [[], []], DV = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
const SOLO = { ArrowUp: [0, 'u'], ArrowDown: [0, 'd'], ArrowLeft: [0, 'l'], ArrowRight: [0, 'r'], KeyW: [0, 'u'], KeyS: [0, 'd'], KeyA: [0, 'l'], KeyD: [0, 'r'] };
const DUO = { ArrowUp: [1, 'u'], ArrowDown: [1, 'd'], ArrowLeft: [1, 'l'], ArrowRight: [1, 'r'], KeyW: [0, 'u'], KeyS: [0, 'd'], KeyA: [0, 'l'], KeyD: [0, 'r'] };
const BOMB_SOLO = { Space: 0, Enter: 0, NumpadEnter: 0, KeyX: 0, KeyJ: 0 }, BOMB_DUO = { Space: 0, KeyF: 0, Enter: 1, NumpadEnter: 1, Slash: 1, Period: 1, ShiftRight: 1 };
const sticks = [{ id: null, o: null, dir: null, el: $('stick') }, { id: null, o: null, dir: null, el: $('stick2') }];
function duo() { return !OL.on && S.G && S.G.mode === 'battle' && S.match && S.match.humans > 1; }
function wantBomb(i) { const G = S.G; if (!G || S.scene !== 'play' || S.paused || S.intro > 0) return; if (OL.guest) { if (i === 0 && OL.me > 0) { OL.bn++; olGuestInput(true); } return; } const p = G.players[i]; if (p && p.human && p.alive && !p.remote) p.wantBomb = true; }
addEventListener('keydown', e => {
  if (S.scene !== 'play') { if (e.code === 'Escape') { const b = document.querySelector('.scr:not([hidden]) [data-back]'); if (b) b.click(); else if (!$('sTitle').hidden) location.href = '../index.html'; } return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (!$('dlg').hidden && !S.paused) return; togglePause(); e.preventDefault(); return; }
  if (S.newDlg && !$('dlg').hidden && !e.repeat && BOMB_SOLO[e.code] != null) { $('dBtn').firstElementChild.click(); e.preventDefault(); return; }      // 新機關的說明：按空白鍵或 Enter 就開始
  const m = (duo() ? DUO : SOLO)[e.code];
  if (m) { const st = stacks[m[0]]; if (!st.includes(m[1])) st.push(m[1]); e.preventDefault(); return; }
  const b = (duo() ? BOMB_DUO : BOMB_SOLO)[e.code];
  if (b != null) { if (!e.repeat) wantBomb(b); e.preventDefault(); }
});
addEventListener('keyup', e => { for (const map of [SOLO, DUO]) { const m = map[e.code]; if (m) { const st = stacks[m[0]], k = st.indexOf(m[1]); if (k >= 0) st.splice(k, 1); } } });
addEventListener('blur', () => { stacks[0].length = stacks[1].length = 0; });
function showTouch() {
  const on = touch && S.scene === 'play', dt = on && duoTouch();
  $('stick').hidden = !on; $('bBomb').hidden = !on; $('stick2').hidden = !dt; $('bBomb2').hidden = !dt;
}
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch' && !touch) { touch = true; layout(); showTouch(); }
  if (S.scene !== 'play' || !touch) return;
  au();
  // 一個人：左半邊是搖桿、右半邊點一下放炸彈。兩個人：左半邊 1P、右半邊 2P，各有自己的炸彈鈕
  const k = duoTouch() ? (e.clientX < cw / 2 ? 0 : 1) : (e.clientX < cw * .55 ? 0 : -1);
  if (k < 0) { wantBomb(0); return; }
  const st = sticks[k]; if (st.id != null) return;
  st.id = e.pointerId; st.o = { x: e.clientX, y: e.clientY }; st.dir = null;
  st.el.style.left = e.clientX + 'px'; st.el.style.top = e.clientY + 'px'; st.el.classList.remove('idle');
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
});
cv.addEventListener('pointermove', e => {
  const st = sticks.find(q => q.id === e.pointerId); if (!st) return;
  const dx = e.clientX - st.o.x, dy = e.clientY - st.o.y, d = Math.hypot(dx, dy);
  // 手指滑太遠時底座跟著走，換方向不用把手指拉回來
  if (d > 60) { st.o.x += dx * (d - 60) / d; st.o.y += dy * (d - 60) / d; st.el.style.left = st.o.x + 'px'; st.el.style.top = st.o.y + 'px'; }
  st.dir = d < 14 ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u');
  const k = Math.min(1, 42 / (d || 1));
  st.el.firstElementChild.style.transform = `translate(${dx * k}px,${dy * k}px)`;
});
function stickUp(e) { const st = sticks.find(q => q.id === e.pointerId); if (!st) return; st.id = null; st.dir = null; stickHome(); }
cv.addEventListener('pointerup', stickUp); cv.addEventListener('pointercancel', stickUp);
[['bBomb', 0], ['bBomb2', 1]].forEach(([id, k]) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); wantBomb(k); $(id).classList.add('on'); setTimeout(() => $(id).classList.remove('on'), 120); au(); }));
addEventListener('contextmenu', e => e.preventDefault());
// 手把：第 1 支控制 1P、第 2 支控制 2P。方向鍵或左搖桿走路，任一顆主要按鈕放炸彈，Start 暫停
const padDir = [null, null], padPrev = [{}, {}];
function pollPads() {
  let list = []; try { list = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) {}
  let k = 0;
  for (const g of list) {
    if (!g || !g.connected || k > 1) continue;
    const ax = g.axes || [], pr = i => !!(g.buttons[i] && g.buttons[i].pressed);
    padDir[k] = pr(12) || ax[1] < -.5 ? 'u' : pr(13) || ax[1] > .5 ? 'd' : pr(14) || ax[0] < -.5 ? 'l' : pr(15) || ax[0] > .5 ? 'r' : null;
    const bomb = pr(0) || pr(1) || pr(2) || pr(3), st = pr(9);
    if (bomb && !padPrev[k].bomb) wantBomb(k);
    if (st && !padPrev[k].st) togglePause();
    padPrev[k] = { bomb, st }; k++;
  }
  for (; k < 2; k++) padDir[k] = null;
}
function applyInput(G) {
  for (const p of G.players) {
    if (!p.human || p.bot || p.remote) continue;
    let d = stacks[p.id] && stacks[p.id][stacks[p.id].length - 1];
    if (sticks[p.id] && sticks[p.id].dir) d = sticks[p.id].dir;
    if (padDir[p.id]) d = padDir[p.id];
    const v = d ? DV[d] : [0, 0]; p.ix = v[0]; p.iy = v[1];
  }
  if (OL.host) olRemoteInput(G);
}

// ───────── 流程 ─────────
function show(id) { for (const s of document.querySelectorAll('.scr')) s.hidden = s.id !== id; if (window.HowStrip) HowStrip.wake(); }
function dlg(title, body, btns) {
  $('dT').textContent = title; $('dB').innerHTML = body || ''; const box = $('dBtn'); box.innerHTML = '';
  for (const b of btns) { const el = document.createElement('button'); el.className = 'big' + (b.pri ? ' pri' : ''); const lab = () => typeof b.label === 'function' ? b.label() : b.label;
    el.textContent = lab(); el.onclick = () => { sfx.ui(); if (!b.keep) $('dlg').hidden = true; b.fn(); if (b.keep) el.textContent = lab(); }; box.appendChild(el); }
  $('dlg').hidden = false; S.newDlg = false;
}
function enterPlay(G) {
  applyLooks(true);
  S.G = G; S.scene = 'play'; S.paused = false; S.intro = 1.3; S.shownOver = false; S.fast = false; parts.length = 0; floats.length = 0; rings.length = 0; scorch.fill(0); hitStop = 0; lastSec = -1; bannerT = 0; shake = 0;
  stacks[0].length = stacks[1].length = 0; sticks.forEach(st => { st.id = null; st.dir = null; });
  show(''); $('hud').hidden = false; $('dlg').hidden = true;
  const adv = G.mode === 'adv'; $('cHearts').hidden = !adv; $('cKit').hidden = !adv; $('cScore').hidden = adv;
  updateHud(G); showTouch(); layout(); requestAnimationFrame(layout);
}
function toMenu(screen) {
  applyLooks(false);
  S.scene = 'menu'; S.paused = false; $('hud').hidden = true; $('dlg').hidden = true; showTouch();
  S.G = C.newBattle({ humans: 0, bots: 4, level: 1 }); parts.length = 0; floats.length = 0;
  show(screen || 'sTitle'); layout(); paintBest();
  if (screen === 'sStages') renderStages();
}
function startStage(i) {
  S.stage = i; S.match = null; S.endless = null;
  const G = C.newAdventure(i, { kid: save.kid });
  if (/[?&]auto=1/.test(location.search)) { G.players[0].bot = C.mkBot(2); }
  enterPlay(G);
  if (!G.players[0].bot && NEW_AT[i] && !(save.stars[i] > 0)) showNew(NEW_AT[i], i);
}
// 第一次碰到新機關、新怪物的那一關：開始前先放一排會動的圖解（還沒過關時，每次打開遊戲只放一次）
const NEW_AT = { 32: ['belt', 'wind'], 34: ['hop'], 35: ['btn'], 39: ['stomp'] }, newSeen = new Set();
function showNew(list, id) {
  if (newSeen.has(id) || !window.HowStrip) return;
  newSeen.add(id); S.paused = true;
  dlg('看一看 👀', '', [{ label: '開始！', pri: true, fn: () => { S.paused = false; } }]);
  for (const k of list) $('dB').appendChild(HowStrip.make(HOW_STRIPS[k][0], HOW_STRIPS[k][1]));
  S.newDlg = true; HowStrip.wake();
}
function startEndless(floor, carry) {
  S.match = null; S.endless = { floor: floor || 1 };
  const G = C.newEndless(S.endless.floor, carry || null, { kid: save.kid });
  if (/[?&]auto=1/.test(location.search)) G.players[0].bot = C.mkBot(2);
  enterPlay(G);
}
// 每日挑戰：同一天每個人都是同一張地圖（用日期當種子），比誰快；連續幾天有過關會累計
function dayStr(off) { const d = new Date(Date.now() + (off || 0) * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function startDaily() {
  const day = dayStr(), n = +day.replace(/-/g, '');
  S.match = null; S.endless = null;
  const G = C.newDaily(n, { kid: save.kid });
  G.endless = 0; G.daily = day;
  if (/[?&]auto=1/.test(location.search)) G.players[0].bot = C.mkBot(2);
  enterPlay(G);
  if (G.world === 'toy' && !G.players[0].bot && !(save.stars[35] > 0)) showNew(G.mons.some(m => m.boss) ? ['belt', 'stomp'] : ['belt', 'btn'], 'day');      // 闖關還沒玩到玩具工廠的人，先看機關怎麼動
}
function startMatch() {
  if (OL.host) { olStartMatch(); return; }
  const b = save.bt, humans = b.h, bots = Math.min(b.b, 4 - humans);
  S.match = { humans, bots, level: b.l, target: b.w, wins: [0, 0, 0, 0], round: 0 };
  nextRound();
}
function nextRound() { const M = S.match, b = save.bt; M.round++; const G = C.newBattle({ humans: M.humans, bots: M.bots, level: M.level, world: b.m >= 0 ? C.WORLDS[b.m].key : undefined, itemRate: [.22, .4, .62][b.i] }); if (OL.host) olRound(G); enterPlay(G); }
function togglePause() {
  if (S.scene !== 'play' || (S.G && S.G.over)) return;
  if (OL.guest) {      // 客人：畫面不能停（房主那邊還在跑），只開選單
    if (!$('dlg').hidden) { $('dlg').hidden = true; return; }
    dlg('選單', '對戰還在進行，關掉這個視窗就回到場上。', [{ label: '回到場上', pri: true, fn: () => {} },
      { label: () => '聲音：' + (save.mute ? '靜音' : save.music ? '音樂＋音效' : '只有音效'), keep: true, fn: () => $('bMute').onclick() }, { label: '離開房間', fn: () => olEnd('sBattle') }]);
    return;
  }
  if (S.paused) { S.paused = false; $('dlg').hidden = true; return; }
  S.paused = true; stacks[0].length = stacks[1].length = 0; if (statDirty) { statDirty = false; store(); }
  const adv = S.G.mode === 'adv';
  if (OL.host) {
    dlg('暫停', '大家的畫面都會停住。', [{ label: '繼續', pri: true, fn: () => { S.paused = false; } },
      { label: () => '聲音：' + (save.mute ? '靜音' : save.music ? '音樂＋音效' : '只有音效'), keep: true, fn: () => $('bMute').onclick() },
      { label: '重新開始這場', fn: startMatch }, { label: '結束對戰（回房間）', fn: olToLobby }]);
    return;
  }
  dlg('暫停', '', [
    { label: '繼續', pri: true, fn: () => { S.paused = false; } },
    { label: () => '聲音：' + (save.mute ? '靜音' : save.music ? '音樂＋音效' : '只有音效'), keep: true, fn: () => $('bMute').onclick() },
    { label: '重新開始', fn: () => S.G.daily ? startDaily() : S.G.endless ? startEndless() : adv ? startStage(S.stage) : startMatch() },
    { label: S.G.endless || S.G.daily ? '回主選單' : adv ? '回選關' : '回對戰設定', fn: () => toMenu(S.G.endless || S.G.daily ? '' : adv ? 'sStages' : 'sBattle') },
  ]);
}
$('bPause').onclick = togglePause;
function starsHtml(n) { return '★'.repeat(n) + '<i>' + '★'.repeat(3 - n) + '</i>'; }
function onOver(G) {
  if (G.daily) {
    const o = G.over, D = save.daily;
    if (o.win) {
      sfx.win(); const t = Math.round(o.time * 10) / 10;
      if (D.date !== G.daily) { D.streak = D.last === dayStr(-1) || D.last === G.daily ? D.streak + (D.last === G.daily ? 0 : 1) : 1; D.date = D.last = G.daily; D.best = t; }
      else if (t < D.best) D.best = t;
      store();
      dlg('今天的挑戰過關！', `用了 <b>${t} 秒</b>，今天最快 <b>${D.best} 秒</b>。<br>已經連續 <b>${D.streak}</b> 天過關 🔥`, [
        { label: '再跑一次（拚更快）', pri: true, fn: startDaily }, { label: '回主選單', fn: () => toMenu() }]);
    } else {
      sfx.lose();
      dlg(o.timeout ? '時間到了' : '被打倒了', '今天的地圖都一樣，多試幾次就會熟。', [{ label: '再試一次', pri: true, fn: startDaily }, { label: '回主選單', fn: () => toMenu() }]);
    }
    return;
  }
  if (G.endless) {
    const o = G.over, f = G.endless, p = G.players[0];
    if (o.win) {
      sfx.win(); const bk = G.kid ? 'bestKid' : 'best'; if (f > save[bk]) { save[bk] = f; store(); }
      const bonus = f % 5 === 0 && p.hearts < 5;
      dlg(`第 ${f} 層過關！`, (bonus ? '打倒大王，補一顆 ❤️<br>' : '') + '道具和愛心會帶到下一層。', [
        { label: `往第 ${f + 1} 層 →`, pri: true, fn: () => startEndless(f + 1, { bombsMax: p.bombsMax, range: p.range, shoes: p.shoes, kick: p.kick, pierce: p.pierce, hearts: p.hearts + (bonus ? 1 : 0) }) },
        { label: '先到這裡', fn: () => toMenu() }]);
    } else {
      sfx.lose();
      dlg(o.timeout ? '時間到了' : '被打倒了', `這次到了<b>第 ${f} 層</b>，${G.kid ? '小朋友模式' : ''}最高紀錄是第 ${Math.max(save[G.kid ? 'bestKid' : 'best'] + 1, f)} 層。`, [
        { label: '再挑戰一次', pri: true, fn: () => startEndless() }, { label: '回主選單', fn: () => toMenu() }]);
    }
    return;
  }
  if (G.mode === 'adv') {
    const o = G.over;
    if (o.win) {
      sfx.win();
      const best = Math.max(save.stars[S.stage] || 0, o.stars); save.stars[S.stage] = best; store();
      const last = S.stage === C.STAGES.length - 1;
      const btns = [];
      if (!last) btns.push({ label: '下一關 →', pri: true, fn: () => startStage(S.stage + 1) });
      btns.push({ label: '再玩一次', pri: last, fn: () => startStage(S.stage) }, { label: '回選關', fn: () => toMenu('sStages') });
      dlg(last ? '全部過關！🎉' : '過關！', `<div class="stars">${starsHtml(o.stars)}</div>${o.lost === 0 ? '<b>✓ 沒有受傷</b>' : '✗ 沒有受傷'}<br>${o.time <= G.par ? '<b>✓' : '✗'} ${G.par} 秒內過關${o.time <= G.par ? '</b>' : ''}（你用了 ${Math.round(o.time)} 秒）`, btns);
    } else {
      sfx.lose();
      dlg(o.timeout ? '時間到了' : '被打倒了', o.timeout ? '下次動作快一點！' : '放完炸彈記得躲到轉角後面。', [
        { label: '再試一次', pri: true, fn: () => startStage(S.stage) }, { label: '回選關', fn: () => toMenu('sStages') }]);
    }
  } else {
    const M = S.match, w = G.over.winner;      // 勝場在主迴圈裡判定結束的那一刻就加了（連線對戰時客人才拿得到）
    const human = w >= 0 && !!G.players[w] && G.players[w].human, mine = OL.on ? w >= 0 && w === OL.me : human;
    if (mine && M.bots > 0) { save.st.wins++; store(); }
    const who = w < 0 ? '平手！' : OL.on ? (mine ? '你贏了！' : human ? `${w + 1}P 贏了！` : `${NAMES[w]}（電腦）贏了`) : (M.humans > 1 ? (human ? `${w + 1}P 贏了！` : `${NAMES[w]}（電腦）贏了`) : (human ? '你贏了！' : `${NAMES[w]}贏了`));
    const lateNote = G.over.late ? '大家都倒了，撐到最後的人贏。<br>' : '';
    const sc = lateNote + '<div class="sc">' + G.players.map(p => `<span><b style="background:${COLORS[p.id]}"></b>${M.wins[p.id]}</span>`).join('') + '</div>';
    const done = w >= 0 && M.wins[w] >= M.target;
    if (OL.on ? mine : human) sfx.win(); else sfx.lose();
    if (OL.guest) { dlg((done && mine ? '🏆 ' : '') + who, sc + (done ? '這場對戰結束了。' : `先贏 ${M.target} 回合的人獲勝`) + '<br>等房主開下一' + (done ? '場' : '回合') + '…', [{ label: '離開房間', fn: () => olEnd('sBattle') }]); return; }
    if (OL.host) {
      if (done) dlg((mine ? '🏆 ' : '') + who, sc + (mine ? '拿下這場對戰！' : '這場對戰結束了。'), [{ label: '再打一場', pri: true, fn: startMatch }, { label: '回房間', fn: olToLobby }]);
      else dlg(who, sc + `先贏 ${M.target} 回合的人獲勝`, [{ label: '下一回合', pri: true, fn: nextRound }, { label: '結束對戰（回房間）', fn: olToLobby }]);
      return;
    }
    if (done) dlg((human ? '🏆 ' : '') + who, sc + (human ? '拿下這場對戰！' : '這場對戰輸了，再來一次？'), [
      { label: '再打一場', pri: true, fn: startMatch }, { label: '回對戰設定', fn: () => toMenu('sBattle') }, { label: '回主選單', fn: () => toMenu() }]);
    else dlg(who, sc + `先贏 ${M.target} 回合的人獲勝`, [{ label: '下一回合', pri: true, fn: nextRound }, { label: '結束對戰', fn: () => toMenu('sBattle') }]);
  }
}

// ───────── 選單 ─────────
let curWorld = 0;
function unlocked(i) { return i === 0 || (save.stars[i - 1] || 0) > 0; }
function renderStages() {
  const tabs = $('wTabs'); tabs.innerHTML = '';
  C.WORLDS.forEach((w, k) => {
    const b = document.createElement('button'); b.className = 'tab' + (k === curWorld ? ' on' : ''); b.textContent = (unlocked(k * C.PER_WORLD) ? '' : '🔒 ') + w.name;
    b.disabled = !unlocked(k * C.PER_WORLD); b.onclick = () => { sfx.ui(); curWorld = k; renderStages(); }; tabs.appendChild(b);
  });
  const g = $('stGrid'); g.innerHTML = '';
  for (let k = 0; k < C.PER_WORLD; k++) {
    const i = curWorld * C.PER_WORLD + k, b = document.createElement('button'), ok = unlocked(i), st = save.stars[i] || 0;
    b.className = 'st' + (C.STAGES[i].boss ? ' boss' : ''); b.disabled = !ok;
    b.innerHTML = ok ? `${C.STAGES[i].boss ? '👑' : k + 1}<small>${starsHtml(st)}</small>` : '🔒';
    b.onclick = () => { sfx.ui(); startStage(i); }; g.appendChild(b);
  }
  $('starTotal').textContent = '★ ' + starTotal() + ' / ' + C.STAGES.length * 3;
  // 選關上面的小圖解：剛開始玩（前三關還沒全過）或開著小朋友模式時才顯示
  const hs = $('howStage'); if (hs) { hs.hidden = !(save.kid || !(save.stars[2] > 0)); if (window.HowStrip) HowStrip.wake(); }
}
function seg(id, key, after) {
  const el = $(id);
  const paint = () => { for (const b of el.children) b.classList.toggle('on', +b.dataset.v === save.bt[key]); };
  for (const b of el.children) b.onclick = () => { sfx.ui(); save.bt[key] = +b.dataset.v; store(); paint(); if (after) after(); if (OL.host) olLobbyPush(); };
  paint(); return paint;
}
function fixBots() {
  const b = save.bt, max = OL.on ? 3 : 4 - b.h, min = OL.on || b.h !== 1 ? 0 : 1;      // 連線對戰：空位補 0～3 個電腦
  b.b = Math.max(min, Math.min(max, b.b));
  for (const el of $('oB').children) { const v = +el.dataset.v; el.disabled = v > max || v < min; el.classList.toggle('on', v === b.b); }
  for (const el of $('oL').children) el.disabled = b.b === 0;
}
if (save.bt.m == null) save.bt.m = -1; if (save.bt.i == null) save.bt.i = 1;
seg('oH', 'h', fixBots); seg('oB', 'b', fixBots); seg('oL', 'l'); seg('oW', 'w'); seg('oM', 'm'); seg('oI', 'i'); fixBots();
$('mAdv').onclick = () => { sfx.ui(); let i = 0; while (i < C.STAGES.length - 1 && (save.stars[i] || 0) > 0) i++; curWorld = (i / C.PER_WORLD) | 0; show('sStages'); renderStages(); };
$('mEnd').onclick = () => { sfx.ui(); startEndless(); };
function paintBest() {
  const eb = save.kid ? save.bestKid : save.best;
  $('mEndBest').textContent = eb ? `${save.kid ? '小朋友模式 ' : ''}最高第 ${eb} 層` : '一層層往下闖';
  const D = save.daily, done = D.date === dayStr(), live = done || D.last === dayStr(-1);
  $('mDayInfo').textContent = done ? `✓ 今天 ${D.best} 秒 · 連續 ${D.streak} 天` : live && D.streak ? `連續 ${D.streak} 天，今天還沒玩` : '每天一張新地圖';
}
$('mDay').onclick = () => { sfx.ui(); startDaily(); };
function drawPreview() {
  const pv = $('lookPv'), keep = [c, ts, ox, oy], L = resolveLook(save[lookKey]), sk = SKINS[L.c];
  COLORS[0] = sk.col; DARK[0] = sk.dark; LIGHT[0] = sk.light; PHAT[0] = L.hat;
  c = pv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, pv.width, pv.height);
  ts = pv.width * .8; ox = pv.width / 2 - ts / 2; oy = pv.height / 2 - ts / 2 + ts * .08;
  drawBuddy({ id: 0, x: 0, y: 0, fx: 0, fy: 1, alive: true, moving: true, inv: 0 });
  [c, ts, ox, oy] = keep; applyLooks(false);
}
let lookKey = 'look';
function renderLook() {
  const st = starTotal();
  for (const b of $('lookWho').children) { b.classList.toggle('on', b.dataset.v === lookKey); b.onclick = () => { sfx.ui(); lookKey = b.dataset.v; renderLook(); }; }
  $('lookInfo').textContent = `★ ${st}　♾️ 最高第 ${save.best} 層`;
  const mk = (box, list, key, html) => {
    box.innerHTML = '';
    list.forEach((o, k) => {
      const b = document.createElement('button'), ok = lookOk(o);
      b.className = 'lk' + (save[lookKey][key] === k ? ' on' : ''); b.disabled = !ok; b.innerHTML = html(o, ok) + (ok ? '' : `<small>🔒 ${o.end ? '無盡第 ' + o.end + ' 層' : '★ ' + o.need}</small>`);
      b.title = o.name; b.onclick = () => { sfx.ui(); save[lookKey][key] = k; store(); renderLook(); }; box.appendChild(b);
    });
  };
  mk($('lookCols'), SKINS, 'c', o => `<i style="background:${o.col};box-shadow:inset 0 0 0 4px ${o.dark}"></i>`);
  mk($('lookHats'), HATS, 'hat', o => `<span>${o.icon}</span>`);
}
setInterval(() => { if (!$('sLook').hidden) drawPreview(); }, 50);
// ───────── 圖鑑與成就 ─────────
const BOOK = [
  { k: 'slime', name: '史萊姆', d: '慢慢走，喜歡直直走。' }, { k: 'bat', name: '蝙蝠', d: '飛很快，到處亂轉。' },
  { k: 'ghost', name: '幽靈', d: '會穿過木箱，躲在箱子裡炸不到。' }, { k: 'imp', name: '小惡魔', d: '會找路追著你跑。' },
  { k: 'split', name: '分裂史萊姆', d: '炸掉會變成兩隻小的。' }, { k: 'mini', name: '小史萊姆', d: '分裂出來的，跑很快。' },
  { k: 'bomber', name: '炸彈怪', d: '自己會放炸彈，放完會躲。' },
  { k: 'boss-summon', name: '史萊姆大王', d: '青草原的大王，會召喚史萊姆。' }, { k: 'boss-dash', name: '冰雪大王', d: '雪花谷的大王，看到你會衝過來。' },
  { k: 'boss-bomb', name: '火焰大王', d: '火山口的大王，會放大炸彈。' }, { k: 'boss-blink', name: '月影大王', d: '月光古堡的大王，會瞬間移動。' },
  { k: 'windup', name: '發條機器人', d: '直直衝，停下來上發條時最好炸。' }, { k: 'hopper', name: '驚喜盒', d: '會跳過木箱，跳起來時炸不到。' },
  { k: 'boss-stomp', name: '發條大王', d: '玩具工廠的大王，會跳過來踩你。' },
];
function achievements() {
  const st = save.st, stars = starTotal(), kills = Object.values(st.kill).reduce((a, b) => a + b, 0), seen = BOOK.filter(b => st.kill[b.k]).length;
  const clear = w => (save.stars[w * 8 + 7] || 0) > 0 ? 1 : 0;
  return [
    ['第一步', '過第一關', (save.stars[0] || 0) > 0 ? 1 : 0, 1], ['草原英雄', '打倒史萊姆大王', clear(0), 1], ['雪谷英雄', '打倒冰雪大王', clear(1), 1],
    ['火山英雄', '打倒火焰大王', clear(2), 1], ['古堡英雄', '打倒月影大王', clear(3), 1], ['工廠英雄', '打倒發條大王', clear(4), 1],
    ['星星收藏家', '拿到 30 顆星', stars, 30], ['星星大師', '拿到 96 顆星', stars, 96], ['滿天星星', '拿到 120 顆星（全部三星）', stars, C.STAGES.length * 3],
    ['怪物剋星', '打倒 100 隻怪物', kills, 100], ['拆箱達人', '炸掉 500 個木箱', st.crate, 500], ['道具迷', '撿到 100 個道具', st.item, 100],
    ['深入迷宮', '無盡迷宮過第 10 層', save.best, 10], ['天天報到', '每日挑戰連續 7 天', save.daily.streak, 7],
    ['對戰好手', '對戰贏電腦 10 回合', st.wins, 10], ['博學多聞', '圖鑑解開 11 種', seen, 11], ['圖鑑大師', '圖鑑全部解開', seen, BOOK.length],
  ];
}
let bookTab = 'mon';
function drawBook() {
  const keep = [c, ts, ox, oy];
  for (const cvs of document.querySelectorAll('#bookList canvas')) {
    const b = BOOK[+cvs.dataset.k], boss = b.k.startsWith('boss-');
    c = cvs.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cvs.width, cvs.height);
    ts = cvs.width * (boss ? .62 : .8); ox = cvs.width / 2 - ts / 2; oy = cvs.height / 2 - ts / 2 + (boss ? ts * .16 : 0);
    drawMon({ type: boss ? 'boss' : b.k, boss: boss ? b.k.slice(5) : null, x: 0, y: 0, dx: 0, dy: 1, alive: true, inv: 0, id: 1, hp: 3, maxHp: 3, tele: 0, bombT: 9, deadT: 0 });
  }
  [c, ts, ox, oy] = keep;
}
function renderBook() {
  for (const b of $('bookTabs').children) { b.classList.toggle('on', b.dataset.v === bookTab); b.onclick = () => { sfx.ui(); bookTab = b.dataset.v; renderBook(); }; }
  const box = $('bookList'); box.innerHTML = ''; box.className = bookTab === 'mon' ? 'book' : 'achs';
  if (bookTab === 'mon') BOOK.forEach((b, k) => {
    const n = save.st.kill[b.k] || 0, el = document.createElement('div'); el.className = 'bk' + (n ? '' : ' no');
    el.innerHTML = n ? `<canvas width="120" height="120" data-k="${k}"></canvas><b>${b.name}</b><small>${b.d}</small><i>打倒 ${n} 隻</i>` : '<span class="q">？</span><b>？？？</b><small>還沒打倒過</small>';
    box.appendChild(el);
  }); else for (const [name, d, v, need] of achievements()) {
    const ok = v >= need, el = document.createElement('div'); el.className = 'ach' + (ok ? ' ok' : '');
    el.innerHTML = `<span>${ok ? '🏅' : '🔒'}</span><div><b>${name}</b><small>${d}</small></div><i>${ok ? '完成' : Math.min(v, need) + ' / ' + need}</i>`;
    box.appendChild(el);
  }
  $('bookInfo').textContent = bookTab === 'mon' ? `${BOOK.filter(b => save.st.kill[b.k]).length} / ${BOOK.length}` : `${achievements().filter(a => a[2] >= a[3]).length} / ${achievements().length}`;
  drawBook();
}
setInterval(() => { if (!$('sBook').hidden && bookTab === 'mon') drawBook(); }, 80);
// 剛完成的成就跳通知。save.achSeen 記已經通知過的成就名字；舊存檔第一次開時把已完成的全部記下來，不會一次跳一大串
function doneAchs() { return achievements().filter(a => a[2] >= a[3]).map(a => a[0]); }
if (!Array.isArray(save.achSeen)) { save.achSeen = doneAchs(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
const achQ = []; let achBusy = false;
function checkAchs() {
  const fresh = doneAchs().filter(n => !save.achSeen.includes(n)); if (!fresh.length) return;
  save.achSeen.push(...fresh); try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
  achQ.push(...fresh); if (!achBusy) nextAch();
}
function nextAch() {
  const name = achQ.shift(); if (!name) { achBusy = false; return; }
  achBusy = true; const a = achievements().find(x => x[0] === name);
  let el = $('achToast'); if (!el) { el = document.createElement('div'); el.id = 'achToast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.innerHTML = `<span>🏅</span><div><small>成就達成！</small><b>${name}</b><i>${a ? a[1] : ''}</i></div>`;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); sfx.item();
  setTimeout(() => { el.classList.remove('on'); setTimeout(nextAch, 350); }, 2600);
}
achReady = true;
// ───────── 圖解（給還不認字的孩子看怎麼玩；一排會動的小圖，引擎在 how.js） ─────────
// 每一格用遊戲自己的畫法（drawBuddy、drawBomb、drawCrate、drawMon…）在 100×100 的小畫布上畫一個小場地。
// map：字串陣列，一列一個字串，'.' 地板、'#' 石柱；格子大小 = 100 ÷ 欄數。畫完把 c、ts、ox、oy、tNow 換回來。
const HOW_ID = { slime: 1 };
function howScene(g, H, map, fn, world) {
  const keep = [c, ts, ox, oy, tNow, S.G], rnd = Math.random, P = PAL[world || 'grass'], cols = map[0].length;
  c = g; ts = 100 / cols; ox = 0; oy = 0; tNow = H.still ? 1.15 : H.t; S.G = null;
  if (H.still) Math.random = () => .5;      // 靜止圖每次都一樣
  try {
    c.fillStyle = P.f2; c.fillRect(0, 0, 100, 100);
    map.forEach((row, y) => { for (let x = 0; x < cols; x++) paintTile(c, x, y, ts, P, row[x] === '#', y > 0 && map[y - 1][x] === '#'); });
    fn(P);
  } finally { [c, ts, ox, oy, tNow, S.G] = keep; Math.random = rnd; }
}
const hc = v => (v + .5) * ts;      // 第幾格的中心（圖解小畫布上的座標）
function howBud(x, y, o) { drawBuddy(Object.assign({ id: 0, x, y, fx: 0, fy: 1, alive: true, moving: false, inv: 0, deadT: 0 }, o || {})); }
function howBomb(x, y, urg) { drawBomb({ tx: x, ty: y, ox: 0, oy: 0, t: C.FUSE * (1 - (urg || 0)), born: 0, owner: 0 }); }
function howMon(type, x, y, o) { drawMon(Object.assign({ type, x, y, dx: -1, dy: 0, alive: true, inv: 0, id: HOW_ID.slime, hp: 1, maxHp: 1, tele: 0, bombT: 9, deadT: 0 }, o || {})); }
function howCrate(x, y, P, burn) { if (burn !== 0) drawCrate(x * ts, y * ts, P, 'grass', burn > 0 ? burn * C.BURN_T : 0); }   // burn：undefined 好好的、1→0 燒掉中、0 不見了
// 十字火焰：從 (x, y) 往四個方向 r 格，碰到石柱停、碰到 stop 裡的格子（木箱）停在那一格；回傳 [[x, y, 方向]]（1 橫、2 直）
function howCross(map, x, y, r, stop) {
  const out = [[x, y, 3]], rows = map.length, cols = map[0].length;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1; k <= r; k++) {
    const X = x + dx * k, Y = y + dy * k; if (X < 0 || Y < 0 || X >= cols || Y >= rows || map[Y][X] === '#') break;
    out.push([X, Y, dx ? 1 : 2]); if (stop && stop.some(q => q[0] === X && q[1] === Y)) break;
  }
  return out;
}
const howIn = (cells, x, y) => cells.some(q => q[0] === x && q[1] === y);
function howFlames(cells, k) {      // 跟 drawFlames 一樣的三層火焰；k = 火有多大（0～1）
  if (k <= 0) return;
  const s = ts, on = (x, y, bit) => cells.some(q => q[0] === x && q[1] === y && (q[2] & bit));
  for (const [col, wd] of [['#ff6a1a', .78], ['#ffc23d', .5], ['#fff6c8', .24]]) {
    c.fillStyle = col;
    for (const [x, y, d] of cells) {
      const th = s * wd * (.35 + .65 * k) * (1 + Math.sin(tNow * 30 + x * 3 + y) * .06), px = x * s, py = y * s, cx = px + s / 2, cy = py + s / 2;
      if (d & 1) { const l = on(x - 1, y, 1) ? 0 : s * .14, r = on(x + 1, y, 1) ? 0 : s * .14; rr(px + l - .5, cy - th / 2, s - l - r + 1, th, [l ? th / 2 : 0, r ? th / 2 : 0, r ? th / 2 : 0, l ? th / 2 : 0]); c.fill(); }
      if (d & 2) { const u = on(x, y - 1, 2) ? 0 : s * .14, dn = on(x, y + 1, 2) ? 0 : s * .14; rr(cx - th / 2, py + u - .5, th, s - u - dn + 1, [u ? th / 2 : 0, u ? th / 2 : 0, dn ? th / 2 : 0, dn ? th / 2 : 0]); c.fill(); }
    }
  }
}
// 觸控的 💣 按鈕（右下角）和浮動搖桿（左下角，dx、dy = 往哪邊推，-1～1）
function howBombBtn(x, y, r, press) {
  c.save(); c.translate(x, y + (press ? r * .08 : 0));
  c.fillStyle = 'rgba(43,35,64,.35)'; c.beginPath(); c.arc(0, r * .14, r, 0, 7); c.fill();
  const gr = c.createRadialGradient(-r * .3, -r * .4, 1, 0, 0, r); gr.addColorStop(0, '#5b5670'); gr.addColorStop(.7, '#2b2340');
  c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = r * .16; c.stroke();
  c.font = `${Math.round(r * 1.05)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText('💣', 0, r * .06);
  c.restore();
}
function howStick(x, y, r, dx, dy) {
  c.save(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(43,35,64,.3)'; c.lineWidth = r * .14; c.stroke();
  const kx = x + dx * r * .55, ky = y + dy * r * .55;
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.arc(kx, ky + r * .1, r * .45, 0, 7); c.fill();
  c.fillStyle = 'rgba(43,35,64,.85)'; c.beginPath(); c.arc(kx, ky, r * .45, 0, 7); c.fill();
  c.restore();
  return [kx, ky];
}
function howHeart(x, y, k, H) {      // 角色 (x, y) 頭上冒出 💔（k 0→1）
  if (k <= 0) return; H.emoji(k < .25 ? '❤️' : '💔', x, y - 15 - Math.min(1, k) * 6, 14 + Math.min(1, k * 4) * 4);
}
// 靜止圖（減少動態）用：沿著格子路線畫一條虛線箭頭，代替會動的角色
function howPath(H, pts) {
  if (!H.still) return;
  const P2 = pts.map(q => [hc(q[0]), hc(q[1])]), n = P2.length;
  c.save(); c.strokeStyle = '#ff8a1c'; c.lineWidth = 3; c.setLineDash([1, 6]); c.lineCap = 'round'; c.beginPath(); P2.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); c.restore();
  H.arrow(P2[n - 2][0] + (P2[n - 1][0] - P2[n - 2][0]) * .5, P2[n - 2][1] + (P2[n - 1][1] - P2[n - 2][1]) * .5, P2[n - 1][0], P2[n - 1][1], { head: 7, width: 3 });
}
// 沿著格子路線走：pts = [[x, y], …]，k = 0～1；回傳 { x, y, fx, fy }
function howWalk(pts, k) {
  const q = howAlong(pts, k), a = pts[Math.min(q.i, pts.length - 2)], b = pts[Math.min(q.i + 1, pts.length - 1)];
  return { x: q.x, y: q.y, fx: Math.sign(b[0] - a[0]), fy: b[0] === a[0] ? Math.sign(b[1] - a[1]) : 0, moving: k > 0 && k < 1 };
}
function howAlong(pts, k) {
  let tot = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); tot += l; }
  let d = k * tot, i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
  const f = seg[i] ? Math.min(1, d / seg[i]) : 0; return { x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, i };
}
// 搖桿和按著它的手：dx、dy = 往哪邊推
function howStickHand(H, sx, sy, sr, dx, dy) {
  const [kx, ky] = howStick(sx, sy, sr, dx, dy);
  H.hand(kx, ky, { press: 1, size: .8, alpha: H.still ? 1 : Math.min(1, Math.min(H.p / .08, (1 - H.p) / .08)) });
}
// 走路的小圖共用：角色沿著格子路線走，搖桿往走的方向推；靜止圖多畫一條虛線箭頭
function howStickWalk(H, pts, k, sx, sy, sr) {
  const w = howWalk(pts, k), n = pts.length;
  if (H.still) {
    howPath(H, pts);
    howStickHand(H, sx, sy, sr, Math.sign(pts[n - 1][0] - pts[n - 2][0]), Math.sign(pts[n - 1][1] - pts[n - 2][1]));
  } else howStickHand(H, sx, sy, sr, w.moving ? w.fx : 0, w.moving ? w.fy : 0);
  return w;
}
const HOW_MAP = ['....', '....', '#.#.', '....'];     // 放炸彈的三格都用這張小地圖：炸彈在 (1,1)、木箱 (1,3)、史萊姆 (3,1)
// 1. 按 💣：炸彈放在腳下
function howTapBomb(g, H) {
  howScene(g, H, HOW_MAP, P => {
    const at = .35, put = H.still || H.p > at, hop = put ? H.k(at + .05, at + .3) * .5 : 0;
    howCrate(1, 3, P); howMon('slime', 3, 1, { dx: -1 });
    if (put) howBomb(1, 1, .1);
    howBud(1 + hop, 1, { fx: hop ? 1 : 0, fy: hop ? 0 : 1, moving: hop > 0 && hop < .5 });
    howBombBtn(84, 84, 12, !H.still && H.p > at - .02 && H.p < at + .14);
    H.tap(84, 84, { at, size: .8 });
  });
}
// 2. 走開，躲到轉角
function howRunAway(g, H, noBomb) {
  howScene(g, H, HOW_MAP, P => {
    howCrate(1, 3, P); howMon('slime', 3, 1, { dx: -1 });
    if (!noBomb) howBomb(1, 1, .2 + .6 * (H.still ? 1 : H.p));
    const pts = noBomb ? [[1, 1], [2, 1], [2, 0]] : [[1, 1], [1, 0], [0, 0]];
    const w = howStickWalk(H, pts, H.k(.15, .7), 16, 84, 13);
    howBud(w.x, w.y, { fx: w.fx, fy: w.moving ? w.fy : 1, moving: w.moving });
  });
}
// 3. 砰！十字火焰：炸掉木箱、打倒史萊姆，躲起來的人沒事
function howBoom(g, H) {
  howScene(g, H, HOW_MAP, P => {
    const cells = howCross(HOW_MAP, 1, 1, 2, [[1, 3]]), go = H.still ? .45 : H.p;
    const fire = H.still ? 1 : go < .08 ? 0 : go < .6 ? 1 : Math.max(0, 1 - (go - .6) / .2);
    howCrate(1, 3, P, go < .08 ? undefined : go < .5 ? 1 - (go - .08) / .42 : 0);
    if (go < .08) howBomb(1, 1, .95);
    const dead = go >= .1, dT = H.still ? .12 : (go - .1) * .9;
    if (!dead || dT < .4) howMon('slime', 3, 1, { alive: !dead, deadT: dT, inv: dead ? 1 : 0 });
    howFlames(cells, fire);
    howBud(0, 0, { fy: 1 });
    if (dead && !H.still) H.spark(hc(3), hc(1), 9 * (1 - Math.min(1, dT * 2)), 1 - Math.min(1, dT * 2));
  });
}
// 不行：站在炸彈旁邊不動 → 被火燒到；被怪物碰到也會少一顆心
function howStay(g, H) {
  howScene(g, H, HOW_MAP, () => { howBomb(1, 1, H.still ? .8 : .3 + .65 * H.p); howBud(2, 1, { fx: -1, fy: 0 }); });
}
function howBurnt(g, H) {
  howScene(g, H, HOW_MAP, () => {
    const cells = howCross(HOW_MAP, 1, 1, 2), go = H.still ? .5 : H.p, fire = go < .08 ? 0 : go < .55 ? 1 : Math.max(0, 1 - (go - .55) / .2);
    if (go < .08) howBomb(1, 1, .95);
    howFlames(cells, fire);
    const hit = go >= .12, dT = H.still ? .3 : Math.min(.55, (go - .12) * 1.2);
    howBud(2, 1, hit ? { alive: false, deadT: dT, fx: -1, fy: 0 } : { fx: -1, fy: 0 });
    if (hit) howHeart(hc(2), hc(1), H.still ? .6 : (go - .12) * 1.6, H);
    H.no(84, 84, (go - .3) * 3);
  });
}
function howBumped(g, H) {
  howScene(g, H, HOW_MAP, () => {
    const k = H.k(.1, .45), hit = H.still || H.p > .45, mx = 3 - k * 1.25;
    howBud(1, 1, hit ? { alive: false, deadT: H.still ? .3 : Math.min(.55, (H.p - .45) * 1.2), fx: 1, fy: 0 } : { fx: 1, fy: 0 });
    howMon('slime', mx, 1, { dx: -1 });
    if (hit) howHeart(hc(1), hc(1), H.still ? .6 : (H.p - .45) * 1.6, H);
    H.no(84, 84, (H.p - .55) * 3);
  });
}
// 闖關：炸掉全部怪物 → 閃閃的木箱底下有出口 → 走進去 → 三顆星
function howAllMonsters(g, H) {
  howScene(g, H, HOW_MAP, () => {
    const cells = howCross(HOW_MAP, 1, 1, 2), go = H.still ? .45 : H.p, fire = H.still ? 1 : go < .3 ? 0 : go < .7 ? 1 : Math.max(0, 1 - (go - .7) / .2);
    if (go < .3) howBomb(1, 1, .4 + go * 1.8);
    const dead = go >= .32, dT = H.still ? .12 : (go - .32) * .9;
    for (const [x, y, dx, dy] of [[3, 1, -1, 0], [1, 3, 0, -1]]) if (!dead || dT < .4) howMon('slime', x, y, { dx, dy, alive: !dead, deadT: dT, inv: dead ? 1 : 0 });
    howFlames(cells, fire);
    howBud(3, 3, { fx: -1, fy: 0 });
  });
}
function howFindDoor(g, H) {
  howScene(g, H, HOW_MAP, P => {
    const cells = howCross(HOW_MAP, 1, 1, 1, [[2, 1]]), go = H.still ? .62 : H.p, fire = H.still ? .5 : go < .25 ? 0 : go < .6 ? 1 : Math.max(0, 1 - (go - .6) / .2);
    if (go >= .25) drawDoor(2 * ts, 1 * ts, true);
    howCrate(2, 1, P, go < .25 ? undefined : go < .55 ? 1 - (go - .25) / .3 : 0);
    if (go < .25) { howBomb(1, 1, .4 + go * 2); if (Math.floor(tNow * 4) % 2 || H.still) H.emoji('✨', hc(2) + 8, hc(1) - 9, 13); }
    howFlames(cells, fire);
    howBud(0, 0, { fy: 1 });
  });
}
function howIntoDoor(g, H) {
  howScene(g, H, ['....', '....', '#.#.', '....'], () => {
    drawDoor(2 * ts, 1 * ts, true);
    const k = H.k(.12, .6), pts = [[0, 1], [2, 1]], w = howWalk(pts, k), into = H.still ? .5 : H.k(.6, .8);
    howPath(H, [[0, 1], [1.45, 1]]);
    c.save(); const cx = hc(w.x), cy = hc(w.y); c.translate(cx, cy); c.scale(1 - into * .7, 1 - into * .7); c.globalAlpha = 1 - into * .8; c.translate(-cx, -cy);
    howBud(w.x, w.y, { fx: 1, fy: 0, moving: w.moving });
    c.restore();
    if (into > 0) for (let i = 0; i < 4; i++) { const a = i * 1.57 + tNow * 3; H.spark(hc(2) + Math.cos(a) * 14, hc(1) + Math.sin(a) * 14, 5, into); }
    howStickHand(H, 16, 84, 13, k > 0 && k < 1 || H.still ? 1 : 0, 0);
  });
}
function howThreeStars(g, H) {
  H.bg('#fff8dc', '#ffefb8');
  [[22, 58, .1], [50, 46, .3], [78, 58, .5]].forEach(([x, y, a], i) => { const k = H.k(a, a + .15); if (k > 0) H.star(x, y - (i === 1 ? 4 : 0), (i === 1 ? 19 : 15) * (k < 1 ? .6 + .5 * k : 1 + (H.still ? 0 : Math.sin((H.p + i * .2) * 6.28) * .05))); });
  for (const [x, y, d] of [[12, 20, 0], [88, 22, .3], [50, 88, .6]]) H.spark(x, y, 6, H.still ? 1 : .4 + .6 * Math.abs(Math.sin((H.p + d) * 6.28)));
}
// 道具：木箱炸開掉出 🔥 → 走過去撿 → 火焰變長
function howItemOut(g, H) {
  const map = ['....', '....', '#.#.', '....'];
  howScene(g, H, map, P => {
    const cells = howCross(map, 0, 1, 2, [[2, 1]]), go = H.still ? .7 : H.p, fire = H.still ? .15 : go < .2 ? 0 : go < .55 ? 1 : Math.max(0, 1 - (go - .55) / .2);
    if (go >= .45) drawItem(2 * ts, 1 * ts, IT.F, 0);
    howCrate(2, 1, P, go < .2 ? undefined : go < .45 ? 1 - (go - .2) / .25 : 0);
    if (go < .2) howBomb(0, 1, .5 + go * 2);
    howFlames(cells, fire);
    howBud(0, 3, { fy: 1 });
  });
}
function howPickUp(g, H) {
  howScene(g, H, ['....', '....', '#.#.', '....'], () => {
    const k = H.k(.12, .55), got = H.still || k >= 1, w = howWalk([[0, 1], [2, 1]], k);
    howPath(H, [[0, 1], [1.5, 1]]);
    if (!got) drawItem(2 * ts, 1 * ts, IT.F, 0);
    howBud(w.x, w.y, { fx: 1, fy: 0, moving: w.moving });
    if (got) { const u = H.still ? .35 : H.k(.55, .9); H.emoji('🔥', hc(2), hc(1) - 14 - u * 12, 16); if (!H.still) H.spark(hc(2), hc(1), 12 * (1 - u), 1 - u); }
    howStickHand(H, 16, 84, 13, k > 0 && k < 1 || H.still ? 1 : 0, 0);
  });
}
function howLongFire(g, H) {
  const map = ['.....', '.#.#.', '.....', '.#.#.', '.....'];
  howScene(g, H, map, () => {
    const cells = howCross(map, 2, 2, 2), go = H.still ? .5 : H.p, fire = H.still ? 1 : go < .25 ? 0 : go < .75 ? 1 : Math.max(0, 1 - (go - .75) / .2);
    if (go < .25) howBomb(2, 2, .5 + go * 2);
    howFlames(cells, fire);
    howBud(0, 0, { fy: 1 });
    if (fire > 0) for (const [x, y, a] of [[95, hc(2), 0], [5, hc(2), Math.PI], [hc(2), 5, -Math.PI / 2], [hc(2), 95, Math.PI / 2]]) H.arrow(x - Math.cos(a) * 10, y - Math.sin(a) * 10, x, y, { color: '#ef4b3f', head: 6, width: 3, alpha: fire });
  });
}
// 機關：傳送門（走進粉紅色的門，從另一個粉紅色的門出來）、地洞（冒「!」就快走開，接著會噴火）
function howPortalIn(g, H) {
  howScene(g, H, ['....', '....', '.#.#', '....'], () => {
    drawPortal(0, 1 * ts, 1); drawPortal(3 * ts, 3 * ts, 1);
    const k = H.k(.1, .6), w = howWalk([[2, 1], [0, 1]], k), into = H.still ? .5 : H.k(.6, .8);
    howPath(H, [[2.6, 1], [.6, 1]]);
    c.save(); const cx = hc(w.x), cy = hc(w.y); c.translate(cx, cy); c.scale(1 - into * .8, 1 - into * .8); c.globalAlpha = 1 - into; c.translate(-cx, -cy);
    howBud(w.x, w.y, { fx: -1, fy: 0, moving: w.moving }); c.restore();
    howStickHand(H, 84, 62, 12, k > 0 && k < 1 || H.still ? -1 : 0, 0);
  });
}
function howPortalOut(g, H) {
  howScene(g, H, ['....', '....', '.#.#', '....'], () => {
    drawPortal(0, 1 * ts, 1); drawPortal(3 * ts, 3 * ts, 1);
    const a = H.k(.05, .45); if (a > 0) H.arrow(hc(0) + 4, hc(1) + 8, hc(3) - 6, hc(3) - 8, { color: '#ff7ac8', dash: [4, 5], width: 3, head: 7, bend: -18, alpha: Math.min(1, a * 1.5) });
    const out = H.still ? 1 : H.k(.4, .65);
    if (out > 0) { c.save(); const cx = hc(3), cy = hc(3); c.translate(cx, cy); c.scale(.2 + out * .8, .2 + out * .8); c.globalAlpha = out; c.translate(-cx, -cy); howBud(3, 3, { fx: 0, fy: 1 }); c.restore(); }
  });
}
function howVentWarn(g, H) {
  howScene(g, H, ['....', '....', '#...', '....'], () => {
    drawVent({ i: 1 * W + 1, t: H.still ? .5 : 1.25 - H.p });
    const k = H.k(.3, .7), w = howWalk([[2, 1], [2, 0]], k);
    howPath(H, [[2, 1.6], [2, .45]]);
    howBud(w.x, w.y, { fx: 0, fy: w.moving ? -1 : 1, moving: w.moving });
    howStickHand(H, 16, 84, 13, 0, k > 0 && k < 1 || H.still ? -1 : 0);
  });
}
function howVentFire(g, H) {
  howScene(g, H, ['....', '....', '#...', '....'], () => {
    drawVent({ i: 1 * W + 1, t: 5 });
    const go = H.still ? .4 : H.p, fire = H.still ? 1 : go < .1 ? 0 : go < .6 ? 1 : Math.max(0, 1 - (go - .6) / .2);
    howFlames(howCross(['....', '....', '#...', '....'], 1, 1, 1), fire);
    howBud(2, 0, { fy: 1 });
    H.ok(84, 84, (go - .3) * 3);
  });
}
// 玩具工廠：站在輸送帶上會被送走、炸彈放上去也會被送走
function howBelts(row, x0, x1, dir, sp) { for (let x = x0; x <= x1; x++) drawBelt(x * ts, row * ts, [dir, 0], sp); }
const HOW_ROOM = ['....', '....', '#.#.', '....'];
function howBeltRide(g, H) {
  howScene(g, H, HOW_ROOM, () => {
    howBelts(1, 0, 3, 1, 1.1); const k = H.still ? .5 : H.p;
    if (H.still) H.arrow(20, hc(0), 80, hc(0), {});
    howBud(k * 2.6, 1, { fx: 1, fy: 0 });
  }, 'toy');
}
function howBeltBomb(g, H) {
  howScene(g, H, HOW_ROOM, P => {
    howBelts(1, 0, 3, 1, 1.5);
    const go = H.still ? .45 : H.p, bx = Math.min(2, go / .55 * 2), fire = go < .6 ? 0 : go < .85 ? 1 : Math.max(0, 1 - (go - .85) / .12), dead = go >= .62;
    if (H.still) H.arrow(hc(0), hc(0), hc(2.4), hc(0), {});
    if (!dead || go < .85) howMon('slime', 3, 1, { alive: !dead, deadT: (go - .62) * 1.6, inv: dead ? 1 : 0 });
    if (go < .6) howBomb(bx, 1, .2 + go);
    else howFlames(howCross(HOW_ROOM, 2, 1, 1), fire);
    howBud(0, 0, { fy: 1 });
  }, 'toy');
}
// 踩紅色按鈕：輸送帶倒過來
function howBtnStep(g, H) {
  howScene(g, H, HOW_ROOM, () => {
    const k = H.k(.1, .55), w = howWalk([[0, 3], [1, 3]], k), on = H.still || k >= 1;
    howBelts(1, 0, 3, 1, 1.1); drawBtn(1 * ts, 3 * ts, on);
    howPath(H, [[-.2, 3], [.8, 3]]); howBud(w.x, w.y - (on ? .1 : 0), { fx: 1, fy: 0, moving: w.moving });
  }, 'toy');
}
function howBtnFlip(g, H) {
  howScene(g, H, HOW_ROOM, () => {
    const back = H.still || H.p > .3; howBelts(1, 0, 3, back ? -1 : 1, 1.1); drawBtn(1 * ts, 3 * ts, true); howBud(1, 2.9, { fy: 1 });
    const x = back ? 2.6 - (H.still ? .8 : (H.p - .3) * 2.8) : 2.2 + H.p * 1.3; howBomb(Math.max(.4, x), 1, .3);
    if (back) H.arrow(78, hc(0), 22, hc(0), { color: '#ef4b3f', alpha: H.still ? 1 : Math.min(1, (H.p - .3) * 5) });
  }, 'toy');
}
// 發條機器人：直直衝 → 撞到東西停下來上發條 → 這時候炸
function howRobotRun(g, H) {
  howScene(g, H, HOW_ROOM, P => {
    const k = H.still ? .7 : Math.min(1, H.p * 1.7); drawCrate(0, 1 * ts, P, 'toy', 0);
    howPath(H, [[3.2, 1], [1.9, 1]]); howMon('windup', 3 - k * 2, 1, { dx: -1 }); howBud(3, 3, { fy: -1 });
  }, 'toy');
}
function howRobotWind(g, H) {
  howScene(g, H, HOW_ROOM, P => {
    drawCrate(0, 1 * ts, P, 'toy', 0); howMon('windup', 1, 1, { dx: 1, wait: 1, wind: 1 });
    const k = H.k(.1, .45), put = H.still || H.p > .5, w = howWalk([[3, 3], [3, 1]], k), b = H.k(.55, .85);
    if (put) howBomb(3, 1, .3); const q = b > 0 ? howWalk([[3, 1], [3, 3], [2, 3]], b) : w; howBud(q.x, q.y, { fx: q.fx, fy: q.moving ? q.fy : 1, moving: q.moving });
  }, 'toy');
}
function howRobotBoom(g, H) {
  howScene(g, H, HOW_ROOM, P => {
    const go = H.still ? .4 : H.p, fire = H.still ? 1 : go < .15 ? 0 : go < .6 ? 1 : Math.max(0, 1 - (go - .6) / .2), dead = go >= .18, dT = H.still ? .1 : (go - .18) * .9;
    drawCrate(0, 1 * ts, P, 'toy', 0); if (go < .15) howBomb(3, 1, .95);
    if (!dead || dT < .4) howMon('windup', 1, 1, { dx: 1, alive: !dead, deadT: dT, wait: 1, wind: 1, inv: dead ? 1 : 0 });
    howFlames(howCross(HOW_ROOM, 3, 1, 2), fire); howBud(2, 3, { fy: 1 }); H.ok(16, 84, (go - .35) * 3);
  }, 'toy');
}
// 驚喜盒：跳起來會越過箱子、炸不到；落地了才炸得到
function howJackHop(g, H) {
  howScene(g, H, HOW_ROOM, P => {
    drawCrate(1 * ts, 1 * ts, P, 'toy', 0); const t = H.still ? .5 : Math.max(0, Math.min(1, (H.p - .25) / .4)), J = { t, T: 1, x0: 0, y0: 1, x1: 2, y1: 1 };
    if (t < 1) drawLanding({ jump: J }); howMon('hopper', t * 2, 1, { dx: 1, jump: t > 0 && t < 1 ? J : null, wait: t >= 1 ? 1 : .2 }); howBud(3, 3, { fy: -1 });
  }, 'toy');
}
function howJackAir(g, H, land) {
  howScene(g, H, HOW_ROOM, () => {
    const go = H.still ? .4 : H.p, fire = H.still ? 1 : go < .15 ? 0 : go < .6 ? 1 : Math.max(0, 1 - (go - .6) / .2), J = { t: H.still ? .5 : .2 + go * .6, T: 1, x0: 2, y0: 1, x1: 2, y1: 1 }, dead = land && go >= .18, dT = H.still ? .1 : (go - .18) * .9;
    if (go < .15) howBomb(0, 1, .95); howFlames(howCross(HOW_ROOM, 0, 1, 2), fire);
    if (!dead || dT < .4) howMon('hopper', 2, 1, { dx: -1, jump: land ? null : J, wait: 1, alive: !dead, deadT: dT, inv: dead ? 1 : 0 });
    howBud(3, 3, { fy: -1 }); if (land) H.ok(84, 16, (go - .3) * 3); else H.no(84, 16, (go - .3) * 3);
  }, 'toy');
}
// 發條大王：地上出現紅圈就放炸彈、快跑；大王踩下來剛好踩到炸彈
const HOW_WIDE = ['.....', '.....', '.....', '.....', '.....'];
function howStompWarn(g, H) {
  howScene(g, H, HOW_WIDE, () => {
    const J = { t: H.still ? .45 : .1 + H.p * .55, T: 1, x0: 4, y0: 2, x1: 1, y1: 3 }, k = H.k(.35, .9), w = howWalk([[1, 3], [1, 4], [3, 4]], k);
    drawLanding({ type: 'boss', jump: J }); if (H.still || H.p > .25) howBomb(1, 3, .2);
    howPath(H, [[1, 3.4], [1, 4], [2.6, 4]]); howBud(w.x, w.y, { fx: w.fx, fy: w.moving ? w.fy : 1, moving: w.moving });
    howMon('boss', 4 - 3 * J.t, 2 + J.t, { boss: 'stomp', dx: -1, hp: 3, maxHp: 3, jump: J });
  }, 'toy');
}
function howStompBoom(g, H) {
  howScene(g, H, HOW_WIDE, () => {
    const go = H.still ? .5 : H.p, down = go > .2, fire = H.still ? .8 : go < .24 ? 0 : go < .5 ? 1 : Math.max(0, 1 - (go - .5) / .15), J = { t: .75 + go, T: 1, x0: 1, y0: 3, x1: 1, y1: 3 };
    if (!down) { howBomb(1, 3, .8); drawLanding({ type: 'boss', jump: J }); }
    howFlames(howCross(HOW_WIDE, 1, 3, 1), fire);
    howMon('boss', 1, 3, { boss: 'stomp', hp: down ? 2 : 3, maxHp: 3, dx: 0, jump: down ? null : J, dizzy: down ? 1 : 0, wait: down ? 1 : 0, inv: down && go < .6 && !H.still ? 1 : 0 });
    howBud(3, 4, { fy: -1 }); H.ok(84, 16, (go - .4) * 3);
  }, 'toy');
}
// 對戰：炸彈把別人炸出局，最後還站著的人贏
function howBattle(g, H) {
  const map = ['....', '....', '....', '....'];
  howScene(g, H, map, () => {
    const go = H.still ? .5 : H.p, fire = H.still ? 1 : go < .3 ? 0 : go < .7 ? 1 : Math.max(0, 1 - (go - .7) / .2);
    const cells = howCross(map, 3, 1, 2).concat(howCross(map, 2, 3, 2));
    if (go < .3) { howBomb(3, 1, .5 + go * 1.5); howBomb(2, 3, .5 + go * 1.5); }
    howFlames(cells, fire);
    [[0, 0, 0], [3, 0, 1], [0, 3, 2], [3, 3, 3]].forEach(([x, y, id]) => {
      const hit = id && go >= .33, dT = H.still ? .35 : (go - .33) * 1.4;
      if (hit && dT >= 1) return;
      howBud(x, y, hit ? { id, alive: false, deadT: dT } : { id, fy: 1 });
    });
  });
}
function howWinner(g, H) {
  howScene(g, H, ['..', '..'], () => {
    const j = H.still ? 0 : Math.abs(Math.sin(H.p * Math.PI * 4)) * .12;
    howBud(.5, .55 - j, { fy: 1, moving: true });
    H.emoji('🏆', 50, 16, 20);
    for (const [x, y, d] of [[14, 24, 0], [86, 26, .3], [12, 80, .6], [88, 78, .45]]) H.spark(x, y, 7, H.still ? 1 : .4 + .6 * Math.abs(Math.sin((H.p + d) * 6.28)));
  });
}
// 鍵盤：方向鍵走路、空白鍵放炸彈
function howKey(x, y, w, h, on, glyph) {
  c.save(); c.translate(0, on ? 2 : 0);
  c.fillStyle = 'rgba(43,35,64,.3)'; rr(x, y + 3 - (on ? 2 : 0), w, h, 5); c.fill();
  c.fillStyle = on ? '#ffd88a' : '#fff'; c.strokeStyle = 'rgba(43,35,64,.45)'; c.lineWidth = 1.5; rr(x, y, w, h, 5); c.fill(); c.stroke();
  if (glyph != null) { c.fillStyle = '#2b2340'; c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(glyph); c.beginPath(); c.moveTo(5, 0); c.lineTo(-3, -5); c.lineTo(-3, 5); c.closePath(); c.fill(); c.restore(); }
  c.restore();
}
function howKeysWalk(g, H) {
  howScene(g, H, ['....', '....'], () => {
    c.fillStyle = '#f6efe0'; c.fillRect(0, 50, 100, 50);
    const k = H.k(.25, .7), w = howWalk([[0, .5], [3, .5]], k), on = H.still || (H.p > .2 && H.p < .72);
    howBud(w.x, w.y, { fx: 1, fy: 0, moving: w.moving });
    howKey(41, 56, 18, 16, false, -Math.PI / 2);
    howKey(21, 76, 18, 16, false, Math.PI); howKey(41, 76, 18, 16, false, Math.PI / 2); howKey(61, 76, 18, 16, on, 0);
    if (H.still) H.hand(70, 84, { press: 1, size: .7 }); else H.hand(70 + (on ? 0 : 6), 84 + (on ? 0 : 8), { press: on ? 1 : 0, size: .7, alpha: Math.min(1, Math.min(H.p / .08, (1 - H.p) / .08)) });
  });
}
function howKeysBomb(g, H) {
  howScene(g, H, ['....', '....'], () => {
    c.fillStyle = '#f6efe0'; c.fillRect(0, 50, 100, 50);
    const at = .35, put = H.still || H.p > at, hop = put ? H.k(at + .05, at + .3) * .6 : 0;
    if (put) howBomb(1, .5, .2);
    howBud(1 + hop, .5, { fx: hop ? 1 : 0, fy: hop ? 0 : 1, moving: hop > 0 && hop < .6 });
    const on = H.still || (H.p > at - .03 && H.p < at + .14);
    howKey(14, 68, 72, 18, on, null);
    H.tap(50, 77, { at, size: .7 });
  });
}
// 哪一段說明放哪一排圖解（help 頁上 data-how 的位置）
const HOW_STRIPS = {
  bomb: [[howTapBomb, howRunAway, howBoom, '⭐'], '圖解：按炸彈鈕放炸彈，走開躲到轉角，炸彈爆炸成十字形，炸掉木箱和怪物'],
  danger: [[howStay, howBurnt, '|', howBumped], '圖解：站在炸彈旁邊會被火燒到，被怪物碰到也會少一顆心'],
  adv: [[howAllMonsters, howFindDoor, howIntoDoor, howThreeStars], '圖解：炸掉全部怪物，炸開閃閃的木箱找到出口，走進出口過關拿星星'],
  item: [[howItemOut, howPickUp, howLongFire], '圖解：木箱炸開會掉出道具，走過去撿起來，火焰就變長'],
  portal: [[howPortalIn, howPortalOut], '圖解：走進粉紅色的傳送門，會從另一個粉紅色的門出來'],
  vent: [[howVentWarn, howVentFire], '圖解：地洞冒出驚嘆號就快走開，接著會噴出十字形的火'],
  belt: [[howBeltRide, '|', howBeltBomb], '圖解：站在輸送帶上會被送走，炸彈放上去也會被送到怪物那邊'],
  btn: [[howBtnStep, howBtnFlip], '圖解：踩紅色的按鈕，輸送帶就倒過來跑'],
  wind: [[howRobotRun, howRobotWind, howRobotBoom], '圖解：發條機器人直直衝，撞到東西會停下來上發條，這時候放炸彈'],
  hop: [[howJackHop, howJackAir, '|', (g, H) => howJackAir(g, H, true)], '圖解：驚喜盒會跳過箱子，跳起來時炸不到，落地了才炸得到'],
  stomp: [[howStompWarn, howStompBoom], '圖解：發條大王跳起來時地上有紅圈，放一顆炸彈快跑開，大王就會踩到炸彈'],
  battle: [[howBattle, howWinner], '圖解：用炸彈把別人炸出局，最後還站著的人贏'],
  keys: [[howKeysWalk, howKeysBomb], '圖解：按方向鍵走路，按空白鍵放炸彈'],
  touch: [[(g, H) => howRunAway(g, H, true), howTapBomb], '圖解：在畫面左半邊滑動走路，按右下角的炸彈鈕放炸彈'],
  stage: [[howTapBomb, howBoom, howIntoDoor, '⭐'], '圖解：放炸彈、炸掉怪物，走進出口過關'],
};
if (window.HowStrip) for (const el of document.querySelectorAll('[data-how]')) { const h = HOW_STRIPS[el.dataset.how]; if (!h) continue; const st = HowStrip.make(h[0], h[1]); st.dataset.how = el.dataset.how; if (el.id) st.id = el.id; st.hidden = el.hidden; el.replaceWith(st); }
$('mBook').onclick = () => { sfx.ui(); show('sBook'); renderBook(); };
$('mLook').onclick = () => { sfx.ui(); show('sLook'); renderLook(); };
$('mBat').onclick = () => { sfx.ui(); show('sBattle'); };
$('mHelp').onclick = () => { sfx.ui(); show('sHelp'); };
$('bGo').onclick = () => { sfx.ui(); startMatch(); };
$('bOnline').onclick = () => { sfx.ui(); olMsg(''); show('sOnline'); olPaint(); };
$('olHostB').onclick = () => { sfx.ui(); olHost(); };
$('olJoinB').onclick = () => { sfx.ui(); olJoin($('olCode').value); };
$('olCode').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); olJoin($('olCode').value); } });
$('olGo').onclick = () => { sfx.ui(); startMatch(); };
$('olLeave').onclick = () => { sfx.ui(); olEnd('sOnline'); };
for (const b of document.querySelectorAll('[data-back]')) b.onclick = () => { sfx.ui(); show('sTitle'); };
$('olBack').onclick = () => { sfx.ui(); if (OL.on) olEnd('sBattle'); else show('sBattle'); };
function paintKid() { $('mKid').classList.toggle('on', save.kid); }
$('mKid').onclick = () => { save.kid = !save.kid; store(); paintKid(); paintBest(); sfx.ui(); }; paintKid();
// 聲音鈕輪流切：全部 → 只有音效 → 靜音
function paintMute() { $('bMute').textContent = save.mute ? '🔇' : save.music ? '🔊' : '🔈'; $('mMusic').classList.toggle('on', save.music && !save.mute); }
$('bMute').onclick = () => { if (save.mute) { save.mute = false; save.music = true; } else if (save.music) save.music = false; else save.mute = true; store(); paintMute(); };
$('mMusic').onclick = () => { if (save.mute) { save.mute = false; save.music = true; } else save.music = !save.music; store(); paintMute(); sfx.ui(); };
paintMute();
document.addEventListener('visibilitychange', () => { if (document.hidden && !OL.guest && S.scene === 'play' && !S.paused && S.G && !S.G.over) togglePause(); });

// ───────── 手機連線對戰 ─────────
// 每個人用自己的手機，在不同地方也能一起打（2～4 個真人，空位由電腦補）。
// 房主那台跑整場對戰（C.step 只在房主那裡算）；客人只把自己的操作（方向、按了幾次炸彈）送給房主，
// 再收房主送來的局面來畫，所以大家看到的一定一樣，也不會有人作弊。
// 傳輸沿用「連線一起玩」的房間轉送（../link/net.js → /api/link/room/房號），伺服器不用改。
// 房主每秒送 15 次局面：火焰、炸彈、角色、事件每次都送；地圖和道具有變才送，每 2 秒補一次完整的
// （剛加入或重新連上的人等一下就看得到全部）。木箱底下藏的道具不會送出去。
// 客人斷線 5 秒後由電腦代打，連回來就接回；房主離開房間，大家回到選單。
// ?net=local：同一台電腦開幾個分頁就能測（BroadcastChannel，不用 worker）。
const OL_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', OL_LOCAL = /[?&]net=local/.test(location.search), OL_HZ = 15;
const OL_OPTS = ['oB', 'oL', 'oW', 'oM', 'oI'];
function olLoad(src) {
  return new Promise((res, rej) => {
    if (document.querySelector(`script[data-ol="${src}"]`)) return res();
    const s = document.createElement('script'); s.src = src; s.dataset.ol = src; s.onload = () => res(); s.onerror = () => rej(new Error(src)); document.head.appendChild(s);
  });
}
function olId() {   // 這台裝置的連線代號（斷線重連時拿回原本的座位）。另外存一個 key，不動存檔格式
  let id = ''; try { id = localStorage.getItem('boom:netid') || ''; } catch (e) {}
  if (!/^[A-Za-z0-9_-]{4,24}$/.test(id)) { id = 'b' + Math.random().toString(36).slice(2, 12); try { localStorage.setItem('boom:netid', id); } catch (e) {} }
  if (OL_LOCAL) { let t = ''; try { t = sessionStorage.getItem('boom:tab') || ''; if (!t) { t = Math.random().toString(36).slice(2, 6); sessionStorage.setItem('boom:tab', t); } } catch (e) {} id = (id + t).slice(0, 24); }
  return id;
}
const olInt = (v, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(+v) ? Math.round(+v) : lo));
const olNum = v => Number.isFinite(+v) ? +v : 0;
function olMyLook() { return resolveLook(save.look); }
// 每個座位的顏色和帽子：真人照自己選的造型，撞色時往後找沒人用的顏色；電腦拿剩下的預設顏色
function olLooks(hum) {
  const used = new Set(), out = [];
  for (let k = 0; k < 4; k++) {
    const L = hum[k]; let c = L && !used.has(L.c) ? L.c : -1;
    if (c < 0) c = SKINS.findIndex((s, i) => !used.has(i));
    used.add(c); out.push({ c, hat: L ? L.hat : 0 });
  }
  return out;
}
function olSetLooks(L) {
  for (let k = 0; k < 4; k++) { const l = L[k] || { c: k, hat: 0 }, sk = SKINS[l.c] || SKINS[k]; COLORS[k] = sk.col; DARK[k] = sk.dark; LIGHT[k] = sk.light; PHAT[k] = l.hat; }
}
function olStatusText() {
  if (!OL.on) return '';
  if (OL.conn === 'retry') return '連線斷了，正在重新連…';
  if (OL.conn !== 'open') return '連線中…';
  if (OL.guest && !OL.hostUp) return '房主暫時斷線了，等一下…';
  return '';
}
function olMsg(t) { $('olErr').textContent = t || ''; }

// ---------- 開房、加入、離開 ----------
function olReset() {
  Object.assign(OL, { on: false, host: false, guest: false, me: 0, room: '', net: null, conn: 'off', guests: [], lineup: [], looks: null, inp: {}, evq: [], rid: 0, lastG: '', lastI: '', sendT: 0, full: 0, hostUp: true, bn: 0, lastIn: '', inT: 0, lobby: null, pz: false });
}
function olOpen(role) {
  OL.conn = 'connecting'; olPaint();
  olLoad('../link/net.js').then(() => {
    if (!OL.on) return;
    // 只聽現在這條連線的訊息（離開房間後舊連線還沒關掉前送來的不算）。open() 裡面就會先回報一次狀態，所以 net 要先宣告
    const fn = role === 'host' ? olHostOn : olGuestOn;
    let net = null;
    net = OL.net = LinkNet.open({ room: OL.room, role, id: olId(), on: m => { if (OL.net === net) fn(m); }, status: (st, info) => { if (OL.net === net) olStatus(st, info); } });
  }, () => olFail('連不上網路。手機連線對戰需要網路。'));
}
function olStatus(st, info) {
  OL.conn = st;
  if (st === 'refused') {
    if (OL.host && info && info.code === 'busy') { OL.room = olCode(); olOpen('host'); return; }   // 房號剛好有人用：換一個
    olFail((info && info.msg) || '進不去這個房間。'); return;
  }
  if (st === 'open' && OL.guest && OL.net) OL.net.send({ k: 'hi', look: olMyLook() });
  olPaint();
}
function olCode() { let s = ''; for (let k = 0; k < 5; k++) s += OL_CH[(Math.random() * OL_CH.length) | 0]; return s; }
function olHost() {
  olReset(); Object.assign(OL, { on: true, host: true, me: 0, room: olCode() });
  for (const id of OL_OPTS) $('olOpts').appendChild($(id).parentNode);      // 對戰設定搬到房間畫面（離開房間時搬回去）
  fixBots(); olOpen('host'); show('sOnline'); olPaint();
}
function olJoin(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 5) { olMsg('房號是 5 個字，再確認一次。'); return; }
  olReset(); Object.assign(OL, { on: true, guest: true, me: -1, room: code, rid: -1 });
  olMsg(''); olOpen('guest'); show('sOnline'); olPaint();
}
function olEnd(screen) {
  const net = OL.net, host = OL.host;
  if (net) { try { net.send(host ? { all: { k: 'bye' } } : { k: 'bye' }); } catch (e) {} setTimeout(() => { try { net.close(); } catch (e) {} }, 150); }
  for (const g of OL.guests) clearTimeout(g.t);
  if (host) { const box = $('sBattle'), at = box.querySelector('.menu'); for (const id of OL_OPTS) box.insertBefore($(id).parentNode, at); }
  olReset(); fixBots();
  if (/[?&]room=/.test(location.search)) try { history.replaceState(null, '', location.pathname + (OL_LOCAL ? '?net=local' : '')); } catch (e) {}
  toMenu(screen || 'sOnline'); olPaint();
}
function olFail(msg) { olEnd('sOnline'); olMsg(msg); }

// ---------- 房間畫面 ----------
function olSeats() {      // 房主算給大家看的座位：真人（連著的在前）、電腦、空位
  const on = OL.guests.filter(g => g.conn), off = OL.guests.filter(g => !g.conn);
  const hum = [{ look: olMyLook(), t: 'h' }, ...on.map(g => ({ look: g.look, t: 'g', g })), ...off.map(g => ({ look: g.look, t: 'x', g }))].slice(0, 4);
  const looks = olLooks(hum.map(h => h.look)), bots = Math.min(save.bt.b, 4 - 1 - on.length);
  const out = []; let nb = 0;
  for (let k = 0; k < 4; k++) {
    const h = hum[k];
    if (h && h.t !== 'x') out.push({ c: looks[k].c, hat: looks[k].hat, t: h.t, g: h.g });
    else if (nb < bots) { nb++; out.push({ c: looks[k].c, hat: 0, t: 'b' }); }
    else if (h) out.push({ c: looks[k].c, hat: looks[k].hat, t: 'x', g: h.g });
    else out.push({ c: -1, hat: 0, t: 'e' });
  }
  return out;
}
function olLobbyPush() {
  if (!OL.host) return;
  const seats = olSeats(), b = save.bt, cfg = [b.w, b.m, b.i, b.l, Math.min(b.b, 3)];
  if (OL.net && OL.conn === 'open') {
    const to = {}, pub = seats.map(s => ({ c: s.c, hat: s.hat, t: s.t }));
    for (const g of OL.guests) if (g.conn) to[g.id] = { k: 'lobby', room: OL.room, you: seats.findIndex(s => s.g === g), seats: pub, cfg, playing: S.scene === 'play' };
    if (Object.keys(to).length) OL.net.send({ to });
  }
  olPaint();
}
const OL_TAG = { h: '房主', g: '朋友', x: '斷線了', b: '電腦', e: '空位' };
function olPaint() {
  const inRoom = OL.on;
  $('olStart').hidden = inRoom; $('olRoom').hidden = !inRoom;
  if (!inRoom) return;
  $('olRoomCode').textContent = OL.room;
  const st = olStatusText();
  let seats, you;
  if (OL.host) { seats = olSeats(); you = 0; }
  else { seats = OL.lobby ? OL.lobby.seats : []; you = OL.lobby ? OL.lobby.you : -1; }
  $('olSeats').innerHTML = seats.map((s, k) => {
    const sk = SKINS[s.c], hat = HATS[s.hat];
    const tag = k === you ? '你' + (s.t === 'h' ? '（房主）' : '') : OL_TAG[s.t] || '';
    return `<div class="ols${s.t === 'e' || s.t === 'x' ? ' off' : ''}${k === you ? ' me' : ''}"><i style="${sk ? 'background:' + sk.col : ''}">${hat && s.hat ? hat.icon : ''}</i><small>${tag}</small></div>`;
  }).join('');
  const conn = OL.guests.filter(g => g.conn).length;
  let note = st;
  if (!note) {
    if (OL.host) note = conn ? `${conn + 1} 個人到齊了就按開始。空位由電腦補，數量和其他設定在下面。` : '把房號或 QR 碼給朋友，用他們自己的手機加入（最多 4 個人）。';
    else if (!OL.lobby) note = '找房間中…';
    else {
      const c = OL.lobby.cfg || [], M = ['隨機', '草原', '雪地', '火山', '古堡'], I = ['少', '普通', '多'];
      note = (OL.lobby.playing ? '這一場已經開打了，你先看，下一場就能一起玩。' : '等房主按「開始對戰」…') + `<br><small>先贏 ${olInt(c[0], 1, 5)} 回合 · 場地${M[olInt(c[1], -1, 3) + 1]} · 道具${I[olInt(c[2], 0, 2)]}</small>`;
    }
  }
  $('olNote').innerHTML = note;
  $('olGo').hidden = !OL.host; $('olGo').disabled = !conn || OL.conn !== 'open';
  $('olOpts').hidden = !OL.host;
  const qr = $('olQR');
  if (OL.host && OL.room && qr.dataset.room !== OL.room) {
    qr.dataset.room = OL.room; qr.hidden = true;
    const url = location.origin + location.pathname + '?room=' + OL.room + (OL_LOCAL ? '&net=local' : '');
    olLoad('../party/qrcode.js').then(() => { if (!OL.host || qr.dataset.room !== OL.room) return; const q = qrcode(0, 'M'); q.addData(url); q.make(); qr.src = q.createDataURL(5, 2); qr.hidden = false; }).catch(() => {});
  }
  if (!OL.host) qr.hidden = true;
}

// ---------- 房主 ----------
const olG = id => OL.guests.find(g => g.id === id);
const olSeatOf = g => OL.lineup.indexOf(g) + 1;      // 對戰裡的座位（0 是房主；不在這一場就是 0）
function olPlayer(g) { const k = olSeatOf(g); return k > 0 && S.scene === 'play' && S.G && S.G.mode === 'battle' ? S.G.players[k] : null; }
function olBack(g) {
  g.conn = true; clearTimeout(g.t); g.t = 0;
  const p = olPlayer(g); if (p && p.bot) { p.bot = null; banner(`${olSeatOf(g) + 1}P 回來了`, 1.4); }
  olLobbyPush();
}
function olAway(g, now) {
  g.conn = false; clearTimeout(g.t);
  const k = olSeatOf(g);
  if (k > 0) g.t = setTimeout(() => { const p = olPlayer(g); if (p && !p.bot && !g.conn) { p.bot = C.mkBot(save.bt.l); banner(`${k + 1}P 斷線了，先由電腦代打`, 1.8); } }, now ? 0 : 5000);
  olLobbyPush();
}
function olHostOn(m) {
  if (m.k === '_hello') { for (const g of OL.guests) { if ((m.ids || []).includes(g.id)) olBack(g); else olAway(g); } olLobbyPush(); return; }
  if (m.k === '_join') { const g = olG(m.id); if (g) olBack(g); return; }
  if (m.k === '_leave') { const g = olG(m.id); if (g) olAway(g); return; }
  if (m.k !== '_msg') return;
  const x = m.m || {}; let g = olG(m.id);
  if (x.k === 'hi') {
    const L = x.look || {}, look = { c: olInt(L.c, 0, SKINS.length - 1), hat: olInt(L.hat, 0, HATS.length - 1) };
    if (g) { g.look = look; olBack(g); return; }
    if (OL.guests.length >= 3) {      // 滿了：先清掉斷線、又不在這一場的人
      const k = OL.guests.findIndex(q => !q.conn && !OL.lineup.includes(q));
      if (k < 0) { OL.net.send({ to: { [m.id]: { k: 'full' } } }); return; }
      OL.guests.splice(k, 1);
    }
    OL.guests.push({ id: m.id, look, conn: true, t: 0 }); sfx.ui(); olLobbyPush();
    OL.full = 0;   // 正在打的話，馬上送一次完整局面給他看
    return;
  }
  if (!g) return;
  if (x.k === 'in') {
    const k = olSeatOf(g); if (k <= 0) return;
    const q = OL.inp[k] || (OL.inp[k] = { d: '', b: x.b | 0, lb: x.b | 0 });
    q.d = x.d === 'u' || x.d === 'd' || x.d === 'l' || x.d === 'r' ? x.d : ''; q.b = x.b | 0;
    return;
  }
  if (x.k === 'bye') { OL.guests.splice(OL.guests.indexOf(g), 1); olAway(g, true); }
}
function olStartMatch() {
  OL.lineup = OL.guests.filter(g => g.conn).slice(0, 3);
  if (!OL.lineup.length) { toMenu('sOnline'); olLobbyPush(); return; }
  const b = save.bt, humans = 1 + OL.lineup.length, bots = Math.min(b.b, 4 - humans);
  OL.looks = olLooks([olMyLook(), ...OL.lineup.map(g => g.look)]);
  OL.inp = {};
  S.match = { humans, bots, level: b.l, target: b.w, wins: [0, 0, 0, 0], round: 0 };
  nextRound();
}
function olRound(G) {      // nextRound 開新回合後：標出遠端玩家，斷線中的人先給電腦代打
  OL.rid++; OL.full = 0; OL.evq.length = 0; OL.lastG = OL.lastI = '';
  OL.lineup.forEach((g, i) => { const p = G.players[i + 1]; if (!p) return; p.remote = true; if (!g.conn) p.bot = C.mkBot(save.bt.l); });
}
function olToLobby() { S.match = null; toMenu('sOnline'); olLobbyPush(); }
function olRemoteInput(G) {
  for (const p of G.players) {
    if (!p.remote || p.bot) continue;
    const q = OL.inp[p.id]; if (!q) { p.ix = p.iy = 0; continue; }
    const v = q.d ? DV[q.d] : [0, 0]; p.ix = v[0]; p.iy = v[1];
    if (q.b !== q.lb) { q.lb = q.b; if (p.alive && !S.paused && S.intro <= 0) p.wantBomb = true; }
  }
}
const r2 = v => Math.round(v * 100) / 100;
function olHostTick(ms) {
  if (!OL.net || OL.conn !== 'open' || S.scene !== 'play' || !S.G || S.G.mode !== 'battle') return;
  if (ms - OL.sendT < 1000 / OL_HZ - 4) return;
  OL.sendT = ms;
  const G = S.G, M = S.match, full = OL.full <= 0;
  OL.full = full ? OL_HZ * 2 : OL.full - 1;
  const s = { k: 's', r: OL.rid, t: r2(G.time), M: [M.humans, M.bots, M.target, M.round, M.wins] };
  let gs = '', is = '';
  for (let i = 0; i < C.N; i++) { gs += String.fromCharCode(48 + G.grid[i]); is += String.fromCharCode(48 + G.items[i]); }
  if (full) { s.w = G.world; s.pt = G.portals; s.vi = G.vents.map(v => v.i); s.sd = G.sd.start; s.lk = OL.looks; }
  if (full || gs !== OL.lastG) { s.g = gs; OL.lastG = gs; }
  if (full || is !== OL.lastI) { s.i = is; OL.lastI = is; }
  const f = [], u = [];
  for (let i = 0; i < C.N; i++) { if (G.flameT[i] > 0) f.push(i, Math.round(G.flameT[i] * 100), G.flameDir[i]); if (G.burnT[i] > 0) u.push(i, r2(G.burnT[i])); }
  s.f = f; s.u = u;
  s.b = G.bombs.map(b => [b.tx, b.ty, r2(b.ox), r2(b.oy), b.owner, r2(b.t), r2(b.born)]);
  s.p = G.players.map(p => [r2(p.x), r2(p.y), p.fx, p.fy, (p.alive ? 1 : 0) | (p.moving ? 2 : 0) | (p.shield ? 4 : 0) | (p.human ? 8 : 0), r2(p.inv), r2(p.deadT), r2(p.frozen), p.curse ? ['slow', 'rev', 'leak'].indexOf(p.curse.type) + 1 : 0]);
  s.v = G.vents.map(v => r2(v.t));
  if (G.freezeT > 0) s.z = r2(G.freezeT);
  if (S.fast) s.x = 1;
  if (S.paused) s.pz = 1;
  if (G.over) s.o = [G.over.winner, G.over.late ? 1 : 0, G.over.timeout ? 1 : 0];
  if (OL.evq.length) { s.e = OL.evq; OL.evq = []; }
  const msg = { all: s };
  if (full) { const to = {}; for (const g of OL.guests) if (g.conn) to[g.id] = { k: 'me', r: OL.rid, you: olSeatOf(g) || -1 }; msg.to = to; }
  OL.net.send(msg);
}

// ---------- 客人 ----------
function olGuestOn(m) {
  if (m.k === '_host') { OL.hostUp = !!m.on; if (m.on && OL.net) OL.net.send({ k: 'hi', look: olMyLook() }); olPaint(); return; }
  if (m.k === 'lobby') {
    const seats = Array.isArray(m.seats) ? m.seats.slice(0, 4).map(s => ({ c: olInt(s && s.c, -1, SKINS.length - 1), hat: olInt(s && s.hat, 0, HATS.length - 1), t: OL_TAG[s && s.t] ? s.t : 'e' })) : [];
    OL.lobby = { seats, you: olInt(m.you, -1, 3), cfg: Array.isArray(m.cfg) ? m.cfg : [], playing: !!m.playing };
    OL.hostUp = true;
    if (S.scene === 'play' && !m.playing) toMenu('sOnline');
    olPaint(); return;
  }
  if (m.k === 'me') { OL.me = olInt(m.you, -1, 3); return; }
  if (m.k === 'full') { olFail('這個房間已經滿了（最多 4 個人）。'); return; }
  if (m.k === 'bye') { olEnd('sOnline'); olMsg('房主把房間關掉了。'); return; }
  if (m.k === 's') olApply(m);
}
function olMatch(s) {
  const w = Array.isArray(s.M[4]) ? s.M[4] : [];
  S.match = { humans: olInt(s.M[0], 1, 4), bots: olInt(s.M[1], 0, 3), target: olInt(s.M[2], 1, 9), round: olInt(s.M[3], 1, 999), wins: [0, 1, 2, 3].map(k => olInt(w[k], 0, 99)) };
}
function olGuestRound(s) {
  const n = C.N, G = { W, H, mode: 'battle', world: PAL[s.w] ? s.w : 'grass', grid: new Int8Array(n), items: new Int8Array(n), hidden: new Int8Array(n), flameT: new Float32Array(n), flameOwner: new Int8Array(n),
    flameDir: new Uint8Array(n), burnT: new Float32Array(n), bombs: [], bombAt: new Array(n).fill(null), players: [], mons: [], ev: [], time: 0, freezeT: 0, timeLeft: Infinity, over: null,
    sd: { start: olNum(s.sd) || 70 }, portals: [], portalAt: new Int16Array(n).fill(-1), vents: [], doorI: -1 };
  if (Array.isArray(s.pt)) for (const pr of s.pt.slice(0, 4)) if (Array.isArray(pr)) G.portals.push(pr.slice(0, 2).map(i => olInt(i, 0, n - 1)));
  if (Array.isArray(s.vi)) for (const i of s.vi.slice(0, 8)) G.vents.push({ i: olInt(i, 0, n - 1), t: 9 });
  for (let k = 0; k < Math.min(4, s.p.length); k++) G.players.push({ id: k, x: 0, y: 0, fx: 0, fy: 1, alive: true, human: false, bot: null, inv: 0, deadT: 0, frozen: 0, curse: null, shield: false, moving: false });
  OL.rid = s.r;
  OL.looks = Array.isArray(s.lk) ? s.lk.slice(0, 4).map((l, k) => ({ c: olInt(l && l.c, 0, SKINS.length - 1), hat: olInt(l && l.hat, 0, HATS.length - 1) })) : null;
  olMatch(s); enterPlay(G);
  for (const p of G.players) p._x = null;
}
function olApply(s) {
  OL.hostUp = true;
  if (!Array.isArray(s.p) || !Array.isArray(s.M)) return;
  if (s.r !== OL.rid || S.scene !== 'play' || !S.G || S.G.mode !== 'battle') { if (!s.w) return; olGuestRound(s); }
  const G = S.G, n = C.N;
  if (typeof s.g === 'string' && s.g.length === n) {
    for (let i = 0; i < n; i++) { const v = s.g.charCodeAt(i) - 48; if ((v === C.HARD) !== (G.grid[i] === C.HARD)) bgDirty = true; G.grid[i] = v; }
  }
  if (typeof s.i === 'string' && s.i.length === n) for (let i = 0; i < n; i++) G.items[i] = s.i.charCodeAt(i) - 48;
  G.flameT.fill(0); G.flameDir.fill(0); G.burnT.fill(0);
  if (Array.isArray(s.f)) for (let k = 0; k + 2 < s.f.length; k += 3) { const i = olInt(s.f[k], 0, n - 1); G.flameT[i] = olNum(s.f[k + 1]) / 100; G.flameDir[i] = olInt(s.f[k + 2], 0, 3); }
  if (Array.isArray(s.u)) for (let k = 0; k + 1 < s.u.length; k += 2) G.burnT[olInt(s.u[k], 0, n - 1)] = olNum(s.u[k + 1]);
  G.bombs = Array.isArray(s.b) ? s.b.slice(0, 40).map(a => ({ tx: olInt(a[0], 0, W - 1), ty: olInt(a[1], 0, H - 1), ox: olNum(a[2]), oy: olNum(a[3]), owner: olInt(a[4], -2, 3), t: olNum(a[5]), born: olNum(a[6]), range: 0 })) : [];
  s.p.slice(0, G.players.length).forEach((a, k) => {
    const p = G.players[k], fl = a[4] | 0, x = olNum(a[0]), y = olNum(a[1]);
    if (p._x == null || Math.abs(x - p.x) + Math.abs(y - p.y) > 1.5) { p.x = x; p.y = y; }      // 第一次或傳送門：直接跳過去
    p._x = x; p._y = y; p.fx = olInt(a[2], -1, 1); p.fy = olInt(a[3], -1, 1);
    p.alive = !!(fl & 1); p.moving = !!(fl & 2); p.shield = !!(fl & 4); p.human = !!(fl & 8);
    p.inv = olNum(a[5]); p.deadT = olNum(a[6]); p.frozen = olNum(a[7]); p.curse = a[8] ? { type: ['slow', 'rev', 'leak'][olInt(a[8], 1, 3) - 1] } : null;
  });
  if (Array.isArray(s.v)) G.vents.forEach((v, k) => { v.t = olNum(s.v[k]); });
  G.time = olNum(s.t); G.freezeT = olNum(s.z);
  olMatch(s);
  S.fast = !!s.x; OL.pz = !!s.pz;
  if (Array.isArray(s.o) && !G.over) G.over = { winner: olInt(s.o[0], -1, G.players.length - 1), late: !!s.o[1], timeout: !!s.o[2] };
  if (Array.isArray(s.e) && s.e.length) { G.ev = s.e.slice(0, 200).filter(e => e && typeof e === 'object'); onEvents(G, false); }
}
function olGuestTick(G, d) {
  const k = Math.min(1, d * 16);
  for (const p of G.players) if (p._x != null) { p.x += (p._x - p.x) * k; p.y += (p._y - p.y) * k; }
}
function olGuestInput(force) {
  if (!OL.guest || !OL.net || OL.me < 1 || S.scene !== 'play') return;
  let d = stacks[0][stacks[0].length - 1] || '';
  if (sticks[0].dir) d = sticks[0].dir;
  if (padDir[0]) d = padDir[0];
  const now = performance.now();
  if (!force && d === OL.lastIn && now - OL.inT < 250) return;
  OL.lastIn = d; OL.inT = now; OL.net.send({ k: 'in', d, b: OL.bn });
}

// ───────── 主迴圈 ─────────
let last = 0, acc = 0;
const DT = 1 / 60;
function frame(ms) {
  requestAnimationFrame(frame);
  const t = ms / 1000; let d = Math.min(.1, t - last); last = t; tNow = t;
  const G = S.G; if (!G) return;
  const menu = S.scene === 'menu';
  if (!S.paused) {
    if (S.intro > 0 && !menu) { const was = S.intro; S.intro -= d; if (was > .45 && S.intro <= .45) sfx.go(); }
    else if (hitStop > 0) hitStop -= d;
    else if (OL.guest) olGuestTick(G, d);      // 客人不算規則，只把角色往房主送來的位置滑過去
    else {
      acc += d; let n = 0;
      S.fast = !menu && G.mode === 'battle' && !G.over && G.players.every(p => !p.human || !p.alive);
      const per = S.fast ? 4 : 1;
      while (acc >= DT && n++ < 6) {
        acc -= DT;
        for (let k = 0; k < per && !G.over; k++) { applyInput(G); C.step(G, DT); onEvents(G, menu || (S.fast && k > 0)); }
      }
      if (acc > DT * 6) acc = 0;
    }
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life += d; p.x += p.vx * d; p.y += p.vy * d; p.vx *= .92; p.vy *= .92; if (p.life >= p.max) parts.splice(i, 1); }
    for (let i = floats.length - 1; i >= 0; i--) { floats[i].life += d; if (floats[i].life >= .9) floats.splice(i, 1); }
    if (shake > 0) shake = Math.max(0, shake - d);
    for (let i = rings.length - 1; i >= 0; i--) { rings[i].life += d; if (rings[i].life >= .3) rings.splice(i, 1); }
    for (let i = 0; i < C.N; i++) { if (G.flameT[i] > 0) scorch[i] = 1.6; else if (scorch[i] > 0) scorch[i] -= d * .5; }
    if (bannerT > 0) bannerT -= d;
  }
  if (menu) { mus.on = false; if (G.over) { S.G = C.newBattle({ humans: 0, bots: 4, level: 1 }); bgDirty = true; } draw(S.G, true); return; }
  pollPads();
  if (OL.host) olHostTick(ms); else if (OL.guest) olGuestInput(false);
  const low = G.mode === 'adv' ? G.timeLeft < 30 : G.time > G.sd.start;
  musTick(!S.paused && !G.over && S.intro <= 0, low);
  if (G.mode === 'adv' && G.timeLeft < 10 && !G.over && !S.paused) { const sec = Math.ceil(G.timeLeft); if (sec !== lastSec) { lastSec = sec; sfx.tick(); } }
  updateHud(G); draw(G, false);
  if (G.over && !S.shownOver) {
    S.shownOver = true;
    if (G.mode === 'battle' && S.match && !OL.guest && G.over.winner >= 0) S.match.wins[G.over.winner]++;
    if (statDirty) { statDirty = false; store(); } setTimeout(() => onOver(G), 500); }
}
S.dev = { stage: startStage, battle: startMatch, menu: toMenu, endless: startEndless, daily: startDaily };
toMenu();
{ const room = new URLSearchParams(location.search).get('room'); if (room) olJoin(room); }      // 掃 QR 碼或點連結進來：直接加入那個房間
requestAnimationFrame(frame);
})();
