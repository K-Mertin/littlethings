'use strict';
// 推理事件 8：貼錯標籤的耶誕禮物（新：用包裝紙的撕痕，把標籤接回原來的禮物）
(() => {
  // 四個禮物：兩張紅色星星紙、兩張綠色條紋紙；撕痕四種形狀都不一樣（80×50 的缺口，標籤背面黏著的紙片是同一個形狀）
  const TEAR = {
    r1: 'M0 0H80V18L67 45L54 16L40 48L27 16L13 45L0 18z',
    r2: 'M0 0H80V20Q74 48 60 34Q46 16 36 36Q24 56 12 34Q6 24 0 22z',
    g1: 'M0 0H80V46H56V31H30V15H0z',
    g2: 'M0 0H80V6Q78 48 40 49Q2 48 0 6z',
  };
  const PAPER = { r1: 'p-xred', r2: 'p-xred', g1: 'p-xgreen', g2: 'p-xgreen' }, RIB = { r1: '#f6d27a', r2: '#f6d27a', g1: '#e0504a', g2: '#e0504a' };
  const KIDS = ['ning', 'xiong', 'pang', 'fang'];
  const OWNER = { ning: 'r1', xiong: 'r2', pang: 'g1', fang: 'g2' }, NOW = { g2: 'ning', r1: 'xiong', r2: 'pang', g1: 'fang' }; // 本來的位置、現在貼錯的位置
  // 印著小魚的藍色膠帶
  const tape = (x, y, w, rot = 0) => { let o = `<g transform="translate(${x} ${y}) rotate(${rot})"><rect width="${w}" height="13" fill="#4f9fd8" stroke="#24506e" stroke-width="1"/>`; for (let i = 0; i < Math.floor(w / 15); i++) o += `<path d="M${4 + i * 15} 6.5q4-4 7 0l3-3v6l-3-3q-3 4-7 0z" fill="#fff"/>`; return o + '</g>'; };
  const mini = (who, x, y, w) => `<svg x="${x}" y="${y}" width="${w}" height="${w}" viewBox="26 22 148 148">${Face.body(PEOPLE[who], 'n')}</svg>`;
  const tagCard = (who, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 8L8 0H68L76 8V72H0z" fill="#fffaf0" ${SW2}/>${mini(who, 13, 3, 50)}<path d="M2 53h72v18H2z" fill="#fffaf0"/><path d="M6 53h64" stroke="#c9a87f" stroke-width="1"/>${A.txt(38, 67, PEOPLE[who].n, 15, '#4a3222', 'middle', 900)}</g>`;
  const scrap = k => `<path d="${TEAR[k]}" fill="url(#${PAPER[k]})"/><path d="${TEAR[k]}" fill="none" stroke="#fff" stroke-width="3.4" stroke-linejoin="round"/><path d="${TEAR[k]}" fill="none" stroke="#4a3222" stroke-width="1"/>`;
  // 禮物盒（160×140）。o.hole 露出撕掉的缺口、o.fill 補上的紙片、o.tag 掛著的標籤、o.tape 有沒有小魚膠帶
  const gift = (k, o = {}) => `<rect x="8" y="28" width="144" height="106" rx="5" fill="url(#${PAPER[k]})" ${SW}/><rect x="8" y="28" width="144" height="106" rx="5" fill="url(#cyl)"/>` +
    `<rect x="116" y="28" width="16" height="106" fill="${RIB[k]}" ${SW2}/><path d="M124 28q-30-28-34-10q0 12 34 10zM124 28q26-28 30-10q0 12-30 10z" fill="${RIB[k]}" ${SW2}/><circle cx="124" cy="26" r="6" fill="${shade(RIB[k], -0.12)}" ${SW2}/>` +
    (o.hole ? `<g transform="translate(20 28)"><path d="${TEAR[k]}" fill="#d9b483"/><path d="M6 8h68M10 15h58" stroke="#a87f4e" stroke-width="1.4" opacity=".6"/><path d="${TEAR[k]}" fill="none" stroke="#fff" stroke-width="3.4" stroke-linejoin="round"/><path d="${TEAR[k]}" fill="none" stroke="#4a3222" stroke-width="1.2"/></g>` : '') +
    (o.fill ? `<g transform="translate(20 28)">${o.fill === k ? `<path d="${TEAR[k]}" fill="url(#${PAPER[k]})"/><path d="${TEAR[k]}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.2" stroke-dasharray="4 3"/>` : scrap(o.fill)}</g>` : '') +
    (o.tag && !o.bad ? tagCard(o.tag, 22, 52, 1) + (o.tape ? tape(24, 48, 72, -5) : '') : '') +
    (o.ok ? `<circle cx="142" cy="122" r="15" fill="#2f7d4f" stroke="#fff" stroke-width="3"/><path d="M134 122l6 6 11-12" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : '') +
    (o.bad ? `<circle cx="142" cy="122" r="15" fill="#c4502c" stroke="#fff" stroke-width="3"/><path d="M136 116l12 12M148 116l-12 12" stroke="#fff" stroke-width="4" stroke-linecap="round"/>` : '');
  const giftAt = (k, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${gift(k, { hole: 1, tag: NOW[k], tape: 1 })}</g>`;
  const hat = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-20 0q-2-28 20-28t20 28z" fill="#8a5a9a" ${SW2}/><path d="M-20 0q-2-28 20-28t20 28z" fill="url(#p-knit)"/><rect x="-24" y="-6" width="48" height="11" rx="5" fill="#fffaf0" ${SW2}/><circle cx="0" cy="-30" r="7" fill="#fffaf0" ${SW2}/></g>`;
  // 兩邊一高一低的天平：左邊毛線帽（輕、翹起來）、右邊禮物（重、沉下去）
  const balance = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-26 0h52l-10-9h-32z" fill="url(#brass)" ${SW2}/><path d="M0-8V-92" stroke="#4a3222" stroke-width="8"/><path d="M0-8V-92" stroke="#d9a446" stroke-width="5"/><path d="M-52-104L52-78" stroke="#4a3222" stroke-width="7" stroke-linecap="round"/><path d="M-52-104L52-78" stroke="#e9c06a" stroke-width="4" stroke-linecap="round"/><circle cy="-92" r="6" fill="url(#brass)" ${SW2}/><path d="M-52-104l-20 34M-52-104l20 34M52-78l-26 52M52-78l26 52" stroke="#7a5a30" stroke-width="1.6"/><path d="M-76-70h48q-6 12-24 12t-24-12z" fill="url(#brass)" ${SW2}/><path d="M22-26h60q-8 13-30 13t-30-13z" fill="url(#brass)" ${SW2}/>${hat(-52, -72, 0.8)}<g transform="translate(20 -84) scale(.42)">${gift('g2', { hole: 1, tag: 'ning', tape: 1 })}</g></g>`;
  const boot = (x, y, r = 0, c = '#8fa8c4') => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-9 14q-3-34 9-36q12 2 9 36q-9 7-18 0z" fill="${c}" opacity=".85"/><path d="M-7-10h14M-8-3h16M-8 4h16" stroke="#5f7a9a" stroke-width="2.6"/></g>`;
  const roll = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M18-4h30v13H14z" fill="#4f9fd8" stroke="#24506e" stroke-width="1"/><path d="M27 2.5q4-4 7 0l3-3v6l-3-3q-3 4-7 0z" fill="#fff"/><circle r="22" fill="#4f9fd8" ${SW2}/><circle r="18" fill="none" stroke="#a8d4f0" stroke-width="1.4"/><circle r="11" fill="#e9d6b0" ${SW2}/><circle r="7" fill="#7a5638"/></g>`;
  const snowTop = (x, y, w, h = 14) => { let d = `M${x} ${y}q0-${h} ${h} -${h}H${x + w - h}q${h} 0 ${h} ${h}`; const n = Math.max(2, Math.round(w / 26)), st = w / n; for (let i = 0; i < n; i++) d += `q-${st / 2} ${7 + (i % 3) * 3} -${st} 0`; return `<path d="${d}z" fill="#f8fcff" stroke="#b8cce0" stroke-width="1.4"/>`; };
  const awning = (x, y, w, a, b) => { let o = `<path d="M${x + 14} ${y - 46}H${x + w - 14}L${x + w} ${y}H${x}z" fill="${b}" ${SW}/>`; const n = 8, st = w / n, tp = (w - 28) / n; for (let i = 0; i < n; i++) { const c = i % 2 ? b : a; o += `<path d="M${x + 14 + i * tp} ${y - 46}h${tp}L${x + (i + 1) * st} ${y}h-${st}z" fill="${c}"/><path d="M${x + i * st} ${y}h${st}q0 16-${st / 2} 16t-${st / 2}-16z" fill="${c}" ${SW2}/>`; } return o + snowTop(x + 8, y - 40, w - 16, 16); };
  const house = (x, y, w, c, rf) => `<rect x="${x}" y="${y}" width="${w}" height="${420 - y}" fill="${c}" ${SW2}/><path d="M${x - 10} ${y}l${w / 2 + 10}-46 ${w / 2 + 10} 46z" fill="${rf}" ${SW2}/><path d="M${x - 10} ${y}l${w / 2 + 10}-46 ${w / 2 + 10} 46q-10 6-18-6l-${w / 2 - 8}-24-${w / 2 - 8} 24q-10 12-18 6z" fill="#f4f9ff" opacity=".95"/>` + [[0.2, 22], [0.62, 22]].map(([a, b]) => `<rect x="${x + w * a}" y="${y + b}" width="${w * 0.2}" height="26" rx="2" fill="#ffd77a" ${SW2}/><path d="M${x + w * (a + 0.1)} ${y + b}v26M${x + w * a} ${y + b + 13}h${w * 0.2}" stroke="#7a5638" stroke-width="1.4"/>`).join('');
  const scene = () => {
    let o = `<rect width="1000" height="625" fill="url(#skyNight)"/>`;
    for (let i = 0; i < 46; i++) o += `<circle cx="${(i * 157) % 1000}" cy="${(i * 71) % 200}" r="${0.8 + (i % 3) * 0.5}" fill="#fff8d8" opacity="${0.4 + (i % 4) * 0.15}"/>`;
    o += `<circle cx="150" cy="80" r="80" fill="#fff6d0" opacity=".1"/><circle cx="150" cy="80" r="32" fill="#fff6d0"/>`;
    // 遠方的屋子與積雪的廣場
    o += `<path d="M0 330Q200 270 420 310T1000 300V430H0z" fill="#8fa6cc"/>` + house(20, 250, 110, '#8a6a7a', '#6a4a5a') + house(190, 268, 100, '#7a7a96', '#4f5a7a') + house(300, 246, 92, '#8c6a5a', '#6a4a3a') + house(640, 256, 100, '#7a7a96', '#4f5a7a') + house(770, 240, 110, '#8a6a7a', '#6a4a5a') + house(900, 262, 100, '#8c6a5a', '#6a4a3a');
    o += `<path d="M0 408Q240 384 500 400T1000 396V625H0z" fill="#e4eefa"/><path d="M0 452Q260 430 520 448T1000 440V625H0z" fill="#f2f8ff"/><path d="M40 560q90-14 190 0M420 604q120-12 240 0M720 500q80-10 170 0" stroke="#cddcec" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    // 一串一串的彩燈
    const cols = ['#ffd84a', '#ff7a6a', '#7ad8a0', '#7ac4ff'];
    [[0, 150, 500, 74, 60], [500, 74, 1000, 150, 60]].forEach(([x1, y1, x2, y2, dip], q) => { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + dip * 2; o += `<path d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}" stroke="#2a3a4a" stroke-width="2.4" fill="none"/>`; for (let i = 1; i < 12; i++) { const t = i / 12, x = (1 - t) ** 2 * x1 + 2 * t * (1 - t) * mx + t * t * x2, y = (1 - t) ** 2 * y1 + 2 * t * (1 - t) * my + t * t * y2; if (Math.abs(x - 500) < 40) continue; o += `<circle cx="${x.toFixed(0)}" cy="${(y + 9).toFixed(0)}" r="16" fill="${cols[(i + q) % 4]}" opacity=".18"/><ellipse cx="${x.toFixed(0)}" cy="${(y + 9).toFixed(0)}" rx="5.5" ry="8" fill="${cols[(i + q) % 4]}" stroke="#2a3a4a" stroke-width="1"/>`; } });
    // 大耶誕樹（枝頭都積著雪）
    o += `<circle cx="500" cy="250" r="230" fill="url(#lampG)" opacity=".5"/><g filter="url(#ds)"><rect x="482" y="390" width="36" height="50" fill="#7a4a2a" ${SW}/>`;
    [[400, 150, 130], [320, 126, 120], [246, 100, 104], [180, 70, 84]].forEach(([y, hw, h]) => { o += `<path d="M500 ${y - h}L${500 + hw} ${y}q-${hw * 0.25} 14-${hw * 0.5} 0t-${hw * 0.5} 0t-${hw * 0.5} 0t-${hw * 0.5} 0z" fill="#2f7a4a" ${SW}/><path d="M${500 - hw} ${y}l${hw * 0.34}-${h * 0.34}q8 12 0 ${h * 0.2}q-10 12-${hw * 0.34} ${h * 0.14}zM${500 + hw} ${y}l-${hw * 0.34}-${h * 0.34}q-8 12 0 ${h * 0.2}q10 12 ${hw * 0.34} ${h * 0.14}z" fill="#f4f9ff" opacity=".95"/>`; });
    o += [[470, 160, 0], [528, 172, 1], [452, 222, 2], [500, 232, 3], [548, 226, 0], [430, 298, 1], [480, 306, 2], [530, 300, 0], [578, 302, 3], [410, 376, 3], [588, 374, 1]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="9" fill="${['#e0504a', '#f2c232', '#4f8ad8', '#e57aa8'][c]}" ${SW2}/><circle cx="${x - 3}" cy="${y - 3}" r="2.6" fill="#fff" opacity=".7"/>`).join('') + `</g><circle cx="500" cy="94" r="60" fill="url(#lampG)"/>${A.star(500, 92, 24, '#ffe27a', SW2)}`;
    A.twinkle(452, 222, 4); A.twinkle(530, 300, 4); A.twinkle(500, 92, 8); A.twinkle(588, 374, 4);
    // 薑餅攤（王阿姨、天平）
    o += `<g filter="url(#ds)"><path d="M26 470V250M214 470V250" stroke="#7a4a2a" stroke-width="9"/><rect x="26" y="262" width="188" height="130" fill="#4a3a4a"/>${awning(10, 250, 220, '#e0504a', '#fffaf0')}</g><circle cx="120" cy="300" r="90" fill="url(#lampG)" opacity=".8"/>`;
    const counterL = `<rect x="14" y="386" width="212" height="94" rx="5" fill="#a8703f" ${SW}/><path d="M14 418h212M14 450h212" stroke="#7a4a2a" stroke-width="1.6"/><rect x="8" y="378" width="224" height="14" rx="4" fill="#c9895a" ${SW2}/>` + [44, 84].map((x, i) => `<g transform="translate(${x} 366)"><circle cy="-22" r="8" fill="#b8742e" ${SW2}/><path d="M-12-12h24v8h-6l4 16h-8l-2-8-2 8h-8l4-16h-6z" fill="#b8742e" ${SW2}/><circle cx="-3" cy="-23" r="1.4" fill="#fff"/><circle cx="3" cy="-23" r="1.4" fill="#fff"/><path d="M0-10v7" stroke="#fff" stroke-width="2.4" stroke-dasharray="1 3"/></g>`).join('') + A.txt(120, 442, '熱呼呼薑餅', 24, '#fff3dc', 'middle', 900) + balance(166, 380, 0.82);
    A.person('wang', 34, 254, 0.54, { front: counterL });
    // 魚攤（魚老闆、小魚膠帶）：棚子很大，底下一點雪都沒有
    o += `<g filter="url(#ds)"><path d="M782 470V250M980 470V250" stroke="#7a4a2a" stroke-width="9"/><rect x="782" y="262" width="198" height="130" fill="#34465a"/>${awning(766, 250, 230, '#3f8fc4', '#fffaf0')}</g><circle cx="880" cy="300" r="90" fill="url(#lampG)" opacity=".7"/>`;
    const fish = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M-22 0q14-15 32 0q-18 15-32 0z" fill="${c}" ${SW2}/><path d="M-20 0l-12-8v16z" fill="${c}" ${SW2}/><circle cx="2" cy="-2" r="2" fill="#2a2a32"/></g>`;
    const counterR = `<rect x="774" y="386" width="214" height="94" rx="5" fill="#6a8aa0" ${SW}/><path d="M774 418h214M774 450h214" stroke="#4a6a80" stroke-width="1.6"/><rect x="768" y="378" width="226" height="14" rx="4" fill="#8fb0c4" ${SW2}/><path d="M784 378q10-14 24-8q12-12 26-2q14-10 24 2l6 8z" fill="#eaf6ff" stroke="#a8c4d8" stroke-width="1.4"/>${fish(816, 366, '#e98a5a')}${fish(850, 368, '#7fa8c4')}` + A.txt(850, 442, '鮮魚', 26, '#fff', 'middle', 900) + `<path d="M944 392v16" stroke="#4a3222" stroke-width="3"/>` + roll(938, 428, 1);
    A.person('yu', 822, 246, 0.58, { front: counterR });
    // 雪地上的雨靴印：魚攤 → 禮物桌 → 魚攤（沒有被雪蓋住）
    for (let i = 0; i < 6; i++) o += boot(780 - i * 32, 524 + (i % 2) * 17, -84) + boot(622 + i * 32, 572 + (i % 2) * 17, 88);
    // 禮物桌：桌布上有一層雪，連禮物底下都有；禮物的蓋子上一點雪都沒有
    o += `<g filter="url(#ds)"><path d="M396 440h228l14 74H382z" fill="#c43a3a" ${SW}/><path d="M396 440h228l14 74H382z" fill="url(#p-knit)"/><path d="M420 512l6-70M470 513l3-72M522 513l-1-72M574 513l-5-72M616 512l-8-70" stroke="#8a2430" stroke-width="1.6" opacity=".7"/><path d="M388 442l22-40h200l22 40q-8 12-22 2q-12 12-26 0q-14 14-30 0q-14 10-28 1q-16 14-32 0q-14 11-28 0q-14 12-30-1q-12 10-26 0q-14 9-22-2z" fill="#f8fcff" stroke="#b8cce0" stroke-width="1.6"/><path d="M520 432l6-22h44l4 22z" fill="#a9c2da" stroke="#7f9cb8" stroke-width="2" stroke-linejoin="round"/><path d="M526 432l5-17h36l3 17z" fill="#dce9f6"/></g>`;
    o += giftAt('r1', 398, 356, 0.46) + giftAt('r2', 460, 366, 0.46) + giftAt('g1', 572, 366, 0.46);
    // 雪人
    o += `<g transform="translate(110 590)">${A.sh(0, 4, 50, 8)}<circle cy="-26" r="34" fill="#fff" stroke="#b8cce0" stroke-width="2"/><circle cy="-74" r="24" fill="#fff" stroke="#b8cce0" stroke-width="2"/><path d="M-24-56q24 12 48 0l2 9q-26 12-52 0z" fill="#e0504a" ${SW2}/><path d="M12-50l8 28h-11z" fill="#e0504a" ${SW2}/><path d="M0-74l22 5-22 4z" fill="#f08a3a" ${SW2}/><circle cx="-8" cy="-81" r="3" fill="#2a2a32"/><circle cx="8" cy="-81" r="3" fill="#2a2a32"/><path d="M-20-92h40M-14-92v-20h28v20" fill="#3b3a4a" stroke="#2a2a32" stroke-width="4"/><path d="M-32-34l-22-14M32-34l24-12" stroke="#6a4a32" stroke-width="4" stroke-linecap="round"/></g>`;
    A.person('ning', 218, 322, 0.53, { full: 1, e: 'w' });
    A.person('mayor', 296, 300, 0.56, { full: 1 });
    A.person('jin', 654, 300, 0.56, { full: 1 });
    A.cat(930, 588, 0.6);
    return o + `<rect width="1000" height="625" fill="url(#vig)" opacity=".7"/>`;
  };
  const evFit = () => `<g transform="translate(6 12) scale(.55)">${gift('r1', { fill: 'r1', tag: 'ning' })}</g><circle cx="80" cy="82" r="14" fill="#2f7d4f" stroke="#fff" stroke-width="3"/><path d="M73 82l5 6 10-12" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  CASES.push({
    id: 'c8', no: 8, name: '貼錯標籤的耶誕禮物', en: 'THE MIXED-UP PRESENTS', par: 720, thumb: () => scene({}), ach: 'c8',
    ev: {
      tags: { n: '撕破的標籤', d: '四張標籤都<b>被撕下來過</b>！背面黏著一小塊破掉的包裝紙，禮物上也留著一個缺口。現在是用<b>藍色的小魚膠帶</b>貼著的。', ic: () => `<g transform="translate(12 4) scale(.95)"><g>${scrap('r1')}</g>${tagCard('ning', 2, 28, 0.9)}</g>` },
      heavy: { n: '好重的禮物', d: '寫著「寧寧」的禮物，應該是一頂輕輕的毛線帽。可是放上天平一比，<b>它比毛線帽重好多</b>──裡面不是毛線帽。', ic: () => balance(48, 92, 0.72) },
      snow: { n: '禮物底下的雪', d: '拿起禮物，<b>桌布上連禮物底下都有一層雪</b>。可是禮物的蓋子上，一點雪都沒有。', ic: () => `<path d="M8 78l12-44h60l12 44z" fill="#f8fcff" ${SW2}/><path d="M28 68l6-24h32l6 24z" fill="#c4d8ea" stroke="#7f9cb8" stroke-width="2.4" stroke-linejoin="round" stroke-dasharray="5 3"/><path d="M50 60V52M46 56h8M47 53l6 6M53 53l-6 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M50 10v20M42 23l8 9 8-9" transform="rotate(180 50 21)" stroke="#e0703f" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` },
      steps: { n: '雪地上的雨靴印', d: '大大的雨靴印，從<b>魚攤走到禮物桌，又走回魚攤</b>。腳印清清楚楚，沒有被雪蓋住──是<b>雪停了以後</b>才踩的。', ic: () => `<rect x="8" y="8" width="84" height="84" rx="10" fill="#f2f8ff" ${SW2}/>` + boot(30, 66, -20) + boot(52, 44, -20) + boot(74, 66, -20) },
      tape: { n: '小魚膠帶', d: '魚攤上的藍色膠帶，印著一隻一隻小魚。<b>全鎮只有魚老闆有</b>，今天也沒有借給別人。', ic: () => roll(40, 50, 1.25) },
      fit: { n: '接回去的標籤', d: '撕痕全部對上了！四張標籤<b>本來都貼在對的禮物上</b>，後來才被撕下來、貼到別的禮物上。', ic: evFit },
    },
    intro: [
      { big: 1, t: '事件 8　貼錯標籤的耶誕禮物' },
      '十二月，小鎮廣場的耶誕市集。剛剛下了一場雪，大樹下的彩燈一閃一閃的。',
      { w: 'mayor', e: 'h', t: '「小朋友們，六點半一到，就可以拆禮物囉！」' },
      { w: 'ning', e: 'w', t: '「奇怪……鐘爺爺說要送我一頂毛線帽。可是這個禮物，好重喔！」' },
      { w: 'mayor', e: 's', t: '「咦！難道標籤貼錯了？早上我明明一張一張貼好的！」' },
      '桌上有四個禮物，要送給寧寧、大熊、小胖和芳芳。快在六點半以前，找出是怎麼一回事吧！',
    ],
    scene: {
      draw: scene,
      hot: [
        { id: 'snow', r: [513, 384, 60, 90], ev: 'snow', t: '寧寧把禮物拿去秤了，桌上空出一個方方的印子。咦？<b>禮物底下也有一層雪</b>！可是其他禮物的蓋子上，一點雪都沒有。' },
        { id: 'tags', r: [396, 350, 118, 88], ev: 'tags', t: '標籤的背面，黏著一小塊<b>破掉的包裝紙</b>──標籤被撕下來過！現在是用藍色的小魚膠帶貼著的。' },
        { id: 'tags2', r: [574, 362, 72, 76], ev: 'tags', t: '標籤的背面，黏著一小塊<b>破掉的包裝紙</b>──標籤被撕下來過！現在是用藍色的小魚膠帶貼著的。' },
        { id: 'heavy', r: [118, 290, 100, 92], ev: 'heavy', t: '王阿姨的天平：左邊放一頂毛線帽，右邊放寫著「寧寧」的禮物。<b>禮物重重地沉下去了</b>！裡面一定不是毛線帽。' },
        { id: 'steps', r: [600, 500, 210, 104], ev: 'steps', t: '大大的雨靴印，從魚攤走到禮物桌，又走回魚攤。腳印沒有被雪蓋住，是<b>雪停了以後</b>才踩的。' },
        { id: 'tape', r: [904, 396, 90, 66], ev: 'tape', t: '印著小魚的藍色膠帶。魚老闆說：「這是我包魚專用的，全鎮只有我有，今天也沒借給別人！」' },
        { id: 'ning', r: [226, 330, 78, 150], talk: [{ w: 'ning', e: 'w', t: '「毛線帽應該輕輕的、軟軟的呀。我就拿去請王阿姨秤秤看了。」' }] },
        { id: 'mayor', r: [306, 286, 88, 194], talk: [{ w: 'mayor', t: '「早上我照著名單，一張一張把標籤貼好，還檢查了三遍！」' }, { w: 'mayor', t: '「下雪的時候，我在鎮公所裡練習致詞。」' }] },
        { id: 'jin', r: [666, 300, 92, 180], talk: [{ w: 'jin', e: 'h', t: '「又見面了，小偵探。先說好，這次也不是我喔！」' }, { w: 'jin', t: '「下雪的時候，我在咖啡店裡喝熱可可，老闆和好多客人都看到我了。」' }] },
        { id: 'yu', r: [824, 262, 116, 104], talk: [{ w: 'yu', e: 'h', t: '「哇哈哈，小偵探！要不要來一條新鮮的魚呀？」' }, { w: 'yu', e: 't', t: '「標籤貼錯了？呃……那、那可真奇怪啊。」' }] },
        { id: 'wang', r: [36, 262, 80, 100], talk: [{ w: 'wang', e: 'h', t: '「來，吃塊薑餅！剛烤好的喔。」' }, { w: 'wang', t: '「五點半開始下雪，下了十五分鐘。那時候我和孩子們，都在店裡烤這些薑餅呢。」' }] },
        { id: 'tree', r: [400, 70, 200, 270], t: '高高的耶誕樹，枝頭積滿了剛下的雪。' },
        { id: 'snowman', r: [60, 480, 100, 120], t: '戴著鎮長舊禮帽的雪人，笑咪咪的。' },
        { id: 'cat', r: [890, 520, 80, 80], on: () => { Snd.play('meow'); G.petCat(); G.toast('麻糬一直盯著魚攤看……尾巴搖呀搖。'); } },
      ],
    },
    stages: [
      { type: 'inv', need: ['tags', 'heavy', 'snow', 'steps', 'tape'], goal: '調查現場', h: ['桌上、攤子上、雪地上都仔細看看。要收集 5 件證物。', '桌上的禮物和空出來的印子、薑餅攤的天平、地上的腳印、魚攤的膠帶。', '五件證物：撕破的標籤、禮物底下的雪、好重的禮物、雪地上的雨靴印、小魚膠帶。'],
        after: ['標籤的背面都黏著一小塊包裝紙。你把四張標籤輕輕拆下來，放在桌上。', '每一塊的<b>花紋</b>和<b>撕開的形狀</b>都不一樣。說不定可以像拼圖一樣，接回原來的禮物！'] },
      { type: 'match', title: '把標籤接回去', goal: '用撕痕找出標籤本來的位置', sub: '看看<b>花紋</b>和<b>撕開的形狀</b>：點一張標籤，再點它的禮物（也可以拖過去）。',
        tags: KIDS.map(k => ({ id: k, n: PEOPLE[k].n })), gifts: ['g1', 'r2', 'g2', 'r1'], ans: OWNER,
        tag: k => `<svg viewBox="0 0 110 132"><g transform="translate(15 4)">${scrap(OWNER[k])}</g>${tagCard(k, 17, 54, 1)}</svg>`,
        gift: (g, tag, bad) => `<svg viewBox="0 0 160 140">${gift(g, tag ? { hole: 1, fill: OWNER[tag], tag, ok: !bad, bad } : { hole: 1 })}</svg>`,
        why: (tag, g) => PAPER[OWNER[tag]] !== PAPER[g] ? '花紋不一樣。先找一樣花紋的包裝紙。' : '花紋一樣，可是撕開的形狀接不起來。看看缺口的邊邊！',
        drop: ['tags'], give: 'fit', okMsg: '全部接回去了！',
        win: ['撕痕全部對上了！寧寧的、大熊的、小胖的、芳芳的……', '也就是說，標籤<b>本來都貼對了</b>，是後來才被撕下來、又貼到別的禮物上的。', { w: 'mayor', e: 'h', t: '「我就說嘛！我檢查了三遍！」' }, '是誰、為什麼要這麼做呢？離禮物桌最近的，是魚攤。去問問魚老闆吧。'],
        h: ['先看花紋：紅色星星紙的標籤，一定是從紅色星星紙的禮物上撕下來的。', '同樣花紋的有兩個，再看缺口的形狀：尖尖的、波浪的、像樓梯的、圓圓的。', '寧寧＝紅色、尖尖的缺口；大熊＝紅色、波浪的缺口；小胖＝綠色、像樓梯的缺口；芳芳＝綠色、圓圓的缺口。'] },
      { type: 'test', who: 'yu', title: '魚老闆的證詞：標籤的事', goal: '找出證詞的矛盾', hit: [2, 'fit'],
        lines: [
          { t: '我的攤子就在禮物桌旁邊，看得最清楚了。', press: [{ w: 'yu', t: '「紅的綠的，一共四個，包得真漂亮！」' }] },
          { t: '寧寧說禮物太重，我聽了也嚇一跳。', press: [{ w: 'ning', e: 'w', t: '「真的很重，抱得我手好痠喔。」' }] },
          { t: '依我看，是早上貼標籤的人，一開始就貼錯禮物了。', press: [{ w: 'mayor', e: 'a', t: '「才沒有！我照著名單貼的，還檢查了三遍！」' }, '早上的時候，標籤到底貼在哪個禮物上呢？'] },
          { t: '小孩子嘛，拆開再互相交換，不就好了？', press: [{ w: 'ning', e: 'a', t: '「那樣就不是驚喜了啦！」' }] },
        ],
        wrong: '「哎呀，這跟我說的話有什麼關係呢？」',
        bad: { '2:heavy': '這只能證明標籤<b>現在</b>貼錯了。有沒有東西能看出，標籤<b>早上</b>貼在哪裡？', '2:tape': '膠帶只看得出標籤是用什麼貼的。有沒有東西能看出，標籤<b>本來</b>貼在哪個禮物上？', '2:snow': '那是下雪時候的事。這句話說的是<b>早上</b>喔。', '2:steps': '那是雪停了以後的事。這句話說的是<b>早上</b>喔。', fit: '這個證物很重要！可是它和這一句話沒有打架。再聽聽別的句子。' },
        win: ['請看！標籤背面的紙片，和禮物的缺口<b>剛剛好接得起來</b>。', '早上的時候，每一張標籤都貼在對的禮物上。是<b>後來</b>才被撕下來、貼錯的！', { w: 'yu', e: 's', t: '「唔！那、那是後來有人動過囉……？」' }],
        h: ['他說標籤「一開始」就貼錯了。真的嗎？', '剛剛接回去的撕痕，看得出標籤本來貼在哪裡。', '在第 3 句「一開始就貼錯禮物了」出示「接回去的標籤」。'] },
      { type: 'test', who: 'yu', title: '魚老闆的證詞：下雪的時候', goal: '找出證詞的矛盾', hit: [2, 'snow'],
        lines: [
          { t: '五點半開始下雪，我趕快把攤子的棚子拉開。', press: [{ w: 'yu', t: '「我的棚子可大了，底下一片雪都飄不進來！」' }] },
          { t: '大家都跑進屋子裡躲雪，廣場上只剩下我一個人。', press: [{ w: 'jin', t: '「沒錯，我們都在屋子裡，等到雪停了才出來。」' }] },
          { t: '下雪的時候，那四個禮物一直放在桌上，沒有人動過。', press: [{ w: 'yu', e: 't', t: '「真、真的，一動也沒動……」' }, '如果禮物一直放在桌上，雪會積在哪裡呢？'] },
          { t: '雪停了，大家走出來，才發現標籤全亂了。', press: [{ w: 'mayor', e: 'w', t: '「離拆禮物只剩半個鐘頭，我可急死了！」' }] },
        ],
        wrong: '「這、這跟下雪有什麼關係？」',
        bad: { '2:steps': '腳印沒有被雪蓋住，是<b>雪停了以後</b>才踩的。這句話說的是<b>下雪的時候</b>。看看桌子上吧。', '2:tape': '膠帶看不出是什麼時候貼的。看看<b>下雪</b>會留下什麼。', '2:fit': '標籤被撕下來過，可是看不出是什麼時候。看看<b>下雪</b>會留下什麼。', '2:heavy': '重量和下雪沒有關係。看看<b>下雪</b>會留下什麼。', snow: '這個證物很重要！可是它和這一句話沒有打架。再聽聽別的句子。' },
        win: ['如果禮物一直放在桌上，雪應該積在<b>禮物的蓋子上</b>，禮物底下是乾的。', '可是正好相反！<b>禮物底下有雪，蓋子上沒有雪</b>。', '所以下雪的時候，有人把禮物搬走了。等雪停了，才放回來！', { w: 'yu', e: 's', t: '「……！」' }],
        h: ['他說下雪的時候，禮物一直放在桌上。', '東西放在外面淋雪，雪會積在上面。桌上那個方方的印子裡有什麼？', '在第 3 句「禮物一直放在桌上」出示「禮物底下的雪」。'] },
      { type: 'accuse', ask: '是誰把標籤貼錯的？', who: ['mayor', 'yu', 'jin', 'wang'], ans: 'yu', whoSub: '選出你認為的那個人。', evAsk: '哪件證物證明標籤是他貼回去的？', ev: 'tape', goal: '指認是誰',
        wrongWho: '下雪的時候，大家都在屋子裡。是誰一個人留在外面呢？',
        evNo: { steps: '腳印看得出他走到了桌子旁邊。可是，標籤是用什麼貼回去的？', snow: '這能證明禮物被搬走過，可是看不出是誰。標籤是用什麼貼回去的？', fit: '這能證明標籤被撕下來過，可是看不出是誰。標籤是用什麼貼回去的？', heavy: '這只能證明標籤貼錯了。標籤是用什麼貼回去的？' },
        win: [{ w: 'yu', e: 'w', t: '「……唉，是我啦。對不起。」' }, { w: 'yu', e: 'w', t: '「雪一下子變得好大，我怕禮物淋濕，就把它們全部搬到我的棚子底下。」' }, { w: 'yu', e: 'w', t: '「可是我的手濕濕的，一搬，標籤全掉了！我記不得哪張是誰的，只好用小魚膠帶隨便貼回去……」' }, { w: 'yu', e: 'c', t: '「我怕大家說我弄壞了耶誕節，所以不敢講。」' }, { w: 'mayor', e: 'h', t: '「傻瓜！要不是你，禮物早就濕答答的了！」' }, { w: 'ning', e: 'h', t: '「魚老闆，謝謝你救了我們的禮物！」' }],
        h: ['貼標籤的膠帶上，印著什麼圖案？', '小魚膠帶，全鎮只有一個人有。', '是魚老闆，決定性的證據是「小魚膠帶」。'] },
    ],
    outro: ['標籤都換回來了。鐘樓「噹──」地敲響六點半！', { w: 'ning', e: 'h', t: '「是毛線帽！上面還有兩隻貓耳朵！」' }, { w: 'xiong', e: 'h', t: '「我的是相簿！可以放好多照片！」' }, { w: 'pang', e: 'h', t: '「二十四色的蠟筆耶！」' }, { w: 'fang', e: 'h', t: '「哇，好厚一本琴譜！我現在就拉一首給大家聽。」' }, { t: '小提琴的聲音，輕輕飄在下過雪的廣場上。', sfx: 'carol' }, { w: 'mayor', e: 'h', t: '「等等，桌上還有第五個禮物──標籤上畫著一隻小魚？」' }, '那是孩子們剛剛一起包好的。', { w: 'yu', e: 'c', t: '「給、給我的？……謝謝你們。耶誕快樂！」' }],
  });
})();
