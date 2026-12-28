// 萬軍守城 — 選單、輸入、主迴圈
'use strict';

const $ = s => document.querySelector(s);
const UI = { mode: 'title', banner: 0, kb: 0, drag: null, fpsT: 0, fpsN: 0, toastT: 0, resultShown: false };

function show(id) {
  for (const el of document.querySelectorAll('.ov')) el.hidden = el.id !== id;
  const playing = id === null && G && !G.demo;
  $('#pauseBtn').hidden = !playing;
  $('#speedBtn').hidden = !playing;
  $('#dcard').hidden = !(playing && G.card);
  $('#giantBtn').hidden = !playing;
  if (playing) $('#giantBtn span').textContent = G.mode === 'clash' ? '衝鋒' : '大兵';
  syncSpeed();
  syncHint();
  if (window.HowStrip) HowStrip.wake();   // 圖解看得到才動
}
// 第一次玩第 1 關：一隻手示範左右拖，玩家自己拖過（或按過方向鍵）就收起來
function syncHint() { $('#dragHint').hidden = !(UI.mode === 'play' && UI.needDrag); }
function dragged() { if (!UI.needDrag) return; UI.needDrag = false; syncHint(); }
// 遊戲速度
const SPEEDS = [0.5, 0.75, 1, 1.5, 2];
function syncSpeed() {
  const b = $('#speedBtn'); if (!b) return;
  const v = Save.d.speed || 1;
  b.textContent = (v === 0.75 ? '¾' : v === 0.5 ? '½' : v) + '×';
  b.classList.toggle('fast', v > 1); b.classList.toggle('slow', v < 1);
}
function cycleSpeed() {
  const i = SPEEDS.indexOf(Save.d.speed || 1);
  Save.d.speed = SPEEDS[(i + 1) % SPEEDS.length];
  Save.save(); syncSpeed();
  AU.sfx('click');
  toast(`遊戲速度 ${Save.d.speed}×`, 1);
}

function setCam(m) {
  setRoad(m === 'clash' ? CL_ROAD : 4.2);   // 大軍對決的戰場比較寬
  if (R.camMode !== m) { R.camMode = m; resizeRender(); }
}

// ---------- 標題畫面：砲台自己左右移動的展示 ----------
function demoGame() {
  setCam('defense');
  newDefense(1, {});
  G.demo = true; G.cardT = 1e9; G.castle = G.castleMax = 999; G.base.hp = G.base.max = 1e9;
}

// ---------- 大軍對決 ----------
function startClash(n) {
  AU.init();
  setCam('clash');
  UI.lastMode = 'clash';
  newClash(n, { up: Save.d.up });
  UI.mode = 'play'; UI.banner = 0; UI.resultShown = false;
  UI.needDrag = n === 1 && (!Save.d.tips.cmove || !!UI.needDrag);   // 上次沒拖過就輸了：再示範一次
  show(null);
  AU.music(G.L.theme.bgm, false);
  Save.d.clast = n; Save.save();
  const el = $('#ruleBanner');
  $('#ruleHow').textContent = ''; el.classList.remove('long', 'low');
  el.querySelector('.rt').textContent = `大軍對決 ${n}`;
  el.querySelector('.rn').textContent = G.L.name;
  el.querySelector('.rd').textContent = (n === 1 ? '移動砲台把小兵送進兩邊走廊變多，再把紅軍的戰線推回去，推到敵方基地就贏！' : '') + (G.L.tip || '');
  el.hidden = false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  UI.ruleT = 3.4;
}
function nextClash() {
  for (let n = 1; n <= CSTAGES.length; n++) if (!Save.d.cstars[n]) return n;
  return Save.d.clast || CSTAGES.length;
}
function finishClash(win) {
  UI.mode = 'result';
  const d = Save.d, n = G.s;
  const kc = G.castle / G.castleMax;
  const st = win ? (kc >= 0.8 ? 3 : kc >= 0.45 ? 2 : 1) : 0;
  const prev = d.cstars[n] || 0;
  const coins = Math.round((win ? 40 + n * 12 + st * 12 + (prev === 0 ? 40 : 0) : 6 + n * 3) * coinK());
  if (win) d.cstars[n] = Math.max(prev, st);
  d.coins += coins; d.plays++; Save.save();
  AU.sfx(win ? 'win' : 'lose');
  const last = n >= CSTAGES.length;
  $('#resultBody').innerHTML = `<p class="eyebrow">大軍對決 ${n} · ${G.L.name}</p>
      <h2 class="big ${win ? 'ok' : 'bad'}">${win ? '紅軍被推回去了！' : '城被紅軍淹沒了'}</h2>
      ${win ? `<div class="stars">${[0, 1, 2].map(i => `<span class="st ${i < st ? 'on' : ''}" style="animation-delay:${0.25 + i * 0.25}s">★</span>`).join('')}</div>` : ''}
      <div class="stats">
        <div><b>${Math.round(kc * 100)}%</b><span>城的血量</span></div>
        <div><b>${fmtNum(G.sent)}</b><span>射出小兵</span></div>
        <div><b>${fmtNum(G.kills)}</b><span>打倒紅軍</span></div>
        <div><b class="gold">+${coins}</b><span>金幣</span></div>
      </div>
      <p class="hint">${win ? (st < 3 ? '別讓紅軍碰到城牆，就能拿三顆星。' : '大獲全勝！') : '多走兩邊的走廊讓小兵變多；哪一路快被推到城牆，就趕快送人過去頂住。'}</p>
      <div class="row">
        ${win && !last ? '<button class="btn primary" data-act="next">下一關 →</button>' : `<button class="btn primary" data-act="retry">${win ? '再玩一次' : '再試一次'}</button>`}
        ${win && !last ? '<button class="btn" data-act="retry">再玩一次</button>' : ''}
        <button class="btn" data-act="shop">強化砲台</button>
        <button class="btn ghost" data-act="levels">選關</button>
      </div>`;
  show('result'); refreshCoins();
  if (win) for (let i = 0; i < st; i++) setTimeout(() => AU.sfx('star', i), 250 + i * 250);
}

