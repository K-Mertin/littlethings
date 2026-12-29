// 故事引擎的聲音：旁白語音（先找預錄的，沒有才用裝置內建語音）、即時合成的背景音樂和音效。
(function (root) {
  'use strict';
  let ac = null, master, musicBus, echo, set = { voice: true, music: true, sfx: true };
  let token = 0;
  const AC = root.AudioContext || root.webkitAudioContext;
  function ctx() {
    if (!ac && AC) {
      ac = new AC();
      master = ac.createGain(); master.gain.value = .9;
      const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
      musicBus = ac.createGain(); musicBus.gain.value = .5; musicBus.connect(master);
      voiceBus = ac.createGain(); voiceBus.gain.value = 1; voiceBus.connect(master);
      echo = ac.createDelay(1); echo.delayTime.value = .33; const fb = ac.createGain(); fb.gain.value = .34; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
      echo.connect(lp); lp.connect(fb); fb.connect(echo); lp.connect(musicBus);
    }
    return ac;
  }
  function wake() { const c = ctx(); if (c && c.state === 'suspended') c.resume().catch(() => {}); }

  // ---------- 語音 ----------
  // 先播錄好的（audio/index.json＋幾包 mp3，tools/story/voice/ 錄的），那一句沒有錄音才用裝置內建的聲音。
  // 每一包是好幾句 mp3 接在一起，index 記每句多長；一包約 300 KB，全站檔案數才不會爆。
  let where = null, ready = Promise.resolve(), voiceBus = null, src = null;
  const packs = new Map(), clips = new Map();
  const keep = (m, n) => { while (m.size > n) m.delete(m.keys().next().value); };
  const lineId = (text, who) => root.SK.hash((who || 'narrator') + '|' + root.SK.plain(text));
  function loadIndex(has) {
    if (has) ready = fetch('audio/index.json').then(r => r.ok ? r.json() : null).then(d => {
      if (!d) return; where = new Map();
      for (const [name, list] of d.packs) { let at = 0; for (const [id, len] of list) { where.set(id, [name, at, len]); at += len; } }
    }).catch(() => {});
    return ready;
  }
  function pack(name) {
    let p = packs.get(name); if (p) return p;
    p = fetch('audio/' + name + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); });
    packs.set(name, p); p.catch(() => packs.delete(name)); keep(packs, 5); return p;
  }
  function clip(id) {
    if (!where || !where.has(id) || !ctx()) return null;
    let p = clips.get(id); if (p) return p;
    const [name, at, len] = where.get(id);
    p = pack(name).then(b => new Promise((ok, no) => { const q = ac.decodeAudioData(b.slice(at, at + len), ok, no); if (q && q.catch) q.catch(no); }));
    clips.set(id, p); p.catch(() => clips.delete(id)); keep(clips, 30); return p;
  }
  // 接下來會唸到的先抓好，點下去才不會慢半拍
  function ahead(list) { if (set.voice && where) for (const [text, who] of list) { const p = clip(lineId(text, who)); if (p) p.catch(() => {}); } }
  const has = (text, who) => !!where && where.has(lineId(text, who));

  // 內建語音：挑這台裝置最自然的台灣中文（有「自然／增強／高品質」的優先，再來是連線版）
  let voices = [];
  const ss = root.speechSynthesis;
  const grab = () => { try { voices = ss.getVoices(); } catch (e) {} };
  if (ss) { grab(); try { ss.addEventListener('voiceschanged', grab); } catch (e) {} }
  const rank = v => { const n = v.name + ' ' + v.voiceURI; return (/zh[-_]TW|cmn[-_](Hant[-_])?TW/i.test(v.lang) ? 100 : /zh[-_](Hant|HK)/i.test(v.lang) ? 40 : 0) + (/natural|neural|自然/i.test(n) ? 30 : 0) + (/premium|enhanced|高品質|增強/i.test(n) ? 20 : 0) + (/google|network|online/i.test(n) || !v.localService ? 10 : 0) - (/compact|eloquence/i.test(n) ? 8 : 0); };
  const zh = () => voices.filter(v => rank(v) >= 40).sort((a, b) => rank(b) - rank(a))[0] || null;
  const near = (x, lo, hi) => Math.min(hi, Math.max(lo, x || 1));   // 音高硬拉太多會像機器人，只留一點點差別
  const readable = t => t.replace(/——+/g, '，').replace(/……|…/g, '，').replace(/[，、]+([，。！？])/g, '$1').replace(/^，+/, '').replace(/\s+/g, ' ');
  let saying = false;
  function stopVoice() {
    token++;
    if (src) { const s = src; src = null; try { s.g.gain.setTargetAtTime(0, ac.currentTime, .012); s.n.stop(ac.currentTime + .08); } catch (e) {} }
    if (saying) { saying = false; try { ss.cancel(); } catch (e) {} }
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const within = (p, ms) => Promise.race([p, sleep(ms).then(() => null)]);
  // 唸一句；唸完 resolve(true)，被打斷 resolve(false)
  async function speak(text, voice, who) {
    stopVoice(); const my = token, id = lineId(text, who);
    text = root.SK.plain(text);
    if (!text) return true;
    const min = Math.min(9000, 500 + text.length * 130);          // 裝置沒有語音時，也照字數等一下
    if (!set.voice) { await sleep(min); return my === token; }
    await within(ready, 1500); if (my !== token) return false;
    duck(true);
    try {
      const p = clip(id), buf = p && await within(p.catch(() => null), 3000);
      if (my !== token) return false;
      if (buf) {
        wake(); if (ac.state !== 'running') await within(new Promise(r => { ac.onstatechange = () => ac.state === 'running' && r(); }), 600);
        if (my !== token) return false;
        if (ac.state === 'running') {
          await new Promise(res => {
            const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = buf; n.connect(g); g.connect(voiceBus); src = { n, g };
            let done = false; const fin = () => { if (!done) { done = true; clearInterval(w); res(); } }, w = setInterval(() => { if (my !== token) fin(); }, 100);
            n.onended = fin; n.start();
          });
          if (my === token) src = null;
          return my === token;
        }
      }
      if (!ss) { await sleep(min); return my === token; }
      if (ss.speaking || ss.pending) { ss.cancel(); await sleep(60); if (my !== token) return false; }   // 剛取消就接著唸，有些手機會吃掉開頭
      const t0 = Date.now(); text = readable(text);
      await new Promise(res => {
        const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-TW'; u.rate = near(voice && voice.rate, .88, 1.06); u.pitch = near(voice && voice.pitch, .88, 1.14);
        const v = zh(); if (v) u.voice = v;
        let done = false; const fin = () => { if (!done) { done = true; clearInterval(w); res(); } };
        const w = setInterval(() => { if (my !== token) fin(); }, 120);
        u.onend = fin; u.onerror = fin; setTimeout(fin, 1500 + text.length * 420);
        saying = true; ss.speak(u);
      });
      if (my === token) saying = false;
      const spent = Date.now() - t0;
      if (spent < 250 && my === token) await sleep(min);           // 語音沒真的唸出來
      return my === token;
    } finally { if (my === token) duck(false); }
  }
  function duck(on) { if (musicBus && set.music) musicBus.gain.setTargetAtTime(on ? .2 : .5, ac.currentTime, .25); }

  // ---------- 音樂：一小節一小節即時生出來 ----------
  const N = n => 440 * Math.pow(2, (n - 69) / 12);
  const MOODS = {
    dawn:   { beat: .52, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [67, 71, 74, 76]], scale: [72, 74, 76, 79, 81, 84], dens: .5, wave: 'triangle', pad: .03, pl: .07 },
    wander: { beat: .42, chords: [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]], scale: [74, 76, 78, 81, 83, 86], dens: .62, wave: 'triangle', pad: .025, pl: .07, bass: 1 },
    hush:   { beat: .8, chords: [[57, 60, 64], [53, 57, 60], [48, 55, 60], [55, 59, 62]], scale: [69, 72, 74, 76, 79], dens: .3, wave: 'sine', pad: .035, pl: .06 },
    magic:  { beat: .5, chords: [[60, 67, 74], [62, 69, 76], [64, 71, 78], [62, 69, 76]], scale: [79, 81, 83, 86, 88, 91], dens: .55, wave: 'sine', pad: .03, pl: .06 },
    fog:    { beat: .95, chords: [[45, 52, 59], [41, 48, 55], [43, 50, 58], [40, 47, 55]], scale: [69, 71, 72, 76, 79], dens: .2, wave: 'sine', pad: .05, pl: .05 },
    dark:   { beat: 1.1, chords: [[38, 45, 53], [38, 46, 53], [36, 43, 51], [37, 44, 52]], scale: [62, 65, 68, 69, 74], dens: .16, wave: 'sine', pad: .055, pl: .045 },
    tense:  { beat: .38, chords: [[45, 52, 57], [45, 53, 57], [44, 52, 56], [45, 52, 57]], scale: [69, 72, 75, 76, 81], dens: .3, wave: 'triangle', pad: .03, pl: .04, bass: 1 },
    warm:   { beat: .6, chords: [[53, 60, 64, 69], [52, 59, 62, 67], [50, 57, 60, 65], [48, 55, 59, 64]], scale: [72, 76, 77, 79, 84], dens: .35, wave: 'triangle', pad: .035, pl: .055 },
    lobby:  { beat: .3, chords: [[60, 64, 67, 71], [62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 69]], scale: [72, 74, 76, 77, 79, 83], dens: .5, wave: 'square', pad: .016, pl: .024, bass: 1 },
    busy:   { beat: .2, chords: [[57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 56, 59]], scale: [69, 72, 74, 76, 81], dens: .55, wave: 'square', pad: .012, pl: .022, bass: 1 },
    absurd: { beat: .34, chords: [[60, 63, 66], [61, 64, 67], [58, 62, 65], [59, 62, 65]], scale: [70, 73, 75, 78, 82], dens: .45, wave: 'square', pad: .014, pl: .024, bass: 1 },
  };
  let mood = '', timer = 0, bar = 0, nextT = 0;
  function tone(f, t, d, vol, wave, bus, wet) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = wave; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.03, d / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(bus); if (wet) g.connect(echo); o.start(t); o.stop(t + d + .05);
  }
  function pad(f, t, d, vol) {
    const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = (Math.random() - .5) * 10; l.type = 'lowpass'; l.frequency.value = 620;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + d * .35); g.gain.linearRampToValueAtTime(0.0001, t + d * 1.12);
    o.connect(l); l.connect(g); g.connect(musicBus); o.start(t); o.stop(t + d * 1.15);
  }
  function tick() {
    if (!ac || !mood || !set.music || ac.state !== 'running') return;
    const m = MOODS[mood]; if (!m) return;
    if (nextT < ac.currentTime) nextT = ac.currentTime + .08;
    while (nextT < ac.currentTime + 1.2) {
      const ch = m.chords[bar % m.chords.length], len = m.beat * 8;
      for (const n of ch) pad(N(n), nextT, len, m.pad);
      if (m.bass) for (let i = 0; i < 8; i += 4) tone(N(ch[0] - 12), nextT + i * m.beat, m.beat * 2.4, .07, 'triangle', musicBus);
      let last = m.scale[Math.floor(Math.random() * m.scale.length)];
      for (let i = 0; i < 8; i++) if (Math.random() < m.dens * (i % 2 ? .6 : 1)) {
        const near = m.scale.filter(n => Math.abs(n - last) <= 5); last = near[Math.floor(Math.random() * near.length)];
        tone(N(last), nextT + i * m.beat, m.beat * 3, m.pl * (.6 + Math.random() * .4), m.wave, musicBus, true);
      }
      nextT += len; bar++;
    }
  }
  function music(id) { if (id === 'off') id = ''; if (id === mood) return; mood = id; bar = 0; nextT = ac ? ac.currentTime + .4 : 0; if (!timer) timer = setInterval(tick, 300); }

  // ---------- 音效 ----------
  function noise(t, d, vol, f0, f1, q, type) {
    const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = type || 'bandpass'; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.04, d / 3)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + d);
  }
  const T = (f, at, d, v, w) => tone(f, ac.currentTime + at, d, v, w || 'sine', master);
  const Z = (at, d, v, a, b, q, ty) => noise(ac.currentTime + at, d, v, a, b, q, ty);
  const SFX = {
    page: () => Z(0, .16, .05, 2400, 5200, .8), pick: () => { T(520, 0, .1, .06, 'triangle'); T(780, .07, .16, .06, 'triangle'); },
    hover: () => T(620, 0, .08, .04, 'triangle'),
    get: () => [660, 880, 1320].forEach((f, i) => T(f, i * .09, .3, .07, 'triangle')), clue: () => { T(330, 0, .5, .06); T(495, .12, .6, .06); T(740, .26, .8, .05); },
    lose: () => { T(420, 0, .2, .05, 'triangle'); T(310, .14, .3, .05, 'triangle'); },
    door: () => { Z(0, .5, .06, 300, 700, 6); Z(.5, .16, .22, 160, 70, 1, 'lowpass'); }, knock: () => [0, .2, .4].forEach(a => Z(a, .09, .3, 260, 120, 2)),
    bell: () => [880, 1320, 1760].forEach((f, i) => T(f, 0, 1.6 - i * .3, .06 / (i + 1))), wind: () => { Z(0, 2.2, .12, 260, 900, 1.4); Z(.7, 2, .1, 900, 240, 1.4); },
    thud: () => Z(0, .3, .45, 170, 50, 1, 'lowpass'), shutter: () => { Z(0, .04, .22, 3200, 1800, 1); Z(.09, .05, .18, 2200, 1200, 1); },
    train: () => { [370, 466].forEach(f => T(f, 0, 1.3, .05, 'sawtooth')); [0, .22, .9, 1.12].forEach(a => Z(1.2 + a, .1, .16, 500, 200, 1)); },
    type: () => [0, .09, .16, .28, .36].forEach(a => Z(a, .03, .1, 2600, 1600, 2)), phone: () => [0, .12, .24, .36].forEach((a, i) => T(i % 2 ? 1180 : 980, a, .1, .05, 'square')),
    ding: () => { T(1046, 0, .5, .06); T(1318, .1, .7, .05); }, pop: () => { T(300, 0, .07, .1, 'sine'); T(620, .04, .08, .08, 'sine'); },
    water: () => { for (let i = 0; i < 6; i++) T(500 + Math.random() * 900, i * .11, .09, .035); Z(0, .9, .05, 800, 1600, .7); }, drip: () => { T(1300, 0, .05, .06); T(900, .05, .09, .05); },
    creak: () => { Z(0, .7, .12, 420, 760, 14); Z(.35, .6, .1, 700, 380, 14); }, magic: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => T(f, i * .07, .7, .04)),
    sad: () => { T(440, 0, .5, .05, 'triangle'); T(349, .35, .8, .05, 'triangle'); }, print: () => { for (let i = 0; i < 7; i++) Z(i * .13, .1, .06, 1200, 1900, 5); },
    click: () => Z(0, .03, .2, 1800, 900, 1), coo: () => { T(410, 0, .16, .07); T(360, .16, .28, .07); }, flap: () => [0, .11, .22, .33].forEach(a => Z(a, .09, .14, 500, 260, 1)),
    win: () => [523, 659, 784, 1046].forEach((f, i) => T(f, i * .13, .6, .07, 'triangle')), buzz: () => T(120, 0, .35, .07, 'square'),
  };
  function sfx(id) { if (!set.sfx) return; wake(); if (!ac || ac.state !== 'running' || !SFX[id]) return; SFX[id](); }

  root.SKA = {
    wake, speak, stopVoice, ahead, has, lineId, music, sfx, loadIndex, MOODS, SFX,
    config(s) { set = Object.assign(set, s); if (!set.music && musicBus) musicBus.gain.value = 0; else if (musicBus) musicBus.gain.value = .5; if (!set.voice) stopVoice(); },
    hush() { stopVoice(); if (ac) ac.suspend().catch(() => {}); }, resume() { if (ac) ac.resume().catch(() => {}); },
  };
})(typeof self !== 'undefined' ? self : this);
