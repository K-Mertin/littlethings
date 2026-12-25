// 彈彈球大冒險 · 無頭求解器（真實物理的 best-first 搜尋）
//
// 用法（repo 根目錄）：
//   node bounce/tools/solve.mjs                 解全部關卡（圈圈全拿＋走到門）
//   node bounce/tools/solve.mjs 13 14 15        只解指定關卡（關卡 id）
//   node bounce/tools/solve.mjs 13 --stars      連 3 顆星星一起拿
//   node bounce/tools/solve.mjs 13 --without belt    把輸送帶換成普通地面，看還解不解得開
//                                     （belt｜magnet｜timer｜lightning｜grow｜jelly｜bubble；解不開＝這個機關是必經的）
//   --from 52,11      從某一格開始（把球放在那裡；拿掉機關的測試用來單獨測一段）
//   --route '[{"at":[34,11]}]'   自訂路線（JSON）
//   --budget 40000    每一段最多展開幾個節點（預設 60000）
//   --game 檔案 --levels 檔案    用別的 game.js／levels.js（回歸比對用）
//   --save 資料夾     把找到的按鍵序列存成 JSON（之後可以重播）
//
// 做法：每個動作 0.125 秒（← / 不動 / → × 不跳 / 按住跳 / 點一下跳），另外加一個「等 0.5 秒」。
// 關卡分成好幾段目標（依序拿圈圈、星星、經過路標、最後進門），每段從上一段的終點往下搜，
// 用地圖上的 BFS 距離當啟發值。找到之後「從頭重播一次」整串按鍵，重播成功才算數。
import fs from 'node:fs';
import path from 'node:path';
import { loadGame } from './harness.mjs';

const T = 40;
const ACT_STEPS = 15;   // 0.125 秒（物理步長 1/120）
const TIME_W = +(process.env.TIME_W || 0.25);   // 每 0.125 秒加多少成本（越大越像 A*，越小越貪心）

// 每關的路線提示（只用來排順序和當啟發值，物理是遊戲本身的）。
// 每一項：{ ring: [c, r] } 拿某個圈圈、{ star: [c, r] } 拿某顆星星、{ at: [c, r], rad } 經過某格、
//          { open: 'A', box: [c, r], to: [c, r] } 箱子推到某格而且藍色柵欄打開（to 是啟發值用的目標格）、
//          { timer: true, to: [c, r] } 計時開關倒數中、{ win: true } 進門
const ROUTES = {
  13: [{ ring: [13, 10] }, { ring: [28, 10], land: true }, { ring: [44, 11] }, { at: [53, 11] }, { open: 'A', box: [68, 13], to: [56, 11] }, { ring: [64, 8] }, { ring: [85, 9] }, { win: true }],
  14: [{ ring: [11, 7] }, { ring: [23, 7] }, { ring: [40, 9] }, { at: [53, 11], size: 'b' }, { open: 'A', box: [66, 12], to: [64, 11] }, { ring: [62, 11] }, { at: [74, 11], size: 'n' }, { ring: [86, 5] }, { ring: [104, 9] }, { win: true }],
  '14*': [{ ring: [11, 7] }, { ring: [23, 7] }, { ring: [40, 9] }, { star: [44, 9] }, { at: [53, 11], size: 'b' }, { open: 'A', box: [66, 12], to: [64, 11] }, { ring: [62, 11] }, { at: [74, 11], size: 'n' }, { star: [64, 8] }, { at: [74, 11] }, { ring: [86, 5] }, { star: [87, 7] }, { ring: [104, 9] }, { win: true }],
  15: [{ ring: [11, 10] }, { ring: [28, 10] }, { ring: [41, 9] }, { at: [49, 11] }, { timer: true, to: [51, 11] }, { at: [69, 11], w: 0.6 }, { ring: [59, 11] }, { ring: [84, 5] }, { at: [94, 11] }, { timer: true, to: [96, 11] }, { ring: [105, 10] }, { win: true }],
  '15*': [{ ring: [11, 10] }, { star: [26, 8] }, { ring: [28, 10] }, { ring: [41, 9] }, { star: [45, 8] }, { at: [49, 11] }, { timer: true, to: [51, 11] }, { at: [69, 11], w: 0.6 }, { ring: [59, 11] }, { ring: [84, 5] }, { at: [94, 11] }, { timer: true, to: [96, 11] }, { ring: [105, 10] }, { star: [108, 8] }, { win: true }],
  '13*': [{ star: [11, 8] }, { ring: [13, 10] }, { star: [30, 8], land: true, also: [[28, 10]] }, { ring: [44, 11] }, { at: [53, 11] }, { open: 'A', box: [68, 13], to: [56, 11] }, { ring: [64, 8] }, { star: [69, 12] }, { ring: [85, 9] }, { win: true }],
};