// ---------- 開始一關 ----------
function startStage(n) {
  AU.init();
  setCam('defense');
  UI.lastMode = 'def';
  newDefense(n, { up: Save.d.up });
  UI.mode = 'play'; UI.banner = 0; UI.resultShown = false;
  UI.needDrag = n === 1 && (!Save.d.tips.dmove || !!UI.needDrag);   // 上次沒拖過就輸了：再示範一次
  show(null);
  AU.music(G.L.theme.bgm, false);
  Save.d.dlast = n; Save.save();
  const el = $('#ruleBanner');
  el.querySelector('.rt').textContent = G.L.boss ? `第 ${n} 關 · 頭目戰` : `第 ${n} 關`;
  el.querySelector('.rn').textContent = G.L.name;
  el.querySelector('.rd').textContent = (n <= 2 ? '左右移動砲台，讓小兵穿過 ×2、+ 門變多，把敵方基地打爆！' : '') + (G.L.tip || '');
  if (G.L.boss && typeof Bake !== 'undefined' && Bake.prepBoss) Bake.prepBoss(G.L.boss);   // 有 3D 就用烤好的頭目，沒有就用平面的
  el.hidden = false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  // 新機關的關卡：還沒過關以前，牌子上多一排會動的圖解，多停一下
  const how = $('#ruleHow'), hs = !Save.d.dstars[n] && window.HowStrip && HOW_STRIPS[DSTAGES[n - 1].how];
  how.textContent = '';
  if (hs) { how.appendChild(HowStrip.make(hs[0], hs[1])); HowStrip.wake(); }
  el.classList.toggle('long', !!hs); el.classList.toggle('low', !!hs && !!G.L.boss);   // 頭目登場在上面，牌子放低一點才看得到
  UI.ruleT = hs ? 5 : 2.8;
}
// ---------- 無盡守城 ----------
function startEndless() {
  AU.init();
  setCam('defense');
  UI.lastMode = 'def';
  newDefense(0, { up: Save.d.up, endless: true });
  UI.mode = 'play'; UI.banner = 0; UI.resultShown = false;
  show(null);
  AU.music(G.L.theme.bgm, false);
  segBanner('無盡守城 · 第 1 段', '打爆基地就換下一段，看你能撐到第幾段！' + (G.L.tip || ''));
}
function segBanner(title, desc) {
  const el = $('#ruleBanner');
  $('#ruleHow').textContent = ''; el.classList.remove('long', 'low');
  el.querySelector('.rt').textContent = title;
  el.querySelector('.rn').textContent = G.L.name;
  el.querySelector('.rd').textContent = desc;
  el.hidden = false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  UI.ruleT = 2.8;
}
function fmtTime(t) { t = Math.floor(t); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }
function finishEndless() {
  UI.mode = 'result';
  const d = Save.d, seg = G.endless.seg, done = seg - 1;
  const prev = d.ebest;
  const rec = !prev || seg > prev.seg || (seg === prev.seg && G.t > prev.t);
  if (rec) d.ebest = { seg, t: Math.floor(G.t), kills: G.kills };
  const coins = Math.round((8 + done * 25 + Math.floor(G.kills / 10)) * coinK());
  d.coins += coins; d.plays++; Save.save();
  AU.sfx(done > 0 ? 'win' : 'lose');
  $('#resultBody').innerHTML = `<p class="eyebrow">無盡守城 · 停在第 ${seg} 段 ${G.L.name}</p>
      <h2 class="big ${done > 0 ? 'ok' : 'bad'}">${done > 0 ? `打下 ${done} 座基地！` : '城被攻破了'}</h2>
      ${rec && prev ? '<p class="hint" style="color:#ffe066;font-weight:900">新紀錄！</p>' : ''}
      <div class="stats">
        <div><b>${seg}</b><span>撐到第幾段</span></div>
        <div><b>${fmtTime(G.t)}</b><span>守了多久</span></div>
        <div><b>${G.kills}</b><span>打倒怪物</span></div>
        <div><b class="gold">+${coins}</b><span>金幣</span></div>
      </div>
      <p class="hint">${d.ebest ? `最遠紀錄：第 ${d.ebest.seg} 段（${fmtTime(d.ebest.t)}）。` : ''}每打下一座基地，城會修好一點，每兩段多一張強化卡。</p>
      <div class="row">
        <button class="btn primary" data-act="retry">再挑戰一次</button>
        <button class="btn" data-act="shop">強化砲台</button>
        <button class="btn ghost" data-act="title">回主選單</button>
      </div>`;
  show('result'); refreshCoins();
}
function featText(D) {
  if (D.boss) return `頭目・${D.swap ? '換弱點' : '弱點 ' + DEF_CLS[D.weak].ico}${D.roul ? '・轉盤' : ''}${D.gey ? '・火口' : ''}${D.wind ? '・強風' : ''}${D.whirl ? '・漩渦' : ''}`;
  return `${D.rows} 排門${D.slide ? '・會動' : ''}${D.roul ? '・轉盤' : ''}${D.red ? '・✕ 門' : ''}${D.wall ? '・牆' : ''}${D.bomb ? '・砲擊' : ''}${D.pow ? '・強化門' : ''}${D.gey ? '・火口' : ''}${D.gap ? '・斷橋' : ''}${D.wind ? '・強風' : ''}${D.bolt ? '・雷擊' : ''}${D.trench ? '・大氣泡' : ''}${D.whirl ? '・漩渦' : ''}${D.ink ? '・墨汁' : ''}`;
}
// 大軍對決關卡的花樣（新的排前面，最多 4 個）
function clashFeat(C) {
  const f = [[C.flip, '對調'], [C.wall, '盾陣'], [C.rain, '箭雨'], [C.cat, '投石'], [C.units, '兵種'], [C.brute, '巨兵'], [C.surge, '猛衝'], [C.slide, '會動'], [C.kill, '✕ 門']].filter(x => x[0]).map(x => x[1]);
  return f.length ? f.slice(0, 4).join('・') : '推戰線';
}
// 選關：一次只顯示一個模式（上面的分頁切換），兩個模式不混在一起
function buildLevels() {
  const box = $('#levelGrid'), clash = UI.lvMode === 'clash';
  $('#levelsTitle').textContent = '選擇關卡';   // 模式看上面的分頁
  document.querySelectorAll('.mtab').forEach(b => b.classList.toggle('on', b.dataset.mode === (clash ? 'clash' : 'def')));
  if (clash) {
    const cs = Object.values(Save.d.cstars).reduce((a, b) => a + b, 0);
    $('#starTotal').textContent = `★ ${cs} / ${CSTAGES.length * 3}`;
    const groups = [];
    CSTAGES.forEach((C, i) => { const k = i < 6 ? 0 : i < 10 ? 1 : 2; (groups[k] = groups[k] || []).push(i + 1); });   // 1–6、7–10、11–
    box.innerHTML = groups.map((list, k) => `<div class="themeRow"><h3>${['第一部 · 六大戰場', '第二部 · 進階戰場', '第三部 · 傳說戰場'][k] || ''}</h3><div class="tiles">${list.map(n => {
      const C = CSTAGES[n - 1], un = Save.cUnlocked(n), st = Save.d.cstars[n] || 0;
      return `<button class="tile t-${THEMES[C.theme].id}" data-clash="${n}" ${un ? '' : 'disabled'}>
      <span class="n">${un ? n : '🔒'}</span><span class="nm">${C.name}</span><span class="rl">${clashFeat(C)}</span>
      <span class="ss">${[0, 1, 2].map(k => `<i class="${k < st ? 'on' : ''}">★</i>`).join('')}</span></button>`;
    }).join('')}</div></div>`).join('');
    return;
  }

  const groups = [];
  DSTAGES.forEach((D, i) => { const key = D.sea ? 'sea' : D.boss ? 'boss' : D.mix ? 'mix' : D.theme, g = groups[groups.length - 1]; if (g && g.key === key) g.list.push(i + 1); else groups.push({ key, theme: D.theme, list: [i + 1] }); });
  box.innerHTML = groups.map(gr => `<div class="themeRow"><h3>${gr.key === 'sea' ? '第五部 · 海底王國' : gr.key === 'boss' ? '第四部 · 頭目之戰' : gr.key === 'mix' ? '進階 · 混合戰場' : THEMES[gr.theme].name}</h3><div class="tiles">${gr.list.map(n => {
    const D = DSTAGES[n - 1], un = Save.dUnlocked(n), st = Save.d.dstars[n] || 0;
    return `<button class="tile t-${THEMES[D.theme].id}" data-stage="${n}" ${un ? '' : 'disabled'}>
      <span class="n">${un ? n : '🔒'}</span><span class="nm">${D.name}</span><span class="rl">${featText(D)}</span>
      <span class="ss">${[0, 1, 2].map(k => `<i class="${k < st ? 'on' : ''}">★</i>`).join('')}</span></button>`;
  }).join('')}</div></div>`).join('');
  const ds = Object.values(Save.d.dstars).reduce((a, b) => a + b, 0);
  $('#starTotal').textContent = `★ ${ds} / ${DSTAGES.length * 3}`;
}
function totalStars() { return Object.values(Save.d.dstars).reduce((a, b) => a + b, 0) + Object.values(Save.d.cstars).reduce((a, b) => a + b, 0); }
function coinK() { return 1 + (Save.d.up.coin || 0) * 0.05; }

