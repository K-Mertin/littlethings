// 反彈神射手：玩家關卡集＋每日挑戰排行榜（前端在 ricochet/）
//   GET    /api/ricochet/levels?sort=new|top&page=N        關卡列表（每頁 12 關，含關卡資料）
//   POST   /api/ricochet/levels         { def, author, pid } 上傳（前端先用解題器確認打得完；伺服器 CPU 不夠跑解題器）
//   GET    /api/ricochet/levels/<id>                         單一關卡
//   POST   /api/ricochet/levels/<id>/like    { pid }          按讚（同一個 pid 只算一次）
//   POST   /api/ricochet/levels/<id>/play    { cleared }      玩過／過關次數
//   POST   /api/ricochet/levels/<id>/report  { pid }          檢舉；3 個不同的 pid 檢舉就自動隱藏
//   DELETE /api/ricochet/levels/<id>   標頭 x-admin = env.RICO_ADMIN（後台有設這個 secret 才能用）
//   GET    /api/ricochet/daily/<YYYY-MM-DD>?pid=…            每日挑戰前 20 名＋你的名次
//   POST   /api/ricochet/daily/<YYYY-MM-DD>  { pid, name, shots, ms }   送成績（同一個 pid 只留最好的）
// pid 是前端隨機產生、存在 localStorage 的代號，不存 IP、不存任何個資。
// 資料放在 Durable Object「RicoBoard」（SQLite）：關卡集一個物件（gallery），每日排行榜每天一個物件（40 天後自動刪除）。

const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const ID_RE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;
const PID_RE = /^[a-z0-9-]{8,40}$/;
const PAGE = 12;
const LIMITS = { uploadPerIpDay: 5, uploadPerDay: 300, readPerIpHour: 240, votePerIpHour: 200, scorePerIpHour: 30 };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

