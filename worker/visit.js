// 大廳簡易後台：使用紀錄 /api/visit、管理員查詢 /api/admin/…
//   POST /api/visit  { id, page, mtp, sw, sh, app, plat?, pv?, model?, mob? }
//        每次打開大廳或遊戲（同一台裝置、同一頁 30 分鐘內只送一次，前端在 offline/offline.js）。
//        伺服器記：時間、裝置代號（前端隨機產生，不是任何帳號）、哪一頁、城市／地區／國家（Cloudflare 依連線粗估）、
//        裝置種類（手機／平板／電腦）、系統、瀏覽器、Android 型號（Chrome 才拿得到）、是否從主畫面打開。
//        **不存 IP**、不存完整 User-Agent。紀錄 90 天後自動刪除。
//   GET  /api/admin/visits?days=7&did=…   管理員：最近的紀錄（最多 500 筆）＋這段期間每台裝置的統計
//   POST /api/admin/devices/<代號>  { label }  管理員：幫裝置取名字（例如「客廳 iPad」），空字串＝清掉
//   管理密碼：標頭 x-admin = env.HALL_ADMIN；沒設的話沿用反彈神射手的 env.RICO_ADMIN。同一個 IP 錯 10 次就鎖 15 分鐘（從第一次錯起算）。
// 資料放在 Durable Object VisitLog（SQLite），全站一個物件 'main'。

const DID_RE = /^[a-z2-7]{16}$/;
const PAGE_RE = /^[a-z0-9-]{1,20}$/;
const KEEP = 90 * 86400e3;          // 紀錄留 90 天
const KEEP_DEV = 365 * 86400e3;     // 取過名字的裝置留一年（沒取名的跟著紀錄 90 天）
const LIMITS = { perIpHour: 200, perDay: 30000, list: 500 };

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const clip = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);