function finish(win) {
  if (UI.resultShown) return;
  UI.resultShown = true;
  if (G.mode === 'clash') return finishClash(win);
  if (G.endless) return finishEndless();
  UI.mode = 'result';
  const d = Save.d, n = G.s;
  const kc = G.castle / G.castleMax;
  const st = win ? (kc >= 0.8 ? 3 : kc >= 0.45 ? 2 : 1) : 0;
  const prev = d.dstars[n] || 0;
  const coins = Math.round((win ? 30 + n * 10 + st * 12 + (prev === 0 ? 30 : 0) : 5 + n * 2 + Math.floor(G.kills / 10)) * coinK());
  if (win) d.dstars[n] = Math.max(prev, st);
  d.coins += coins; d.plays++; Save.save();
  AU.sfx(win ? 'win' : 'lose');
  const last = n >= DSTAGES.length;
  $('#resultBody').innerHTML = `<p class="eyebrow">第 ${n} 關 · ${G.L.name}</p>
      <h2 class="big ${win ? 'ok' : 'bad'}">${win ? (G.boss ? '打倒頭目！' : '基地攻破！') : '城被攻破了'}</h2>
      ${win ? `<div class="stars">${[0, 1, 2].map(i => `<span class="st ${i < st ? 'on' : ''}" style="animation-delay:${0.25 + i * 0.25}s">★</span>`).join('')}</div>` : ''}
      <div class="stats">
        <div><b>${Math.round(kc * 100)}%</b><span>城的血量</span></div>
        <div><b>${G.sent}</b><span>射出小兵</span></div>
        <div><b>${G.kills}</b><span>打倒怪物</span></div>
        <div><b class="gold">+${coins}</b><span>金幣</span></div>
      </div>
      <p class="hint">${win ? (st < 3 ? (G.boss ? '少讓怪物撞到城、別讓頭目衝到城邊，就能拿三顆星。' : '少讓怪物撞到城，就能拿三顆星。') : '完美守城！') : G.boss ? `${BOSSES[G.boss.k].name}還剩 ${Math.ceil(100 * G.boss.hp / G.boss.max)}%。看頭目頭上的弱點，從那一邊的兵種門射過去；它衝過來時集中火力，可以把它打暈。` : '先讓小兵穿過 ×2、×3 的門變多，怪物靠近時再移過去擋；也可以到「強化砲台」升級。'}</p>
      <div class="row">
        ${win && !last ? '<button class="btn primary" data-act="next">下一關 →</button>' : `<button class="btn primary" data-act="retry">${win ? '再玩一次' : '再試一次'}</button>`}
        ${win && !last ? '<button class="btn" data-act="retry">再玩一次</button>' : ''}
        <button class="btn" data-act="shop">強化砲台</button>
        <button class="btn ghost" data-act="levels">選關</button>
      </div>`;
  show('result'); refreshCoins();
  if (win) for (let i = 0; i < st; i++) setTimeout(() => AU.sfx('star', i), 250 + i * 250);
}

