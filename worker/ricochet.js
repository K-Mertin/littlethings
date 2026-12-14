// 反彈神射手：玩家關卡集＋每日挑戰排行榜（前端在 ricochet/）
//   GET    /api/ricochet/levels?sort=new|top&page=N        關卡列表（每頁 12 關，含關卡資料）
//   POST   /api/ricochet/levels         { def, author, pid } 上傳（前端先用解題器確認打得完；伺服器 CPU 不夠跑解題器）
//   GET    /api/ricochet/levels/<id>                         單一關卡
//   POST   /api/ricochet/levels/<id>/like    { pid }          按讚（同一個 pid 只算一次）
//   POST   /api/ricochet/levels/<id>/play    { cleared }      玩過／過關次數
//   POST   /api/ricochet/levels/<id>/report  { pid }          檢舉；3 個不同的 pid 檢舉就自動隱藏
//   GET    /api/ricochet/levels?sort=featured               精選（管理員標的）
//   GET    /api/ricochet/levels?mine=<pid>                   我上傳的（含被隱藏的）
//   POST   /api/ricochet/levels/<id>/mydel  { pid }          刪掉自己上傳的
//   DELETE /api/ricochet/levels/<id>   標頭 x-admin = env.RICO_ADMIN（後台有設這個 secret 才能用）
//   GET    /api/ricochet/admin/levels?filter=reported|hidden|featured|all&page=N   管理員列表（標頭 x-admin）
//   POST   /api/ricochet/admin/levels/<id>  { hidden?, featured?, clearReports? }  管理員：隱藏／恢復、精選、清掉檢舉
//   管理員密碼錯誤：每 IP 每小時最多 10 次
// 檢舉通知：一關第一次被檢舉、或被檢舉到自動隱藏時，用 GITHUB_TOKEN 在 repo 開一個 issue（同一關之後改成在同一個 issue 留言），
//   MK 會收到 GitHub 通知；全站每天最多開 10 個、留言 30 則。沒設 GITHUB_TOKEN 就不通知，檢舉照常。
//   GET    /api/ricochet/daily/<YYYY-MM-DD>?pid=…            每日挑戰前 20 名＋你的名次
//   POST   /api/ricochet/daily/<YYYY-MM-DD>  { pid, name, shots, ms }   送成績（同一個 pid 只留最好的）
// pid 是前端隨機產生、存在 localStorage 的代號，不存 IP、不存任何個資。
// 資料放在 Durable Object「RicoBoard」（SQLite）：關卡集一個物件（gallery），每日排行榜每天一個物件（40 天後自動刪除）。

