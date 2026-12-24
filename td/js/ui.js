'use strict';
// 守塔奇兵：介面（面板、選單、結算畫面）。用到 main.js 的 App。
const $ = id => document.getElementById(id);
const fmt = n => n >= 100 ? String(Math.round(n)) : n >= 10 ? n.toFixed(0) : n.toFixed(1).replace(/\.0$/, '');
const pct = f => Math.round(f * 100) + '%';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ───────── 星星與進度 ─────────
const Prog = {
  rec(i) { return Store.data.levels[i] || null; },
  levelStars(i) { const r = this.rec(i); return r ? (r.stars || 0) + (r.hard ? 2 : 0) : 0; },
  chalStars(i) { const c = Store.data.chal[i]; return c ? CHAL_ORDER.filter(k => c[k]).length : 0; },
  endlessStars(i) { return Math.min(5, Math.floor((Store.data.endless[i] || 0) / 10)); },
  heroicStars(i) { return Store.data.heroic[i] ? 2 : 0; },
  total() { let n = 0; for (let i = 0; i < LEVELS.length; i++) n += this.levelStars(i) + this.endlessStars(i) + this.chalStars(i) + this.heroicStars(i); return n; },
  max() { return LEVELS.length * 15; },
  actOf(i) { return LEVELS[i].act || 0; },
  actOpen(a) { return a === 0 || this.cleared() >= ACT_OPEN[a]; },
  spent() { let n = 0; for (const m of META) { const r = Store.data.meta[m.id] || 0; for (let i = 0; i < r; i++) n += m.cost[i]; } return n; },
  avail() { return this.total() - this.spent(); },
  cleared() { let c = 0; for (let i = 0; i < LEVELS.length; i++) if (this.rec(i) && this.rec(i).stars) c = i + 1; return c; },
  unlocked(i) { return i === 0 || !!(this.rec(i - 1) && this.rec(i - 1).stars); },
  endlessOk(i) { return this.cleared() > ENDLESS_UNLOCK && !!(this.rec(i) && this.rec(i).stars); },
};

// ───────── 每週挑戰 ─────────
// 每週一（台灣時間 08:00 = UTC 00:00）換一次：地圖、可用的塔、兩個詞綴都由週數決定，大家玩到的一樣
const Weekly = {
  EPOCH: Date.UTC(2026, 0, 5),
  week(t) { return Math.floor(((t || Date.now()) - this.EPOCH) / 6048e5); },
  rules(w) {
    w = w === undefined ? this.week() : w;
    const r = mkRng(w * 7919 + 13), li = Math.floor(r() * (w >= 43 ? LEVELS.length : 20)); // 第三章從第 43 週（2026-11-02）起加入輪替，本週的地圖不變
    const aa = ['arrow', 'magic', 'sniper', 'frost'], out = [aa[Math.floor(r() * aa.length)]];
    const pool = TOWER_ORDER.filter(k => k !== out[0] && k !== 'mine');
    while (out.length < WEEKLY.towers) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    out.sort((a, b) => TOWER_ORDER.indexOf(a) - TOWER_ORDER.indexOf(b));
    const mp = ['swift', 'armored', 'warded', 'regen', 'horde', 'shielded'], mods = [];
    while (mods.length < WEEKLY.mods) { const k = mp[Math.floor(r() * mp.length)]; if (!mods.includes(k)) mods.push(k); }
    return { w, li, towers: out, mods };
  },
  endsIn() { return this.EPOCH + (this.week() + 1) * 6048e5 - Date.now(); },
  open() { return Prog.cleared() >= WEEKLY.unlock; },
  score(G, cleared) { return cleared * 1000 + G.stats.kills * 5 + Math.max(0, G.lives) * 20; },
  rec(w) { const D = Store.data.weekly[w === undefined ? this.week() : w]; return D && Array.isArray(D.best) ? D : { best: [], plays: 0 }; },
  record(score, cleared) {
    const w = this.week(), D = Store.data.weekly, rec = D[w] = this.rec(w), d = Date.now();
    rec.plays = (rec.plays || 0) + 1;
    rec.best.push({ s: score, w: cleared, d });
    rec.best.sort((a, b) => b.s - a.s); rec.best = rec.best.slice(0, 5);
    // 只留最近 8 週
    for (const k of Object.keys(D)) if (+k < w - 8) delete D[k];
    return rec.best.findIndex(b => b.d === d);
  },
};

// ───────── 英雄（存檔、選擇） ─────────
const HeroUI = {
  rec(id) { const r = Store.data.heroes[id]; return r && typeof r.xp === 'number' && isFinite(r.xp) ? r : { xp: 0 }; },
  unlocked(id) { return HEROES[id].unlock <= Prog.cleared(); },
  current() { const h = Store.data.hero; return HEROES[h] && this.unlocked(h) ? h : 'knight'; },
  level(id) { return heroLevel(this.rec(id).xp); },
  skillDesc(id, sk) { return sk.desc; },
  icons: {},
  skillIcon(id) {
    if (this.icons[id]) return this.icons[id];
    const S = 64, c = document.createElement('canvas'); c.width = S; c.height = S; const x = c.getContext('2d');
    x.lineCap = 'round'; x.lineJoin = 'round';
    const glow = (col) => { x.shadowColor = col; x.shadowBlur = 8; };
    if (id === 'whirl') {
      glow('#9fd0ff'); x.strokeStyle = '#cfe8ff'; x.lineWidth = 5; x.beginPath(); x.arc(32, 32, 22, 0.3, 5.2); x.stroke();
      x.shadowBlur = 0; x.save(); x.translate(32, 32); x.rotate(-0.8); x.fillStyle = '#e8eef8'; x.fillRect(-3, -26, 6, 34); x.fillStyle = '#f2c14e'; x.fillRect(-9, 6, 18, 5); x.fillStyle = '#6a4a2a'; x.fillRect(-2.5, 11, 5, 10); x.restore();
    } else if (id === 'wall') {
      glow('#ffd36b'); x.fillStyle = '#f2c14e'; x.beginPath(); x.moveTo(14, 12); x.lineTo(50, 12); x.lineTo(50, 32); x.quadraticCurveTo(48, 50, 32, 58); x.quadraticCurveTo(16, 50, 14, 32); x.closePath(); x.fill();
      x.shadowBlur = 0; x.fillStyle = '#3a68d8'; x.beginPath(); x.moveTo(20, 18); x.lineTo(44, 18); x.lineTo(44, 32); x.quadraticCurveTo(32, 50, 20, 32); x.closePath(); x.fill(); Gfx.star(x, 32, 29, 8, '#ffe9a0', false);
    } else if (id === 'rain') {
      for (let i = 0; i < 4; i++) { const ax = 14 + i * 12, ay = 10 + (i % 2) * 10; x.strokeStyle = '#a8784a'; x.lineWidth = 3; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax, ay + 26); x.stroke(); x.fillStyle = '#e8eef8'; x.beginPath(); x.moveTo(ax - 5, ay + 24); x.lineTo(ax + 5, ay + 24); x.lineTo(ax, ay + 33); x.closePath(); x.fill(); }
      glow('#ffd36b'); x.strokeStyle = 'rgba(255,220,140,.8)'; x.lineWidth = 2; x.beginPath(); x.ellipse(32, 54, 24, 6, 0, 0, 7); x.stroke();
    } else if (id === 'pierce') {
      glow('#ffe9a0'); x.strokeStyle = 'rgba(255,233,160,.8)'; x.lineWidth = 9; x.beginPath(); x.moveTo(6, 52); x.lineTo(46, 18); x.stroke();
      x.shadowBlur = 0; x.strokeStyle = '#6b4a2a'; x.lineWidth = 4; x.beginPath(); x.moveTo(12, 48); x.lineTo(46, 18); x.stroke(); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(58, 8); x.lineTo(40, 16); x.lineTo(48, 24); x.closePath(); x.fill();
    } else if (id === 'nova') {
      glow('#7fe0ff'); x.strokeStyle = '#dff8ff'; x.lineWidth = 4;
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x.beginPath(); x.moveTo(32, 32); x.lineTo(32 + Math.cos(a) * 24, 32 + Math.sin(a) * 24); x.stroke(); }
      x.lineWidth = 3; x.beginPath(); x.arc(32, 32, 27, 0, 7); x.stroke();
    } else {
      glow('#bfe0ff'); x.fillStyle = '#fff3a0'; x.beginPath(); x.moveTo(36, 4); x.lineTo(18, 34); x.lineTo(30, 34); x.lineTo(24, 60); x.lineTo(46, 26); x.lineTo(34, 26); x.lineTo(42, 4); x.closePath(); x.fill();
    }
    return (this.icons[id] = c.toDataURL());
  },
};