function toast(text, sec) {
  const el = $('#toast');
  el.textContent = text; el.hidden = false;
  el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  UI.toastT = sec || 2.5;
}
function tipOnce(key, text, sec) {
  if (Save.d.tips[key]) return;
  Save.d.tips[key] = 1; Save.save();
  toast(text, sec || 3.4);
}

// ---------- 遊戲事件 → 聲音、畫面 ----------
function handleEvents() {
  for (const [n, a] of G.q) {
    switch (n) {
      case 'kill': AU.sfx('kill'); break;
      case 'land': AU.sfx('land'); break;
      case 'wallbreak': AU.sfx('wallbreak'); vibrate(40); break;
      case 'bossdie': AU.sfx('bossdie'); AU.stop(); break;
      case 'lose': AU.sfx('lose'); AU.stop(); break;
      case 'dshot': AU.sfx('shot', 'rifle'); break;
      case 'dcard': showCards(a); break;
      case 'dpick': AU.sfx('gateWpn'); toast(DCARDS[a].ico + ' ' + DCARDS[a].name + '！', 1.4); break;
      case 'dbomb': AU.sfx('warn'); tipOnce('dbomb', '基地要砲擊了！紅圈裡的小兵會被炸掉，快移開', 3); break;
      case 'mult': AU.sfx('bump', 20); break;
      case 'castlehit': AU.sfx('hit'); vibrate(25); break;
      case 'basehit': if (a.giant) { AU.sfx('boom'); G.shake = Math.max(G.shake, 0.6); } else AU.sfx('kill'); break;
      case 'dseg': AU.sfx('win'); AU.music(G.L.theme.bgm, false); vibrate(40); segBanner(`無盡守城 · 第 ${a} 段`, `基地攻破！城修好一點${a % 2 ? '，再選一張強化卡' : ''}。` + (G.L.tip || '')); break;
      case 'baserage': AU.sfx('rage'); toast('敵方基地生氣了！怪物變多了', 2.2); break;
      case 'giant': AU.sfx('gateWpn'); toast('金色大兵出動！', 1.4); break;
      case 'dboss': AU.sfx('boss'); toast('巨魔兵出現了！集中火力擋住它', 2.2); break;
      // 頭目戰
      case 'dbossin': AU.sfx('boss'); vibrate(60); break;
      case 'dcls': AU.sfx('buff'); tipOnce('dcls', '兵種門：🏹 弓箭手打會飛的怪一個抵兩個、🔨 破甲兵打盾牌兵和大胖魔一個抵兩個', 4.2); break;
      case 'bweakwarn': AU.sfx('warn'); toast(`${BOSSES[a.k].name}要換弱點了！準備換到 ${DEF_CLS[a.weak === 'ham' ? 'bow' : 'ham'].ico} 那邊`, 2.2); break;
      case 'bweak': AU.sfx('flip'); toast(`弱點變成 ${DEF_CLS[a.weak].ico} ${DEF_CLS[a.weak].name}！`, 1.6); break;
      case 'bstompwarn': AU.sfx('warn'); tipOnce('bstomp', '頭目要踩地了！紅圈裡的小兵會被震飛', 2.6); break;
      case 'bstomp': AU.sfx('slam'); vibrate(30); break;
      case 'bthrow': AU.sfx('throw'); break;
      case 'bsummon': AU.sfx('split'); break;
      case 'brage': AU.sfx('rage'); toast(`${BOSSES[a.k].name}狂暴了！它會衝過來，集中火力可以把它打暈`, 2.6); break;
      case 'bchargewarn': AU.sfx('warn'); toast('頭目要衝過來了！快從弱點那邊猛射', 1.8); break;
      case 'bcharge': AU.sfx('rage'); G.shake = Math.max(G.shake, 0.3); break;
      case 'bstun': AU.sfx('buff'); vibrate(40); toast('頭目被打暈了！趁現在猛攻', 1.6); break;
      case 'bslam': AU.sfx('boom'); vibrate(80); toast('頭目撞到城了！', 1.4); break;
      case 'bosshit': if (a.giant) { AU.sfx('boom'); G.shake = Math.max(G.shake, 0.5); } else if (a.m >= 3) AU.sfx('kill'); else AU.sfx('bump', 10); break;
      case 'geyser': AU.sfx('geyser'); break;
      case 'csurge': AU.sfx('warn'); tipOnce('csurge', '紅色箭頭那一路要猛衝了！快把小兵送過去頂住', 3); break;
      case 'cbrute': AU.sfx('boss'); G.shake = Math.max(G.shake, 0.4); tipOnce('cbrute', '紅軍巨兵！那一路會被壓下去，多送點人過去', 3); break;
      case 'charge': AU.sfx('gateWpn'); toast('⚡ 全軍衝鋒！', 1.4); vibrate(30); break;
      case 'cjoin': AU.sfx('bump', 30); break;
      case 'cunit': AU.sfx('buff'); break;
      case 'carch': AU.sfx('shot'); break;
      case 'ccav': AU.sfx('slam'); G.shake = Math.max(G.shake, 0.25); vibrate(20); break;
      case 'cshield': AU.sfx('buff'); break;
      case 'cthrow': AU.sfx('throw'); tipOnce('ccat', '投石車！小兵經過就會往紅軍最多的地方丟大石頭（4 秒裝填一次）', 3.2); break;
      case 'ccat': AU.sfx('boom'); break;
      case 'crainwarn': AU.sfx('warn'); tipOnce('crain', '紅圈是紅軍的箭雨！小兵在裡面會死掉大半，快換邊', 3); break;
      case 'crain': AU.sfx('land'); if (a && a.hit >= 10) floatText(a.x, a.z, 1, '-' + fmtNum(a.hit), '#ff6a6a', 0.8); break;
      case 'cwall': AU.sfx('blocked'); tipOnce('cwall', '紅軍舉起盾陣了！那一路很難推——送騎兵或用投石車把它打破', 3.4); break;
      case 'cflipwarn': AU.sfx('warn'); toast('⇄ 走廊要對調了！', 1.8); tipOnce('cflip', '兩邊走廊要換邊了：+ 門和 × 門會對調，砲台記得跟著換', 3.2); break;
      case 'cflip': AU.sfx('flip'); vibrate(20); break;
      case 'cwallbreak': AU.sfx('wallbreak'); toast('盾陣被打破了！', 1.2); break;
      case 'gustwarn': AU.sfx('warn'); tipOnce('dgust', '強風要來了！小兵會被吹歪，砲台要往反方向修正', 3); break;
      case 'gust': AU.sfx('gust'); break;
      case 'boltwarn': tipOnce('dbolt', '藍圈會被雷劈！小兵和怪物都會被劈到——把怪物引進去', 3); break;
      case 'zap': AU.sfx('zap'); G.shake = Math.max(G.shake, 0.25); break;
      case 'fall': AU.sfx('fall'); break;
      case 'enheal': AU.sfx('heal'); break;
      // 海底
      case 'dboard': AU.sfx('bump', 24); break;
      case 'dsail': AU.sfx('bubble'); break;
      case 'dpop': AU.sfx('pop'); break;
      case 'dwhirlwarn': AU.sfx('warn'); tipOnce('dwhirl', '漩渦要出現了！小兵會被捲走，怪物也會', 3); break;
      case 'dwhirl': AU.sfx('whirl'); break;
      case 'swallow': AU.sfx('swallow'); break;
      case 'dink': AU.sfx('ink'); tipOnce('dink', '墨汁飛過來了！走進去會黏住，小兵變很慢', 3); break;
      case 'dinkland': AU.sfx('land'); break;
      case 'dpuff': AU.sfx('puff'); break;
      case 'dtent': AU.sfx('warn'); tipOnce('dtent', '觸手要壓下來了！換到有箭頭的那一邊', 2.6); break;
      case 'dtentslam': AU.sfx('slam'); vibrate(40); break;
    }
  }
  G.q.length = 0;
}
function vibrate(ms) { try { if (navigator.vibrate && Save.d.sfx) navigator.vibrate(ms); } catch (e) { } }

