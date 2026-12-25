// 彈彈球大冒險 · 無頭求解器之二（beam search：依時間一步一步往前搜）
//
// solve.mjs 是「先走看起來最近的」，遇到要站著等平台、等火焰棒轉開的地方常常搜不出來。
// 這支每 0.125 秒往前一步，同一步裡的狀態時間都一樣，平台和火焰棒的位置也一樣，
// 只留下分數最好的 N 個（同一小塊地方只留一部分，才會有人留在岸上等），所以會等平台。
//
// 用法（repo 根目錄）：
//   node bounce/tools/beam.mjs 16                 圈圈全拿＋走到門
//   node bounce/tools/beam.mjs 16 --stars         連 3 顆星星一起拿
//   node bounce/tools/beam.mjs 16 --without jelly 拿掉某個機關再解（jelly｜bubble｜belt｜magnet｜timer），
//                                                 解不開就會說最遠走到哪一個路標
//   --width 150      每一步留幾個狀態（預設 150；找不到就調大）
//   --max 90         最多搜到遊戲時間幾秒（預設 90）
//   --save 檔案      把按鍵序列（每 0.125 秒一個數字）存成 JSON
// 按鍵的號碼：0 →、1 →＋跳、2 不動、3 跳、4 ←、5 ←＋跳（跳＝這 0.125 秒按著跳鍵）。
import fs from 'node:fs';
import { loadGame } from './harness.mjs';

const T = 40, N = 15;
// 路標：{ ring|star|at: [c, r], rad（幾格以內算到）, size（'n'／'b'）, g（要站穩；圈圈和星星就是拿到之後還要安全落地）, s（只有 --stars 才走）}、
//       { open: 'A', box: [c, r], to: [c, r] }（箱子壓好、柵欄打開）、{ sw: 'A', to: [c, r] }（碰到開關）、{ timer: 1, to: [c, r] }（倒數中）、
//       { in: [c, r] }（坐在原本在那一格的泡泡裡，左右差一格也算）、{ win: true }
const ROUTES = {
  9: [{ at: [8, 11] }, { at: [16, 11] }, { at: [21, 11] }, { ring: [32, 9] }, { at: [43, 11] }, { at: [51, 11] }, { at: [57, 4], rad: 1.2 }, { ring: [60, 4] }, { at: [66, 11] }, { ring: [78, 10] }, { at: [88, 11] }, { ring: [98, 9] }, { at: [101, 11], rad: 1.2 }, { ring: [110, 10] }, { win: true }],
  10: [{ ring: [14, 10] }, { at: [21, 10] }, { at: [27, 10], rad: 1.6, g: 1 }, { at: [33, 7], rad: 1.2 }, { ring: [34, 5] }, { at: [41, 6] }, { ring: [55, 6] }, { at: [65, 6], rad: 1.2 }, { ring: [73, 4] }, { at: [78, 5], rad: 1.2 }, { at: [82, 4], rad: 1.2 }, { at: [90, 9] }, { ring: [100, 6] }, { ring: [112, 8] }, { win: true }],
  11: [{ ring: [11, 5] }, { open: 'A', box: [15, 11], to: [15, 6] }, { at: [20, 11] }, { at: [24, 11] }, { at: [28, 8], rad: 1.2 }, { at: [31, 3], rad: 1.2 }, { ring: [32, 3] }, { at: [37, 3] }, { at: [43, 11], rad: 1.2 }, { at: [47, 11] }, { ring: [63, 11] }, { at: [76, 11] }, { at: [79, 9], rad: 1.3 }, { open: 'C', box: [83.5, 11], to: [84, 8] }, { at: [90, 11] }, { ring: [94, 9] }, { at: [100, 6], rad: 1.2 }, { ring: [106, 6] }, { win: true }],
  12: [{ ring: [17, 9] }, { at: [24, 11] }, { at: [27, 11], size: 'b', rad: 1.2 }, { ring: [36, 11] }, { at: [50, 11], size: 'n' }, { ring: [58, 11] }, { at: [63, 11] }, { at: [71, 3], rad: 1.2 }, { ring: [73, 3] }, { at: [78, 3], rad: 1.5 }, { at: [82, 3], rad: 1.2 }, { at: [88, 11], rad: 1.2 }, { ring: [102, 9] }, { at: [112, 11] }, { at: [119, 9], rad: 1.3 }, { open: 'B', box: [123.5, 11], to: [123, 8] }, { ring: [126, 9] }, { at: [130, 11] }, { at: [131, 8], rad: 1.5 }, { at: [133, 6], rad: 1.3 }, { at: [136, 4], rad: 1.2 }, { ring: [152, 4] }, { win: true }],
  16: [{ ring: [9, 7] }, { star: [17, 3], s: 1 }, { ring: [37, 7] }, { ring: [65, 10] }, { star: [73, 6], s: 1 }, { ring: [82, 3] }, { sw: 'A', to: [88, 3] }, { ring: [107, 6] }, { ring: [113, 7] }, { star: [123, 7], s: 1 }, { win: true }],
  17: [{ in: [8, 14] }, { ring: [10, 8] }, { at: [13, 4], rad: 1, s: 1 }, { star: [16, 1], s: 1 }, { at: [15, 6], rad: 1.2 }, { in: [23, 14] }, { ring: [36, 7] }, { at: [48, 7], rad: 1.2 }, { in: [51, 7] }, { at: [62, 2] }, { in: [65, 8] }, { ring: [69, 6] }, { at: [76, 9], rad: 1.2 }, { in: [86, 14] }, { star: [85, 8], s: 1 }, { ring: [90, 8] }, { in: [86, 14], s: 1 }, { at: [87, 6], rad: 0.7 }, { at: [85, 3], rad: 1 }, { at: [90, 3], rad: 1.2 }, { at: [96, 1], rad: 1.2 }, { in: [104, 14] }, { sw: 'B', to: [112, 4] }, { star: [114, 2], s: 1 }, { ring: [122, 12] }, { win: true }],
  18: [{ at: [18, 11], rad: 1.4 }, { star: [18, 6], s: 1 }, { ring: [23, 7], g: 1 }, { star: [37, 2], s: 1 }, { timer: 1, to: [33, 11] }, { in: [36, 11] }, { at: [44, 4] }, { ring: [45, 3] }, { ring: [59, 10] }, { at: [65, 11] }, { in: [68, 11] }, { ring: [78, 6] }, { at: [87, 7], rad: 1.2 }, { at: [92, 11], rad: 1.2 }, { ring: [97, 9] }, { in: [104, 7] }, { ring: [108, 5] }, { star: [115, 1], s: 1 }, { win: true }],
};

