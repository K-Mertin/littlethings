// 第一章的新畫面：場景用 Blender 打光算圖，人物手畫光影，一起洗成銀鹽照片（tools/render/）。
// 在 art.js、art2.js 後面載入，蓋掉同名的圖；還沒重畫的舊圖先收掉顏色，免得和新的打架。
(function () {
  'use strict';
  const A = window.STORY.art, P = n => `img/${n}.webp`, im = SKD.img;
  const NEW = ['cover', 'street', 'station', 'noodle', 'studio', 'backroom', 'darkroom', 'door', 'nightstreet'];
  for (const k in A.bg) { const old = A.bg[k]; A.bg[k] = () => `<g style="filter:grayscale(.82) contrast(1.12) brightness(.78)">${old()}</g>`; }
  for (const k of NEW) A.bg[k] = () => im(P(k));
  A.bg.black = () => '<rect width="1200" height="1000" fill="#030303"/>';

  // 人：每個人幾張底片，其他表情找最像的一張
  const FACES = { ho: ['calm', 'shock', 'worry', 'smile', 'sad', 'think', 'angry'], man: ['calm', 'happy', 'angry', 'sad', 'shock', 'think', 'smile', 'worry'], wei: ['calm', 'smile', 'happy', 'shock', 'worry', 'sad', 'think', 'angry'] };
  const CH1 = { ho: ['calm', 'shock', 'worry'], man: ['calm', 'happy', 'angry', 'sad', 'shock', 'think'], wei: ['calm', 'smile', 'happy', 'shock'] };
  const NEAR = { smile: ['calm', 'happy'], happy: ['smile', 'calm'], sad: ['worry', 'calm'], worry: ['sad', 'think', 'calm'], angry: ['worry', 'calm'], think: ['calm'], tired: ['worry', 'sad', 'calm'], sly: ['smile', 'calm'], stern: ['calm'], shock: ['calm'], aside: ['calm'] };
  const pick = (w, f) => FACES[w].includes(f) ? f : (NEAR[f] || ['calm']).find(x => FACES[w].includes(x)) || 'calm';
  const VIEW = { ho: '150 120 330 330', man: '130 90 380 380', wei: '150 110 340 340' };
  for (const w in FACES) A.char[w] = { h: 92, y: -5, vb: '0 0 640 896', face: VIEW[w], draw: f => im(P(`${w}_${pick(w, f)}`), 640, 896) };

  // 照片、線索的小照片
  for (const k of ['f13', 'f09', 'f07', 'sheet']) A.photo[k] = () => im(P('p_' + k), 600, 600);
  const ic = (k, f) => { A.icon[k] = () => im(P(f), 100, 100); };
  for (const k of ['film', 'book', 'paper', 'note', 'money', 'cane', 'train', 'clock']) ic(k, 'ic_' + k);
  A.icon.photo = () => im(P('p_f13'), 100, 100);

  // 介面圖示：細一點，歪一點，像用針筆畫的
  A.gi = {
    menu: '<path d="M4 7.2l16-.4M4 12.1l12.5-.2M4 17l15 .2"/>', skip: '<path d="M5 6.5l6.5 5.6L5 17.6M12.5 6.4l6.4 5.6-6.4 5.7"/>', back: '<path d="M8.6 6.4L4 11l4.7 4.4M4.4 11c6-.6 13.800-.8 15.300 7.400"/>',
    book: '<path d="M5.200 4.500h13.300v15H5.200zM8.500 4.500v15M11 8.500h5M11 11.500h4"/>', voice: '<path d="M4 9.500v5h3.500l4.500 4v-13l-4.500 4zM16 9q2 3 0 6M18.600 6.800q3.500 5.200 0 10.400"/>', mute: '<path d="M4 9.500v5h3.500l4.500 4v-13l-4.500 4zM16.500 9.800l4.500 4.600M21 9.700l-4.500 4.800"/>',
    play: '<path d="M6.500 4.800c.6 4.800.6 9.800-.2 14.600C10.500 17.500 15 15 19 11.800 15 9.800 10.800 7.200 6 5.200" stroke-width="1.800"/>', hand: '<path d="M4 13.200c2 1.500 3.300 3.300 4.400 5.600C11.500 12 15 7.500 20.500 4" stroke-width="2.200"/>', ok: '<path d="M4 13.200c2 1.500 3.300 3.300 4.400 5.600C11.500 12 15 7.500 20.500 4" stroke-width="2"/>', x: '<path d="M6 6.300l12 11.600M17.800 6L6.200 18"/>',
  };
  // 片名：紅色油蠟筆圈起來的「十三」
  A.logo = () => `<svg viewBox="0 0 720 230" role="img" aria-label="第十三格底片"><g font-family="Title13,'Songti TC','Noto Serif TC',serif" font-weight="900" font-size="106" text-anchor="middle" fill="#efe8d8">${[...'第十三格底片'].map((c, i) => `<text x="${66 + i * 117}" y="152">${c}</text>`).join('')}</g><path class="ring" d="M330 46C250 32 136 46 122 112c-8 54 74 82 142 76 66-6 108-42 96-88C350 60 280 42 206 58" fill="none" stroke="#e0432a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  // 三張說明：印樣上用紅筆做記號
  const cell = (x, y, s, src, n, ox) => `<g transform="translate(${x} ${y})"><rect x="-7" y="-7" width="${s + 14}" height="${s + 14}" fill="#050506"/><svg width="${s}" height="${s}" viewBox="${ox || '200 0 1000 1000'}" preserveAspectRatio="xMidYMid slice">${im(P(src))}</svg><text x="2" y="${s + 24}" font-size="13" fill="#b7ab8a" letter-spacing="2">${n}</text></g>`;
  const red = (d, w) => `<path d="${d}" fill="none" stroke="#e0432a" stroke-width="${w || 5}" stroke-linecap="round" stroke-linejoin="round"/>`;
  A.how = k => `<svg viewBox="0 0 340 240" aria-hidden="true"><rect width="340" height="240" fill="#0d0e0f"/>${Array.from({ length: 17 }, (_, i) => `<rect x="${6 + i * 20}" y="6" width="11" height="8" rx="1.500" fill="#2a2c2c"/><rect x="${6 + i * 20}" y="226" width="11" height="8" rx="1.500" fill="#2a2c2c"/>`).join('')}${{
    tap: cell(78, 26, 168, 'street', '1') + red('M196 128c-16-14-44-4-42 18s34 28 48 10-2-36-22-34', 5),
    pick: cell(24, 48, 134, 'station', '7', '100 0 1000 1000') + cell(182, 48, 134, 'noodle', '8') + red('M306 38C262 28 184 34 172 84s6 108 76 112 86-54 78-104-52-66-104-54', 5),
    ends: cell(18, 62, 92, 'street', '9') + cell(124, 62, 92, 'studio', '10') + cell(230, 62, 92, 'darkroom', '11') + red('M170 208c-30-4-88-2-104-34m10 2l-11-5-3 13M170 208v-32m-8 8l8-10 9 9M170 208c30-4 90-2 106-34m-11 3l11-6 3 13', 4),
  }[k]}</svg>`;

  // 舞台上疊的東西
  A.mount = app => { const d = document.createElement('div'); d.id = 'air'; d.innerHTML = '<i class="fog"></i><i class="fog b"></i><i class="lamp"></i><i class="grain"></i><i class="dust"></i>'; app.querySelector('#stage').appendChild(d); };
  const all = [...NEW, ...Object.entries(CH1).flatMap(([w, l]) => l.map(f => `${w}_${f}`)), 'p_sheet', 'p_f13', 'p_f09', 'p_f07', 'fog', 'grain'];
  A.files = { c1: all.map(P) };
})();