// ───────── 小工具 ─────────
class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(n) { const a = this.a; a.push(n); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p].f <= a[i].f) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l].f < a[m].f) m = l; if (r < a.length && a[r].f < a[m].f) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } }
    return top;
  }
}

const ACTIONS = [];
for (const dir of [1, 0, -1]) for (const jm of [0, 1, 2]) ACTIONS.push({ dir, jm, n: ACT_STEPS });
ACTIONS.push({ dir: 0, jm: 0, n: 60 });   // 等 0.5 秒

// 執行一個動作；held = 上一個動作結束時跳鍵是不是按著
function runAction(api, act, held, onStep) {
  const k = api.keys;
  k.left = act.dir < 0; k.right = act.dir > 0;
  let i = 0;
  if (act.jm === 1) {
    if (!held) { k.jump = true; api.jump(); }
    else k.jump = true;
  } else if (act.jm === 2) {
    if (held) { k.jump = false; api.step(1); onStep && onStep(); i = 1; }
    k.jump = true; api.jump();
  } else k.jump = false;
  for (; i < act.n; i++) {
    if (act.jm === 2 && i === 4) k.jump = false;
    api.step(1);
    if (onStep) onStep();
  }
  return act.jm === 1;
}

// 地圖上的 BFS 距離（格），實心格不能走；柵欄、計時橋、會掉的磚當作能走
function distField(L, tc, tr) {
  const w = L.w, h = L.h, d = new Float32Array(w * h).fill(1e9);
  const solid = (c, r) => { const ch = L.grid[r][c]; return '#BIRQ<>MJ'.includes(ch) && ch !== '.'; };
  const q = [[tc, tr]]; if (tc < 0 || tc >= w || tr < 0 || tr >= h) return d;
  d[tr * w + tc] = 0;
  for (let qi = 0; qi < q.length; qi++) {
    const [c, r] = q[qi];
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c2 = c + dc, r2 = r + dr;
      if (c2 < 0 || c2 >= w || r2 < 0 || r2 >= h || solid(c2, r2)) continue;
      if (d[r2 * w + c2] <= d[r * w + c] + 1) continue;
      d[r2 * w + c2] = d[r * w + c] + 1; q.push([c2, r2]);
    }
  }
  return d;
}

function keyOf(api, held) {
  const L = api.L, B = api.B;
  const parts = [Math.round(B.x / 6), Math.round(B.y / 6), Math.round(B.vx / 50), Math.round(B.vy / 80), B.size, held ? 1 : 0,
    B.clung ? 1 : 0, Math.round((B.bv || 0) / 40),
    L.rings.map(r => r.got ? 1 : 0).join(''), L.stars.map(s => s.got ? 1 : 0).join(''),
    Object.values(L.switchOn).map(v => v ? 1 : 0).join(''), Object.values(L.gateSolid).map(v => v ? 1 : 0).join(''),
    L.timer ? Math.ceil(L.timer * 4) : 0,
    B.bub, L.bubs.map(b => b.state).join(''),
    L.boxes.map(b => `${Math.round(b.x / 8)},${Math.round(b.y / 8)}`).join(';'),
    L.plats.map(p => `${Math.round(p.x / 16)},${Math.round(p.y / 16)}`).join(';'),
    L.enemies.map(e => e.alive ? Math.round(e.x / 24) : 'x').join(','),
    L.bars.map(b => Math.round(((b.ang % 6.2832) + 6.2832) % 6.2832 / 0.6)).join(','),
    L.bolts && L.bolts.length ? Math.floor((L.t % 1e4) * 4) % Math.round((L.boltPeriod || 4) * 4) : 0,
    [...L.crumbles.values()].map(s => s.state).join(''),
  ];
  return parts.join('|');
}

