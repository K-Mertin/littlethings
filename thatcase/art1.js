// 那個案子的新畫風：三色特別色印在沒有塗佈的紙上（給大人看的雜誌插圖）。
// 圖由 tools/press/ 印好放在 img/；十章的房間、人物、照片、圖示、結局都在這裡。
// 介面會用到的字（給字型工具看的）：接下頁　請擇一勾選　內部刊物　非賣品　目錄　第＿頁，共＿頁　大概可以股份有限公司　傳閱後請歸檔　本期
(function () {
  'use strict';
  const A = window.STORY.art = { bg: {}, icon: {}, photo: {}, char: {} }, { img } = SKD, U = 'img/';
  const K = '#1d2331', B = '#b04e38', G = '#b0a696', P = '#eae3d4';

  // ---------- 房間 ----------
  const ROOMS = 'cover lobby office seat meeting pantry tree night exit waiting behind e_liver wall14 doors closet parking finance boxes loop bank workshop stairs28 rooftop camp campnight roombin backdoor review mirror gmscreen gmroom launch0 launch1 launch2 launch3 small1 small2 small3 hillside feast e_boss e_tree gate e_ontime lobbynight e_real e_mail'.split(' ');
  for (const n of ROOMS) A.bg[n] = () => img(`${U}r-${n}.webp`);
  for (const n of ['a1', 'a2', 'a3', 'b1', 'b2', 'b3', 'c1', 'c2', 'c3', 'chair']) A.photo[n] = () => img(`${U}p-${n}.webp`, 600, 600);

  // ---------- 人：身體一張，表情是疊上去的一小塊 [x, y, 寬, 高] ----------
  const FACE = /*people*/{"hao":{"calm":null,"smile":[251.7,119.2,85.0,124.2],"happy":[249.2,115.0,92.5,140.0],"sad":[251.7,115.8,88.3,124.2],"worry":[250.0,93.3,123.3,146.7],"shock":[250.8,105.0,89.2,149.2],"think":[250.0,115.0,90.0,125.0],"tired":[250.0,118.3,90.8,121.7]},"mei":{"calm":null,"smile":[288.3,123.3,93.3,117.5],"happy":[242.5,120.8,144.2,201.7],"worry":[290.0,116.7,92.5,122.5],"shock":[289.2,110.0,92.5,142.5],"think":[290.0,120.0,92.5,119.2]},"zhe":{"calm":null,"smile":[229.2,45.8,192.5,235.8]},"kai":{"calm":null,"smile":[295.0,117.5,97.5,125.0],"happy":[295.0,115.0,102.5,137.5],"sad":[294.2,115.0,95.8,123.3],"worry":[287.5,104.2,101.7,134.2],"shock":[293.3,105.0,95.8,147.5],"think":[294.2,115.0,95.8,124.2]},"joy":{"calm":null,"smile":[277.5,130.8,93.3,110.8],"happy":[277.5,123.3,102.5,130.0],"sad":[277.5,123.3,95.0,117.5],"worry":[277.5,121.7,98.3,119.2],"shock":[276.7,113.3,95.0,140.0]},"quan":{"calm":null,"smile":[284.2,148.3,95.8,113.3],"happy":[277.5,141.7,110.0,132.5],"sad":[279.2,141.7,100.8,111.7],"worry":[280.0,140.0,94.2,115.0],"shock":[280.0,137.5,100.0,134.2],"think":[280.0,141.7,100.0,116.7]},"tree":{"calm":null,"happy":0,"sad":0},"fang":{"calm":null,"think":[283.3,134.2,93.3,111.7],"shock":[281.7,127.5,95.8,134.2],"smile":[280.8,136.7,95.8,115.0]},"mo":{"calm":null,"smile":[248.3,136.7,86.7,118.3],"happy":[243.3,135.8,104.2,131.7],"shock":[245.0,128.3,91.7,139.2],"think":[245.0,133.3,91.7,123.3],"tired":[243.3,136.7,93.3,118.3],"sad":[244.2,133.3,92.5,123.3]},"yi":{"calm":null,"smile":[283.3,145.8,92.5,115.0],"tired":[282.5,145.8,96.7,106.7],"shock":[282.5,132.5,96.7,140.0],"sad":[282.5,141.7,96.7,113.3]},"yu":{"calm":null,"smile":[277.5,135.0,94.2,118.3],"tired":[275.8,126.7,105.0,115.0],"shock":[275.8,121.7,96.7,134.2],"worry":[275.0,125.8,105.8,113.3],"sad":[275.8,131.7,95.8,107.5]},"gm":{"calm":null,"smile":[263.3,144.2,133.3,120.0],"happy":[260.0,141.7,136.7,136.7],"think":[260.8,140.8,135.8,120.8],"shock":[260.8,135.0,136.7,140.8]}}/*end*/;
  const SAME = { angry: 'worry', sly: 'think', aside: 'smile', stern: 'calm', tired: 'sad', sad: 'worry', think: 'calm', shock: 'worry', happy: 'smile', worry: 'calm', smile: 'happy' };
  const HEAD = { hao: '225 60 190 190', mei: '232 62 190 190', zhe: '230 100 190 190', kai: '236 62 190 190', joy: '230 76 190 190', quan: '236 70 190 190', tree: '180 90 300 300', fang: '235 72 190 190', mo: '215 82 200 200', yi: '235 76 190 190', yu: '229 72 190 190', gm: '225 96 210 210' };
  const TALL = { hao: 95, mei: 92, zhe: 92, kai: 95, joy: 93, quan: 95, tree: 97, fang: 92, mo: 96, yi: 93, yu: 92, gm: 95 };
  for (const w in FACE) A.char[w] = { h: TALL[w], vb: `0 0 640 ${w === 'kai' ? 866 : 900}`, face: HEAD[w], draw: f => {
    let n = 0; while (!(f in FACE[w]) && n++ < 6) f = SAME[f] || 'calm';
    const r = FACE[w][f], body = u => img(U + u + '.webp', 640, 900);
    return r === 0 ? body(`${w}-${f}`) : body(w) + (r ? img(`${U}${w}-${f}.webp`, r[2], r[3], r[0], r[1]) : '');
  } };
  // 每一章先抓好的圖：直接從故事稿裡讀這一章會用到誰、哪裡
  A.files = {}; const T = window.STORY.texts, face = (w, f) => { let n = 0; while (!(f in FACE[w]) && n++ < 6) f = SAME[f] || 'calm'; return FACE[w][f] === null || !(f in FACE[w]) ? w : `${w}-${f}`; };
  for (const c in T) {
    const s = T[c].text, f = new Set();
    for (const m of s.matchAll(/~bg (\w+)/g)) if (ROOMS.includes(m[1])) f.add('r-' + m[1]);
    for (const m of s.matchAll(/~photo (\w+)/g)) f.add('p-' + m[1]);
    for (const m of s.matchAll(/(?:~show |@)(\w+)(?: (\w+))?/g)) if (FACE[m[1]]) f.add(m[1]).add(face(m[1], m[2] || 'calm'));
    A.files[c] = [...f].map(n => `${U}${n}.webp`);
  }

  // ---------- 小圖示：一塊印歪的色、一筆墨線 ----------
  const c = (d, f) => `<path transform="translate(3 2.5)" d="${d}" fill="${f || B}"/>`, l = (d, w) => `<path d="${d}" fill="none" stroke="${K}" stroke-width="${w || 3.4}" stroke-linecap="round" stroke-linejoin="round"/>`, k = d => `<path d="${d}" fill="${K}"/>`;
  const t = (x, y, s, z, f) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${z}" font-weight="900" fill="${f || K}" font-family="ming9,'Songti TC','Noto Serif TC',serif">${s}</text>`;
  const sheet = 'M22 10h42l14 14v66H22z', icon = {
    boss: () => c('M43 40h14l-3 10 6 34-10 8-10-8 6-34z') + l('M43 40h14l-3 10H46zM46 50l-6 34 10 8 10-8-6-34M36 14c0 14 6 20 14 20s14-6 14-20M36 24L22 32v56M64 24l14 8v56M43 40l-10-8M57 40l10-8'),
    team: () => c('M12 84c0-26 34-26 34 0z', G) + c('M50 84c0-30 38-30 38 0z') + l('M12 84c0-26 34-26 34 0M50 84c0-30 38-30 38 0M8 84h84') + l('M29 26a10 11 0 100 22 10 11 0 000-22M69 18a11 12 0 100 24 11 12 0 000-24'),
    soul: () => c('M50 14l5 12H45z') + l('M50 14v70M34 84h32M20 28h60M20 28L8 58M20 28l12 30M80 28L68 58M80 28l12 30M8 58c2 12 22 12 24 0zM68 58c2 12 22 12 24 0z'),
    liver: () => c('M12 46c6-24 52-26 70-12 12 10 2 22-14 22-14 0-18 18-32 18-16 0-27-12-24-28z') + l('M12 46c6-24 52-26 70-12 12 10 2 22-14 22-14 0-18 18-32 18-16 0-27-12-24-28zM50 30c-2 10 2 16 8 22M26 48c6-4 12-6 18-4'),
    badge: () => c('M40 44h20v22H40z', G) + l('M36 4l14 24L64 4M44 28h12v8H44zM26 36h48v56H26zM40 44h20v22H40zM34 74h32M40 82h20'),
    note: () => c('M18 16h62v48L62 84H18z', '#dcae9b') + l('M18 16h62v48L62 84H18zM62 84V64h18M30 34h38M30 48h38M30 62h20'),
    form: () => c(sheet, '#fff') + l(sheet + 'M64 10v14h14M32 36h36M32 48h36M32 60h18M32 72h12') + `<g transform="rotate(-9 64 72)"><rect x="52" y="60" width="26" height="26" fill="none" stroke="${B}" stroke-width="3.4"/>${t(65, 79.5, '准', 18, B)}</g>`,
    tree: () => c('M34 72h32l-5 22H39z') + l('M34 72h32l-5 22H39zM50 72V34M50 46L32 34M50 42l18-10') + k('M50 34c-10-8-8-22 0-28 8 6 10 20 0 28zM32 34c-12 2-20-6-22-14 10-2 20 4 22 14zM68 32c12 2 20-6 22-14-10-2-20 4-22 14zM32 36c-6 8-16 10-22 6 4-8 14-12 22-6zM68 34c6 8 16 10 22 6-4-8-14-12-22-6z'),
    chair: () => c('M30 12h36l4 38H28z', G) + l('M30 12h36l4 38H28zM24 58h50v8H24zM49 66v18M49 80L28 90M49 80l21 10M49 80v12M49 50v8'), box: () => c('M14 34l36 16v40L14 74z', G) + l('M14 34l36-16 36 16-36 16zM14 34v40l36 16 36-16V34M50 50v40'),
    door: () => c('M28 10h44v80H28z', G) + l('M28 90V10h44v80M16 90h68M38 22h24v14H38zM64 54v6'), lift: () => c('M24 26h52v64H24z', G) + l('M24 90V26h52v64M50 26v64M14 90h72M40 16l5-7 5 7M54 9l5 7 5-7'),
    banana: () => c('M24 16c0 36 18 60 58 58 8-2 8-10 0-12-26-4-42-22-46-48z') + l('M24 16c0 36 18 60 58 58 8-2 8-10 0-12-26-4-42-22-46-48zM24 16l-4-8 10-2 6 8M34 30c4 20 16 34 36 40'),
    five: () => c('M50 10a40 40 0 100 80 40 40 0 000-80', G) + l('M50 10a40 40 0 100 80 40 40 0 000-80M36 66h28') + k('M36 36a5 7 0 100 14 5 7 0 000-14M64 36a5 7 0 100 14 5 7 0 000-14'),
    book: () => c('M12 18h40v66H12z') + l('M50 20c-10-6-26-6-38-2v64c12-4 28-4 38 2 10-6 26-6 38-2V18c-12-4-28-4-38 2zM50 20v64M60 32c8-2 14-2 20-1M60 44c8-2 14-2 20-1M60 56c8-2 14-2 20-1M20 31c8-1 14-1 20 1'),
    bar: () => c('M8 40h76v22H8z') + l('M8 40h84v22H8zM84 40v22') + t(50, 30, '97%', 24), loop: () => c('M50 16a34 34 0 100 68 34 34 0 000-68m0 14a20 20 0 110 40 20 20 0 010-40', G) + l('M20 34a34 34 0 0156-6M84 50a34 34 0 01-28 34M40 83A34 34 0 0117 56M76 14v14H62M50 78l6 6-6 8M10 64l7-8 9 5'),
    bento: () => c('M8 26h84v52H8z') + `<path d="M15 33h70v38H15z" fill="${P}"/>` + l('M8 26h84v52H8zM15 33h70v38H15zM50 33v38M50 52h35') + k('M56 38c8-4 20-2 22 4-2 6-14 8-22 4zM30 48a4 4 0 100 8 4 4 0 000-8'), screen: () => c('M8 16h84v54H8z', G) + l('M8 16h84v54H8zM36 86h28M50 70v16') + k('M50 26a9 11 0 100 22 9 11 0 000-22M30 68c2-20 38-20 40 0z'),
    beans: () => c('M24 26h52l6 64H18z', G) + l('M24 26h52l6 64H18zM24 26l4-14h44l4 14M28 18h44') + k('M50 40c-14 8-14 32 0 38 14-6 14-30 0-38z') + `<path d="M50 42c-6 12 6 22 0 34" stroke="${P}" stroke-width="3" fill="none"/>`, ruler: () => `<g transform="rotate(-38 50 50)">${c('M4 38h92v24H4z', G)}${l('M4 38h92v24H4zM16 38v12M28 38v8M40 38v12M52 38v8M64 38v12M76 38v8M88 38v12')}</g>`,
    half: () => c('M20 10h34l-7 11 11 11-11 11 11 11-11 11 11 11-7 14H20z', '#fff') + l('M54 10H20v80h31l7-14-11-11 11-11-11-11 11-11-11-11zM28 28h12M28 42h14M28 56h12'),
  };
  Object.assign(A.icon, icon);

  // ---------- 介面線條 ----------
  const g = d => d; A.gi = {
    menu: g('<path d="M3 6h18M3 12h12M3 18h18"/>'), skip: g('<path d="M4 6l7 6-7 6M12 6l7 6-7 6"/>'), back: g('<path d="M8 5L3 10l5 5M3 10h12a5 5 0 010 10h-4"/>'), book: g('<path d="M5 3h14v18H5zM5 7H3M5 12H3M5 17H3M9 8h6M9 12h6M9 16h3"/>'),
    voice: g('<path d="M3 9v6h4l6 5V4L7 9zM17 8c2 2 2 6 0 8M20 5c4 4 4 10 0 14"/>'), mute: g('<path d="M3 9v6h4l6 5V4L7 9zM17 9l5 6M22 9l-5 6"/>'), ok: g('<path d="M4 13l5 6L20 4"/>'), hand: g('<path d="M4 13l5 6L20 4"/>'), play: g('<path d="M4 12h16M14 6l6 6-6 6"/>'),
    lock: g('<path d="M5 11h14v10H5zM8 11V7a4 4 0 018 0v4M12 15v3"/>'), star: g('<path d="M6 3h12v18l-6-4-6 4z"/>'), list: g('<path d="M3 6h2M3 12h2M3 18h2M9 6h12M9 12h12M9 18h12"/>'), home: g('<path d="M4 21V4h11v17M15 8h5v13M2 21h20M8 8h3M8 12h3M8 16h3"/>'), redo: g('<path d="M20 5v6h-6M20 11a8 8 0 10-1 6"/>'),
    gear: g('<path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 4.500v5M8 14.500v5"/>'),
  };

  // ---------- 封面、說明、版面上的小字 ----------
  A.logo = () => `<i class="kick"><span>大概可以股份有限公司　內部刊物</span><span>第 1,204 期</span></i><b class="mast">那個案子</b>`;
  A.how = s => {
    const paper = `<path d="M58 14h150l34 34v158H58z" fill="#f6f1e6" stroke="${K}" stroke-width="2.4"/><path d="M208 14v34h34" fill="none" stroke="${K}" stroke-width="2.400"/>`;
    const b = { tap: `${paper}<path d="M80 60h88M80 80h138M80 100h138M80 120h138M80 140h70" stroke="${K}" stroke-width="2"/>${t(128, 46, '會議紀錄', 17)}<path d="M176 176h44m-10-7l10 7-10 7" fill="none" stroke="${B}" stroke-width="3.400"/>${t(140, 182, '接下頁', 17, B)}`,
      pick: `${paper}${t(150, 48, '請擇一勾選', 18)}${[78, 112, 146].map((y, i) => `<rect x="82" y="${y}" width="17" height="17" fill="none" stroke="${K}" stroke-width="2.200"/><path d="M112 ${y + 16}h106" stroke="${K}" stroke-width="1.600"/>`).join('')}<path d="M83 118l8 10 18-28" fill="none" stroke="${B}" stroke-width="5" stroke-linecap="round"/><path d="M114 121h84" stroke="${G}" stroke-width="7"/>`,
      ends: `${paper}<path d="M80 60h138M80 80h138M80 100h90" stroke="${K}" stroke-width="2"/><g transform="rotate(-11 170 150)"><rect x="118" y="116" width="104" height="58" fill="none" stroke="${B}" stroke-width="4"/><rect x="124" y="122" width="92" height="46" fill="none" stroke="${B}" stroke-width="1.600"/>${t(170, 154, '已歸檔', 25, B)}</g>` }[s];
    return `<svg viewBox="0 0 300 220" aria-hidden="true">${b}</svg>`;
  };
  A.mount = app => { const f = document.createElement('div'); f.id = 'folio'; f.textContent = '傳閱後請歸檔'; app.querySelector('#panel').appendChild(f); };
})();