const UI = (() => {
  let lastPanelKey = '', lastPv = '', msg = null, msgT = 0;
  const hudCache = {};
  function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
  function say(html, sec) { msg = html; msgT = sec || 2.5; lastTipHtml = ''; }

  // ───────── 技能圖示 ─────────
  function skillIcon(kind) { return skillCanvas(kind).toDataURL(); }
  function skillCanvas(kind) {
    const c = document.createElement('canvas'), S = 72; c.width = S; c.height = S;
    const x = c.getContext('2d');
    if (kind === 'meteor') {
      const g = x.createLinearGradient(10, 10, 50, 50); g.addColorStop(0, 'rgba(255,220,120,0)'); g.addColorStop(1, '#ff9a3c');
      x.fillStyle = g; x.beginPath(); x.moveTo(8, 6); x.lineTo(46, 32); x.lineTo(32, 46); x.closePath(); x.fill();
      x.shadowColor = '#ff7a2a'; x.shadowBlur = 12;
      x.fillStyle = '#ff6a2a'; x.beginPath(); x.arc(44, 44, 16, 0, 7); x.fill();
      x.fillStyle = '#ffd36b'; x.beginPath(); x.arc(40, 40, 8, 0, 7); x.fill();
    } else {
      x.strokeStyle = '#dff8ff'; x.lineWidth = 5; x.lineCap = 'round'; x.shadowColor = '#7fe0ff'; x.shadowBlur = 10;
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3, cx = 36, cy = 36;
        x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26);
        const mx = cx + Math.cos(a) * 16, my = cy + Math.sin(a) * 16;
        x.moveTo(mx, my); x.lineTo(mx + Math.cos(a + 0.7) * 8, my + Math.sin(a + 0.7) * 8);
        x.moveTo(mx, my); x.lineTo(mx + Math.cos(a - 0.7) * 8, my + Math.sin(a - 0.7) * 8);
        x.stroke();
      }
    }
    return c;
  }

  // ───────── 商店 ─────────
  function buildShop() {
    const box = $('shop'); box.innerHTML = '';
    for (const k of TOWER_ORDER) {
      const d = TOWERS[k];
      const b = document.createElement('button');
      b.className = 'tb'; b.dataset.k = k;
      b.innerHTML = `<kbd>${d.key}</kbd><img alt="" src="${Render.icon('tower', k, 0)}"><span class="nm">${d.name}</span><span class="pr"><i></i><em>${d.tiers[0].cost}</em></span>`;
      b.addEventListener('click', () => App.shopTap(k));
      b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') App.shopHover(k); });
      b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') App.shopHover(null); });
      box.appendChild(b);
    }
  }
  function refreshShop(G) {
    for (const b of $('shop').children) {
      const k = b.dataset.k, d = TOWERS[k];
      const locked = !G.towersAvail.includes(k);
      const cost = tierCost(G, k, 0);
      b.classList.toggle('locked', locked);
      b.classList.toggle('poor', !locked && G.gold < cost);
      b.classList.toggle('sel', App.ui.armed === k || App.ui.pending === k);
      const em = b.querySelector('.pr');
      const want = locked ? (App.portrait ? `🔒${d.unlock + 1}關` : `第 ${d.unlock + 1} 關解鎖`) : '<i></i><em>' + cost + '</em>';
      if (em._w !== want) { em._w = want; em.innerHTML = want; }
    }
  }

  // ───────── 塔資訊 ─────────
  function statList(G, t, st) {
    const k = t.k, out = [];
    if (k === 'barracks') {
      out.push(['士兵', st.n + ' 名']); out.push(['生命', Math.round(st.hp)]); out.push(['傷害', fmt(st.dmg)]); out.push(['護甲', pct(st.armor)]); out.push(['重生', st.resp + '秒']);
      if (st.leech) out.push(['吸血', pct(st.leech)]);
      out.push(['集結範圍', st.range.toFixed(1)]);
      return out;
    }
    if (k === 'alchemy') {
      out.push(['每秒毒傷', fmt(st.dmg)]); out.push(['毒池', st.pool.toFixed(1) + ' 格']); out.push(['持續', st.poolT.toFixed(1) + '秒']); out.push(['射程', st.range.toFixed(1)]);
      if (st.corrode) out.push(['腐蝕護甲', '-' + pct(st.corrode)]);
      if (st.spread) out.push(['毒霧擴散', '']);
      out.push(['無視護甲', '']); out.push(['只打地面', '']);
      return out;
    }
    if (k === 'banner') {
      out.push(['傷害加成', '+' + pct(st.buffDmg + G.M.banner)]);
      if (st.buffRange) out.push(['射程加成', '+' + pct(st.buffRange)]);
      if (st.buffRate) out.push(['攻速加成', '+' + pct(st.buffRate)]);
      out.push(['範圍', st.range.toFixed(1)]);
      if (st.giveAir) out.push(['砲塔可打空中', '']);
      return out;
    }
    if (k === 'mine') {
      out.push(['每波', '+' + Math.round(st.gold * G.M.mine)]);
      if (st.interest) out.push(['利息', pct(st.interest)]);
      return out;
    }
    let dmg = fmt(st.dmg);
    if (st.multi) dmg += ' ×' + st.multi;
    if (st.missiles) dmg += ' ×' + st.missiles;
    out.push(['傷害', dmg]);
    out.push(['每秒', st.rate.toFixed(2).replace(/0$/, '')]);
    out.push(['射程', st.range.toFixed(1)]);
    if (st.splash && !st.aura) out.push(['爆炸', st.splash.toFixed(1)]);
    if (st.slow) out.push(['減速', pct(st.slow)]);
    if (st.chain) out.push(['連鎖', st.chain]);
    if (st.crit) out.push(['暴擊', pct(st.crit)]);
    if (st.pierce) out.push(['穿甲', pct(st.pierce)]);
    if (!st.air) out.push(['只打地面', '']);
    return out;
  }
  function diffText(G, t, next) {
    const cur = t.st, k = t.k, parts = [];
    const nst = Object.assign({}, next);
    const M = G.M;
    if (nst.dmg && cur.dmg) { const nd = nst.dmg * M.dmg[k] * (1 + t.buff.dmg); parts.push(`傷害 ${fmt(cur.dmg)}→${fmt(nd)}`); }
    if (nst.rate && cur.rate && Math.abs(nst.rate * (1 + t.buff.rate) - cur.rate) > 0.01) parts.push(`攻速 ${cur.rate.toFixed(2).replace(/0$/, '')}→${(nst.rate * (1 + t.buff.rate)).toFixed(2).replace(/0$/, '')}`);
    const nr = nst.range * M.range * (1 + t.buff.range);
    if (Math.abs(nr - cur.range) > 0.05) parts.push(`射程 ${cur.range.toFixed(1)}→${nr.toFixed(1)}`);
    if (nst.slow && cur.slow && nst.slow !== cur.slow) parts.push(`減速 ${pct(cur.slow)}→${pct(nst.slow)}`);
    if (nst.buffDmg !== undefined) parts.push(`加成 ${pct(cur.buffDmg + M.banner)}→${pct(nst.buffDmg + M.banner)}`);
    if (nst.gold) parts.push(`每波 ${Math.round(cur.gold * M.mine)}→${Math.round(nst.gold * M.mine)}`);
    if (k === 'barracks') { if (nst.n && nst.n !== cur.n) parts.push(`士兵 ${cur.n}→${nst.n}`); if (nst.hp) parts.push(`生命 ${Math.round(cur.hp)}→${Math.round(nst.hp * M.troopHp)}`); }
    if (k === 'alchemy' && nst.pool && nst.pool !== cur.pool) parts.push(`毒池 ${cur.pool.toFixed(1)}→${nst.pool.toFixed(1)}`);
    if (nst.splash && cur.splash && nst.splash !== cur.splash && k === 'cannon') parts.push(`爆炸 ${cur.splash.toFixed(1)}→${(nst.splash * M.splash).toFixed(1)}`);
    return parts.join('、');
  }
  function buildInfo(G, t) {
    const d = TOWERS[t.k], st = t.st;
    const name = t.tier === 3 ? d.spec[t.spec].name : d.name;
    const lvl = t.tier === 3 ? '專精' : 'Lv ' + (t.tier + 1);
    let h = `<div class="ti-head"><img alt="" src="${Render.icon('tower', t.k, t.tier, t.spec)}"><div class="ti-name"><b>${esc(name)}</b><span>${lvl}${d.support ? '' : ` · 擊倒 ${t.kills}`}</span></div><button class="ti-x" data-act="close" aria-label="關閉">✕</button></div>`;
    h += '<div class="ti-stats">' + statList(G, t, st).map(([a, b]) => `<span>${a}${b !== '' ? ' <b>' + b + '</b>' : ''}</span>`).join('') + '</div>';
    if (t.tier < 2) {
      const nx = d.tiers[t.tier + 1], c = upCost(G, t);
      h += `<div class="ti-ups"><button class="up" data-act="up" data-spec="-1" data-cost="${c}"><b>升級到 Lv ${t.tier + 2}</b><small>${diffText(G, t, nx) || '全面強化'}</small><span class="pr">${c}</span></button></div>`;
    } else if (t.tier === 2) {
      h += '<div class="ti-ups two">' + d.spec.map((sp, i) => {
        const c = upCost(G, t, i);
        return `<button class="up spec" data-act="up" data-spec="${i}" data-cost="${c}"><b>${sp.name}</b><small>${esc(sp.desc)}</small><span class="pr">${c}</span></button>`;
      }).join('') + '</div>';
    } else {
      h += `<div class="ti-ups"><div class="maxed">${esc(d.spec[t.spec].desc)}<br>已經是最強的型態了</div></div>`;
    }
    h += '<div class="ti-row">';
    if (d.troops) h += `<div class="ti-note" style="flex:1">點<b>道路</b>移動集結點（${t.st.range.toFixed(1)} 格內）</div>`;
    else if (!d.support) h += '<div class="modes">' + TARGET_MODES.map(([m, n]) => `<button data-act="mode" data-mode="${m}" class="${t.mode === m ? 'on' : ''}">${n}</button>`).join('') + '</div>';
    else h += `<div class="ti-note" style="flex:1">${esc(d.desc)}</div>`;
    h += `<button class="sell" data-act="sell">賣出 <b>+${sellValue(G, t)}</b></button></div>`;
    if (!d.support) h += `<div class="ti-note">${esc(d.desc)}</div>`;
    const box = $('info'); box.innerHTML = h;
  }
  function refreshInfo(G, t) {
    for (const b of $('info').querySelectorAll('.up')) b.classList.toggle('poor', G.gold < +b.dataset.cost);
    const sb = $('info').querySelector('.sell b'); if (sb) { const v = '+' + sellValue(G, t); if (sb.textContent !== v) sb.textContent = v; }
  }

  // ───────── 英雄資訊 ─────────
  function buildHeroInfo(G, H) {
    const d = H.d, L = heroLevel(H.xp);
    let h = `<div class="ti-head"><img alt="" src="${HeroArt.portrait(H.id, 96)}" class="hp-img"><div class="ti-name"><b>${esc(d.name)} · ${esc(d.title)}</b><span>英雄 Lv ${H.lv} · 擊倒 ${H.kills}</span></div><button class="ti-x" data-act="close" aria-label="關閉">✕</button></div>`;
    h += `<div class="hbars"><div class="hbar hp"><i></i><span></span></div><div class="hbar xp"><i></i><span></span></div></div>`;
    const st = [['傷害', fmt(H.dmg)], ['每秒', d.rate], [d.atk === 'melee' ? '近戰' : '射程', d.atk === 'melee' ? '' : d.range]];
    if (d.armor) st.push(['護甲', pct(d.armor)]); if (d.mres) st.push(['抗魔', pct(d.mres)]);
    if (d.block) st.push(['擋住', H.block + ' 個']); if (d.air) st.push(['可打空中', '']);
    h += '<div class="ti-stats">' + st.map(([a, b]) => `<span>${a}${b !== '' ? ' <b>' + b + '</b>' : ''}</span>`).join('') + '</div>';
    h += '<div class="hsk">' + d.skills.map((sk, i) => {
      const on = H.lv >= sk.lv;
      return `<button class="hs${on ? '' : ' locked'}" data-act="hcast" data-i="${i}" ${on ? '' : 'disabled'}><span class="hs-ic"><img alt="" src="${HeroUI.skillIcon(sk.id)}"><i class="hs-cd"></i><em></em></span><span class="hs-t"><b>${esc(sk.name)}</b><small>${on ? esc(sk.desc) : `英雄 Lv ${sk.lv} 學會`}</small></span></button>`;
    }).join('') + '</div>';
    h += `<div class="ti-note">點<b>道路</b>上的位置，${esc(d.name)}就會走過去。技能好了會自動施放，也可以手動按。</div>`;
    $('info').innerHTML = h; void L;
  }
  function refreshHeroInfo(G, H) {
    const box = $('info');
    const hp = box.querySelector('.hbar.hp'), xp = box.querySelector('.hbar.xp');
    const nm = box.querySelector('.ti-name span'); if (nm) { const t = `英雄 Lv ${H.lv} · 擊倒 ${H.kills}`; if (nm.textContent !== t) nm.textContent = t; }
    if (hp) { hp.firstChild.style.width = (H.hp / H.maxHp * 100).toFixed(1) + '%'; const t = H.dead ? `重生 ${Math.ceil(H.respT)} 秒` : `生命 ${Math.ceil(H.hp)}/${H.maxHp}`; if (hp.lastChild.textContent !== t) hp.lastChild.textContent = t; }
    if (xp) { const L = heroLevel(H.xp); xp.firstChild.style.width = (L.need ? L.xp / L.need * 100 : 100).toFixed(1) + '%'; const t = L.need ? `經驗 ${Math.floor(L.xp)}/${L.need}` : '已達最高等級'; if (xp.lastChild.textContent !== t) xp.lastChild.textContent = t; }
    box.querySelectorAll('.hs').forEach((b, i) => {
      const sk = H.d.skills[i], cd = Math.max(0, H.sk[i]);
      b.style.setProperty('--cd', H.lv >= sk.lv ? (cd / sk.cd).toFixed(3) : 1);
      const em = b.querySelector('em'), t = H.lv >= sk.lv && cd > 0 ? String(Math.ceil(cd)) : '';
      if (em.textContent !== t) em.textContent = t;
      b.classList.toggle('ready', H.lv >= sk.lv && cd <= 0 && !H.dead);
    });
  }
  function tickHeroBtn(G) {
    const el = $('skHero'), H = G.hero;
    el.hidden = !H; if (!H) return;
    const img = el.querySelector('img');
    if (img._id !== H.id) { img._id = H.id; img.src = HeroArt.portrait(H.id, 96); }
    el.classList.toggle('dead', H.dead); el.classList.toggle('sel', !!App.ui.selHero);
    el.style.setProperty('--hp', H.dead ? (1 - H.respT / H.d.respawn).toFixed(3) : (H.hp / H.maxHp).toFixed(3));
    const t = H.dead ? String(Math.ceil(H.respT)) : 'Lv' + H.lv, cn = el.querySelector('.cdn');
    if (cn.textContent !== t) cn.textContent = t;
  }

  // ───────── 下一波預覽 ─────────
  function seenBefore(G, k, upto) {
    for (let i = 0; i < upto; i++) if (G.waves[i] && G.waves[i].groups.some(g => g.k === k)) return true;
    return false;
  }
  function refreshPreview(G) {
    const info = nextWaveInfo(G);
    App.ui.nextInfo = info;
    const key = info ? info.n + ':' + G.li + ':' + G.endless : 'none' + G.wave;
    if (key === lastPv) return;
    lastPv = key;
    const box = $('pv');
    if (!info) { box.innerHTML = `<div class="lb">最後一波<b>撐住！</b></div>`; return; }
    let h = `<div class="lb">下一波<b>${info.n + 1}${G.endless ? '' : '/' + G.nWaves}</b></div>`;
    for (const [k, n] of Object.entries(info.sum)) {
      const isNew = !G.endless && !seenBefore(G, k, info.n);
      h += `<span class="en${ENEMIES[k].boss ? ' boss' : ''}${isNew ? ' new' : ''}" data-k="${k}"><img alt="" src="${Render.icon('enemy', k)}"><span>${n > 1 ? '×' + n : ''}</span></span>`;
    }
    box.innerHTML = h;
  }

  // ───────── 提示列 ─────────
  let lastTipHtml = '';
  function tipHtml(G) {
    const ui = App.ui;
    if (msg && msgT > 0) return msg;
    if (ui.aiming) return '點地圖選隕石落下的位置。<b>再按一次</b>技能鈕取消。';
    const k = ui.pending || ui.armed;
    if (k) {
      const d = TOWERS[k];
      return `<b>${d.name}</b>：${ui.pending ? '再點一次就蓋好。' : '點空地建造。'}${esc(d.desc)}`;
    }
    if (ui.selTile) return '選一座塔蓋在這裡。';
    if (ui.selHero) return '';
    if (ui.selTower) return '';
    if (G.li === 0 && !G.endless && G.wave < 1) {
      if (!G.towers.length) return '點路旁的<b>空草地</b>，再選一座塔來蓋。';
      if (G.state === 'ready') return '準備好就按右邊的<b>開始</b>，或點地圖上閃爍的骷髏。';
    }
    const info = ui.nextInfo;
    if (info && !G.endless) {
      for (const k of Object.keys(info.sum)) if (!seenBefore(G, k, info.n)) return `<b>新敵人 · ${ENEMIES[k].name}</b>：${esc(ENEMIES[k].desc)}`;
    }
    if (G.endless && G.mod) return `<b>詞綴 · ${ENDLESS_MODS[G.mod].name}</b>：${ENDLESS_MODS[G.mod].desc}`;
    if (G.weekly && G.wave < 1) return `<b>每週挑戰</b>：${G.weekly.mods.map(k => HEROIC_MODS[k].name + '（' + HEROIC_MODS[k].desc + '）').join('、')}`;
    if (G.heroic && G.wave < 1) return `<b>菁英模式</b>：${G.L.heroic.map(k => HEROIC_MODS[k].name + '（' + HEROIC_MODS[k].desc + '）').join('、')}`;
    if (G.chal && G.wave < 1) return `<b>挑戰 · ${CHALLENGES[G.chal].name}</b>：${G.chal === 'limit' ? '只能用 ' + G.L.limit.map(k => TOWERS[k].name).join('、') : CHALLENGES[G.chal].desc}`;
    if (G.state === 'run' && G.nextT !== null && G.wave < G.nWaves - 1) return `提早叫下一波可以多拿 <b>${earlyBonus(G)}</b> 金幣。`;
    return '點塔可以升級、換目標或賣掉。';
  }

  // ───────── 每一幀 ─────────
  let lastLives = null, lastGold = null;
  function tick(G, dt) {
    if (msgT > 0) { msgT -= dt; if (msgT <= 0) { msg = null; lastTipHtml = ''; } }
    setText('hLives', String(G.lives));
    setText('hGold', String(Math.floor(G.gold)));
    setText('hWave', G.endless ? String(Math.max(0, G.wave + 1)) : `${Math.max(0, G.wave + 1)}/${G.nWaves}`);
    if (lastLives !== null && G.lives < lastLives) { const c = $('cLives'); c.classList.remove('hurt'); void c.offsetWidth; c.classList.add('hurt'); }
    if (lastGold !== null && G.gold >= lastGold + 20) { const c = $('cGold'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
    lastLives = G.lives; lastGold = G.gold;
    // 技能
    for (const [id, key] of [['skMeteor', 'meteor'], ['skFreeze', 'freeze']]) {
      const s = G.skills[key], el = $(id);
      el.classList.toggle('locked', !s.on);
      el.classList.toggle('aim', key === 'meteor' && App.ui.aiming);
      el.classList.toggle('ready', s.on && s.cd <= 0 && G.state === 'run');
      el.style.setProperty('--cd', s.on ? (s.cd / s.max).toFixed(3) : 1);
      const t = s.on && s.cd > 0 ? String(Math.ceil(s.cd)) : '';
      const cn = el.querySelector('.cdn'); if (cn.textContent !== t) cn.textContent = t;
    }
    // 下一波按鈕
    const nb = $('bNext');
    let lbl, dis = false, go = false;
    if (G.state === 'ready') { lbl = '開始！<small>第 1 波</small>'; go = true; }
    else if (G.state !== 'run') { lbl = G.state === 'won' ? '勝利' : '失守'; dis = true; }
    else if (G.nextT !== null && G.wave < G.nWaves - 1) { lbl = `下一波<small>+${earlyBonus(G)} · ${Math.ceil(G.nextT)}秒</small>`; }
    else if (G.wave >= G.nWaves - 1) { lbl = '最後一波'; dis = true; }
    else { lbl = `第 ${G.wave + 1} 波<small>出兵中</small>`; dis = true; }
    if (nb._l !== lbl) { nb._l = lbl; nb.innerHTML = lbl; }
    nb.disabled = dis; nb.classList.toggle('go', go);
    // 速度
    setText('bSpeed', App.speed + '×');
    $('bSpeed').classList.toggle('on', App.speed > 1);
    refreshPreview(G);
    // 面板
    const t = App.ui.selTower, H = App.ui.selHero && G.hero ? G.hero : null;
    if (G.hero && G.hero.dead && App.ui.selHero) App.ui.selHero = false;
    const key = H ? 'h' + H.lv + ':' + H.dead : t ? 't' + t.id + ':' + t.tier + ':' + t.mode + ':' + G.towers.length : 'shop';
    if (key !== lastPanelKey) {
      lastPanelKey = key;
      $('shop').hidden = !!(t || H); $('info').hidden = !(t || H);
      $('info').classList.toggle('hinfo', !!H);
      if (H) buildHeroInfo(G, H); else if (t) buildInfo(G, t);
    }
    if (H) refreshHeroInfo(G, H); else if (t) refreshInfo(G, t); else refreshShop(G);
    tickHeroBtn(G);
    const th = tipHtml(G);
    if (th !== lastTipHtml) { lastTipHtml = th; $('tip').innerHTML = th; }
    Guide.tick(G);
  }
  function resetPanel() { lastPanelKey = ''; lastPv = ''; lastTipHtml = ''; msg = null; lastLives = null; lastGold = null; }

  // ───────── 選單層 ─────────
  const OVS = ['ovTitle', 'ovLevels', 'ovBrief', 'ovMeta', 'ovPause', 'ovResult', 'ovHelp', 'ovCodex', 'ovWeekly', 'ovRush', 'ovStory'];
  function show(...ids) { for (const o of OVS) $(o).hidden = !ids.includes(o); }
  function syncToggles() {
    for (const b of document.querySelectorAll('.tog')) {
      const on = !!Store.data[b.dataset.opt];
      b.classList.toggle('on', on); b.querySelector('b').textContent = on ? '開' : '關';
    }
  }
  function starsHtml(n, max) { let h = ''; for (let i = 0; i < (max || 3); i++) h += `<span class="${i < n ? 'on' : ''}">★</span>`; return h; }

  function levels() {
    $('lStars').textContent = `★ ${Prog.total()} / ${Prog.max()}`;
    if (App.act === undefined) App.act = Prog.cleared() >= ACT_OPEN[2] ? 2 : Prog.cleared() >= ACT_OPEN[1] ? 1 : 0;
    const act = App.act;
    for (const b of $('lActs').children) { const a = +b.dataset.a; b.classList.toggle('on', a === act); b.classList.toggle('lock', !Prog.actOpen(a)); }
    $('lWeekly').classList.toggle('lock', !Weekly.open()); $('lWeekly').classList.toggle('fresh', Weekly.open() && !Weekly.rec().plays);
    const box = $('wmap'); box.innerHTML = '';
    const w = Math.max(200, box.clientWidth), h = Math.max(200, box.clientHeight);
    const m = WorldMap.draw(w, h, act);
    box.appendChild(m.canvas);
    const idx = LEVELS.map((L, i) => i).filter(i => Prog.actOf(i) === act);
    let cur = LEVELS.findIndex((L, i) => Prog.unlocked(i) && !(Prog.rec(i) && Prog.rec(i).stars));
    idx.forEach((i, j) => {
      const L = LEVELS[i];
      const ok = Prog.unlocked(i), r = Prog.rec(i);
      const b = document.createElement('button');
      b.className = 'wnode' + (ok ? '' : ' locked') + (i === cur ? ' cur' : '') + (r && r.stars ? ' done' : '') + (Store.data.heroic[i] ? ' hero' : '');
      b.style.left = m.pts[j][0] + 'px'; b.style.top = m.pts[j][1] + 'px';
      const eb = Prog.endlessOk(i) ? `<em class="inf">${Store.data.endless[i] ? '無盡 ' + Store.data.endless[i] + ' 波' : '無盡模式'}</em>` : '';
      b.innerHTML = `<span class="wn-num">${ok ? i + 1 : '🔒'}</span><span class="wn-lbl"><b>${L.name}</b><span class="stars">${starsHtml(r ? r.stars : 0)}</span>${r && r.hard ? '<em>困難</em>' : ''}${Store.data.heroic[i] ? '<em class="hr">英雄</em>' : ''}${Prog.chalStars(i) ? `<em class="ch">挑戰 ${Prog.chalStars(i)}/3</em>` : ''}${eb}</span>${i === cur ? '<i class="wn-flag"></i>' : ''}`;
      b.setAttribute('aria-label', `第 ${i + 1} 關 ${L.name}${ok ? '' : '（尚未解鎖）'}`);
      if (ok) b.addEventListener('click', () => { Snd.sfx('click'); brief(i); });
      else b.addEventListener('click', () => Snd.sfx('deny'));
      box.appendChild(b);
      if (i === cur) requestAnimationFrame(() => { try { const ov = $('ovLevels'); if (ov.scrollHeight > ov.clientHeight + 20) b.scrollIntoView({ block: 'center' }); } catch (e) { /* 舊瀏覽器 */ } });
    });
    if (!Prog.actOpen(act)) { const d = document.createElement('div'); d.className = 'actlock'; d.innerHTML = act === 2 ? '<b>第三章 · 霜火北境</b><span>打贏第 20 關「暮光王座」之後開啟</span>' : '<b>第二章 · 東境遠征</b><span>打贏第 14 關「海底神殿」之後開啟</span>'; box.appendChild(d); }
  }
  function setAct(a) { App.act = a; levels(); }
  // ───────── 每週挑戰 ─────────
  function weekly() {
    const R = Weekly.rules(), L = LEVELS[R.li], rec = Weekly.rec();
    const left = Weekly.endsIn(), dd = Math.floor(left / 864e5), hh = Math.floor(left % 864e5 / 36e5);
    $('wWeek').textContent = `第 ${R.w + 1} 週 · 還剩 ${dd > 0 ? dd + ' 天 ' : ''}${hh} 小時換新`;
    const th = $('wThumb'); th.innerHTML = ''; th.appendChild(Render.thumb(R.li, 480, 260));
    $('wDesc').innerHTML = `這週的戰場是 <b>${R.li + 1}. ${esc(L.name)}</b>。用固定的塔撐越多波越好，分數只跟自己比。`;
    const tw = R.towers.map(k => `<span class="wk-t"><img alt="" src="${Render.icon('tower', k, 1)}"><b>${TOWERS[k].name}</b></span>`).join('');
    const md = R.mods.map(k => `<span class="wk-m"><b>${HEROIC_MODS[k].name}</b>${HEROIC_MODS[k].desc}</span>`).join('');
    $('wRules').innerHTML = `<p class="lbl">可用的塔</p><div class="wk-ts">${tw}</div><p class="lbl">本週詞綴</p><div class="wk-ms">${md}</div><p class="sub wk-note">無盡模式 · 20 條命 · 不套用天賦 · 分數＝撐過的波數×1000＋擊倒×5＋剩下生命×20</p>`;
    $('wBest').innerHTML = `<p class="lbl">本週最佳紀錄（${rec.plays || 0} 次挑戰）</p>` + (rec.best.length ? '<ol>' + rec.best.map((b, i) => `<li${i === 0 ? ' class="top"' : ''}><b>${b.s.toLocaleString()}</b><span>${b.w} 波</span><small>${new Date(b.d).toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric' })}</small></li>`).join('') + '</ol>' : '<p class="sub">還沒有紀錄，來當第一名吧！</p>');
    const ok = Weekly.open();
    $('wGo').disabled = !ok; $('wGo').textContent = ok ? '開始挑戰' : `打贏前 ${WEEKLY.unlock} 關後開放`;
    show('ovLevels', 'ovWeekly');
  }
  // ───────── 頭目連戰 ─────────
  function rush() {
    const R = Store.data.rush || {}, ok = Prog.cleared() >= RUSH.unlock, L = LEVELS[RUSH.li];
    $('rsBest').textContent = R.best ? `最佳：打倒 ${R.best}/${RUSH.bosses.length} 個頭目${R.time ? ' · 全破最快 ' + Math.floor(R.time / 60) + ':' + String(Math.floor(R.time % 60)).padStart(2, '0') : ''}` : '還沒有紀錄';
    const th = $('rsThumb'); th.innerHTML = ''; th.appendChild(Render.thumb(RUSH.li, 480, 220));
    $('rsDesc').innerHTML = `在<b>${esc(L.name)}</b>迎戰 ${RUSH.bosses.length} 個頭目，一個打倒才會來下一個，越後面越強。所有塔都能用、開場 ${RUSH.gold} 金幣、${RUSH.lives} 條命（套用天賦）。`;
    $('rsBoss').innerHTML = RUSH.bosses.map((k, i) => { const seen = !!Store.data.seen[k]; return `<div class="rs-b${seen ? '' : ' off'}${(R.best || 0) > i ? ' done' : ''}"><i>${i + 1}</i><img alt="" src="${Render.icon('enemy', k, 0, undefined, 96)}"><span>${seen ? esc(ENEMIES[k].name) : '？？？'}</span></div>`; }).join('');
    $('rsGo').disabled = !ok; $('rsGo').textContent = ok ? '開始挑戰' : `打贏第 ${RUSH.unlock} 關後開放`;
    show('ovTitle', 'ovRush');
  }
  // ───────── 劇情對話 ─────────
  let story = null;
  function playStory(key, done) {
    const lines = STORY[key];
    if (!lines || Store.data.story[key]) { done(); return; }
    Store.data.story[key] = 1; Store.save();
    story = { lines, i: 0, done, prev: OVS.filter(o => !$(o).hidden) };
    storyLine();
    $('ovStory').hidden = false;
  }
  function storyLine() {
    const [who, col, txt] = story.lines[story.i];
    const f = $('stFace'); f.textContent = who.split('·').pop().trim()[0]; f.style.background = `radial-gradient(circle at 35% 30%, ${col}, ${Gfx.shade(col, -0.45)})`;
    $('stName').textContent = who; $('stName').style.color = col; $('stLine').textContent = txt;
    $('stPage').textContent = `${story.i + 1} / ${story.lines.length}　點一下繼續`;
    Snd.sfx('click');
  }
  function storyNext(skip) {
    if (!story) return;
    if (!skip && story.i < story.lines.length - 1) { story.i++; storyLine(); return; }
    const d = story.done; story = null; $('ovStory').hidden = true; d();
  }
  function brief(li) {
    App.brief.li = li;
    const L = LEVELS[li], r = Prog.rec(li);
    const th = $('bThumb'); th.innerHTML = ''; th.appendChild(Render.thumb(li, 480, 300));
    $('bName').textContent = `${li + 1}. ${L.name}`;
    $('bEn').textContent = L.en;
    $('bStory').textContent = L.story;
    // 這一關有第三章的機關而且還沒打贏過：出征前先看圖解
    const how = r && r.stars ? [] : [[L.traps, 'avalanche'], [L.rubble, 'rubble'], [L.belts, 'belt']].filter(q => q[0]).map(q => q[1]);
    $('bHow').replaceChildren(...how.map(HowTo.strip)); $('bHow').hidden = !how.length;
    const foes = [...new Set(L.pool.map(p => p[0]).concat(L.boss ? [L.boss] : []).concat(L.midBoss ? [L.midBoss[1]] : []))];
    $('bInfo').textContent = `${L.waves} 波 · ${L.entries.length > 1 ? L.entries.length + ' 個入口' : L.paths.length > 1 ? '岔路' : '單一路線'}${L.boss ? ' · 有頭目' : ''}${L.tp ? ' · 傳送陣' : ''}${L.pads ? ' · 水晶基座' : ''}${L.storm ? ' · 沙暴' : ''}${L.current ? ' · 海流' : ''}${L.bridges ? ' · 吊橋' : ''}${L.fog ? ' · 夜霧' : ''}${L.river ? ' · 河道' : ''}${L.weather ? ' · 天氣變化' : ''}${L.tunnel ? ' · 地道' : ''}${L.rotor ? ' · 旋轉祭壇' : ''}${L.traps ? ' · 雪崩陷阱' : ''}${L.rubble ? ' · 碎石與熔爐基座' : ''}${L.nests ? ' · 冰洞巢穴' : ''}${L.belts ? ' · 輸送帶' : ''}${L.cold ? ' · 寒潮與火盆' : ''}${r ? ' · 最佳 ' + '★'.repeat(r.stars) : ''}`;
    $('bFoes').innerHTML = foes.map(k => `<img alt="${ENEMIES[k].name}" title="${ENEMIES[k].name}" src="${Render.icon('enemy', k)}">`).join('');
    const e = Prog.endlessOk(li);
    const hb = $('bHeroic'), hd = !!Store.data.heroic[li];
    hb.hidden = !(r && r.stars);
    if (L.heroic) hb.innerHTML = `<b>菁英模式</b><small>${L.heroic.map(k => HEROIC_MODS[k].name).join('＋')} · ${L.heroic.map(k => HEROIC_MODS[k].desc).join('、')} · 只有 ${HEROIC_LIVES} 條命</small><i>${hd ? '✓' : '★2'}</i>`;
    hb.classList.toggle('done', hd);
    $('bEndless').hidden = !e;
    if (e) $('bEndless').textContent = `無盡模式（最佳 ${Store.data.endless[li] || 0} 波）`;
    // 挑戰
    const cb = $('bChal'), done = Store.data.chal[li] || {};
    if (!(r && r.stars)) cb.innerHTML = '<p class="lbl">過關之後可以挑戰：限定塔種、無技能、鐵人（各得 1 顆星）</p>';
    else {
      cb.innerHTML = '<p class="lbl">挑戰（各得 1 顆星，不影響原本的星星）</p><div class="chal-row">' + CHAL_ORDER.map(c => {
        const d = c === 'limit' ? '只能用 ' + L.limit.map(k => TOWERS[k].name).join('、') : CHALLENGES[c].desc;
        return `<button class="ch-b${done[c] ? ' done' : ''}" data-c="${c}"><b>${CHALLENGES[c].name}</b><small>${esc(d)}</small><i>★</i></button>`;
      }).join('') + '</div>';
      for (const b of cb.querySelectorAll('.ch-b')) b.addEventListener('click', () => { Snd.init(); Snd.sfx('click'); App.startLevel(li, 'normal', false, b.dataset.c); });
    }
    syncDiff();
    show('ovLevels', 'ovBrief');
    HowStrip.wake();
  }
  function heroPick() {
    const box = $('bHero'), cur = HeroUI.current();
    box.innerHTML = '<p class="lbl">帶哪位英雄出征？</p><div class="hp-row">' + HERO_ORDER.map(id => {
      const d = HEROES[id], ok = HeroUI.unlocked(id), L = HeroUI.level(id);
      return `<button class="hp-b${id === cur ? ' on' : ''}${ok ? '' : ' locked'}" data-h="${id}"><img alt="" src="${HeroArt.portrait(id, 96)}"><span><b>${esc(d.name)}</b><small>${ok ? esc(d.title) + ' · Lv ' + L.lv : '打贏第 ' + d.unlock + ' 關解鎖'}</small></span></button>`;
    }).join('') + `</div><p class="sub hp-desc">${esc(HEROES[cur].desc)}技能：${HEROES[cur].skills.map(k => k.name).join('、')}</p>`;
    for (const b of box.querySelectorAll('.hp-b')) b.addEventListener('click', () => {
      const id = b.dataset.h;
      if (!HeroUI.unlocked(id)) { Snd.sfx('deny'); return; }
      Store.data.hero = id; Store.save(); Snd.sfx('click'); heroPick();
    });
  }
  function syncDiff() {
    const d = App.brief.diff;
    for (const b of $('bDiff').children) b.classList.toggle('on', b.dataset.d === d);
    $('bDiffNote').textContent = DIFFS[d].note;
  }

  function meta() {
    const av = Prog.avail();
    $('mStars').textContent = `可用 ★ ${av}　總共 ${Prog.total()}`;
    const g = $('mGrid'); g.innerHTML = '';
    META_COLS.forEach((cn, ci) => {
      const col = document.createElement('div'); col.className = 'mcol';
      col.innerHTML = `<h3>${cn}</h3>`;
      for (const m of META.filter(x => x.col === ci)) {
        const r = Store.data.meta[m.id] || 0, max = m.cost.length;
        const reqOk = !m.req || (Store.data.meta[m.req[0]] || 0) >= m.req[1];
        const el = document.createElement('div');
        el.className = 'mn' + (r >= max ? ' maxed' : '') + (reqOk ? '' : ' lock') + (m.req ? ' req' : '');
        const pips = Array.from({ length: max }, (_, i) => `<i class="${i < r ? 'on' : ''}"></i>`).join('');
        const desc = r >= max ? m.desc(r) : (r ? `目前：${m.desc(r)}<br>下一階：${m.desc(r + 1)}` : m.desc(1));
        const reqName = m.req ? META.find(x => x.id === m.req[0]).name : '';
        el.innerHTML = `<b>${m.name}</b><div class="pips">${pips}</div><small>${desc}</small>` +
          (r >= max ? '<small style="color:var(--gold)">已滿級</small>' : !reqOk ? `<small>需要先學「${reqName}」</small>` : `<button class="cost" ${av < m.cost[r] ? 'disabled' : ''}>★ ${m.cost[r]} 學習</button>`);
        const btn = el.querySelector('.cost');
        if (btn) btn.addEventListener('click', () => {
          if (Prog.avail() < m.cost[r]) return;
          Store.data.meta[m.id] = r + 1; Store.save(); Snd.sfx('spec'); meta(); Ach.meta();
        });
        col.appendChild(el);
      }
      g.appendChild(col);
    });
  }

  function help(back) {
    const tw = TOWER_ORDER.map(k => `<div><img alt="" src="${Render.icon('tower', k, 1)}"><span><b>${TOWERS[k].name}</b>${esc(TOWERS[k].desc)}</span></div>`).join('');
    const en = ENEMY_ORDER.filter(k => k !== 'mini' && k !== 'skeleton').map(k => `<div><img alt="" src="${Render.icon('enemy', k)}"><span><b>${ENEMIES[k].name}</b>${esc(ENEMIES[k].desc)}</span></div>`).join('');
    $('helpBody').innerHTML = `<button class="hx" aria-label="關閉">✕</button><h2>怎麼玩</h2>
      <p>敵人會沿著道路走向你的城堡，漏掉一隻就扣生命。在路旁的空地蓋塔擋住牠們，撐過所有波次就過關。</p>
      <div data-how="lose"></div>
      <h3>蓋塔</h3><div data-how="build"></div>
      <p>點空地 → 選一座塔 → 再點一次確認建造。<span class="kb">（電腦上也可以先按 <kbd>1</kbd>–<kbd>9</kbd> 再點地圖）</span></p>
      <h3>開始一波</h3><div data-how="go"></div>
      <p>塔蓋好就按「開始！」。一波出完之後會倒數，提早叫下一波能多拿金幣。右上角可以切換 1×／2×／3× 速度。</p>
      <h3>升級</h3><div data-how="upgrade"></div>
      <p>點已經蓋好的塔：升級、選攻擊目標（最前／最後／最強／最近）或賣掉。Lv3 之後可以選兩種專精之一。</p>
      <h3>技能</h3><div data-how="meteor"></div>
      <p>隕石：點技能再點地圖。用過要等一下才能再用。</p>
      <div data-how="freeze"></div>
      <p>冰封：凍住全場，${SKILLS.freeze.unlock ? `打贏第 ${SKILLS.freeze.unlock} 關之後解鎖。` : ''}</p>
      <h3>會飛的敵人</h3><div data-how="air"></div>
      <p>砲塔打不到空中，要用箭塔這類能打空中的塔。</p>
      <h3>兵營（第 15 關以後）</h3><div data-how="troops"></div>
      <p>士兵會在路上擋住敵人。點兵營再點附近的道路，可以叫士兵換地方站。</p>
      <h3>星星</h3><div data-how="stars"></div>
      <ul><li>過關剩越多生命，星星越多。星星可以到「天賦樹」換永久加成。</li>
      <li>過關之後可以挑戰「限定塔種」「無技能」「鐵人」，各多拿 1 顆星。無盡模式每 5 波會換一個詞綴。</li>
      <li>「圖鑑」裡可以看所有的塔、遇過的敵人和成就。</li></ul>
      <h3>特殊地形（第 11 關以後）</h3>
      <ul><li><b>傳送陣</b>：敵人踩上去會直接跳到另一頭。<b>水晶基座</b>：蓋在上面的塔傷害 +25%、射程 +10%。</li>
      <li><b>沙暴</b>：每隔一陣子所有塔射程暫時變短。<b>海流</b>：敵人經過會突然加速。</li></ul>
      <h3>第二章 · 東境遠征（第 15–20 關）</h3>
      <ul><li><b>吊橋</b>：兩座橋輪流放下，收起時敵人在橋頭排隊；走到岔路口會選放下的那座。</li>
      <li><b>夜霧</b>：只有路燈下和塔附近 2 格看得到敵人，被打中的會現形一下。毒池不用看也打得到。</li>
      <li><b>河道</b>：敵人坐船順流而下，速度 ×1.5；士兵擋不住、毒池會被沖走。</li>
      <li><b>天氣</b>：暴雨讓塔變慢、狂風讓飛行敵人加速、雷暴劈中敵人而且法師塔 +35%。</li>
      <li><b>地道</b>：敵人在地底下走，看不到也打不到，上面可以蓋塔。<b>旋轉祭壇</b>：每隔幾秒轉向，決定敵人走哪條路。</li>
      <li><b>菁英模式</b>：過關後解鎖，每關兩個固定詞綴，過關得 2 顆星。<b>每週挑戰</b>：每週一換地圖與規則，看你能撐幾波。</li></ul>
      <h3>第三章 · 霜火北境（第 21 關以後）</h3>
      <div data-how="avalanche"></div>
      <ul><li><b>雪崩陷阱</b>：點路旁的雪坡，積雪崩下來砸中虛線圈裡的地面敵人（小怪會被砸暈），各自冷卻 ${TRAP.cd} 秒。</li></ul>
      <div data-how="rubble"></div>
      <ul><li><b>碎石</b>：點一下看價錢、再點一次花 ${RUB_COST} 金幣清掉，之後就能蓋塔。有些碎石底下埋著<b>熔爐基座</b>（攻速 +20%、傷害 +10%）。</li>
      <li><b>冰洞巢穴</b>：到了指定波次會甦醒，每一波出怪時不斷放出小雪妖。旁邊沒有敵人時，塔會自動打冰洞，打爛有賞金。</li></ul>
      <div data-how="belt"></div>
      <ul><li><b>輸送帶</b>：點路旁的拉桿，輸送帶反轉 5 秒，把上面的地面敵人往回送（頭目只推一半），冷卻 ${BELT.cd} 秒。</li>
      <li><b>寒潮</b>：每隔一陣子吹來，火盆 2 格以外的塔攻速變慢；把主力塔蓋在火盆旁邊。</li>
      <li><b>頭目連戰</b>（標題畫面，打贏第 20 關後開放）：所有塔都能用，十三個頭目一個接一個來，看你能打倒幾個。</li>
      <li><b>發條兵</b>不怕減速、冰凍和暈眩；<b>冰霜巫師</b>會把附近的塔凍住；<b>冰晶蛾</b>倒下時讓附近的同伴得到護盾。</li></ul>
      <h3>防禦塔</h3><div class="hl">${tw}</div>
      <h3>敵人</h3><div class="hl">${en}</div>
      <h3 class="kb">鍵盤快捷鍵</h3>
      <p class="kb"><kbd>1</kbd>–<kbd>9</kbd> 選塔　<kbd>U</kbd>/<kbd>I</kbd> 升級（左／右專精）　<kbd>S</kbd> 賣掉　<kbd>T</kbd> 換目標　<kbd>Q</kbd> 隕石　<kbd>W</kbd> 冰封　<kbd>N</kbd> 下一波　<kbd>F</kbd> 速度　<kbd>空白</kbd> 暫停　<kbd>Esc</kbd> 取消　<kbd>M</kbd> 靜音</p>
      <button class="big" id="hClose">知道了</button>`;
    for (const el of $('helpBody').querySelectorAll('[data-how]')) el.replaceWith(HowTo.strip(el.dataset.how));
    for (const b of [$('hClose'), $('helpBody').querySelector('.hx')]) b.addEventListener('click', () => { Snd.sfx('click'); $('ovHelp').hidden = true; if (back) back(); });
    $('ovHelp').hidden = false; $('ovHelp').scrollTop = 0;
    HowStrip.wake();
  }

  function showResult(G, rec) {
    const won = G.state === 'won';
    $('rTitle').textContent = G.rush ? (won ? '頭目全滅！' : '頭目連戰結束') : G.weekly ? '每週挑戰結束' : G.endless ? '無盡模式結束' : won ? (G.heroic ? '菁英勝利！' : '勝利！') : '城堡失守…';
    $('rSub').textContent = G.weekly ? `${G.L.name} · 撐過 ${rec.cleared} 波 · 分數 ${rec.score.toLocaleString()}${rec.rank === 0 ? '　本週最佳！' : rec.rank > 0 ? `　本週第 ${rec.rank + 1} 名` : ''}` : G.endless ? `${G.L.name} · 撐過 ${rec.cleared} 波${rec.newBest ? '　新紀錄！' : ''}` : `${G.L.name} · ${G.heroic ? '菁英模式' : DIFFS[G.diff].name}`;
    if (G.rush) $('rSub').textContent = `打倒 ${rec.cleared}/${RUSH.bosses.length} 個頭目${rec.newBest ? '　新紀錄！' : ''}`;
    const stars = $('rStars');
    stars.hidden = G.endless || G.rush || !won;
    const spans = [...stars.children];
    spans.forEach(s => { s.className = ''; });
    if (won && !G.endless && !G.rush) {
      spans.forEach((s, i) => setTimeout(() => { s.classList.add('show'); if (i < G.stars) { s.classList.add('on'); Snd.sfx('star'); } }, 500 + i * 380));
    }
    const mins = Math.floor(G.t / 60), secs = Math.floor(G.t % 60);
    $('rStats').innerHTML = `<div><b>${G.stats.kills}</b>擊倒</div><div><b>${G.lives}/${G.maxLives}</b>剩下生命</div><div><b>${mins}:${String(secs).padStart(2, '0')}</b>遊戲時間</div><div><b>${G.stats.built}</b>蓋塔</div><div><b>${Math.max(0, G.wave + 1)}</b>波次</div><div><b>${G.stats.earned}</b>額外收入</div>`;
    const best = G.towers.filter(t => !TOWERS[t.k].support).sort((a, b) => b.dmgDone - a.dmgDone)[0];
    const mvp = $('rMvp');
    if (best && best.dmgDone > 0) { mvp.hidden = false; const nm = best.tier === 3 ? TOWERS[best.k].spec[best.spec].name : `${TOWERS[best.k].name} Lv${best.tier + 1}`; mvp.innerHTML = `<img alt="" src="${Render.icon('tower', best.k, best.tier, best.spec < 0 ? undefined : best.spec, 96)}"><div><small>最佳防禦塔</small><b>${esc(nm)}</b><span>造成 ${Math.round(best.dmgDone).toLocaleString()} 傷害 · 擊倒 ${best.kills}</span></div>`; }
    else mvp.hidden = true;
    $('rArt').src = Render.icon('castle', 'c', 0, undefined, 160);
    $('ovResult').classList.toggle('lost', !won && !G.endless);
    $('ovResult').classList.toggle('won', won);
    $('rReward').textContent = rec.heroicNew ? '菁英模式完成！獲得 ★ 2' : G.weekly ? '下週一會換新的戰場和規則。' : rec.chalNew ? `挑戰「${CHALLENGES[G.chal].name}」完成！獲得 ★ 1` : rec.gained > 0 ? `獲得 ★ ${rec.gained}！可以到天賦樹使用。` : (won || G.endless ? (G.chal && won ? '這個挑戰已經完成過了。' : '') : '調整一下塔的位置再試一次吧！');
    if (G.chal) { $('rTitle').textContent = won ? '挑戰成功！' : '挑戰失敗…'; $('rSub').textContent = `${G.L.name} · 挑戰「${CHALLENGES[G.chal].name}」`; }
    const u = $('rUnlock');
    if (rec.unlock) {
      u.hidden = false;
      u.innerHTML = `<img alt="" src="${Render.icon('tower', rec.unlock, 1)}"><div><b>新塔解鎖：${TOWERS[rec.unlock].name}</b><br><small>${esc(TOWERS[rec.unlock].desc)}</small></div>`;
    } else if (rec.endlessNew) {
      u.hidden = false; u.innerHTML = '<div><b>無盡模式解鎖！</b><br><small>已過關的地圖都可以挑戰無盡模式，每撐過 10 波得 1 顆星。</small></div>';
    } else u.hidden = true;
    const hasNext = won && !G.endless && !G.heroic && !G.rush && G.li + 1 < LEVELS.length;
    $('rNext').hidden = !hasNext;
    $('rNext').textContent = '下一關';
    show('ovResult');
  }

  let achT = null;
  function achToast(id) {
    const a = ACHIEVEMENTS.find(x => x.id === id); if (!a) return;
    const el = $('achToast');
    el.innerHTML = `<i class="medal on"></i><div><small>成就解鎖</small><b>${esc(a.name)}</b><span>${esc(a.desc)}</span></div>`;
    // 遊戲中：小一點，放在地圖下緣，不擋住上方的路線
    const V = App.scene === 'play' && App.game && App.game.state !== 'won' && App.game.state !== 'lost' && App.Vplay, inPlay = !!V;   // 打完了就放上面，才不會蓋住結算的「下一關」
    el.classList.toggle('inplay', inPlay);
    if (inPlay) { el.style.left = (V.ox + V.w / 2) + 'px'; el.style.top = (V.oy + V.h - 6) + 'px'; }
    else { el.style.left = ''; el.style.top = ''; }
    el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(achT); achT = setTimeout(() => { el.hidden = true; }, inPlay ? 2800 : 3600);
  }
  return { rush, playStory, storyNext, achToast, buildShop, tick, resetPanel, show, syncToggles, levels, setAct, weekly, brief, syncDiff, meta, help, showResult, say, skillIcon, skillCanvas, starsHtml };
})();