const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const ID_RE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;
const PID_RE = /^[a-z0-9-]{8,40}$/;
const PAGE = 12;
const LIMITS = { uploadPerIpDay: 5, uploadPerDay: 300, readPerIpHour: 240, votePerIpHour: 200, scorePerIpHour: 30, notifyIssuesDay: 10, notifyCommentsDay: 30 };
const REPO = 'K-Mertin/littlethings';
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
const THEMES = ['camp', 'ice', 'factory', 'castle', 'pirate', 'space', 'jungle', 'sea', 'volcano'];
const TYPES = ['grunt', 'gunner', 'shield', 'walker', 'boss', 'sniper', 'shaman', 'crab'];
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
      if (Array.isArray(o.hide) && o.hide.length && o.hide.length <= 6) oo.hide = o.hide.map(v => v ? 1 : 0);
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
      !list('portals', 4, 4, 3) || !list('rocks', 2, 3, 12) || !list('barrels', 2, 2, 12) || !list('hostages', 2, 2, 8) || !list('lava', 4, 4, 12)) return null;
  // 火山口：{ c:[x,y], erupt:[0/1…] }，erupt 是每回合會不會噴的循環（1～6 回合，至少噴一次）
  if (Array.isArray(d.vents) && d.vents.length) {
    if (d.vents.length > 6) return null;
    out.vents = [];
    for (const v of d.vents) {
      if (!v || !pt(v.c) || !Array.isArray(v.erupt) || !v.erupt.length || v.erupt.length > 6) return null;
      const erupt = v.erupt.map(x => x ? 1 : 0);
      if (!erupt.includes(1)) return null;
      out.vents.push({ c: v.c.slice(0, 2).map(rnd), erupt });
    }
  }
  if (Array.isArray(d.spinners) && d.spinners.length) {
    if (d.spinners.length > 6) return null;
    out.spinners = [];
    for (const m of d.spinners) { if (!m || !pt(m.c)) return null; out.spinners.push({ c: m.c.slice(0, 2).map(rnd), len: num(m.len, 30, 300) ? m.len : 110, a: num(m.a, -720, 720) ? m.a : 0, step: num(m.step, -180, 180) ? m.step : 45 }); }
  }
  if (Array.isArray(d.bubbles) && d.bubbles.length) {
    if (d.bubbles.length > 8) return null;
    out.bubbles = [];
    for (const m of d.bubbles) { if (!m || !pt(m.c)) return null; out.bubbles.push({ c: m.c.slice(0, 2).map(rnd), a: num(m.a, -720, 720) ? m.a : 0, step: num(m.step, -180, 180) ? m.step : 0 }); }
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
    // 後來加的欄位：精選、上傳者代號
    const cols = this.rows(`PRAGMA table_info(levels)`).map(c => c.name);
    if (!cols.includes('featured')) this.sql.exec(`ALTER TABLE levels ADD COLUMN featured INTEGER DEFAULT 0`);
    if (!cols.includes('pid')) this.sql.exec(`ALTER TABLE levels ADD COLUMN pid TEXT DEFAULT ''`);
    if (!cols.includes('issue')) this.sql.exec(`ALTER TABLE levels ADD COLUMN issue INTEGER DEFAULT 0`);   // 檢舉通知開的 GitHub issue 編號
  }
  rows(q, ...b) { return this.sql.exec(q, ...b).toArray(); }
  async fetch(request) {
    const { op, ...a } = await request.json();
    const now = Date.now();
    if (op === 'list') {
      const F = 'id, name, author, theme, def, likes, plays, clears, at, featured';
      let where = 'hidden = 0', order = 'at DESC', b = [];
      if (a.sort === 'top') order = 'likes DESC, clears DESC, at DESC';
      if (a.sort === 'featured') where = 'hidden = 0 AND featured = 1';
      if (a.mine) { where = 'pid = ?'; b = [a.mine]; }
      const items = this.rows(`SELECT ${F}, hidden FROM levels WHERE ${where} ORDER BY ${order} LIMIT ? OFFSET ?`, ...b, PAGE, PAGE * a.page);
      const total = this.rows(`SELECT COUNT(*) AS n FROM levels WHERE ${where}`, ...b)[0].n;
      return json({ total, page: a.page, per: PAGE, items: items.map(r => ({ ...r, def: JSON.parse(r.def), hidden: a.mine ? r.hidden : undefined })) });
    }
    if (op === 'alist') {          // 管理員
      const W = { reported: 'reports > 0', hidden: 'hidden = 1', featured: 'featured = 1', all: '1 = 1' }[a.filter] || '1 = 1';
      const items = this.rows(`SELECT id, name, author, theme, def, likes, plays, clears, reports, hidden, featured, at FROM levels WHERE ${W} ORDER BY reports DESC, at DESC LIMIT 30 OFFSET ?`, 30 * a.page);
      const total = this.rows(`SELECT COUNT(*) AS n FROM levels WHERE ${W}`)[0].n;
      const counts = this.rows(`SELECT COUNT(*) AS n, SUM(reports > 0) AS reported, SUM(hidden) AS hidden, SUM(featured) AS featured FROM levels`)[0];
      return json({ total, counts, items: items.map(r => ({ ...r, def: JSON.parse(r.def) })) });
    }
    if (op === 'aset') {
      if (!this.rows(`SELECT id FROM levels WHERE id = ?`, a.id).length) return json({ error: '找不到這一關' }, 404);
      if (a.hidden != null) this.sql.exec(`UPDATE levels SET hidden = ? WHERE id = ?`, a.hidden ? 1 : 0, a.id);
      if (a.featured != null) this.sql.exec(`UPDATE levels SET featured = ? WHERE id = ?`, a.featured ? 1 : 0, a.id);
      if (a.clearReports) { this.sql.exec(`UPDATE levels SET reports = 0 WHERE id = ?`, a.id); this.sql.exec(`DELETE FROM votes WHERE id = ? AND kind = 'report'`, a.id); }
      return json({ ok: true, level: this.rows(`SELECT id, reports, hidden, featured FROM levels WHERE id = ?`, a.id)[0] });
    }
    if (op === 'mydel') {
      const r = this.rows(`SELECT pid FROM levels WHERE id = ?`, a.id)[0];
      if (!r || !r.pid || r.pid !== a.pid) return json({ error: '只能刪自己上傳的關卡' }, 403);
      this.sql.exec(`DELETE FROM levels WHERE id = ?`, a.id); this.sql.exec(`DELETE FROM votes WHERE id = ?`, a.id);
      return json({ ok: true });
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
        this.sql.exec(`INSERT INTO levels(id, name, author, theme, def, at, pid) VALUES(?, ?, ?, ?, ?, ?, ?)`, id, a.def.name, a.author, a.def.theme, JSON.stringify(a.def), now, a.pid || '');
        return json({ id });
      }
      return json({ error: '請再試一次' }, 500);
    }
    if (op === 'vote') {         // like / report：同一個 pid 只算一次
      if (!this.rows(`SELECT id FROM levels WHERE id = ?`, a.id).length) return json({ error: '找不到這一關' }, 404);
      const had = this.rows(`SELECT 1 AS x FROM votes WHERE id = ? AND pid = ? AND kind = ?`, a.id, a.pid, a.kind).length;
      const wasHidden = this.rows(`SELECT hidden FROM levels WHERE id = ?`, a.id)[0].hidden;
      if (!had) {
        this.sql.exec(`INSERT INTO votes(id, pid, kind) VALUES(?, ?, ?)`, a.id, a.pid, a.kind);
        if (a.kind === 'like') this.sql.exec(`UPDATE levels SET likes = likes + 1 WHERE id = ?`, a.id);
        else this.sql.exec(`UPDATE levels SET reports = reports + 1, hidden = CASE WHEN reports + 1 >= 3 THEN 1 ELSE hidden END WHERE id = ?`, a.id);
      }
      const r = this.rows(`SELECT likes, name, author, theme, reports, hidden, issue FROM levels WHERE id = ?`, a.id)[0];
      const out = { ok: true, already: !!had, likes: r.likes };
      // 給路由決定要不要通知 MK（不會送到前端）
      if (a.kind === 'report' && !had) out._notify = { id: a.id, name: r.name, author: r.author, theme: r.theme, reports: r.reports, hidden: !!r.hidden, justHidden: !wasHidden && !!r.hidden, issue: r.issue };
      return json(out);
    }
    if (op === 'setissue') { this.sql.exec(`UPDATE levels SET issue = ? WHERE id = ?`, a.issue, a.id); return json({ ok: true }); }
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