function targetOf(L, g) {
  const p = g.ring || g.star || g.at || g.to;
  if (p) return [p[0], p[1]];
  if (g.win) return [Math.floor(L.door.x / T), Math.floor(L.door.y / T) + 1];
  return null;
}
function done(L, B, g) {
  // land：拿到之後還要安全落地（空中拿到但注定掉坑的狀態不算）
  // also：同一段裡順路要拿到的圈圈（例如一跳同時拿圈圈和星星）
  const landed = (!g.land || (B.grounded && !B.dead)) && (!g.also || g.also.every(([c, r]) => L.rings.some(o => o.got && Math.floor(o.x / T) === c && Math.floor(o.y / T) === r)));
  if (g.ring) return landed && L.rings.some(r => r.got && Math.floor(r.x / T) === g.ring[0] && Math.floor(r.y / T) === g.ring[1]);
  if (g.star) return landed && L.stars.some(s => s.got && Math.floor(s.x / T) === g.star[0] && Math.floor(s.y / T) === g.star[1]);
  if (g.at) { const rad = (g.rad || 0.8) * T; return !B.dead && Math.abs(B.x - (g.at[0] + 0.5) * T) < rad && Math.abs(B.y - (g.at[1] + 0.5) * T) < rad && (!g.size || B.size === g.size) && (!g.grounded || B.grounded); }
  if (g.win) return L.won;
  if (g.open) return L.gateSolid[g.open] === false && (!g.box || L.boxes.some(b => Math.abs(b.x - g.box[0] * T) < 20 && Math.abs(b.y - g.box[1] * T) < 20));
  if (g.timer) return L.timer > 0;
  return false;
}

export function* searchSegment(api, startSnap, startHeld, goal, budget, stat) {
  const L = api.L;
  const tw = goal.w ?? TIME_W;   // 計時賽段落用較大的時間權重，免得搜尋把倒數耗光
  const tgt = targetOf(L, goal);
  const df = distField(L, tgt[0], tgt[1]);
  const hOf = () => {
    const B = api.B;
    const c = Math.floor(B.x / T), r = Math.floor(B.y / T);
    let d = (c >= 0 && c < L.w && r >= 0 && r < L.h) ? df[r * L.w + c] : 1e9;
    if (d >= 1e9) d = Math.hypot(B.x / T - tgt[0], B.y / T - tgt[1]) + 30;
    // 格子內的細部距離
    d += Math.hypot(B.x - (tgt[0] + 0.5) * T, B.y - (tgt[1] + 0.5) * T) / T * 0.3;
    // 推箱子的目標：箱子離目標格越近越好
    if (goal.box) d += 2 * Math.min(...L.boxes.map(b => Math.hypot(b.x / T - goal.box[0], b.y / T - goal.box[1])));
    return d;
  };
  api.restore(startSnap);
  const heap = new Heap(), seen = new Set();
  const root = { snap: startSnap, held: startHeld, parent: null, act: -1, depth: 0, cost: 0, f: 0 };
  if (done(api.L, api.B, goal)) { yield root; return; }
  heap.push(root); seen.add(keyOf(api, startHeld));
  let expanded = 0, best = 1e9;
  stat.expanded = 0; stat.best = 1e9; stat.exhausted = false;
  while (heap.size && expanded < budget) {
    const nd = heap.pop(); expanded++; stat.expanded = expanded;
    for (let ai = 0; ai < ACTIONS.length; ai++) {
      api.restore(nd.snap);
      const deaths = api.L.deaths;
      const held = runAction(api, ACTIONS[ai], nd.held);
      if (api.B.dead || api.L.deaths !== deaths) continue;
      const child = { snap: null, held, parent: nd, act: ai, depth: nd.depth + 1, cost: nd.cost + ACTIONS[ai].n / ACT_STEPS, f: 0 };
      const k = keyOf(api, held);
      if (seen.has(k)) continue;
      seen.add(k);
      if (done(api.L, api.B, goal)) { child.snap = api.snapshot(); const keep = api.snapshot(); yield child; api.restore(keep); continue; }
      const h = hOf();
      if (h < best) { best = h; stat.best = h; }
      child.snap = api.snapshot();
      child.f = h + child.cost * tw;   // 時間也算成本：「等 0.5 秒」是 4 倍
      heap.push(child);
    }
  }
  stat.exhausted = heap.size === 0;
}

function pathOf(node) { const out = []; for (let n = node; n && n.act >= 0; n = n.parent) out.push(n.act); return out.reverse(); }

