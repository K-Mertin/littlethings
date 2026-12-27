// 整部的畫面：場景用 Blender 打光算圖，人物手畫光影，一起洗成銀鹽照片（tools/render/）。
// 介面圖示和舞台效果也在這裡。
(function () {
  'use strict';
  const A = window.STORY.art = { bg: {}, icon: {}, photo: {}, char: {} }, P = n => `img/${n}.webp`, im = SKD.img;
  const BG = 'cover street station noodle studio backroom darkroom door nightstreet tower cafe platform dorm dormin zhukeng archive noodle2 pit hotel hotelyard hoteldine hotelroom balcony fire bridge tunnelmouth tunnel letters harbor harbor2 gallery stopclock plaza wall doornight fin14'.split(' ');
  for (const k of BG) A.bg[k] = () => im(P(k));
  A.bg.black = () => '<rect width="1200" height="1000" fill="#030303"/>';

  // 人：每個人幾張底片，其他表情找最像的一張
  const FACES = {
    ho: ['calm', 'shock', 'worry', 'smile', 'sad', 'think', 'angry'], man: ['calm', 'happy', 'angry', 'sad', 'shock', 'think', 'smile', 'worry'], wei: ['calm', 'smile', 'happy', 'shock', 'worry', 'sad', 'think', 'angry'],
    qing: ['calm', 'smile', 'happy', 'worry', 'sad', 'shock', 'think', 'angry'], shui: ['calm', 'smile', 'think', 'worry', 'sad'], du: ['calm', 'smile', 'worry', 'think', 'sad', 'angry'], yue2: ['calm', 'smile', 'sad'],
  };
  const NEAR = { smile: ['calm', 'happy'], happy: ['smile', 'calm'], sad: ['worry', 'calm'], worry: ['sad', 'think', 'calm'], angry: ['worry', 'calm'], think: ['calm'], tired: ['worry', 'sad', 'calm'], sly: ['smile', 'calm'], stern: ['calm'], shock: ['calm'], aside: ['calm'] };
  const pick = (w, f) => FACES[w].includes(f) ? f : (NEAR[f] || ['calm']).find(x => FACES[w].includes(x)) || 'calm';
  const VIEW = { ho: '150 120 330 330', man: '130 90 380 380', wei: '150 110 340 340', qing: '140 120 340 340', shui: '140 110 350 350', du: '140 110 350 350', yue2: '140 110 350 350' };
  for (const w in FACES) A.char[w] = { h: 92, y: -5, vb: '0 0 640 896', face: VIEW[w], draw: f => im(P(`${w}_${pick(w, f)}`), 640, 896) };

  // 照片、線索的小照片
  for (const k of ['f13', 'f09', 'f09b', 'f07', 'sheet', 'f04', 'f03', 'f06', 'f08', 'f08b', 'f12', 'grow', 'f14']) A.photo[k] = () => im(P('p_' + k), 600, 600);
  A.photo.p_qing = () => im(P('p_qing'), 600, 600);
  const ic = (k, f) => { A.icon[k] = () => im(P(f), 100, 100); };
  for (const k of 'film book paper note money cane train clock lantern ruler coat tin button contract timetable timebook car chronicle repay postcard carve ledger tape letter will f04 f08 f09 f13 ring brother'.split(' ')) ic(k, 'ic_' + k);
  ic('photo', 'ic_f13');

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
  // 每一章用到的照片先抓好，翻頁才不會閃
  const F = {
    c1: 'cover street station ho_calm ho_shock ho_worry noodle man_calm man_happy man_angry man_sad man_shock man_think studio wei_smile wei_calm wei_shock wei_happy backroom darkroom p_sheet p_f07 p_f09 p_f13 door nightstreet',
    c2: 'tower street studio noodle man_happy man_shock man_worry wei_smile wei_worry wei_sad wei_calm ho_calm ho_think ho_angry ho_sad station cafe qing_smile qing_worry qing_shock qing_sad qing_calm p_qing qing_think backroom',
    c3: 'platform studio p_f09b noodle man_calm man_think man_happy man_sad man_shock man_worry dorm ho_calm ho_angry dormin ho_sad ho_think street zhukeng cafe qing_calm qing_worry qing_shock qing_think',
    c4: 'pit studio p_f04 archive noodle2 man_calm shui_smile shui_think p_f03 man_think man_worry shui_calm shui_worry man_shock shui_sad man_angry man_sad noodle street wei_shock wei_worry wei_smile darkroom p_f06 wei_calm',
    c5: 'hotel studio p_f08 p_f08b wei_smile du_calm hotelyard du_smile wei_worry du_think hoteldine du_sad wei_calm wei_shock wei_sad hotelroom balcony wei_angry wei_think fire nightstreet ho_sad du_worry',
    c6: 'dorm noodle man_sad man_calm man_think dormin ho_calm ho_think ho_sad station ho_smile bridge tower ho_shock ho_worry street qing_worry qing_sad qing_shock',
    c7: 'tunnelmouth dormin qing_sad ho_sad qing_worry qing_think ho_worry qing_smile street qing_calm tunnel studio p_f12 ho_calm cafe backroom',
    c8: 'letters backroom studio p_grow cafe qing_shock qing_sad qing_worry harbor man_calm man_sad man_think street qing_think',
    c9: 'gallery ho_calm wei_worry du_calm du_smile du_sad wei_think wei_shock du_think wei_angry wei_sad du_worry qing_worry stopclock wei_calm street',
    c10: 'plaza tower ho_calm ho_think street man_calm wei_calm wei_worry studio qing_worry qing_calm wall darkroom qing_shock cafe qing_think qing_smile du_calm du_worry du_sad man_sad man_shock yue2_calm ho_sad yue2_smile yue2_sad doornight p_f14',
  };
  A.files = {}; for (const c in F) A.files[c] = [...F[c].split(' '), 'fog', 'grain'].map(P);
})();