// 管理員密碼比對（固定時間比較）；同一個 IP 一小時內錯 10 次就先鎖住（連對的也不收）
async function isAdmin(request, env, ip, allow) {
  const key = 'radmin:' + ip;
  if (!await allow(key, 9, 3600e3, 0)) return false;          // 只查不加：已經錯 10 次了
  const got = request.headers.get('x-admin') || '';
  const enc = new TextEncoder(), a = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(got))), b = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(env.RICO_ADMIN)));
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  if (diff === 0) return true;
  await allow(key, 1e6, 3600e3, 1);                            // 記一次錯
  return false;
}

// ── 檢舉通知（GitHub issue）──
// 第一次被檢舉（或管理員清掉檢舉後又被檢舉）、被檢舉到自動隱藏時才通知，其他時候不吵 MK。
async function notifyReport(env, n, origin, day, call, allow) {
  if (!env.GITHUB_TOKEN || !(n.reports === 1 || n.justHidden)) return;
  const gh = (path, body) => fetch(`${env.GITHUB_API_URL || 'https://api.github.com'}/repos/${REPO}${path}`, {
    method: 'POST', body: JSON.stringify(body),
    headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'mw-ricochet', 'content-type': 'application/json' },
  });
  const state = n.hidden ? `已經有 ${n.reports} 個人檢舉，**自動隱藏了**（玩家看不到，只有作者在「我上傳的」看得到）。` : `第 ${n.reports} 個人檢舉，還沒隱藏（3 個人檢舉才會自動隱藏）。`;
  const lines = `- 關卡：「${n.name}」（代碼 \`${n.id}\`，主題 ${n.theme}）\n- 作者暱稱：${n.author}\n- 試玩：${origin}/ricochet/index.html?level=${n.id}\n- 處理：${origin}/ricochet/admin.html（「被檢舉的」分頁：隱藏／恢復、清掉檢舉、刪除）`;
  try {
    if (n.issue) {
      if (!await allow('rnotec:' + day, LIMITS.notifyCommentsDay, 86400e3)) return;
      const r = await gh(`/issues/${n.issue}/comments`, { body: `🚩 ${state}\n\n${lines}` });
      if (!r.ok) console.log('ricochet notify comment', r.status);
      return;
    }
    if (!await allow('rnotei:' + day, LIMITS.notifyIssuesDay, 86400e3)) return;
    const r = await gh('/issues', {
      title: `[反彈神射手] 玩家關卡被檢舉：${n.name}（${n.id}）`,
      body: `🚩 有玩家檢舉了一個玩家關卡。${state}\n\n${lines}\n\n---\n這是伺服器自動開的通知（worker/ricochet.js），不用改程式。之後同一關再有消息會留言在這裡。`,
      labels: ['triaged'],
    });
    if (!r.ok) { console.log('ricochet notify issue', r.status, (await r.text()).slice(0, 200)); return; }
    const gi = await r.json();
    if (gi && gi.number) await call('gallery', { op: 'setissue', id: n.id, issue: gi.number });
  } catch (e) { console.log('ricochet notify error', e && e.message); }
}