// 從頭重播一串動作，回傳結果和機關使用統計
export function replay(g, idx, acts) {
  const api = g.api;
  api.start(idx);
  const L0 = api.L;
  const st = { beltSteps: 0, clungSteps: 0, magnetSteps: 0, timerSteps: 0, onBridgeSteps: 0, inTimedGateSteps: 0, boltNear: 0, maxBv: 0, deaths: 0, boxBeltSteps: 0 };
  const onStep = () => {
    const B = api.B, L = api.L;
    if (B.grounded && (B.groundCh === '<' || B.groundCh === '>')) st.beltSteps++;
    if (B.clung) st.clungSteps++;
    if (B.inMag) st.magnetSteps++;
    if (L.timer > 0) st.timerSteps++;
    if (B.grounded && B.groundCh === '{') st.onBridgeSteps++;
    if (L.timer > 0) { const c = Math.floor(B.x / T), r = Math.floor(B.y / T); if (L.grid[r] && L.grid[r][c] === '}') st.inTimedGateSteps++; }
    st.maxBv = Math.max(st.maxBv, Math.abs(B.bv || 0));
    if (L.boxes.some(b => b.onBelt)) st.boxBeltSteps++;
  };
  let held = false;
  for (const a of acts) held = runAction(api, ACTIONS[a], held, onStep);
  const L = api.L;
  st.deaths = L.deaths;
  return { won: L.won, rings: L.rings.filter(r => r.got).length, ringsTotal: L.rings.length, stars: L.stars.filter(s => s.got).length, starsTotal: L.stars.length, time: L.time, stats: st, L: L0 };
}

export function placeBall(api, [c, r]) {
  const B = api.B;
  B.x = (c + 0.5) * T; B.y = (r + 1) * T - B.h; B.vx = B.vy = 0;
  api.L.respawn = { x: B.x, bottom: (r + 1) * T, size: B.size };
}

function defaultRoute(def, L, withStars) {
  const items = L.rings.map(r => ({ ring: [Math.floor(r.x / T), Math.floor(r.y / T)] }));
  if (withStars) items.push(...L.stars.map(s => ({ star: [Math.floor(s.x / T), Math.floor(s.y / T)] })));
  items.sort((a, b) => (a.ring || a.star)[0] - (b.ring || b.star)[0]);
  items.push({ win: true });
  return items;
}

const WITHOUT = {
  belt: m => m.map(r => r.replace(/[<>]/g, '#')),
  magnet: m => m.map(r => r.replace(/M/g, 'B')),
  timer: m => m.map(r => r.replace(/T/g, '.')),
  lightning: m => m.map(r => r.replace(/z/g, '.')),
  grow: m => m.map(r => r.replace(/\+/g, '.')),   // 拿掉變大道具：只能用普通大小的球
  jelly: m => m.map(r => r.replace(/J/g, '#')),
  bubble: m => m.map(r => r.replace(/@/g, '.')),
};

export function solveLevel(g, idx, { stars = false, budget = 60000, route = null, tries = 4, from = null, log = () => {} } = {}) {
  const api = g.api;
  const def = g.levels[idx];
  api.start(idx);
  if (from) placeBall(api, from);
  const rt = (route || (stars ? (ROUTES[def.id + '*'] || ROUTES[def.id]) : ROUTES[def.id]) || defaultRoute(def, api.L, stars)).filter(gl => stars || !gl.star);
  let total = 0, deepest = 0, failInfo = null, giveUp = false, searches = 0;
  // 一段一段往下搜；後面的段卡住就回頭換前一段的另一個解（每段最多試 tries 個）
  const rec = (si, snap, held) => {
    if (si === rt.length) return [];
    if (++searches > 80) { giveUp = true; return null; }   // 回頭太多次就放棄
    const goal = rt[si], stat = {};
    const t0 = Date.now();
    let n = 0;
    for (const node of searchSegment(api, snap, held, goal, budget, stat)) {
      const p = pathOf(node);
      log(`  ${'  '.repeat(Math.min(si, 6))}✓ ${JSON.stringify(goal)}：${p.length} 個動作，展開 ${stat.expanded || 0}，${((Date.now() - t0) / 1000).toFixed(1)} 秒`);
      const keep = api.snapshot();
      const rest = rec(si + 1, node.snap, node.held);
      if (rest) return p.concat(rest);
      api.restore(keep);
      if (++n >= tries || giveUp) break;   // 後面是「搜太久」而不是「死路」時，換前一段的解也沒用
    }
    total += stat.expanded || 0;
    if (si >= deepest) { deepest = si; failInfo = { goal, exhausted: stat.exhausted, expanded: stat.expanded, best: stat.best }; }
    if (!n && !stat.exhausted) giveUp = true;
    if (!n) log(`  ${'  '.repeat(Math.min(si, 6))}✗ ${JSON.stringify(goal)}：${stat.exhausted ? '搜完了，找不到' : '超過展開上限'}（展開 ${stat.expanded}，最近距離 ${stat.best >= 1e9 ? '—' : stat.best.toFixed(1)} 格）`);
    return null;
  };
  const acts = rec(0, api.snapshot(), false);
  if (!acts) return { ok: false, failedAt: failInfo && failInfo.goal, exhausted: failInfo && failInfo.exhausted, expanded: total };
  return { ok: true, acts, expanded: total };
}