// ── 文字過濾（給小朋友看的，名字一律短、不能有網址或聯絡方式）──
const BAD = ['幹', '靠北', '白癡', '白痴', '智障', '去死', '他媽', '媽的', '機掰', '雞掰', '屁眼', '色情', 'fuck', 'shit', 'bitch', 'dick', 'sex', 'porn', 'kill'];
function cleanText(s, max, fallback) {
  s = String(s || '').replace(/[\u0000-\u001f\u007f<>"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
  if (/https?:|www\.|\.(com|net|org|tw|io|cc|me)\b|@|line\s*id|\d{5,}/i.test(s)) return fallback;
  for (const w of BAD) if (s.toLowerCase().includes(w)) s = s.split(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig')).join('＊');
  return s || fallback;
}

// ── 關卡資料檢查：只留認得的欄位、數字都要在場地裡 ──
const THEMES = ['camp', 'ice', 'factory', 'castle', 'pirate', 'space', 'jungle'];
const TYPES = ['grunt', 'gunner', 'shield', 'walker', 'boss', 'sniper', 'shaman'];
const num = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi;
const pt = p => Array.isArray(p) && num(p[0], -50, 850) && num(p[1], -50, 610);
const rnd = v => Math.round(v * 10) / 10;
function cleanDef(d) {
  if (!d || typeof d !== 'object' || !pt(d.player) || !Array.isArray(d.enemies) || !d.enemies.length || d.enemies.length > 8) return null;
  const out = { name: cleanText(d.name, 12, '玩家關卡'), theme: THEMES.includes(d.theme) ? d.theme : 'camp', player: d.player.slice(0, 2).map(rnd) };
  out.shots = num(d.shots, 1, 8) ? Math.round(d.shots) : 3;
  out.hp = num(d.hp, 1, 5) ? Math.round(d.hp) : 3;
  out.par = num(d.par, 1, out.shots) ? Math.round(d.par) : 1;
  out.enemies = [];
  for (const e of d.enemies) {
    if (!pt(e)) return null;
    const o = e[2] && typeof e[2] === 'object' ? e[2] : null, en = [rnd(e[0]), rnd(e[1])];
    if (o) {
      const t = TYPES.includes(o.type) ? o.type : 'grunt', oo = { type: t };
      if (num(o.every, 0, 9)) oo.every = Math.round(o.every);
      if (num(o.heal, 1, 9)) oo.heal = Math.round(o.heal);
      if (num(o.hp, 1, 9)) oo.hp = Math.round(o.hp);
      if (num(o.face, -360, 720)) oo.face = Math.round(o.face);
      if (o.smart === true) oo.smart = true;
      if (Array.isArray(o.path)) { if (o.path.length > 8 || !o.path.every(pt)) return null; oo.path = o.path.map(p => p.slice(0, 2).map(rnd)); }
      en.push(oo);
    }
    out.enemies.push(en);
  }
  const list = (k, n, len, max) => {
    if (d[k] == null) return true;
    if (!Array.isArray(d[k]) || d[k].length > max) return false;
    const a = [];
    for (const x of d[k]) { if (!Array.isArray(x) || x.length < n || !x.slice(0, len).every(v => num(v, -100, 900))) return false; a.push(x.slice(0, len).map(rnd)); }
    if (a.length) out[k] = a;
    return true;
  };
  if (!list('walls', 4, 4, 30) || !list('soft', 4, 4, 30) || !list('glass', 4, 4, 20) || !list('mirrors', 4, 4, 20) || !list('vines', 4, 4, 20) ||
      !list('portals', 4, 4, 3) || !list('rocks', 2, 3, 12) || !list('barrels', 2, 2, 12) || !list('hostages', 2, 2, 8)) return null;
  if (Array.isArray(d.spinners) && d.spinners.length) {
    if (d.spinners.length > 6) return null;
    out.spinners = [];
    for (const m of d.spinners) { if (!m || !pt(m.c)) return null; out.spinners.push({ c: m.c.slice(0, 2).map(rnd), len: num(m.len, 30, 300) ? m.len : 110, a: num(m.a, -720, 720) ? m.a : 0, step: num(m.step, -180, 180) ? m.step : 45 }); }
  }
  if (Array.isArray(d.movers) && d.movers.length) {
    if (d.movers.length > 6) return null;
    out.movers = [];
    for (const m of d.movers) { if (!m || !Array.isArray(m.box) || !m.box.slice(0, 4).every(v => num(v, -100, 900)) || !Array.isArray(m.path) || m.path.length > 6 || !m.path.every(p => Array.isArray(p) && num(p[0], -800, 800) && num(p[1], -600, 600))) return null; out.movers.push({ box: m.box.slice(0, 4).map(rnd), path: m.path.map(p => p.slice(0, 2).map(rnd)) }); }
  }
  if (Array.isArray(d.gates) && d.gates.length) {
    if (d.gates.length > 6) return null;
    out.gates = [];
    for (const g of d.gates) { if (!g || !Array.isArray(g.box) || !g.box.slice(0, 4).every(v => num(v, -100, 900)) || !Array.isArray(g.on) || !g.on.length || g.on.length > 6) return null; out.gates.push({ box: g.box.slice(0, 4).map(rnd), on: g.on.map(v => v ? 1 : 0) }); }
  }
  if (d.softBorder && typeof d.softBorder === 'object') { const sb = {}; for (const k of ['top', 'bottom', 'left', 'right']) if (d.softBorder[k]) sb[k] = 1; if (Object.keys(sb).length) out.softBorder = sb; }
  return out;
}

// ── Durable Object ──
export class RicoBoard {
  constructor(ctx) {
    this.ctx = ctx; this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS levels(id TEXT PRIMARY KEY, name TEXT, author TEXT, theme TEXT, def TEXT, likes INTEGER DEFAULT 0, plays INTEGER DEFAULT 0, clears INTEGER DEFAULT 0, reports INTEGER DEFAULT 0, hidden INTEGER DEFAULT 0, at INTEGER)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS votes(id TEXT, pid TEXT, kind TEXT, PRIMARY KEY(id, pid, kind))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS scores(pid TEXT PRIMARY KEY, name TEXT, shots INTEGER, ms INTEGER, at INTEGER)`);
  }
  rows(q, ...b) { return this.sql.exec(q, ...b).toArray(); }
  async fetch(request) {
    const { op, ...a } = await request.json();
    const now = Date.now();
    if (op === 'list') {
      const order = a.sort === 'top' ? 'likes DESC, clears DESC, at DESC' : 'at DESC';
      const items = this.rows(`SELECT id, name, author, theme, def, likes, plays, clears, at FROM levels WHERE hidden = 0 ORDER BY ${order} LIMIT ? OFFSET ?`, PAGE, PAGE * a.page);
      const total = this.rows(`SELECT COUNT(*) AS n FROM levels WHERE hidden = 0`)[0].n;
      return json({ total, page: a.page, per: PAGE, items: items.map(r => ({ ...r, def: JSON.parse(r.def) })) });
    }
    if (op === 'get') {
      const r = this.rows(`SELECT id, name, author, theme, def, likes, plays, clears, at, hidden FROM levels WHERE id = ?`, a.id)[0];
      if (!r || r.hidden) return json({ error: '找不到這一關' }, 404);
      delete r.hidden; return json({ ...r, def: JSON.parse(r.def) });
    }
    if (op === 'add') {
      for (let k = 0; k < 4; k++) {
        const id = [...crypto.getRandomValues(new Uint8Array(6))].map(x => ABC[x % ABC.length]).join('');
        if (this.rows(`SELECT id FROM levels WHERE id = ?`, id).length) continue;
        this.sql.exec(`INSERT INTO levels(id, name, author, theme, def, at) VALUES(?, ?, ?, ?, ?, ?)`, id, a.def.name, a.author, a.def.theme, JSON.stringify(a.def), now);
        return json({ id });
      }
      return json({ error: '請再試一次' }, 500);
    }
    if (op === 'vote') {         // like / report：同一個 pid 只算一次
      if (!this.rows(`SELECT id FROM levels WHERE id = ?`, a.id).length) return json({ error: '找不到這一關' }, 404);
      const had = this.rows(`SELECT 1 AS x FROM votes WHERE id = ? AND pid = ? AND kind = ?`, a.id, a.pid, a.kind).length;
      if (!had) {
        this.sql.exec(`INSERT INTO votes(id, pid, kind) VALUES(?, ?, ?)`, a.id, a.pid, a.kind);
        if (a.kind === 'like') this.sql.exec(`UPDATE levels SET likes = likes + 1 WHERE id = ?`, a.id);
        else this.sql.exec(`UPDATE levels SET reports = reports + 1, hidden = CASE WHEN reports + 1 >= 3 THEN 1 ELSE hidden END WHERE id = ?`, a.id);
      }
      const r = this.rows(`SELECT likes FROM levels WHERE id = ?`, a.id)[0];
      return json({ ok: true, already: !!had, likes: r.likes });
    }
    if (op === 'play') {
      this.sql.exec(`UPDATE levels SET plays = plays + 1, clears = clears + ? WHERE id = ?`, a.cleared ? 1 : 0, a.id);
      return json({ ok: true });
    }
    if (op === 'del') { this.sql.exec(`DELETE FROM levels WHERE id = ?`, a.id); this.sql.exec(`DELETE FROM votes WHERE id = ?`, a.id); return json({ ok: true }); }
    if (op === 'score') {
      this.sql.exec(`INSERT INTO scores(pid, name, shots, ms, at) VALUES(?, ?, ?, ?, ?)
        ON CONFLICT(pid) DO UPDATE SET name = excluded.name, shots = excluded.shots, ms = excluded.ms, at = excluded.at
        WHERE excluded.shots < scores.shots OR (excluded.shots = scores.shots AND excluded.ms < scores.ms)`, a.pid, a.name, a.shots, a.ms, now);
      if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(now + 40 * 86400e3);
      return this.board(a.pid);
    }
    if (op === 'board') return this.board(a.pid);
    return json({ error: 'bad op' }, 400);
  }
  board(pid) {
    const top = this.rows(`SELECT name, shots, ms, pid FROM scores ORDER BY shots, ms, at LIMIT 20`);
    const total = this.rows(`SELECT COUNT(*) AS n FROM scores`)[0].n;
    let me = null;
    const mine = pid && this.rows(`SELECT shots, ms, at FROM scores WHERE pid = ?`, pid)[0];
    if (mine) me = { shots: mine.shots, ms: mine.ms, rank: this.rows(`SELECT COUNT(*) AS n FROM scores WHERE shots < ? OR (shots = ? AND (ms < ? OR (ms = ? AND at < ?)))`, mine.shots, mine.shots, mine.ms, mine.ms, mine.at)[0].n + 1 };
    return json({ total, me, top: top.map(r => ({ name: r.name, shots: r.shots, ms: r.ms, me: r.pid === pid })) });
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

// ── 路由 ──
export async function handleRicochet(request, env, path, allow) {
  if (!env.RICO_BOARD) return json({ error: '玩家關卡還沒開放' }, 503);
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const day = new Date().toISOString().slice(0, 10);
  const stub = name => env.RICO_BOARD.get(env.RICO_BOARD.idFromName(name));
  const call = (name, body) => stub(name).fetch('https://rico/', { method: 'POST', body: JSON.stringify(body) });
  const body = async () => { try { const t = await request.text(); return t.length > 12000 ? null : JSON.parse(t); } catch { return null; } };
  const read = () => allow('rread:' + ip, LIMITS.readPerIpHour, 3600e3);

  if (path === '/api/ricochet/levels') {
    if (request.method === 'GET') {
      if (!await read()) return json({ error: '看太多次了，等一下再來' }, 429);
      const u = new URL(request.url), page = Math.max(0, Math.min(200, parseInt(u.searchParams.get('page')) || 0));
      return call('gallery', { op: 'list', sort: u.searchParams.get('sort') === 'top' ? 'top' : 'new', page });
    }
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    const b = await body();
    if (!b) return json({ error: '關卡太大或格式不對' }, 400);
    const def = cleanDef(b.def);
    if (!def) return json({ error: '關卡資料不對' }, 400);
    if (!await allow('rup:' + ip + ':' + day, LIMITS.uploadPerIpDay, 86400e3)) return json({ error: '今天上傳太多關了，明天再來' }, 429);
    if (!await allow('rupall:' + day, LIMITS.uploadPerDay, 86400e3)) return json({ error: '今天大家上傳好多關，明天再來' }, 429);
    return call('gallery', { op: 'add', def, author: cleanText(b.author, 10, '神秘射手') });
  }

  let m = path.match(/^\/api\/ricochet\/levels\/([0-9A-Z]{6})(?:\/(like|play|report))?$/);
  if (m && ID_RE.test(m[1])) {
    const id = m[1], act = m[2];
    if (!act && request.method === 'GET') { if (!await read()) return json({ error: '等一下再來' }, 429); return call('gallery', { op: 'get', id }); }
    if (!act && request.method === 'DELETE') {
      if (!env.RICO_ADMIN || request.headers.get('x-admin') !== env.RICO_ADMIN) return json({ error: 'forbidden' }, 403);
      return call('gallery', { op: 'del', id });
    }
    if (act && request.method === 'POST') {
      if (!await allow('rvote:' + ip, LIMITS.votePerIpHour, 3600e3)) return json({ error: '等一下再來' }, 429);
      const b = await body() || {};
      if (act === 'play') return call('gallery', { op: 'play', id, cleared: !!b.cleared });
      if (!PID_RE.test(b.pid || '')) return json({ error: 'bad pid' }, 400);
      return call('gallery', { op: 'vote', id, pid: b.pid, kind: act });
    }
    return new Response('Method not allowed', { status: 405 });
  }

  m = path.match(/^\/api\/ricochet\/daily\/(\d{4}-\d{2}-\d{2})$/);
  if (m) {
    const date = m[1], t = Date.parse(date + 'T00:00:00Z');
    if (!t || Math.abs(t - Date.parse(day + 'T00:00:00Z')) > 2 * 86400e3) return json({ error: '日期不對' }, 400);   // 只收前後兩天（時區差）
    if (request.method === 'GET') {
      if (!await read()) return json({ error: '等一下再來' }, 429);
      const pid = new URL(request.url).searchParams.get('pid') || '';
      return call('daily:' + date, { op: 'board', pid: PID_RE.test(pid) ? pid : '' });
    }
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    if (!await allow('rscore:' + ip, LIMITS.scorePerIpHour, 3600e3)) return json({ error: '等一下再來' }, 429);
    const b = await body();
    if (!b || !PID_RE.test(b.pid || '') || !num(b.shots, 1, 8) || !num(b.ms, 1500, 3 * 3600e3)) return json({ error: '成績不對' }, 400);
    return call('daily:' + date, { op: 'score', pid: b.pid, name: cleanText(b.name, 10, '神秘射手'), shots: Math.round(b.shots), ms: Math.round(b.ms) });
  }
  return json({ error: 'not found' }, 404);
}