// ── 路由 ──
export async function handleRicochet(request, env, path, allow, ctx) {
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
      const mine = u.searchParams.get('mine') || '', sort = u.searchParams.get('sort');
      return call('gallery', { op: 'list', sort: ['top', 'featured'].includes(sort) ? sort : 'new', mine: PID_RE.test(mine) ? mine : '', page });
    }
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    const b = await body();
    if (!b) return json({ error: '關卡太大或格式不對' }, 400);
    const def = cleanDef(b.def);
    if (!def) return json({ error: '關卡資料不對' }, 400);
    if (!await allow('rup:' + ip + ':' + day, LIMITS.uploadPerIpDay, 86400e3)) return json({ error: '今天上傳太多關了，明天再來' }, 429);
    if (!await allow('rupall:' + day, LIMITS.uploadPerDay, 86400e3)) return json({ error: '今天大家上傳好多關，明天再來' }, 429);
    return call('gallery', { op: 'add', def, author: cleanText(b.author, 10, '神秘射手'), pid: PID_RE.test(b.pid || '') ? b.pid : '' });
  }

  // 管理員（密碼 = env.RICO_ADMIN；錯太多次先擋）
  let m = path.match(/^\/api\/ricochet\/admin\/levels(?:\/([0-9A-Z]{6}))?$/);
  if (m) {
    if (!env.RICO_ADMIN) return json({ error: '還沒設定 RICO_ADMIN' }, 503);
    if (!await isAdmin(request, env, ip, allow)) return json({ error: '密碼不對' }, 403);
    if (!m[1] && request.method === 'GET') {
      const u = new URL(request.url);
      return call('gallery', { op: 'alist', filter: u.searchParams.get('filter') || 'reported', page: Math.max(0, parseInt(u.searchParams.get('page')) || 0) });
    }
    if (m[1] && ID_RE.test(m[1]) && request.method === 'POST') {
      const b = await body() || {};
      return call('gallery', { op: 'aset', id: m[1], hidden: b.hidden, featured: b.featured, clearReports: !!b.clearReports });
    }
    if (m[1] && ID_RE.test(m[1]) && request.method === 'DELETE') return call('gallery', { op: 'del', id: m[1] });
    return new Response('Method not allowed', { status: 405 });
  }

  m = path.match(/^\/api\/ricochet\/levels\/([0-9A-Z]{6})(?:\/(like|play|report|mydel))?$/);
  if (m && ID_RE.test(m[1])) {
    const id = m[1], act = m[2];
    if (!act && request.method === 'GET') { if (!await read()) return json({ error: '等一下再來' }, 429); return call('gallery', { op: 'get', id }); }
    if (!act && request.method === 'DELETE') {
      if (!env.RICO_ADMIN || !await isAdmin(request, env, ip, allow)) return json({ error: 'forbidden' }, 403);
      return call('gallery', { op: 'del', id });
    }
    if (act && request.method === 'POST') {
      if (!await allow('rvote:' + ip, LIMITS.votePerIpHour, 3600e3)) return json({ error: '等一下再來' }, 429);
      const b = await body() || {};
      if (act === 'play') return call('gallery', { op: 'play', id, cleared: !!b.cleared });
      if (!PID_RE.test(b.pid || '')) return json({ error: 'bad pid' }, 400);
      if (act === 'mydel') return call('gallery', { op: 'mydel', id, pid: b.pid });
      const res = await call('gallery', { op: 'vote', id, pid: b.pid, kind: act });
      if (act !== 'report' || !res.ok) return res;
      const j = await res.json(), n = j._notify;
      delete j._notify;
      if (n) {
        const job = notifyReport(env, n, new URL(request.url).origin, day, call, allow);
        if (ctx && ctx.waitUntil) ctx.waitUntil(job); else await job;
      }
      return json(j);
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
