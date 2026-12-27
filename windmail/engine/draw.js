// 故事引擎的畫人工具：用參數組出半身人物（SVG），表情可換。各款的 art.js 用它畫配角。
// SKD.person({ skin, hair:{style,color}, top:{type,color,color2}, ... })(表情) → 400×560 的 SVG 內容
(function (root) {
  'use strict';
  let uid = 0;
  const shade = (hex, k) => { if (hex.length === 4) hex = '#' + [...hex.slice(1)].map(c => c + c).join(''); const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k))); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(c => f(c).toString(16).padStart(2, '0')).join(''); };
  const lg = (id, stops, x2, y2) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2 ?? 0}" y2="${y2 ?? 1}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
  const rg = (id, stops, cx, cy, r) => `<radialGradient id="${id}" cx="${cx ?? .5}" cy="${cy ?? .5}" r="${r ?? .5}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`;
  const id = p => p + (++uid);

  // 表情：眉（內側高低、外側高低）、眼睛張開程度、嘴型、附加
  const FACE = {
    calm: { b: [0, 0], e: 1, m: 'M182 262q18 7 36 0' }, smile: { b: [-3, 0], e: .92, m: 'M176 257q24 19 48 0' },
    aside: { b: [-3, 0], e: .92, m: 'M176 257q24 19 48 0', look: 7 },
    happy: { b: [-7, -2], e: 0, arc: 1, m: 'M172 252q28 36 56 0z', open: 1 }, sad: { b: [-9, 6], e: .8, m: 'M180 268q20-13 40 0', down: 1 },
    worry: { b: [-9, 4], e: 1, m: 'M180 266q10-7 20-1t20-2', sweat: 1 }, angry: { b: [10, -5], e: .8, m: 'M178 267q22-12 44 0' },
    shock: { b: [-14, -10], e: 1.28, m: 'M190 254q10-9 20 0t0 22q-10 7-20 0t0-22z', open: 1 }, think: { b: [4, -7], e: .85, m: 'M186 265q14-5 28 1', look: 6 },
    sly: { b: [6, -6], e: .62, m: 'M180 262q24 11 42-7' }, tired: { b: [-3, 5], e: .5, m: 'M184 266q16-4 32 0', bags: 1 }, stern: { b: [6, 0], e: .85, m: 'M182 265h36' },
  };
  function person(o) {
    const skin = o.skin || '#f0c9a4', sk2 = shade(skin, -.16), hc = o.hair && o.hair.color || '#2f2622', hs = o.hair && o.hair.style || 'short', T = o.top || {}, tc = T.color || '#4a6a8a', tc2 = T.color2 || '#f3efe6';
    const line = o.line || shade(skin, -.55), lw = o.lw == null ? 0 : o.lw, w = o.wide || 1, st = lw ? `stroke="${o.ink || '#2b2622'}" stroke-width="${lw}" stroke-linejoin="round" stroke-linecap="round"` : '';
    const eye = o.eye || '#2b211c', old = o.old || 0;
    return face => {
      const F = FACE[face] || FACE.calm, g = id('g'), c = id('c');
      const sx = 118 * w;
      // 用固定的肩線，避免寬度算式跑掉
      const L = 200 - sx - 18, R = 200 + sx + 18;
      const bodyP = `M170 316c-4 18-28 26-56 34C${L + 34} 362 ${L + 18} 384 ${L + 10} 424L${L} 570H${R}L${R - 10} 424C${R - 18} 384 ${R - 34} 362 286 350c-28-8-52-16-56-34z`;
      const head = `M132 178c0-52 30-84 68-84s68 32 68 84c0 30-6 62-20 86-12 20-30 34-48 34s-36-14-48-34c-14-24-20-56-20-86z`;
      const top = {
        shirt: () => `<path d="${bodyP}" fill="${tc}" ${st}/><path d="M168 314l32 44 32-44 22 26-36 44-18-26-18 26-36-44z" fill="${shade(tc, .22)}" ${st}/><path d="M200 358v210" stroke="${shade(tc, -.25)}" stroke-width="3"/>${[400, 446, 492, 538].map(y => `<circle cx="207" cy="${y}" r="4" fill="${shade(tc, -.35)}"/>`).join('')}`,
        suit: () => `<path d="${bodyP}" fill="${tc}" ${st}/><path d="M168 312h64l-32 136z" fill="${tc2}"/><path d="M176 306h48l-24 38z" fill="${sk2}"/><path d="M190 350h20l5 14-9 12 11 78-17 22-17-22 11-78-9-12z" fill="${T.tie || '#a63d3d'}" ${st}/><path d="M168 314l-34 32 8 40 58 92-22-100zM232 314l34 32-8 40-58 92 22-100z" fill="${shade(tc, .12)}" ${st}/><path d="M170 314l30 32-24 22-14-40zM230 314l-30 32 24 22 14-40z" fill="${shade(tc2, .3)}" ${st}/>`,
        tee: () => `<path d="${bodyP}" fill="${tc}" ${st}/><path d="M164 318q36 44 72 0" fill="none" stroke="${shade(tc, -.25)}" stroke-width="9"/>${T.mark || ''}`,
        cardigan: () => `<path d="${bodyP}" fill="${tc2}" ${st}/><path d="M168 316c-6 18-28 26-54 34C${L + 34} 362 ${L + 18} 384 ${L + 10} 424L${L} 570H186c0-90-6-190-18-254zM232 316c6 18 28 26 54 34 ${R - 320} 12 ${R - 304} 34 ${R - 296} 74L${R} 570H214c0-90 6-190 18-254z" fill="${tc}"/><path d="M186 570c0-90-6-190-18-254M214 570c0-90 6-190 18-254" fill="none" stroke="${shade(tc, -.28)}" stroke-width="5"/>`,
        apron: () => `<path d="${bodyP}" fill="${tc2}" ${st}/><path d="M164 318q36 40 72 0" fill="none" stroke="${shade(tc2, -.25)}" stroke-width="7"/><path d="M150 340l12 80h76l12-80 10 0-6 80 34 24v130H112V444l34-24-6-80z" fill="${tc}" ${st}/><path d="M168 470h64v46q-32 16-64 0z" fill="${shade(tc, -.12)}"/>`,
        coat: () => `<path d="${bodyP}" fill="${tc}" ${st}/><path d="M168 316l32 50 32-50z" fill="${tc2}"/><path d="M170 312c-26 6-44 22-46 44l40 60 36-52zM230 312c26 6 44 22 46 44l-40 60-36-52z" fill="${shade(tc, .1)}" ${st}/><path d="M200 366v204" stroke="${shade(tc, -.35)}" stroke-width="4"/>${[430, 490, 550].map(y => `<circle cx="178" cy="${y}" r="7" fill="${shade(tc, -.4)}"/><circle cx="222" cy="${y}" r="7" fill="${shade(tc, -.4)}"/>`).join('')}`,
        uniform: () => `<path d="${bodyP}" fill="${tc}" ${st}/><path d="M168 314l32 40 32-40 20 24-34 38-18-20-18 20-34-38z" fill="${shade(tc, .16)}" ${st}/><path d="M200 356v212" stroke="${shade(tc, -.3)}" stroke-width="3"/><rect x="118" y="420" width="58" height="50" rx="4" fill="${shade(tc, .08)}" stroke="${shade(tc, -.25)}" stroke-width="3"/><rect x="226" y="414" width="56" height="17" rx="3" fill="${tc2}"/><path d="M${L + 24} 372l44-20 14 12-50 24zM${R - 24} 372l-44-20-14 12 50 24z" fill="${shade(tc, -.3)}"/>`,
      }[T.type || 'shirt']();
      const back = {
        long: `<path d="M118 190c-4-74 36-116 82-116s86 42 82 116c-2 60 14 120 22 172-36 22-172 22-208 0 8-52 24-112 22-172z" fill="${hc}" ${st}/>`,
        bob: `<path d="M116 200c-8-80 34-126 84-126s92 46 84 126c-2 36 4 62 6 82-30 16-150 16-180 0 2-20 8-46 6-82z" fill="${hc}" ${st}/>`,
        pony: `<path d="M250 110c60 0 78 60 62 130-6 30-20 54-34 66 6-60-6-120-40-150z" fill="${hc}" ${st}/>`, bun: `<circle cx="200" cy="66" r="36" fill="${hc}" ${st}/>`,
        curly: `<path d="M106 196c-20-16-16-46 2-56-8-28 14-50 38-48 10-26 44-34 62-18 24-12 54 2 58 26 26 2 40 30 28 52 18 16 14 44-4 54 0 24-20 40-34 38H140c-20 2-36-20-34-48z" fill="${hc}" ${st}/>`,
      }[hs] || '';
      const front = {
        short: `<path d="M126 186c-10-66 26-108 76-108 52 0 84 40 72 108-4-8-6-24-12-34-16 2-34-6-46-20-18 18-46 26-74 24-8 8-12 20-16 30z" fill="${hc}" ${st}/>`,
        messy: `<path d="M124 190c-14-34-4-74 20-92l-4-14 24 6c14-12 34-16 48-12l16-12 2 18c28 10 46 34 48 62l12 4-10 12c0 10-2 20-4 28-4-10-6-22-12-32l-18 6 2-16-26 8-4-14-24 18-6-12-24 16-4-8c-10 8-18 20-22 34z" fill="${hc}" ${st}/>`,
        slick: `<path d="M128 180c-6-64 28-102 74-102 48 0 80 38 70 102-4-14-8-28-18-40-34-16-72-16-104-2-12 12-18 28-22 42z" fill="${hc}" ${st}/><path d="M152 124c26-16 66-18 96-4M146 140c30-16 74-18 108-2" stroke="${shade(hc, .2)}" stroke-width="3" fill="none"/>`,
        long: `<path d="M126 210c-10-78 24-126 74-126s84 48 74 126c-6-30-16-58-30-76-30 22-66 26-94 20-14 14-20 34-24 56z" fill="${hc}" ${st}/>`,
        bob: `<path d="M122 222c-12-86 24-140 78-140s90 54 78 140c-6-20-8-44-14-62-38 8-88 8-128 0-6 18-8 42-14 62z" fill="${hc}" ${st}/>`,
        pony: `<path d="M128 184c-8-66 28-104 74-104 48 0 80 38 70 104-8-22-22-42-40-54-22 18-60 26-86 24-8 8-14 18-18 30z" fill="${hc}" ${st}/>`,
        bun: `<path d="M128 184c-8-66 28-102 72-102s80 36 72 102c-8-28-30-48-72-50-42 2-64 22-72 50z" fill="${hc}" ${st}/>`,
        curly: `<path d="M128 176c-10-20 2-38 16-42 2-20 24-28 38-20 12-16 40-16 50 0 18-6 34 8 32 24 14 6 18 26 8 40-10-14-20-24-34-28-34 6-62 4-84-2-12 6-20 14-26 28z" fill="${hc}" ${st}/>`,
        thin: `<path d="M126 196c-10-18-8-44 2-62 4 14 6 30 8 44zM274 196c10-18 8-44-2-62-4 14-6 30-8 44z" fill="${hc}" ${st}/><path d="M140 118c24-26 90-32 120 0-34-12-84-14-120 0z" fill="${hc}" opacity=".75"/>`,
        cap: `<path d="M126 196c-8-18-6-34 0-46h148c6 12 8 28 0 46-4-10-6-20-8-30H134c-2 10-4 20-8 30z" fill="${hc}"/><path d="M120 144c-2-52 34-84 80-84s82 32 80 84c-46-14-114-14-160 0z" fill="${o.cap || '#33475b'}" ${st}/><path d="M116 142c50-20 118-20 168 0 6 10 2 20-6 22-46-20-110-20-156 0-8-2-12-12-6-22z" fill="${shade(o.cap || '#33475b', -.35)}" ${st}/><path d="M186 92h28l-4 20-10 8-10-8z" fill="#e8c766"/>`,
      }[hs] || '';
      const dx = F.look || 0, ey = 192, eyes = [168, 232].map((x, i) => F.arc ? `<path d="M${x - 13} ${ey + 3}q13-15 26 0" fill="none" stroke="${eye}" stroke-width="5.5" stroke-linecap="round"/>`
        : `<g transform="translate(${x + dx} ${ey}) scale(1 ${Math.max(.2, F.e)})"><ellipse rx="${8.5 + (F.e > 1.1 ? 2 : 0)}" ry="11.5" fill="${eye}"/><circle cx="3" cy="-4" r="3.1" fill="#fff"/></g><path d="M${x - 13} ${ey - 10 * F.e}q13-8 26 0" fill="none" stroke="${eye}" stroke-width="3.6" stroke-linecap="round"/>${F.bags || old ? `<path d="M${x - 11} ${ey + 17}q11 6 22 0" fill="none" stroke="${sk2}" stroke-width="3" stroke-linecap="round"/>` : ''}`).join('');
      const bw = o.brow || (old ? 5 : 6), brows = [[150, 184, 1], [250, 216, -1]].map(([a, b]) => `<path d="M${a} ${168 + F.b[1]}Q${(a + b) / 2} ${158 + (F.b[0] + F.b[1]) / 2} ${b} ${167 + F.b[0]}" fill="none" stroke="${o.browColor || hc}" stroke-width="${bw}" stroke-linecap="round"/>`).join('');
      const mouth = F.open ? `<path d="${F.m}" fill="#7a2f2c" stroke="${line}" stroke-width="3" stroke-linejoin="round"/>` : `<path d="${F.m}" fill="none" stroke="${line}" stroke-width="4.2" stroke-linecap="round"/>`;
      const wr = old ? `<path d="M152 236q-6 14 2 28M248 236q6 14-2 28M170 134q30-7 60 0M176 146q24-5 48 0" fill="none" stroke="${sk2}" stroke-width="3" stroke-linecap="round"/>` : '';
      const glass = o.glasses ? `<g fill="#fff" fill-opacity=".16" stroke="${o.glasses}" stroke-width="5">${o.round ? `<circle cx="168" cy="193" r="24"/><circle cx="232" cy="193" r="24"/>` : `<rect x="142" y="174" width="50" height="37" rx="9"/><rect x="208" y="174" width="50" height="37" rx="9"/>`}<path d="M192 190q8-5 16 0M142 188l-12-4M258 188l12-4" fill="none"/></g>` : '';
      const beard = o.beard ? `<path d="M${o.beard === 'full' ? '138 220c4 50 30 84 62 84s58-34 62-84c-16 14-26 20-34 22-18-8-38-8-56 0-8-2-18-8-34-22z' : '172 246q28-15 56 0q-10 5-28 3t-28-3z'}" fill="${o.beardColor || hc}"/>${o.beard === 'full' ? mouth : ''}` : '';
      return `<defs><clipPath id="${c}"><path d="${head}"/></clipPath>${lg(g, [[0, shade(skin, .1)], [1, skin]])}</defs>${back}${o.behind || ''}
        <path d="M172 268h56v44q-28 42-56 0z" fill="${sk2}" ${st}/>${top}
        <ellipse cx="131" cy="200" rx="13" ry="20" fill="${sk2}" ${st}/><ellipse cx="269" cy="200" rx="13" ry="20" fill="${sk2}" ${st}/>
        <path d="${head}" fill="url(#${g})" ${st}/><g clip-path="url(#${c})"><path d="M236 84c40 20 48 180-30 230h90V84z" fill="${sk2}" opacity="${o.side || .28}"/><ellipse cx="153" cy="228" rx="16" ry="10" fill="${o.cheek || '#e98a76'}" opacity="${face === 'happy' || face === 'smile' ? .5 : .24}"/><ellipse cx="247" cy="228" rx="16" ry="10" fill="${o.cheek || '#e98a76'}" opacity="${face === 'happy' || face === 'smile' ? .5 : .24}"/></g>
        ${wr}<path d="M200 198q-9 22-5 28 6 4 12 0" fill="none" stroke="${sk2}" stroke-width="4.2" stroke-linecap="round"/>${eyes}${brows}${o.beard === 'full' ? '' : mouth}${beard}${front}${glass}${o.extra || ''}
        ${F.sweat ? `<path d="M272 140q-13 20 0 27 13-7 0-27z" fill="#8fc8e8" opacity=".9"/>` : ''}`;
    };
  }
  // 固定亂數，畫背景用（每次畫都一樣）
  const rnd = s => () => { s = Math.imul(s ^ s >>> 15, 1 | s); s = s + Math.imul(s ^ s >>> 7, 61 | s) ^ s; return ((s ^ s >>> 14) >>> 0) / 4294967296; };
  // 點陣圖放進場景：art.bg 的畫布是 1200×1000
  const img = (src, w, h, x, y) => `<image href="${src}" x="${x || 0}" y="${y || 0}" width="${w || 1200}" height="${h || 1000}" preserveAspectRatio="xMidYMid slice"/>`;
  root.SKD = { img, person, shade, lg, rg, rnd, id, FACE };
})(typeof self !== 'undefined' ? self : this);
