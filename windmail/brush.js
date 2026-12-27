// 風的小郵差的畫筆：把中心線變成一筆粗細不一、有點抖、會畫過頭的毛筆線，顏色塊故意跟線對不太準。
// 角色每張都畫三次，輪流換著看，線就會像手繪卡通那樣微微抖動。
(function (root) {
  'use strict';
  const INK = '#2d1c26';
  const hash = (i, s) => { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(s + 0x7f4a7c15, 0xc2b2ae35); h = Math.imul(h ^ h >>> 13, 0x27d4eb2f); return ((h ^ h >>> 15) >>> 0) / 4294967296 * 2 - 1; };
  const noise = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i, s) * (1 - u) + hash(i + 1, s) * u; };

  // ---------- 把 SVG 路徑取樣成一串點 ----------
  function sample(d, ds) {
    const tk = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/g) || [], out = [];
    let i = 0, c = '', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, cur = null;
    const num = () => +tk[i++], isN = () => i < tk.length && !/[a-zA-Z]/.test(tk[i]);
    const to = (X, Y) => { cur.pts.push([X, Y]); x = X; y = Y; };
    const curve = (f, L) => { const n = Math.max(3, Math.ceil(L / ds)); for (let k = 1; k <= n; k++) cur.pts.push(f(k / n)); };
    while (i < tk.length) {
      if (!isN()) c = tk[i++];
      const r = c === c.toLowerCase(), ox = r ? x : 0, oy = r ? y : 0;
      switch (c.toUpperCase()) {
        case 'M': x = ox + num(); y = oy + num(); sx = x; sy = y; cur = { pts: [[x, y]], closed: false }; out.push(cur); c = r ? 'l' : 'L'; break;
        case 'L': to(ox + num(), oy + num()); break;
        case 'H': to(ox + num(), y); break;
        case 'V': to(x, oy + num()); break;
        case 'C': case 'S': {
          let a, b; if (c.toUpperCase() === 'S') { a = 2 * x - px; b = 2 * y - py; } else { a = ox + num(); b = oy + num(); }
          const e = ox + num(), f = oy + num(), X = ox + num(), Y = oy + num(), x0 = x, y0 = y;
          curve(t => { const u = 1 - t; return [u * u * u * x0 + 3 * u * u * t * a + 3 * u * t * t * e + t * t * t * X, u * u * u * y0 + 3 * u * u * t * b + 3 * u * t * t * f + t * t * t * Y]; }, Math.hypot(a - x0, b - y0) + Math.hypot(e - a, f - b) + Math.hypot(X - e, Y - f));
          x = X; y = Y; px = e; py = f; continue;
        }
        case 'Q': case 'T': {
          let a, b; if (c.toUpperCase() === 'T') { a = 2 * x - px; b = 2 * y - py; } else { a = ox + num(); b = oy + num(); }
          const X = ox + num(), Y = oy + num(), x0 = x, y0 = y;
          curve(t => { const u = 1 - t; return [u * u * x0 + 2 * u * t * a + t * t * X, u * u * y0 + 2 * u * t * b + t * t * Y]; }, Math.hypot(a - x0, b - y0) + Math.hypot(X - a, Y - b));
          x = X; y = Y; px = a; py = b; continue;
        }
        case 'Z': if (Math.hypot(x - sx, y - sy) > .5) cur.pts.push([sx, sy]); cur.closed = true; x = sx; y = sy; break;
        default: i++;
      }
      px = x; py = y;
    }
    return out.map(p => ({ closed: p.closed, pts: even(p.pts, ds) }));
  }
  function even(p, ds) {   // 每隔 ds 取一點
    const o = [p[0]]; let left = ds;
    for (let i = 1; i < p.length; i++) {
      let [ax, ay] = p[i - 1]; const [bx, by] = p[i]; let L = Math.hypot(bx - ax, by - ay);
      while (L > left) { const t = left / L; ax += (bx - ax) * t; ay += (by - ay) * t; o.push([ax, ay]); L -= left; left = ds; }
      left -= L;
    }
    const e = p[p.length - 1], l = o[o.length - 1]; if (Math.hypot(e[0] - l[0], e[1] - l[1]) > ds * .3) o.push(e);
    return o;
  }
  // 沿著法線抖一抖
  function wob(p, ds, amp, wl, s) {
    return p.map((q, i) => { const k = i * ds / wl; return [q[0] + amp * (noise(k, s) + .35 * noise(k * 3.1, s + 5)), q[1] + amp * (noise(k + 40, s + 9) + .35 * noise(k * 3.1, s + 14))]; });
  }
  const f1 = n => Math.round(n * 10) / 10;
  const poly = p => 'M' + p.map(q => f1(q[0]) + ' ' + f1(q[1])).join('L') + 'z';
  function ribbon(p, ds, w, s, o) {
    const n = p.length; if (n < 2) return '';
    const L = (n - 1) * ds, a = [], b = [], tin = Math.min(o.tin ?? 26, L * .3), tout = Math.min(o.tout ?? 40, L * .4);
    let cx = 0, cy = 0; if (o.weigh) { for (const q of p) { cx += q[0]; cy += q[1]; } cx /= n; cy /= n; }
    for (let i = 0; i < n; i++) {
      const u = p[Math.max(0, i - 1)], v = p[Math.min(n - 1, i + 1)]; let dx = v[0] - u[0], dy = v[1] - u[1]; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
      const l = i * ds; let k = .78 + .3 * noise(l / 70, s + 31) + .1 * noise(l / 17, s + 33);
      if (l < tin) k *= .3 + .7 * Math.sqrt(l / tin); if (L - l < tout) k *= .12 + .88 * Math.sqrt(Math.max(0, L - l) / tout);
      if (o.weigh) { const ex = p[i][0] - cx, ey = p[i][1] - cy, em = Math.hypot(ex, ey) || 1; k *= 1 + .38 * (ex / em * .45 + ey / em * .9); }
      const h = Math.max(.35, w * k / 2); a.push([p[i][0] - dy * h, p[i][1] + dx * h]); b.push([p[i][0] + dy * h, p[i][1] - dx * h]);
    }
    return poly(a.concat(b.reverse()));
  }

  let cid = 0;
  // 一枝筆：frames 張線稿，seed 固定所以每次畫都一樣
  function pen(o = {}) {
    const N = o.frames || 1, layers = Array.from({ length: N }, () => ''), pre = [], ds = o.ds || 7; let seed = o.seed || 1, out = '';
    const each = f => { const s = seed += 17; for (let k = 0; k < N; k++) layers[k] += f(k, s); };
    const api = {
      // 塗色：跟線對不準，邊邊有一點歪
      fill(d, c, q = {}) {
        each((k, s) => { const pd = sample(d, ds).map(p => poly(wob(p.pts, ds, q.wob ?? 2.6, 60, s))).join(''); const dx = q.dx ?? (o.off || [4, 3])[0], dy = q.dy ?? (o.off || [4, 3])[1];
          const open = o.fx ? `<g filter="url(#${q.dry ? 'dry' : 'paint' + (q.dir ?? s % 3)})">` : '', shut = o.fx ? '</g>' : '';
          return `${open}<g transform="translate(${dx} ${dy})"><path d="${pd}" fill="${c}"/>${o.tex && !q.flat ? `<path d="${pd}" fill="url(#${o.tex})"/>` : ''}</g>${shut}`; });
        return api;
      },
      ink(d, w, q = {}) {
        w = w || o.w || 9;
        each((k, s) => { let r = ''; for (const p of sample(d, ds)) {
          let pts = p.pts; const n = pts.length;
          if (p.closed && n > 8 && !q.shut) { const st = Math.floor((hash(s, 3) * .5 + .5) * n), over = Math.min(n >> 2, Math.ceil((q.over ?? 26) / ds)); pts = pts.slice(st, -1).concat(pts.slice(0, st)); const more = []; for (let i = 0; i < over; i++) more.push(pts[i]); pts = pts.concat(more); }
          r += ribbon(wob(pts, ds, (q.wob ?? o.wob ?? 2.4) + (k ? .5 : 0), q.wl || 46, s + k * 101), ds, w, s + k * 7, { weigh: p.closed, tin: q.tin, tout: q.tout });
        } const el = `<path d="${r}" fill="${q.c || o.ink || INK}"/>`; return o.fx ? `<g filter="url(#inkf)">${el}</g>` : el; });
        return api;
      },
      shape(d, c, w, q = {}) { api.fill(d, c, q); if (q.hatch) api.hatch(d, q.hatch); if (w !== 0) api.ink(d, w, q); return api; },
      // 蠟筆來回塗的影子，只塗在形狀裡
      hatch(d, h) {
        const [x0, y0, x1, y1, c, gap = 15, ang = -58, lw = 8] = h, id = 'bc' + (++cid), W = x1 - x0, H = y1 - y0, a = ang * Math.PI / 180, R = Math.hypot(W, H) / 2, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
        const s0 = seed += 17, pts = []; let side = 1;
        for (let t = -R; t <= R; t += gap) { const e = R * (.82 + .18 * hash(t * 10 | 0, s0)); for (const z of [side, -side]) { const u = z * e, v = t + (z === side ? 0 : gap * .5); pts.push([mx + u * Math.cos(a) - v * Math.sin(a), my + u * Math.sin(a) + v * Math.cos(a)]); } side = -side; }
        const p = even(pts, ds * 1.6), body = sample(d, ds).map(q => poly(q.pts)).join('');
        pre.push(`<clipPath id="${id}"><path d="${body}"/></clipPath>`);
        for (let k = 0; k < N; k++) layers[k] += `<g clip-path="url(#${id})"><path d="${ribbon(wob(p, ds * 1.6, 3.4, 50, s0 + 2), ds * 1.6, lw, s0, {})}" fill="${c}"${o.fx ? ' filter="url(#dry)"' : ''}/></g>`;
        return api;
      },
      // 有框的管子：手、腳、欄杆
      tube(d, w, c, lw = 7, q = {}) { api.ink(d, w + lw * 2, Object.assign({ tin: 1, tout: 1, wob: 1.6 }, q)); return api.ink(d, w, Object.assign({ tin: 1, tout: 1, wob: 1.6 }, q, { c })); },
      raw(s) { flush(); out += typeof s === 'string' ? s : s(); return api; },
      put(s) { for (let k = 0; k < N; k++) layers[k] += s; return api; },
      g(t, f) { for (let k = 0; k < N; k++) layers[k] += `<g transform="${t}">`; f(api); for (let k = 0; k < N; k++) layers[k] += '</g>'; return api; },
      end() { flush(); return (pre.join('') || '') + out; }, seed(n) { seed = n; return api; },
    };
    function flush() { if (!layers[0]) return; out += N === 1 ? layers[0] : `<g class="boil">${layers.map((l, k) => `<g class="b${k}">${l}</g>`).join('')}</g>`; layers.fill(''); }
    return api;
  }
  // 常用形狀
  const oval = (x, y, a, b = a) => { const k = .5523; return `M${x - a} ${y}C${x - a} ${y - b * k} ${x - a * k} ${y - b} ${x} ${y - b}S${x + a} ${y - b * k} ${x + a} ${y}S${x + a * k} ${y + b} ${x} ${y + b}S${x - a} ${y + b * k} ${x - a} ${y}Z`; };
  const box = (x, y, w, h) => `M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`;
  root.BRUSH = { pen, oval, box, INK, hash, noise, sample, ribbon, wob, poly };
})(typeof self !== 'undefined' ? self : this);