// 教學提示（每個只出現一次）
function tips() {
  if (G.mode === 'clash') {
    if (G.t > 0.5 && G.t < 1) tipOnce('cmove', '把砲台移到兩邊的走廊：小兵穿過一整排門會變超多！', 3.6);
    if (G.t > 9 && G.t < 9.5) tipOnce('cfront', '紅軍推到哪，走廊的門就只拿得到哪；把戰線往上推，後面的門才會亮起來', 4);
    if (G.giant >= G.giantMax) tipOnce('ccharge', '能量滿了！按右下角的「衝鋒」，全軍 5 秒變兩倍強', 3);
    if (G.L.C.kill && G.t > 3) tipOnce('ckill', '走廊裡的 ✕ 門一開一關，關著的時候走進去會整隊消失', 3.4);
    if (G.ug.length && G.t > 5 && G.t < 5.5) tipOnce('cunit', '兩邊的兵種門：🏹弓箭手站在後面一直射、🐎騎兵一衝撞倒一片、🛡盾兵讓那一路少死一半', 4.2);
    if (G.ug.length && G.t > 12 && G.t < 12.5) tipOnce('ccorunit', '走廊裡也有兵種門！走廊練出來的大軍變成騎兵、弓箭手或盾兵，威力大約兩倍', 4);
    return;
  }
  if (G.boss && G.t > 3.2 && G.t < 3.7) tipOnce('dboss1', '頭目頭上的圖示是它的弱點：從那一邊的兵種門射過去，傷害變三倍！', 4.2);
  if (G.t > 0.5 && G.t < 1) tipOnce('dmove', '左右拖曳砲台：讓小兵穿過 ×2、+ 的門會變多！', 3.4);
  if (G.giant >= G.giantMax) tipOnce('dgiant', '能量滿了！按右下角的「大兵」放出金色大兵', 3);
  for (const o of G.objs) if (o.t === 'en' && o.z < 14) { tipOnce('denemy', '怪物快到城了！把砲台移過去擋住它', 3); break; }
  for (const o of G.objs) {
    if (o.t === 'gate' && o.k === 'pow') { tipOnce('dpow', '黃色的強化門：人數不變，但穿過的小兵會變成兩倍強！', 3.4); break; }
    if (o.t === 'gate' && o.roul) { tipOnce('droul', '轉盤門的數字會一直換，下面有寫下一個是什麼', 3.2); break; }
    if (o.t === 'en' && o.k === 'eagle') { tipOnce('deagle', '疾風鷹飛很快！砲台的機槍會優先打會飛的怪', 3); break; }
    if (o.t === 'dtrench' && G.t > 6) { tipOnce('dtrench', '海溝沒有橋！對準亮起來的大氣泡，小兵就會坐著飛過去', 3.4); break; }
    if (o.t === 'dgap') { tipOnce('dgap', '雲海上只有木板橋，小兵沒走在橋上會掉下去', 3.2); break; }
    if (o.t === 'dwall') { tipOnce('dwall', '中間有一道牆，要打破才能過去', 3); break; }
    if (o.t === 'geyser' && o.warn) { tipOnce('dgey', '火口冒煙就要噴火了，小兵和怪物經過都會被燒掉', 3.2); break; }
  }
}

