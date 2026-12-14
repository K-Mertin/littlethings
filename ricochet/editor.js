// 反彈神射手：關卡編輯器
// 關卡資料格式和 levels.js 一樣；檢查用解題器（在 Worker 裡算），試玩開 index.html?custom=<編碼>。
(function () {
  'use strict';
  const Core = window.RicoCore, Art = window.RicoArt, C = Core.C;
  const $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');
  const SNAP = 10, MG = Art.MARGIN;
  const snap = v => Math.round(v / SNAP) * SNAP;
  const clampX = x => Math.max(10, Math.min(C.W - 10, x)), clampY = y => Math.max(10, Math.min(C.H - 10, y));

  // ── 關卡編碼（分享連結用）──
  const enc = def => btoa(unescape(encodeURIComponent(JSON.stringify(def)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const dec = s => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))));

  const blank = () => ({ name: '我的關卡', theme: 'camp', shots: 3, par: 1, hp: 3, player: [120, 280], enemies: [[660, 280]], walls: [] });
  let def = blank();
  try { if (location.hash.length > 1) def = Object.assign(blank(), dec(location.hash.slice(1))); } catch (e) {}
  const history = [];
  const snapshot = () => { history.push(JSON.stringify(def)); if (history.length > 80) history.shift(); };
  const changed = () => { checked = null; status('還沒檢查。改完按「檢查」。', ''); dirty = true; syncForm(); };
  let checked = null, dirty = true;

  // ── 工具 ──
  const TOOLS = [
    ['select', '👆 選取'], ['player', '🤠 主角'], ['grunt', '👹 哥布林'], ['gunner', '🔫 射手'], ['sniper', '🎯 神射手'], ['shield', '🛡️ 盾牌兵'], ['boss', '👑 大王'],
    ['hostage', '🐰 小雪兔'], ['barrel', '🧨 炸藥桶'], ['wall', '🧱 牆'], ['soft', '🟪 海綿'], ['glass', '🧊 玻璃'], ['mirror', '🪞 鏡子'],
    ['spinner', '🌀 轉轉鏡'], ['rock', '🪨 隕石'], ['portal', '🌌 傳送門'], ['walker', '🚶 走路怪'], ['shaman', '🪶 巫醫'], ['crab', '🦀 寄居蟹'], ['bubble', '🫧 方向泡泡'], ['vine', '🌿 單向藤蔓'], ['mover', '↔️ 滑動牆'], ['gate', '⚡ 能量門'], ['lava', '🔥 岩漿'], ['vent', '🌋 火山口'], ['erase', '🧽 刪除'],
  ];
  let tool = 'select';
  function renderTools() {
    $('tools').innerHTML = '';
    for (const [id, name] of TOOLS) {
      const b = document.createElement('button'); b.textContent = name; b.className = tool === id ? 'on' : '';
      b.onclick = () => { tool = id; sel = null; stepMode = false; renderTools(); renderSel(); }; $('tools').appendChild(b);
    }
  }

  // ── 版面 ──
  let s = 1, ox = 0, oy = 0, dpr = 1;
  function layout() {
    const r = $('stage').getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(300, r.width), narrow = window.innerWidth <= 900;
    const h = narrow ? w * (C.H + MG * 2) / (C.W + MG * 2) : Math.max(260, Math.min(r.height || 600, window.innerHeight - 24));
    cv.style.height = h + 'px'; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    s = Math.min(w / (C.W + MG * 2), h / (C.H + MG * 2)); ox = (w - (C.W + MG * 2) * s) / 2 + MG * s; oy = (h - (C.H + MG * 2) * s) / 2 + MG * s;
    dirty = true;
  }
  const toWorld = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - ox) / s, y: (e.clientY - r.top - oy) / s }; };

  // ── 選取：{ kind, i, end } ──
  let sel = null, stepMode = false;
  function hitTest(p) {
    const d = (x, y) => Math.hypot(p.x - x, p.y - y);
    if (d(def.player[0], def.player[1]) < 26) return { kind: 'player' };
    for (let i = def.enemies.length - 1; i >= 0; i--) { const e = def.enemies[i]; if (d(e[0], e[1]) < ((e[2] || {}).type === 'boss' ? 38 : 24)) return { kind: 'enemies', i }; }
    for (const k of ['hostages', 'barrels']) for (let i = (def[k] || []).length - 1; i >= 0; i--) if (d(def[k][i][0], def[k][i][1]) < 22) return { kind: k, i };
    for (let i = (def.portals || []).length - 1; i >= 0; i--) { const q = def.portals[i]; if (d(q[0], q[1]) < 26) return { kind: 'portals', i, end: 0 }; if (d(q[2], q[3]) < 26) return { kind: 'portals', i, end: 1 }; }
    for (let i = (def.spinners || []).length - 1; i >= 0; i--) if (d(def.spinners[i].c[0], def.spinners[i].c[1]) < 22) return { kind: 'spinners', i };
    for (let i = (def.bubbles || []).length - 1; i >= 0; i--) if (d(def.bubbles[i].c[0], def.bubbles[i].c[1]) < 26) return { kind: 'bubbles', i };
    for (let i = (def.vents || []).length - 1; i >= 0; i--) if (d(def.vents[i].c[0], def.vents[i].c[1]) < C.VENT_R + 6) return { kind: 'vents', i };
    for (let i = (def.rocks || []).length - 1; i >= 0; i--) { const r = def.rocks[i]; if (d(r[0], r[1]) < (r[2] || 34)) return { kind: 'rocks', i }; }
    for (let i = (def.mirrors || []).length - 1; i >= 0; i--) { const m = def.mirrors[i]; if (segDist(p, m) < 12) return { kind: 'mirrors', i }; }
    for (let i = (def.vines || []).length - 1; i >= 0; i--) { const m = def.vines[i]; if (segDist(p, m) < 12) return { kind: 'vines', i }; }
    for (const k of ['movers', 'gates']) for (let i = (def[k] || []).length - 1; i >= 0; i--) { const b = def[k][i].box; if (p.x >= b[0] && p.x <= b[0] + b[2] && p.y >= b[1] && p.y <= b[1] + b[3]) return { kind: k, i }; }
    for (const k of ['glass', 'soft', 'lava', 'walls']) for (let i = (def[k] || []).length - 1; i >= 0; i--) { const b = def[k][i]; if (p.x >= b[0] && p.x <= b[0] + b[2] && p.y >= b[1] && p.y <= b[1] + b[3]) return { kind: k, i }; }
    return null;
  }
  function polyBox(P) { const xs = P.map(q => q[0]), ys = P.map(q => q[1]); const x = Math.min(...xs), y = Math.min(...ys); return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]; }
  function segDist(p, m) {
    const dx = m[2] - m[0], dy = m[3] - m[1], L2 = dx * dx + dy * dy || 1;
    const u = Math.max(0, Math.min(1, ((p.x - m[0]) * dx + (p.y - m[1]) * dy) / L2));
    return Math.hypot(p.x - (m[0] + u * dx), p.y - (m[1] + u * dy));
  }
  function moveSel(dx, dy) {
    if (!sel) return;
    if (sel.kind === 'player') { def.player = [clampX(def.player[0] + dx), clampY(def.player[1] + dy)]; return; }
    const o = def[sel.kind][sel.i];
    if (sel.kind === 'spinners' || sel.kind === 'bubbles' || sel.kind === 'vents') { o.c = [clampX(o.c[0] + dx), clampY(o.c[1] + dy)]; return; }
    if (sel.kind === 'portals') { if (sel.end) { o[2] += dx; o[3] += dy; } else { o[0] += dx; o[1] += dy; } return; }
    if (sel.kind === 'mirrors' || sel.kind === 'vines') { o[0] += dx; o[1] += dy; o[2] += dx; o[3] += dy; return; }
    if (sel.kind === 'movers' || sel.kind === 'gates') { o.box[0] += dx; o.box[1] += dy; return; }
    if (sel.kind === 'enemies' && o[2] && o[2].path) o[2].path = o[2].path.map(q => [q[0] + dx, q[1] + dy]);
    o[0] += dx; o[1] += dy;
  }
  function removeSel() {
    if (!sel || sel.kind === 'player') return;
    snapshot(); def[sel.kind].splice(sel.i, 1); if (!def[sel.kind].length && sel.kind !== 'enemies') delete def[sel.kind];
    sel = null; changed(); renderSel();
  }
  function renderSel() {
    const box = $('selBtns'); box.innerHTML = '';
    if (!sel) { $('sel').textContent = '點一下場地上的東西可以選取、拖曳移動。'; return; }
    const NAMES = { bubbles: '方向泡泡', vines: '單向藤蔓', movers: '滑動牆', gates: '能量門', player: '主角', enemies: '敵人', hostages: '小雪兔', barrels: '炸藥桶', walls: '牆', soft: '海綿牆', glass: '冰晶玻璃', mirrors: '鏡子', spinners: '轉轉鏡', rocks: '隕石', portals: '傳送門', lava: '岩漿', vents: '火山口' };
    $('sel').textContent = '選到：' + NAMES[sel.kind];
    const btn = (t, fn) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { snapshot(); fn(); changed(); renderSel(); }; box.appendChild(b); };
    const o = sel.kind === 'player' ? null : def[sel.kind][sel.i];
    if (sel.kind === 'enemies') {
      const opt = o[2] || {};
      if (opt.type === 'shield') { btn('盾牌 ↺ 45°', () => { opt.face = ((opt.face || 0) + 45) % 360; }); btn('盾牌 ↻ 45°', () => { opt.face = ((opt.face || 0) + 315) % 360; }); }
      if (opt.type === 'gunner' || opt.type === 'sniper' || opt.type === 'boss') btn(`每 ${opt.every == null ? 2 : opt.every} 回合開槍（換）`, () => { const v = opt.every == null ? 2 : opt.every; opt.every = v >= 4 ? (opt.type === 'boss' ? 0 : 1) : v + 1; });
      if (opt.type === 'boss') btn(`血量 ${opt.hp || 3}（換）`, () => { opt.hp = (opt.hp || 3) >= 6 ? 2 : (opt.hp || 3) + 1; });
    }
    if (sel.kind === 'enemies' && (o[2] || {}).type === 'walker') {
      const opt = o[2];
      const b = document.createElement('button'); b.textContent = stepMode ? '✔ 路線畫好了' : `➕ 加一步（現在 ${opt.path.length} 步）`; b.className = stepMode ? 'on' : '';
      b.onclick = () => { stepMode = !stepMode; renderSel(); }; box.appendChild(b);
      btn('清除路線', () => { opt.path = [[clampX(o[0] + 150), o[1]]]; });
      if (stepMode) { const tip = document.createElement('small'); tip.textContent = '在場地上點一下，走路怪下一回合就走到那裡（照順序走，走完回到起點）。'; box.appendChild(tip); }
    }
    if (sel.kind === 'movers') {
      const d = o.path[1] || [0, -120], L = Math.max(Math.abs(d[0]), Math.abs(d[1])) || 120;
      const dir = d[0] > 0 ? '右' : d[0] < 0 ? '左' : d[1] > 0 ? '下' : '上';
      btn(`往${dir}滑（換方向）`, () => { const nd = { 上: [0, L], 下: [L, 0], 右: [-L, 0], 左: [0, -L] }[dir]; o.path = [[0, 0], nd]; });
      btn(`距離 ${L}（換）`, () => { const nl = L >= 240 ? 60 : L + 60; o.path = [[0, 0], [Math.sign(d[0]) * nl, Math.sign(d[1]) * nl]]; });
    }
    if (sel.kind === 'gates') {
      const PAT = [[1, 0], [0, 1], [1, 1, 0], [1, 0, 0], [0, 1, 1], [0, 0, 1]];
      const k = PAT.findIndex(p => p.join() === o.on.join());
      btn('開關：' + o.on.map(v => v ? '開' : '關').join('→') + '（換）', () => { o.on = PAT[(k + 1) % PAT.length].slice(); });
    }
    if (sel.kind === 'bubbles') { btn('箭頭 ↺ 45°', () => { o.a = (o.a + 45) % 360; }); btn(o.step ? `每回合轉 ${o.step}°（換）` : '不會轉（換）', () => { o.step = { 0: 45, 45: 90, 90: -45, '-45': -90, '-90': 0 }[o.step] || 0; }); }
    if (sel.kind === 'enemies' && (o[2] || {}).type === 'crab') { const PAT = [[0, 1], [1, 0], [0, 0, 1], [1, 1, 0], [0, 1, 1]]; const k = PAT.findIndex(p => p.join() === o[2].hide.join()); btn('躲殼：' + o[2].hide.map(v => v ? '躲' : '出').join('→') + '（換）', () => { o[2].hide = PAT[(k + 1) % PAT.length].slice(); }); }
    if (sel.kind === 'vines') btn('翻面（換擋住的那邊）', () => { o.splice(0, 4, o[2], o[3], o[0], o[1]); });
    if (sel.kind === 'enemies' && (o[2] || {}).type === 'shaman') btn(`每 ${o[2].heal || 2} 回合救人（換）`, () => { o[2].heal = (o[2].heal || 2) >= 4 ? 1 : (o[2].heal || 2) + 1; });
    if (sel.kind === 'rocks') { btn('變大', () => { o[2] = Math.min(70, (o[2] || 34) + 6); }); btn('變小', () => { o[2] = Math.max(18, (o[2] || 34) - 6); }); }
    if (sel.kind === 'spinners') { btn('起始 ↺ 45°', () => { o.a = (o.a + 45) % 360; }); btn(`每回合轉 ${o.step}°（換）`, () => { o.step = { 45: 90, 90: -45, '-45': -90, '-90': 45 }[o.step] || 45; }); }
    if (sel.kind === 'mirrors') btn('轉 45°', () => { const cx = (o[0] + o[2]) / 2, cy = (o[1] + o[3]) / 2, a = Math.atan2(o[3] - o[1], o[2] - o[0]) + Math.PI / 4, L = Math.hypot(o[2] - o[0], o[3] - o[1]) / 2; o.splice(0, 4, ...[cx - Math.cos(a) * L, cy - Math.sin(a) * L, cx + Math.cos(a) * L, cy + Math.sin(a) * L].map(Math.round)); });
    if (sel.kind === 'movers' || sel.kind === 'gates') btn('轉直／轉橫', () => { const b = o.box, cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2; o.box = [snap(cx - b[3] / 2), snap(cy - b[2] / 2), b[3], b[2]]; });
    if (sel.kind === 'vents') {
      const PAT = [[0, 1], [0, 0, 1], [1, 0], [0, 0, 0, 1], [1], [1, 0, 0]];
      const k = PAT.findIndex(p => p.join() === o.erupt.join());
      btn('噴發：' + o.erupt.map((v, n) => `第${n + 1}回合${v ? '噴' : '休息'}`).join('→') + '（換）', () => { o.erupt = PAT[(k + 1) % PAT.length].slice(); });
      const tip = document.createElement('small'); tip.textContent = '火山口邊緣會把子彈彈開；噴發時燙到範圍內的敵人、主角和小雪兔，也會引爆炸藥桶、打碎玻璃。'; box.appendChild(tip);
    }
    if (sel.kind === 'walls' || sel.kind === 'soft' || sel.kind === 'glass' || sel.kind === 'lava') btn('轉直／轉橫', () => { const cx = o[0] + o[2] / 2, cy = o[1] + o[3] / 2; o.splice(0, 4, snap(cx - o[3] / 2), snap(cy - o[2] / 2), o[3], o[2]); });
    if (sel.kind !== 'player') { const b = document.createElement('button'); b.textContent = '🗑 刪除'; b.onclick = removeSel; box.appendChild(b); }
  }

  // ── 滑鼠／觸控 ──
  let drag = null;   // { mode: 'move'|'draw', start, last }
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId);
    const p = toWorld(e), sp = { x: snap(p.x), y: snap(p.y) };
    if (stepMode && sel && sel.kind === 'enemies') {
      snapshot(); def.enemies[sel.i][2].path.push([clampX(sp.x), clampY(sp.y)]); changed(); renderSel(); return;
    }
    if (tool === 'select' || tool === 'erase') {
      sel = hitTest(p);
      if (tool === 'erase') { if (sel) removeSel(); return; }
      renderSel();
      if (sel) { snapshot(); drag = { mode: 'move', last: sp, moved: false }; }
      return;
    }
    if (['wall', 'soft', 'glass', 'mirror', 'portal', 'mover', 'gate', 'vine', 'lava'].includes(tool)) { drag = { mode: 'draw', start: sp, last: sp }; return; }
    place(tool, sp);
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    const p = toWorld(e), sp = { x: snap(p.x), y: snap(p.y) };
    if (drag.mode === 'move') { const dx = sp.x - drag.last.x, dy = sp.y - drag.last.y; if (dx || dy) { moveSel(dx, dy); drag.last = sp; drag.moved = true; dirty = true; } }
    else { drag.last = sp; dirty = true; }
  });
  cv.addEventListener('pointerup', () => {
    if (!drag) return;
    if (drag.mode === 'move') { if (drag.moved) changed(); else history.pop(); }
    else finishDraw(drag.start, drag.last);
    drag = null; dirty = true;
  });
  function arr(k) { if (!def[k]) def[k] = []; return def[k]; }
  function place(t, p) {
    snapshot();
    const x = clampX(p.x), y = clampY(p.y);
    if (t === 'player') def.player = [x, y];
    else if (t === 'grunt') def.enemies.push([x, y]);
    else if (t === 'gunner') def.enemies.push([x, y, { type: 'gunner', every: 2 }]);
    else if (t === 'sniper') def.enemies.push([x, y, { type: 'sniper', every: 2 }]);
    else if (t === 'boss') def.enemies.push([x, y, { type: 'boss', hp: 3, every: 2 }]);
    else if (t === 'shield') { const face = Math.round(Math.atan2(-(def.player[1] - y), def.player[0] - x) * 180 / Math.PI / 45) * 45; def.enemies.push([x, y, { type: 'shield', face: (face + 360) % 360 }]); }
    else if (t === 'hostage') arr('hostages').push([x, y]);
    else if (t === 'barrel') arr('barrels').push([x, y]);
    else if (t === 'rock') arr('rocks').push([x, y, 34]);
    else if (t === 'crab') def.enemies.push([x, y, { type: 'crab', hide: [0, 1] }]);
    else if (t === 'bubble') arr('bubbles').push({ c: [x, y], a: 0, step: 0 });
    else if (t === 'shaman') def.enemies.push([x, y, { type: 'shaman', heal: 2 }]);
    else if (t === 'walker') def.enemies.push([x, y, { type: 'walker', path: [[clampX(x + 150), y]] }]);
    else if (t === 'spinner') arr('spinners').push({ c: [x, y], len: 110, a: 45, step: 45 });
    else if (t === 'vent') { if ((def.vents || []).length >= 6) { history.pop(); status('火山口最多 6 個。', 'bad'); return; } arr('vents').push({ c: [x, y], erupt: [0, 1] }); }
    if (def.enemies.length > 8) def.enemies.length = 8;
    changed();
  }
  function finishDraw(a, b) {
    snapshot();
    const small = Math.hypot(b.x - a.x, b.y - a.y) < 15;
    if (tool === 'vine') { if (small) arr('vines').push([a.x, a.y - 100, a.x, a.y + 100]); else arr('vines').push([a.x, a.y, b.x, b.y]); }
    else if (tool === 'mirror') { if (small) arr('mirrors').push([a.x - 40, a.y + 40, a.x + 40, a.y - 40]); else arr('mirrors').push([a.x, a.y, b.x, b.y]); }
    else if (tool === 'portal') { if (small) arr('portals').push([a.x, a.y, clampX(a.x + 200), a.y]); else arr('portals').push([a.x, a.y, b.x, b.y]); }
    else {
      let x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
      if (small) { if (tool === 'lava') { w = 120; h = 80; x -= 60; y -= 40; } else { w = 30; h = 120; x -= 15; y -= 60; } }
      w = Math.max(20, w); h = Math.max(20, h);
      if (tool === 'mover') arr('movers').push({ box: [x, y, w, h], path: [[0, 0], w >= h ? [0, -120] : [120, 0]] });
      else if (tool === 'gate') arr('gates').push({ box: [x, y, w, h], on: [1, 0] });
      else arr(tool === 'wall' ? 'walls' : tool).push([x, y, w, h]);
    }
    changed();
  }
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); removeSel(); }
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
  });
  function undo() { if (!history.length) return; def = JSON.parse(history.pop()); sel = null; changed(); renderSel(); }

  // ── 設定表單 ──
  const fTheme = $('fTheme');
  for (const k in Art.THEMES) { const o = document.createElement('option'); o.value = k; o.textContent = Art.THEMES[k].name; fTheme.appendChild(o); }
  function syncForm() { $('fName').value = def.name || ''; fTheme.value = def.theme || 'camp'; $('fShots').value = def.shots; $('fHp').value = def.hp || 3; }
  $('fName').oninput = () => { def.name = $('fName').value || '我的關卡'; };
  fTheme.onchange = () => { snapshot(); def.theme = fTheme.value; changed(); };
  $('fShots').onchange = () => { def.shots = Math.max(1, Math.min(8, +$('fShots').value || 3)); changed(); };
  $('fHp').onchange = () => { def.hp = Math.max(1, Math.min(5, +$('fHp').value || 3)); changed(); };

  // ── 檢查（解題器在 Worker 裡算）──
  function status(t, cls) { const el = $('status'); el.innerHTML = t; el.className = cls || ''; }
  function problems() {
    const w = Core.build(def), out = [];
    if (Core.insideSolid(w, def.player[0], def.player[1])) out.push('主角在牆裡');
    def.enemies.forEach((e, i) => { if (Core.insideSolid(w, e[0], e[1])) out.push(`第 ${i + 1} 個敵人在牆裡`); });
    (def.barrels || []).forEach(b => { if (Core.insideSolid(w, b[0], b[1])) out.push('有炸藥桶在牆裡'); });
    (def.hostages || []).forEach(b => { if (Core.insideSolid(w, b[0], b[1])) out.push('有小雪兔在牆裡'); });
    def.enemies.forEach((e, i) => { const o = e[2] || {}; (o.path || []).forEach((q, k) => { if (Core.insideSolid(w, q[0], q[1])) out.push(`第 ${i + 1} 個敵人的第 ${k + 1} 步在牆裡`); }); });
    if (!def.enemies.length) out.push('至少要有一個敵人');
    return out;
  }
  let worker = null, wid = 0;
  function check(then) {
    const pr = problems();
    if (pr.length) { status('⚠️ ' + pr.join('、'), 'bad'); return; }
    status('🔍 電腦正在試每一個角度…', '');
    const id = ++wid, snap0 = JSON.stringify(def);
    const done = r => {
      if (id !== wid) return;
      if (r.min === Infinity || r.min == null) { checked = { ok: false }; status(r.capped ? '😵 太複雜了，電腦算不完。試著減少敵人或機關。' : `❌ 用 ${def.shots} 發子彈打不完。加子彈，或改一下擺法。`, 'bad'); return; }
      def.par = r.min; checked = { ok: true, snap: snap0 };
      status(`✅ 打得完！最少 ${r.min} 發，三星標準設成 ${r.min} 發。<br><small>電腦的打法：${r.plan.map(p => p.at.toFixed(1) + '°').join('、')}</small>`, 'ok');
      if (then) then();
    };
    try {
      if (!worker) { worker = new Worker('hint-worker.js'); worker.onmessage = e => cb[e.data.id] && cb[e.data.id](e.data); }
      cb[id] = m => { delete cb[id]; done(m); };
      worker.postMessage({ type: 'solve', id, def, shots: def.shots });
    } catch (e) { setTimeout(() => { const w = Core.build(def); const r = Core.solve(w, Core.newState(w), def.shots, { step: 0.2, minWin: 0.6, maxStates: 400 }); done(r); }, 30); }
  }
  const cb = {};
  const playUrl = () => new URL('index.html?custom=' + enc(def), location.href).href;
  $('bCheck').onclick = () => check();
  $('bPlay').onclick = () => { const go = () => { location.hash = enc(def); location.href = playUrl(); }; if (checked && checked.ok && checked.snap === JSON.stringify(def)) go(); else check(go); };
  $('bShare').onclick = () => {
    const go = async () => {
      const url = playUrl();
      try { await navigator.clipboard.writeText(url); status('🔗 試玩連結已經複製！貼給朋友就能玩。<br><small>' + url.slice(0, 80) + '…</small>', 'ok'); }
      catch (e) { status('🔗 複製這個連結分享：<br><small style="word-break:break-all">' + url + '</small>', 'ok'); }
    };
    if (checked && checked.ok) go(); else check(go);
  };
  // ── 上傳到玩家關卡（/api/ricochet/levels）──
  let pid = '';
  try {
    pid = localStorage.getItem('ricochet:pid') || '';
    if (!/^[a-z0-9-]{8,40}$/.test(pid)) { pid = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)).toLowerCase(); localStorage.setItem('ricochet:pid', pid); }
    $('fAuthor').value = localStorage.getItem('ricochet:nick') || '';
  } catch (e) {}
  $('fAuthor').onchange = () => { try { localStorage.setItem('ricochet:nick', $('fAuthor').value.trim().slice(0, 10)); } catch (e) {} };
  $('bUpload').onclick = () => {
    const author = $('fAuthor').value.trim();
    if (!author) { status('先寫一個作者暱稱（不要寫真名）。', 'bad'); $('fAuthor').focus(); return; }
    const go = async () => {
      status('🌍 上傳中…', '');
      try {
        const r = await fetch('/api/ricochet/levels', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ def, author, pid }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || '上傳失敗');
        const url = new URL('index.html?level=' + j.id, location.href).href;
        try { await navigator.clipboard.writeText(url); } catch (e) {}
        status(`🎉 上傳好了！關卡代碼 <b>${j.id}</b>，大家在「🌍 玩家關卡」就看得到。<br><small>分享連結（已複製）：${url}</small>`, 'ok');
      } catch (e) { status('上傳不了：' + (e.message === 'Failed to fetch' ? '需要網路' : e.message), 'bad'); }
    };
    if (checked && checked.ok && checked.snap === JSON.stringify(def)) go(); else check(go);
  };
  $('bUndo').onclick = undo;
  $('bClear').onclick = () => { snapshot(); def = Object.assign(blank(), { theme: def.theme }); sel = null; changed(); renderSel(); };

  // ── 我的關卡：ricochet:mylevels = [{ name, code, at }] ──
  const loadMine = () => { try { return JSON.parse(localStorage.getItem('ricochet:mylevels')) || []; } catch (e) { return []; } };
  function renderMine() {
    const list = loadMine(), box = $('mine'); box.innerHTML = list.length ? '' : '<small>還沒有存過關卡。</small>';
    list.forEach((m, i) => {
      const b = document.createElement('button'); b.textContent = `📄 ${m.name}`;
      b.onclick = () => { snapshot(); def = Object.assign(blank(), dec(m.code)); sel = null; changed(); renderSel(); };
      const x = document.createElement('button'); x.textContent = '✕'; x.style.cssText = 'display:inline-block;width:auto;margin-left:4px';
      x.onclick = ev => { ev.stopPropagation(); const l = loadMine(); l.splice(i, 1); localStorage.setItem('ricochet:mylevels', JSON.stringify(l)); renderMine(); };
      const row = document.createElement('div'); row.style.display = 'flex'; b.style.flex = '1'; row.append(b, x); box.appendChild(row);
    });
  }
  $('bSave').onclick = () => {
    const list = loadMine().filter(m => m.name !== def.name);
    list.unshift({ name: def.name || '我的關卡', code: enc(def), at: Date.now() });
    try { localStorage.setItem('ricochet:mylevels', JSON.stringify(list.slice(0, 30))); status('💾 存好了！', 'ok'); } catch (e) { status('存不進去（瀏覽器空間滿了？）', 'bad'); }
    renderMine();
  };

  // ── 繪圖 ──
  let sceneCv = null, sceneKey = '', time = 0;
  const looks = i => Art.enemyLook(i, 99, (def.enemies[i][2] || {}).type || 'grunt', def.theme);
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#efe6d2'; ctx.fillRect(0, 0, cv.width, cv.height);
    let w;
    try { w = Core.build(def); } catch (e) { return; }
    const key = JSON.stringify([def.walls, def.soft, def.lava, def.mirrors, def.vines, def.softBorder, def.theme, s]);   // 會動的東西每格另外畫
    if (key !== sceneKey) { sceneKey = key; sceneCv = Art.scene(def, w, def.theme || 'camp', Math.min(2, Math.max(1, s * dpr * 1.5)), 5); }
    ctx.setTransform(s * dpr, 0, 0, s * dpr, ox * dpr, oy * dpr);
    Art.use(ctx, false);
    ctx.drawImage(sceneCv, -MG, -MG, C.W + MG * 2, C.H + MG * 2);
    // 格線
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1;
    for (let x = 50; x < C.W; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, C.H); ctx.stroke(); }
    for (let y = 50; y < C.H; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(C.W, y); ctx.stroke(); }
    (def.portals || []).forEach((p, k) => { Art.portal(p[0], p[1], ['#ff8a3d', '#7b6bff', '#2fc6a0'][k % 3], time, 0); Art.portal(p[2], p[3], ['#ff8a3d', '#7b6bff', '#2fc6a0'][k % 3], time, 1); });
    w.polys.forEach((p, k) => { if (p.lava) Art.lava(polyBox(p.pts), time, k); });
    w.rocks.forEach(r => Art.rock(r.x, r.y, r.r, r.i));
    w.vents.forEach(v => Art.vent(v.x, v.y, Core.turnsUntilErupt(w, Core.newState(w), v.i), time + v.i, C.ERUPT_R));
    w.spinners.forEach(m => { Art.spinnerGhost(Core.spinnerSeg(m, 1)); Art.spinner(Core.spinnerSeg(m, 0), m.c, m.step, time); });
    w.bubbles.forEach(m => Art.bubble(m.c[0], m.c[1], m.a, m.step ? m.a + m.step : null, time));
    w.gates.forEach(g => Art.gate(g.box, Core.gateOn(g, 0), Core.gateOn(g, 1), time + g.i));
    w.movers.forEach(m => { Art.moverGhost(Core.moverBox(m, 1)); Art.mover(Core.moverBox(m, 0), def.theme || 'camp', m.kind, m.path.some(q => Math.abs(q[0]) > Math.abs(q[1]))); });
    w.glass.forEach(g => Art.glass(g.box, time));
    // 走路怪的路線
    w.enemies.forEach(e => {
      if (!e.path) return;
      ctx.save(); ctx.setLineDash([5, 6]); ctx.strokeStyle = 'rgba(155,107,255,.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); e.path.forEach((q, k) => k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
      e.path.forEach((q, k) => { if (!k) return; ctx.fillStyle = 'rgba(155,107,255,.9)'; ctx.beginPath(); ctx.arc(q[0], q[1], 11, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '900 12px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(k, q[0], q[1] + 0.5); });
      ctx.restore();
    });
    w.barrels.forEach(b => Art.barrel(b.x, b.y, time));
    w.hostages.forEach(h => Art.hostage(h.x, h.y, { t: time + h.i, hurt: -1 }));
    w.enemies.forEach(e => {
      const L = Math.hypot(def.player[0] - e.x, def.player[1] - e.y) || 1;
      Art.enemy(e.x, e.y, looks(e.i), { t: time, dead: -1, lookX: (def.player[0] - e.x) / L, lookY: (def.player[1] - e.y) / L, type: e.type, shield: e.face != null ? Core.shieldPts(w, e, 0) : null, hp: e.hp, maxHp: e.hp, cd: e.every || 0, heal: e.heal || 0, hidden: Core.crabHidden(e, 0) });
    });
    Art.hero(def.player[0], def.player[1], 0, { t: time, recoil: 0, mood: 'idle', blink: (time % 4.2) < 0.13 });
    // 正在畫的形狀
    if (drag && drag.mode === 'draw') {
      const a = drag.start, b = drag.last;
      ctx.save(); ctx.setLineDash([6, 5]); ctx.lineWidth = 3; ctx.strokeStyle = '#ef4b3f';
      if (tool === 'mirror' || tool === 'portal') { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      else ctx.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      ctx.restore();
    }
    // 選取框
    if (sel) {
      ctx.save(); ctx.setLineDash([5, 4]); ctx.lineWidth = 3; ctx.strokeStyle = '#ffc23d';
      const o = sel.kind === 'player' ? def.player : def[sel.kind][sel.i];
      if (['walls', 'soft', 'glass', 'lava'].includes(sel.kind)) ctx.strokeRect(o[0] - 4, o[1] - 4, o[2] + 8, o[3] + 8);
      else if (sel.kind === 'movers' || sel.kind === 'gates') ctx.strokeRect(o.box[0] - 4, o.box[1] - 4, o.box[2] + 8, o.box[3] + 8);
      else if (sel.kind === 'mirrors' || sel.kind === 'vines') { ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(o[2], o[3]); ctx.lineWidth = 18; ctx.globalAlpha = 0.4; ctx.stroke(); }
      else { const [x, y] = sel.kind === 'spinners' || sel.kind === 'bubbles' || sel.kind === 'vents' ? o.c : sel.kind === 'portals' && sel.end ? [o[2], o[3]] : o; ctx.beginPath(); ctx.arc(x, y, sel.kind === 'rocks' ? (o[2] || 34) + 6 : 32, 0, 7); ctx.stroke(); }
      ctx.restore();
    }
  }
  let last = performance.now();
  function frame(now) { time += Math.min(0.05, (now - last) / 1000); last = now; draw(); requestAnimationFrame(frame); }

  addEventListener('resize', layout);
  layout(); renderTools(); renderSel(); syncForm(); renderMine();
  requestAnimationFrame(frame);
  window.__editor = { get def() { return def; }, set def(d) { def = d; changed(); }, check, enc, dec, place: (t, x, y) => place(t, { x, y }), select: (kind, i) => { sel = { kind, i }; renderSel(); }, setTool: t => { tool = t; renderTools(); } };
})();