const WITHOUT = {
  jelly: m => m.map(r => r.replace(/J/g, '#')),
  bubble: m => m.map(r => r.replace(/@/g, '.')),
  belt: m => m.map(r => r.replace(/[<>]/g, '#')),
  magnet: m => m.map(r => r.replace(/M/g, 'B')),
  timer: m => m.map(r => r.replace(/T/g, '.')),
};

// 路標的名字（印出來看的）
function nameOf(r) {
  for (const [k, zh] of [['ring', '圈圈'], ['star', '星星'], ['at', '走到'], ['in', '坐進泡泡'], ['sw', '開關'], ['open', '壓板']]) if (r[k]) return zh + ' ' + r[k];
  return r.timer ? '踩計時開關' : '進門';
}
const ACTS = []; for (const d of [1, 0, -1]) for (const j of [0, 1]) ACTS.push([d, j]);
const solid = ch => '#BIRQ<>MJ'.includes(ch);

export function beam(g, id, { stars = false, width = 150, max = 90, log = () => {}, route = null } = {}) {
  const api = g.api, idx = g.levels.findIndex(l => l.id === id);
  api.start(idx);
  const L0 = api.L;
  let R = route || ROUTES[id];
  if (!R) {   // 沒寫路線：照圈圈（和星星）由左到右
    R = [...L0.rings.map(o => ({ ring: [Math.floor(o.x / T), Math.floor(o.y / T)] })), ...L0.stars.map(o => ({ s: 1, star: [Math.floor(o.x / T), Math.floor(o.y / T)] }))]
      .sort((a, b) => (a.ring || a.star)[0] - (b.ring || b.star)[0]).concat({ win: true });
  }
  R = R.filter(r => stars || !r.s).map(r => ({ ...r }));
  const field = (tc, tr) => {   // 地圖上的步數（實心格不能走）
    const w = L0.w, h = L0.h, d = new Float32Array(w * h).fill(1e9), q = [[tc, tr]]; d[tr * w + tc] = 0;
    for (let i = 0; i < q.length; i++) {
      const [c, r] = q[i];
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = c + a, y = r + b; if (x < 0 || y < 0 || x >= w || y >= h || solid(L0.grid[y][x]) || d[y * w + x] < 1e9) continue; d[y * w + x] = d[r * w + c] + 1; q.push([x, y]); }
    }
    return d;
  };
  for (const r of R) { r.t = r.ring || r.star || r.at || r.in || r.to || [Math.floor(L0.door.x / T), Math.floor(L0.door.y / T) + 1]; r.d = field(...r.t); }
  const got = (arr, [c, r]) => arr.some(o => o.got && Math.floor(o.x / T) === c && Math.floor(o.y / T) === r);
  const done = r => {
    const L = api.L, B = api.B;
    if (r.ring) return got(L.rings, r.ring) && (!r.g || B.grounded);
    if (r.star) return got(L.stars, r.star) && (!r.g || B.grounded);
    if (r.at) { const q = (r.rad || 0.8) * T; return Math.abs(B.x - (r.at[0] + 0.5) * T) < q && Math.abs(B.y - (r.at[1] + 0.5) * T) < q && (!r.size || B.size === r.size) && (!r.g || B.grounded); }
    if (r.sw) return L.switchOn[r.sw];
    if (r.timer) return L.timer > 0;
    if (r.in) { const b = L.bubs[B.bub]; return !!b && Math.abs(b.x / T - r.in[0] - 0.5) < 1.1 && Math.floor(b.y / T) === r.in[1]; }
    if (r.open) return L.gateSolid[r.open] === false && (!r.box || L.boxes.some(b => Math.abs(b.x - r.box[0] * T) < 34 && Math.abs(b.y - r.box[1] * T) < 14));
    return L.won;
  };
  const out = n => { const o = []; for (; n && n.a >= 0; n = n.p) o.push(n.a); return o.reverse(); };
  let nodes = [{ s: api.snapshot(), gi: 0, held: false, p: null, a: -1 }], t = 0, best = 0;
  while (nodes.length && t < max * 8) {
    t++;
    const seen = new Map();
    for (const nd of nodes) for (let ai = 0; ai < ACTS.length; ai++) {
      api.restore(nd.s);
      const de = api.L.deaths, k = api.keys, [d, j] = ACTS[ai];
      k.left = d < 0; k.right = d > 0; if (j && !nd.held) api.jump(); k.jump = !!j;
      api.step(N);
      const B = api.B, L = api.L;
      if (B.dead || L.deaths !== de) continue;
      let gi = nd.gi; while (gi < R.length && done(R[gi])) gi++;
      const c = { gi, held: !!j, p: nd, a: ai };
      if (L.won) return { ok: true, acts: out(c), time: t / 8, reached: R.length, route: R };
      const rt = R[Math.min(gi, R.length - 1)], cx = Math.floor(B.x / T), cy = Math.floor(B.y / T);
      let h = cx >= 0 && cy >= 0 && cx < L.w && cy < L.h ? rt.d[cy * L.w + cx] : 1e9; if (h >= 1e9) h = 60;
      h += Math.hypot(B.x - (rt.t[0] + 0.5) * T, B.y - (rt.t[1] + 0.5) * T) / T * 0.3;
      if (rt.g && (rt.ring || rt.star) && got(rt.ring ? L.rings : L.stars, rt.ring || rt.star)) h = 0;   // 拿到了，等落地
      if (rt.box) { let bb = 1e9; for (const b of L.boxes) bb = Math.min(bb, 2 * Math.hypot(b.x / T - rt.box[0], b.y / T - rt.box[1]) + Math.hypot(B.x - b.x - 20, B.y - b.y - 20) / T); h = bb; }
      c.h = h; c.f = gi * 1000 - h;
      const key = [gi, Math.round(B.x / 14), Math.round(B.y / 14), Math.round(B.vx / 90), Math.round(B.vy / 140), j, B.size, B.bub, L.timer ? Math.round(L.timer * 2) : 0, L.stars.map(s => +s.got).join(''), L.boxes.map(b => Math.round(b.x / 16) + ',' + Math.round(b.y / 16)).join(';')].join('|');
      const o = seen.get(key); if (o && o.f >= c.f) continue;
      c.s = api.snapshot(); seen.set(key, c);
    }
    const all = [...seen.values()].sort((a, b) => b.f - a.f);
    const keep = [], cnt = new Map(), top = all.length ? all[0].gi : 0;
    let lead = 0; const lim = all.some(n => n.gi !== top) ? Math.round(width * 0.65) : width;   // 留一些還沒到這個路標的
    let walk = 0; const wlim = all.some(n => n.s.B.bub >= 0) ? Math.round(width * 0.6) : width;   // 有人坐在泡泡裡時，留位子給他們（往上飄比較慢，分數會暫時輸給跳來跳去的）
    for (const n of all) {
      if (n.gi === top && lead >= lim) continue;
      if (n.s.B.bub < 0 && walk >= wlim) continue;
      const q = n.gi + '|' + n.s.B.bub + '|' + Math.floor(n.s.B.x / 60) + '|' + Math.floor(n.s.B.y / 60), m = cnt.get(q) || 0; if (m >= width / 12) continue;   // 同一小塊地方只留一部分（坐在泡泡裡的分開算）
      cnt.set(q, m + 1); keep.push(n); if (n.gi === top) lead++; if (n.s.B.bub < 0) walk++; if (keep.length >= width) break;
    }
    nodes = keep;
    if (nodes.length && nodes[0].gi > best) { best = nodes[0].gi; log(`  ${t / 8} 秒：${nameOf(R[best - 1])}`); }
  }
  return { ok: false, time: t / 8, reached: best, route: R, stuck: nameOf(R[best] || {}) };
}