// ---------- 選單 ----------
function refreshCoins() { for (const el of document.querySelectorAll('.coins b')) el.textContent = Save.d.coins; }

function buildShop() {
  const box = $('#shopList');
  box.innerHTML = UPGRADES.map(u => {
    const lv = Save.d.up[u.id], max = lv >= u.max, cost = u.cost(lv);
    return `<div class="upg">
      <div class="info"><b>${u.name}</b><span>${lv ? u.desc(lv) : '還沒升級'}${max ? '' : ` → <em>${u.desc(lv + 1)}</em>`}</span>
        <div class="pips">${Array.from({ length: u.max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>
      <button class="btn buy" data-up="${u.id}" ${max || Save.d.coins < cost ? 'disabled' : ''}>${max ? '已滿級' : `🪙 ${cost}`}</button>
    </div>`;
  }).join('');
  refreshCoins();
}

function syncToggles() {
  for (const el of document.querySelectorAll('[data-toggle]')) {
    const k = el.dataset.toggle;
    el.classList.toggle('off', !Save.d[k]);
    el.textContent = (k === 'music' ? '🎵 音樂 ' : '🔊 音效 ') + (Save.d[k] ? '開' : '關');
  }
}

function nextStage() {
  for (let n = 1; n <= DSTAGES.length; n++) if (!Save.d.dstars[n]) return n;
  return Save.d.dlast || DSTAGES.length;
}
function goTitle() {
  UI.mode = 'title';
  demoGame();
  AU.stop();
  const next = nextStage();
  $('#startBtn').textContent = next === 1 && !Save.d.dstars[1] ? '開始' : `繼續 第 ${next} 關`;
  const ds = Object.values(Save.d.dstars).reduce((a, b) => a + b, 0);
  const eb = Save.d.ebest;
  $('#defInfo').textContent = `${DSTAGES.length} 關 · ★ ${ds} / ${DSTAGES.length * 3}` + (eb ? ` · 無盡最遠第 ${eb.seg} 段` : '');
  const ebtn = $('#endlessBtn'), eun = Save.eUnlocked();
  ebtn.textContent = eun ? '♾️ 無盡' : '🔒 無盡';
  ebtn.classList.toggle('lock', !eun);
  const cs = Object.values(Save.d.cstars).reduce((a, b) => a + b, 0), nc = nextClash();
  $('#clashBtn').textContent = nc === 1 && !Save.d.cstars[1] ? '開始' : `繼續 第 ${nc} 關`;
  $('#clashInfo').textContent = `${CSTAGES.length} 關 · ★ ${cs} / ${CSTAGES.length * 3}`;
  refreshCoins();
  show('title');
}
function toMenu(id, build) {
  if (build) build();
  if (!G || !G.demo) demoGame();
  UI.mode = 'title'; AU.stop(); if (AU.ctx) AU.ctx.resume();
  show(id);
}

// 強化卡
function showCards(ks) {
  const box = $('#dcard'), list = box.querySelector('.dcs');
  list.innerHTML = ks.map((k, i) => `<button data-card="${k}"><i>${DCARDS[k].ico}</i><b>${DCARDS[k].name}</b><span>${DCARDS[k].desc}</span><kbd>${i + 1}</kbd></button>`).join('');
  box.hidden = false;
  AU.sfx('gateGood');
}
function pickCard(k) {
  if (!G || !G.card || UI.mode !== 'play') return;
  if (defPickCard(k)) $('#dcard').hidden = true;
}
function pause() {
  if (UI.mode !== 'play') return;
  UI.mode = 'pause';
  syncToggles();
  show('pause');
  $('#dcard').hidden = true;
  if (AU.ctx) AU.ctx.suspend();
}
function resume() {
  if (UI.mode !== 'pause') return;
  UI.mode = 'play';
  show(null);
  if (AU.ctx) AU.ctx.resume();
  UI.last = performance.now();
}