// ── 從 User-Agent 和前端提示判斷裝置（只留結果，不存原始字串）──
export function describe(ua, h) {
  ua = String(ua || '');
  const plat = clip(h.plat, 20), pv = clip(h.pv, 20);
  const pvMajor = parseInt(pv) || 0;
  let type = '電腦', os = '其他', browser = '其他';
  const iosV = (ua.match(/OS (\d+)[_.](\d+)/) || []).slice(1, 3).join('.');
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && Number(h.mtp) > 1)) {   // iPadOS 13 起 Safari 假裝自己是 Mac，用觸控點數分辨
    const v = /iPad/.test(ua) ? iosV : (ua.match(/Version\/(\d+\.\d+)/) || [])[1];
    type = '平板'; os = 'iPadOS' + (v ? ' ' + v : '');
  }
  else if (/iPhone|iPod/.test(ua)) { type = '手機'; os = 'iOS' + (iosV ? ' ' + iosV : ''); }
  else if (/Android/.test(ua)) {
    const mobile = typeof h.mob === 'boolean' ? h.mob : /Mobile/.test(ua);
    type = mobile ? '手機' : '平板';
    const v = pvMajor || parseInt((ua.match(/Android (\d+)/) || [])[1]) || 0;
    os = 'Android' + (v && v !== 10 || pvMajor ? ' ' + v : '');     // Chrome 的 UA 一律寫 Android 10，有提示才相信
  }
  else if (/CrOS/.test(ua)) { type = '電腦'; os = 'ChromeOS'; }
  else if (/Windows/.test(ua)) { os = plat === 'Windows' && pvMajor ? (pvMajor >= 13 ? 'Windows 11' : 'Windows 10') : 'Windows'; }
  else if (/Macintosh/.test(ua)) os = 'macOS';
  else if (/Linux/.test(ua)) os = 'Linux';
  if (/Edg(A|iOS)?\//.test(ua)) browser = 'Edge';
  else if (/SamsungBrowser/.test(ua)) browser = 'Samsung 瀏覽器';
  else if (/OPR\/|OPiOS/.test(ua)) browser = 'Opera';
  else if (/FxiOS|Firefox\//.test(ua)) browser = 'Firefox';
  else if (/CriOS|Chrome\//.test(ua)) browser = 'Chrome';
  else if (/Safari\//.test(ua)) browser = 'Safari';
  if (/FBAN|FBAV|Instagram|Line\//.test(ua)) browser += '（App 內）';
  const model = type !== '電腦' && /Android/.test(ua) ? clip(h.model, 40) : '';
  return { type, os, browser, model, app: h.app ? 1 : 0 };
}

export class VisitLog {
  constructor(ctx) {
    this.ctx = ctx; this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS visits(at INTEGER, did TEXT, page TEXT, country TEXT, region TEXT, city TEXT, type TEXT, os TEXT, browser TEXT, model TEXT, app INTEGER)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS visits_at ON visits(at)`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS visits_did ON visits(did, at)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS devices(did TEXT PRIMARY KEY, label TEXT DEFAULT '', first INTEGER, last INTEGER)`);
  }
  rows(q, ...b) { return this.sql.exec(q, ...b).toArray(); }
  async fetch(request) {
    const { op, ...a } = await request.json();
    const now = Date.now();
    if (op === 'add') {
      const day0 = now - now % 86400e3;
      if (this.rows(`SELECT COUNT(*) AS n FROM visits WHERE at >= ?`, day0)[0].n >= LIMITS.perDay) return json({ ok: false }, 429);
      const v = a.v;
      this.sql.exec(`INSERT INTO visits(at, did, page, country, region, city, type, os, browser, model, app) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        now, v.did, v.page, v.country, v.region, v.city, v.type, v.os, v.browser, v.model, v.app);
      this.sql.exec(`INSERT INTO devices(did, first, last) VALUES (?, ?, ?) ON CONFLICT(did) DO UPDATE SET last = excluded.last`, v.did, now, now);
      if (!await this.ctx.storage.getAlarm()) await this.ctx.storage.setAlarm(now + 86400e3);
      return json({ ok: true });
    }
    if (op === 'list') {
      const since = now - a.days * 86400e3;
      const where = a.did ? 'v.at >= ? AND v.did = ?' : 'v.at >= ?', b = a.did ? [since, a.did] : [since];
      const items = this.rows(`SELECT v.at, v.did, v.page, v.country, v.region, v.city, v.type, v.os, v.browser, v.model, v.app, d.label FROM visits v LEFT JOIN devices d ON d.did = v.did WHERE ${where} ORDER BY v.at DESC LIMIT ?`, ...b, LIMITS.list);
      const total = this.rows(`SELECT COUNT(*) AS n FROM visits v WHERE ${where}`, ...b)[0].n;
      // 每台裝置：這段期間幾次、最近一次的位置和裝置資訊
      const devs = this.rows(`SELECT v.did, COUNT(*) AS n, MAX(v.at) AS last, d.label, d.first FROM visits v LEFT JOIN devices d ON d.did = v.did WHERE v.at >= ? GROUP BY v.did ORDER BY last DESC LIMIT 300`, since);
      for (const d of devs) Object.assign(d, this.rows(`SELECT country, region, city, type, os, browser, model, app FROM visits WHERE did = ? ORDER BY at DESC LIMIT 1`, d.did)[0] || {});
      const cities = this.rows(`SELECT country, city, COUNT(*) AS n FROM visits WHERE at >= ? GROUP BY country, city ORDER BY n DESC LIMIT 12`, since);
      return json({ total, items, devices: devs, cities, keepDays: KEEP / 86400e3 });
    }
    if (op === 'label') {
      const r = this.rows(`SELECT did FROM devices WHERE did = ?`, a.did);
      if (!r.length) return json({ error: '找不到這台裝置' }, 404);
      this.sql.exec(`UPDATE devices SET label = ? WHERE did = ?`, a.label, a.did);
      return json({ ok: true });
    }
    return json({ error: 'bad op' }, 400);
  }
  async alarm() {
    const now = Date.now();
    this.sql.exec(`DELETE FROM visits WHERE at < ?`, now - KEEP);
    this.sql.exec(`DELETE FROM devices WHERE last < ? AND (label = '' OR last < ?)`, now - KEEP, now - KEEP_DEV);
    if (this.rows(`SELECT COUNT(*) AS n FROM devices`)[0].n) await this.ctx.storage.setAlarm(now + 86400e3);
  }
}

// 管理員密碼比對（固定時間比較）；同一個 IP 15 分鐘內錯 10 次就先鎖住，從第一次錯起算 15 分鐘解開
// key 前綴在 2026-12-22 從 hadmin: 換成 hlock:，上線時順便清掉當時一小時的舊鎖
const LOCK_MS = 15 * 60e3;
// 回 'ok'、'bad'（密碼不對）或 'locked'（錯太多次，先鎖住）
async function isAdmin(request, secret, ip, allow) {
  const key = 'hlock:' + ip;
  if (!await allow(key, 9, LOCK_MS, 0)) return 'locked';
  const enc = new TextEncoder(), dig = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
  const a = await dig(request.headers.get('x-admin') || ''), b = await dig(secret);
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  if (diff === 0) return 'ok';
  await allow(key, 1e6, LOCK_MS, 1);
  return 'bad';
}

export async function handleVisit(request, env, path, allow) {
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const call = (body) => env.VISIT_LOG.get(env.VISIT_LOG.idFromName('main')).fetch('https://visit/', { method: 'POST', body: JSON.stringify(body) });
  const body = async () => { try { const t = await request.text(); return t.length < 2000 ? JSON.parse(t) : null; } catch { return null; } };

  if (path === '/api/visit') {
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    const h = await body();
    if (!h || !DID_RE.test(h.id || '') || !PAGE_RE.test(h.page || '')) return json({ error: 'bad request' }, 400);
    if (!await allow('visit:' + ip, LIMITS.perIpHour, 3600e3)) return json({ ok: false }, 429);
    const cf = request.cf || {};
    const v = { did: h.id, page: h.page, country: clip(cf.country, 4), region: clip(cf.region, 40), city: clip(cf.city, 40), ...describe(request.headers.get('user-agent'), h) };
    return call({ op: 'add', v });
  }

  const secret = env.HALL_ADMIN || env.RICO_ADMIN;
  if (!secret) return json({ error: '還沒設定管理密碼（HALL_ADMIN）' }, 503);
  const who = await isAdmin(request, secret, ip, allow);
  if (who === 'locked') return json({ error: '錯太多次了，先鎖 15 分鐘', locked: true }, 403);
  if (who !== 'ok') return json({ error: '密碼不對' }, 403);
  if (path === '/api/admin/visits' && request.method === 'GET') {
    const u = new URL(request.url);
    const days = Math.max(1, Math.min(90, parseInt(u.searchParams.get('days')) || 7));
    const did = u.searchParams.get('did') || '';
    return call({ op: 'list', days, did: DID_RE.test(did) ? did : '' });
  }
  const m = path.match(/^\/api\/admin\/devices\/([a-z2-7]{16})$/);
  if (m && request.method === 'POST') {
    const b = await body() || {};
    return call({ op: 'label', did: m[1], label: clip(b.label, 20) });
  }
  return new Response('Not found', { status: 404 });
}