// 從頭重播，回傳結果
export function replayBeam(g, id, acts) {
  const api = g.api, use = { jelly: 0, bubble: 0, belt: 0, magnet: 0, timer: 0 };
  api.start(g.levels.findIndex(l => l.id === id));
  let held = false, wasUp = false, bub = -1;
  for (const a of acts) {
    const [d, j] = ACTS[a], k = api.keys;
    k.left = d < 0; k.right = d > 0; if (j && !held) api.jump(); k.jump = held = !!j;
    for (let i = 0; i < N; i++) {
      api.step(1);
      const B = api.B, L = api.L;
      if (B.groundCh === 'J' && B.launched && !wasUp) use.jelly++;
      wasUp = B.groundCh === 'J' && B.launched;
      if (B.bub >= 0 && bub < 0) use.bubble++; bub = B.bub;
      if (B.grounded && (B.groundCh === '>' || B.groundCh === '<')) use.belt += 1 / 120;
      if (B.clung) use.magnet += 1 / 120;
      if (L.timer > 0) use.timer += 1 / 120;
    }
    if (api.L.won) break;
  }
  const L = api.L;
  return { won: L.won, rings: L.rings.filter(r => r.got).length, ringsTotal: L.rings.length, stars: L.stars.filter(s => s.got).length, time: L.time, deaths: L.deaths, use };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), ids = [], opt = { stars: false, width: 150, max: 90 };
  let without = null, save = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--stars') opt.stars = true;
    else if (a === '--width') opt.width = +args[++i];
    else if (a === '--max') opt.max = +args[++i];
    else if (a === '--without') without = args[++i];
    else if (a === '--save') save = args[++i];
    else ids.push(+a);
  }
  const g = loadGame();
  let bad = 0;
  for (const id of ids) {
    const def = g.levels.find(l => l.id === id), t0 = Date.now();
    if (without) def.map = WITHOUT[without](def.map);
    console.log(`關卡 ${id}「${def.name}」${opt.stars ? '（含星星）' : ''}${without ? `（拿掉 ${without}）` : ''}`);
    const r = beam(g, id, { ...opt, log: s => console.log(s) }), sec = ((Date.now() - t0) / 1000).toFixed(0);
    if (!r.ok) { console.log(`  → 解不開（搜了 ${sec} 秒），卡在第 ${r.reached + 1}/${r.route.length} 個路標：${r.stuck}`); bad++; continue; }
    const p = replayBeam(g, id, r.acts);
    console.log(`  → 從頭重播：${p.won ? '過關' : '沒過關'}，圈圈 ${p.rings}/${p.ringsTotal}，星星 ${p.stars}/3，遊戲時間 ${p.time.toFixed(1)} 秒，死 ${p.deaths} 次（搜尋 ${sec} 秒）`);
    console.log(`    機關使用：果凍 ${p.use.jelly} 下、泡泡 ${p.use.bubble} 次、輸送帶 ${p.use.belt.toFixed(1)} 秒、磁鐵 ${p.use.magnet.toFixed(1)} 秒、倒數中 ${p.use.timer.toFixed(1)} 秒`);
    if (save) fs.writeFileSync(save, JSON.stringify(r.acts));
    if (!p.won || p.rings !== p.ringsTotal || (opt.stars && p.stars < 3)) bad++;
  }
  process.exit(bad ? 1 : 0);
}