function onAct(act, el) {
  AU.init(); AU.sfx('click');
  if (AU.ctx && AU.ctx.state === 'suspended' && act !== 'pause') AU.ctx.resume();
  switch (act) {
    case 'start': startStage(nextStage()); break;
    case 'clash': startClash(nextClash()); break;
    case 'endless': if (Save.eUnlocked()) startEndless(); else toast('過了守城戰第 5 關，就能玩無盡守城', 2.2); break;
    case 'levels':
      UI.lvMode = (el && el.dataset.mode) || (G && !G.demo && G.mode === 'clash' ? 'clash' : G && !G.demo ? 'def' : UI.lastMode || 'def');
      toMenu('levels', buildLevels); break;
    case 'lvtab': UI.lvMode = el.dataset.mode; buildLevels(); $('#levels').scrollTop = 0; break;
    case 'go': if (UI.lastMode === 'clash') startClash(nextClash()); else startStage(nextStage()); break;
    case 'shop': toMenu('shop', buildShop); break;
    case 'help': show('help'); break;
    case 'title': case 'quit': goTitle(); if (AU.ctx) AU.ctx.resume(); break;
    case 'resume': resume(); break;
    case 'restart': case 'retry': if (G && G.endless) startEndless(); else if (G && G.mode === 'clash') startClash(G.s); else startStage(G && !G.demo ? G.s : (Save.d.dlast || 1)); break;
    case 'next': if (G && G.mode === 'clash') startClash(Math.min(CSTAGES.length, G.s + 1)); else startStage(Math.min(DSTAGES.length, G.s + 1)); break;
  }
}

// ---------- 輸入 ----------
function setupInput() {
  const cv = R.cv;
  cv.addEventListener('pointerdown', e => {
    AU.init();
    if (UI.mode !== 'play') return;
    UI.drag = { id: e.pointerId, x: e.clientX, tx: G.tx };
    try { cv.setPointerCapture(e.pointerId); } catch (err) { }
  });
  cv.addEventListener('pointermove', e => {
    const d = UI.drag;
    if (!d || d.id !== e.pointerId || UI.mode !== 'play') return;
    const k = R.k0 * 0.85 / R.dpr; // 每公尺幾個 CSS 像素
    G.tx = clamp(d.tx + (e.clientX - d.x) / k, -PX_MAX, PX_MAX);
    if (Math.abs(e.clientX - d.x) > 8) dragged();
  });
  const end = e => { if (UI.drag && UI.drag.id === e.pointerId) UI.drag = null; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  $('#dcard').addEventListener('click', e => { const b = e.target.closest('[data-card]'); if (b) { e.stopPropagation(); pickCard(b.dataset.card); } });
  $('#dcard').addEventListener('pointerdown', e => e.stopPropagation());
  addEventListener('keydown', e => {
    if (G && G.card && UI.mode === 'play' && e.key >= '1' && e.key <= '3') { const k = G.card[+e.key - 1]; if (k) { e.preventDefault(); pickCard(k); return; } }
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { UI.kbL = 1; e.preventDefault(); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { UI.kbR = 1; e.preventDefault(); }
    else if ((e.key === ' ' || e.key === 'g' || e.key === 'G') && UI.mode === 'play') { e.preventDefault(); if (G.mode === 'clash') clLaunchCharge(); else defLaunchGiant(); }
    else if ((e.key === 'f' || e.key === 'F') && UI.mode === 'play') cycleSpeed();
    else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { if (UI.mode === 'play') pause(); else if (UI.mode === 'pause') resume(); }
    else if (e.key === 'Enter') {
      const vis = document.querySelector('.ov:not([hidden]) .btn.primary');
      if (vis && document.activeElement === document.body) { e.preventDefault(); vis.click(); }
    }
  });
  addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') UI.kbL = 0;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') UI.kbR = 0;
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (b) { onAct(b.dataset.act, b); return; }
    const t = e.target.closest('[data-stage]');
    if (t && !t.disabled) { startStage(+t.dataset.stage); return; }
    const tc = e.target.closest('[data-clash]');
    if (tc && !tc.disabled) { startClash(+tc.dataset.clash); return; }
    const u = e.target.closest('[data-up]');
    if (u && !u.disabled) {
      const U = UPGRADES.find(x => x.id === u.dataset.up);
      const lv = Save.d.up[U.id], cost = U.cost(lv);
      if (lv < U.max && Save.d.coins >= cost) { Save.d.coins -= cost; Save.d.up[U.id]++; Save.save(); AU.init(); AU.sfx('buy'); buildShop(); }
      return;
    }
    const tg = e.target.closest('[data-toggle]');
    if (tg) { const k = tg.dataset.toggle; Save.d[k] = !Save.d[k]; Save.save(); AU.init(); AU.set(k, Save.d[k]); syncToggles(); }
  });
  $('#pauseBtn').addEventListener('click', e => { e.stopPropagation(); pause(); });
  $('#speedBtn').addEventListener('click', e => { e.stopPropagation(); cycleSpeed(); });
  $('#giantBtn').addEventListener('click', e => { e.stopPropagation(); if (UI.mode === 'play' && !(G.mode === 'clash' ? clLaunchCharge() : defLaunchGiant())) AU.sfx('click'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('resize', () => { UI.pendResize = true; });
}

function gamepadX() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) if (p) { const x = p.axes[0] || 0; const dl = p.buttons[14] && p.buttons[14].pressed, dr = p.buttons[15] && p.buttons[15].pressed; return Math.abs(x) > 0.2 ? x : dl ? -1 : dr ? 1 : 0; }
  return 0;
}