// ───────── 命令列 ─────────
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const opt = { stars: false, budget: 60000, game: undefined, levels: undefined, without: null, save: null, from: null, route: null };
  const ids = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--stars') opt.stars = true;
    else if (a === '--budget') opt.budget = +args[++i];
    else if (a === '--game') opt.game = args[++i];
    else if (a === '--levels') opt.levels = args[++i];
    else if (a === '--without') opt.without = args[++i];
    else if (a === '--save') opt.save = args[++i];
    else if (a === '--from') opt.from = args[++i].split(',').map(Number);
    else if (a === '--route') opt.route = JSON.parse(args[++i]);
    else ids.push(+a);
  }
  const g = loadGame({ game: opt.game, levels: opt.levels });
  const list = ids.length ? ids : g.levels.map(l => l.id);
  let allOk = true;
  for (const id of list) {
    const idx = g.levels.findIndex(l => l.id === id);
    if (idx < 0) { console.log(`找不到關卡 ${id}`); allOk = false; continue; }
    const def = g.levels[idx];
    if (opt.without) def.map = WITHOUT[opt.without](def.map);
    console.log(`關卡 ${id}「${def.name}」${opt.stars ? '（含星星）' : ''}${opt.without ? `（拿掉 ${opt.without}）` : ''}`);
    const t0 = Date.now();
    const res = solveLevel(g, idx, { stars: opt.stars, budget: opt.budget, from: opt.from, route: opt.route, log: s => console.log(s) });
    if (!res.ok) { console.log(`  → 解不開（${((Date.now() - t0) / 1000).toFixed(1)} 秒）`); allOk = false; continue; }
    if (opt.from || opt.route) { console.log(`  → 找到路線（${res.acts.length} 個動作）`); continue; }
    const rp = replay(g, idx, res.acts);
    const ok = rp.won && rp.rings === rp.ringsTotal && (!opt.stars || rp.stars === rp.starsTotal);
    console.log(`  → 重播：${rp.won ? '過關' : '沒過關'}，圈圈 ${rp.rings}/${rp.ringsTotal}，星星 ${rp.stars}/${rp.starsTotal}，遊戲時間 ${rp.time.toFixed(1)} 秒，死 ${rp.stats.deaths} 次，搜尋 ${((Date.now() - t0) / 1000).toFixed(1)} 秒`);
    const s = rp.stats;
    console.log(`    機關使用：輸送帶上 ${(s.beltSteps / 120).toFixed(1)} 秒（最快帶速 ${s.maxBv}）、箱子在輸送帶上 ${(s.boxBeltSteps / 120).toFixed(1)} 秒、磁鐵場內 ${(s.magnetSteps / 120).toFixed(1)} 秒（吸在磁鐵上 ${(s.clungSteps / 120).toFixed(1)} 秒）、計時中 ${(s.timerSteps / 120).toFixed(1)} 秒（站在計時橋上 ${(s.onBridgeSteps / 120).toFixed(1)} 秒、穿過計時柵欄 ${(s.inTimedGateSteps / 120).toFixed(1)} 秒）`);
    if (opt.save) { fs.mkdirSync(opt.save, { recursive: true }); fs.writeFileSync(path.join(opt.save, `${id}${opt.stars ? '-stars' : ''}.json`), JSON.stringify({ id, stars: opt.stars, acts: res.acts })); }
    if (!ok) allOk = false;
  }
  process.exit(allOk ? 0 : 1);
}