// ---------- 主迴圈 ----------
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(1 / 30, Math.max(0, (now - (UI.last || now)) / 1000));
  UI.last = now;
  AU.tick();
  // 第一次開：在主選單顯示 3D 模型的進度（玩的時候不顯示、也不烤）
  if (now - (UI.bakeT || 0) > 400) {
    UI.bakeT = now;
    const tip = $('#bakeTip'), on = Bake.baking && Bake.total > 0 && !$('#title').hidden;
    if (tip.hidden !== !on) tip.hidden = !on;
    if (on) tip.textContent = `立體模型準備中 ${Math.round(100 * Bake.done / Bake.total)}%（只有第一次）`;
  }
  if (UI.toastT > 0) { UI.toastT -= dt; if (UI.toastT <= 0) $('#toast').hidden = true; }
  if (UI.ruleT > 0) { UI.ruleT -= dt; if (UI.ruleT <= 0 || UI.mode !== 'play') { UI.ruleT = 0; $('#ruleBanner').hidden = true; } }
  if (!G) return;
  if (!$('#help').hidden && !UI.pendResize) return;   // 看「怎麼玩」時背景停住，把力氣留給圖解
  if (UI.mode === 'play') {
    const ax = (UI.kbR || 0) - (UI.kbL || 0) + gamepadX();
    if (ax) { G.tx = clamp(G.tx + ax * 9 * dt, -PX_MAX, PX_MAX); dragged(); }
    // 依設定的速度推進（快的時候切成小步）
    let rem = dt * (Save.d.speed || 1);
    for (let k = 0; k < 6 && rem > 1e-5; k++) {
      const d = Math.min(rem, 1 / 60);
      if (G.mode === 'clash') clashStep(d, null); else defStep(d, null);
      rem -= d;
      if (G.st === 'win' || G.st === 'lost') break;
    }
    if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 2.5);
    handleEvents();
    tips();
    if (G.st === 'win') finish(true);
    else if (G.st === 'lost') finish(false);
  } else if (UI.mode === 'title' && G.demo) {
    // 展示：砲台自己左右擋怪
    G.tx = Math.sin(now / 1700) * 2.6;
    defStep(dt, null);
    if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 2.5);
    G.q.length = 0;
    if (G.t > 60) demoGame();
  } else if (UI.mode === 'result') {
    if (G.mode === 'clash') clashStep(dt, null); else defStep(dt, null);
    G.q.length = 0;
  }
  if (UI.pendResize) { UI.pendResize = false; resizeRender(); }
  if (G.mode === 'clash') { renderClash(G, now / 1000); if (UI.mode === 'play' || UI.mode === 'pause') drawClashHud(G); }
  else { renderDef(G, now / 1000); if (UI.mode === 'play' || UI.mode === 'pause') drawDefHud(G); }
  const gb = $('#giantBtn');
  if (!gb.hidden) { const p = Math.round(100 * G.giant / G.giantMax); gb.style.setProperty('--p', p); gb.classList.toggle('ready', p >= 100); }
  autoQuality(dt);
}

// 畫面太慢就先關地面質感，再降解析度。
// 只在畫之前改尺寸（改畫布大小會清空畫面，畫完才改會閃一下），
// 而且要連續好幾次都很順才會調回來，避免一直上上下下。
function autoQuality(dt) {
  if (UI.mode !== 'play') { UI.fpsT = 0; UI.fpsN = 0; return; }
  UI.fpsT += dt; UI.fpsN++;
  if (UI.fpsT < 3) return;
  const fps = UI.fpsN / UI.fpsT;
  UI.fpsT = 0; UI.fpsN = 0;
  UI.slowN = fps < 42 ? (UI.slowN || 0) + 1 : 0;
  UI.fastN = fps > 57 ? (UI.fastN || 0) + 1 : 0;
  if (fps < 50 && !R.noTex) { R.noTex = true; UI.slowN = 0; }
  else if (UI.slowN >= 2 && R.q > 0.55) { R.q = Math.max(0.55, R.q - 0.15); UI.slowN = 0; UI.drops = (UI.drops || 0) + 1; UI.pendResize = true; }
  else if (UI.fastN >= 5 && R.q < 1 && (UI.drops || 0) < 2) { R.q = Math.min(1, R.q + 0.15); UI.fastN = 0; UI.pendResize = true; }
}

function boot() {
  Save.load();
  AU.on.sfx = Save.d.sfx; AU.on.music = Save.d.music;
  R.cv = $('#cv'); R.g = R.cv.getContext('2d');
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;height:env(safe-area-inset-top,0px);width:1px;visibility:hidden';
  document.body.appendChild(probe);
  R.safeTop = probe.offsetHeight || 0;
  probe.remove();
  resizeRender();
  buildArt();
  setupInput();
  syncToggles();
  goTitle();
  if (Save.d.migrated && !Save.d.tips.migrated) { Save.d.tips.migrated = 1; Save.save(); toast(`守城搬家了！帶來 ★ ${Save.d.migrated} 顆星，送你 ${Save.d.migrated * 40} 金幣`, 4); }
  requestAnimationFrame(frame);
  // 3D 模型在背景慢慢烤，烤好就換上
  setTimeout(() => Bake.init(), 60);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { R.bgKey = ''; });
  window.__siege = { get G() { return G; }, UI, R, Save, startStage, startClash, finish, Bake };
}
boot();
