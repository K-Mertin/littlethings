// 第一章的背景：用同一枝畫筆畫，再由 bake.js 加上乾筆和紙的紋理，存成 img/*.webp
(function () {
  'use strict';
  const { pen, oval, box, hash } = BRUSH;
  const C = { tom: '#e8472f', brick: '#b52f1f', mus: '#f7b91c', och: '#d98e0c', sky: '#4fb3d3', pale: '#a9dbe0', cream: '#fff2d2', teal: '#1f8f80', dteal: '#12675c', leaf: '#7fae3c', brown: '#8d4a2b', dbrown: '#5a2c22', mauve: '#958fab', night: '#3b3558', ink: '#2d1c26' };
  const N = (seed, w = 12) => pen({ fx: 1, w, ds: 9, seed, off: [6, 5] });
  const all = box(-40, -40, 1280, 1080);
  // 歪歪的房子：四個角各自跑掉
  function house(p, x, y, w, h, lean, wall, roof, o = {}) {
    const j = n => hash(x + n | 0, y | 0) * w * .06, a = [x - w / 2, y], b = [x + w / 2, y + j(1)], c = [x + w / 2 + lean + j(2), y - h], d = [x - w / 2 + lean + j(3), y - h + j(4)], mx = x + lean * 1.7 + j(5) * 2, my = y - h - w * (o.rh || .62);
    if (o.chim !== 0) p.shape(`M${mx + w * .14} ${my + w * .1}L${mx + w * .2} ${my - w * .22}L${mx + w * .4} ${my - w * .2}L${mx + w * .36} ${my + w * .4}Z`, C.brown, 9);
    p.shape(`M${a}L${b}L${c}L${d}Z`.replace(/,/g, ' '), wall, 11, { hatch: [x, y - h, x + w / 2 + lean, y, 'rgba(60,20,30,.22)', w * .1, -72, w * .045] });
    p.shape(`M${d[0] - w * .16} ${d[1] + w * .06}Q${(d[0] + mx) / 2 - w * .02} ${(d[1] + my) / 2 + w * .1} ${mx} ${my}Q${(c[0] + mx) / 2 + w * .1} ${(c[1] + my) / 2} ${c[0] + w * .17} ${c[1] + w * .05}Q${mx} ${c[1] + w * .16} ${d[0] - w * .16} ${d[1] + w * .06}Z`, roof, 12, { hatch: [mx, my, c[0] + w * .2, c[1] + w * .1, 'rgba(60,20,30,.28)', w * .09, -60, w * .04] });
    const wd = (u, v, k = 1) => { const X = x + u * w + lean * v, Y = y - h * v, q = w * .11 * k; p.shape(`M${X - q} ${Y - q * 1.2}L${X + q * 1.1} ${Y - q}L${X + q} ${Y + q * 1.2}L${X - q * 1.1} ${Y + q}Z`, o.lit || C.pale, 8, { flat: 1 }).ink(`M${X} ${Y - q}L${X - 2} ${Y + q}M${X - q} ${Y}L${X + q} ${Y + 2}`, 5); };
    if (o.door !== 0) p.shape(`M${x - w * .1} ${y}L${x - w * .11} ${y - h * .3}Q${x} ${y - h * .52} ${x + w * .12} ${y - h * .3}L${x + w * .12} ${y}Z`, o.dc || C.brown, 8);
    (o.win || [[-.28, .62], [.26, .6]]).forEach(q => wd(...q));
  }
  const mill = (p, x, y, k, r, lean = 0) => p.g(`translate(${x} ${y}) rotate(${lean}) scale(${k})`, () => { p.shape('M-40 0L-22-140L24-142L42 0Z', C.cream, 10).shape('M-34-136Q0-200 36-138Z', C.tom, 10); p.g(`translate(2 -136) rotate(${r})`, () => [0, 90, 180, 270].forEach(a => p.g(`rotate(${a})`, () => p.shape('M4-24L30-22L28-112L6-114Z', '#fff8e2', 7).ink('M0 0L2-118', 9)))); });
  const cloud = (p, x, y, k, c = C.cream) => p.g(`translate(${x} ${y}) scale(${k})`, () => p.fill('M-150 34C-196 20-176-40-120-30C-120-92-30-104-8-54C24-96 104-74 96-24C150-36 176 24 126 40C60 58-90 56-150 34Z', c).ink('M-120-30C-120-92-30-104-8-54C24-96 104-74 96-24M-150 34C-60 56 40 52 90 44', 9));
  const swirl = (p, d, w, c) => p.ink(d, w, { c, wob: 7, wl: 120, tin: 80, tout: 160 });
  const grass = (p, x, y, k, c, n = 7) => { for (let i = 0; i < n; i++) { const u = (i - n / 2) * 26 * k, h = (120 + 70 * hash(i, x | 0)) * k, l = u * .7 + hash(i, 7) * 40 * k; p.shape(`M${x + u - 15 * k} ${y}Q${x + u + l * .3 - 12 * k} ${y - h * .6} ${x + u + l} ${y - h}Q${x + u + l * .4 + 16 * k} ${y - h * .5} ${x + u + 17 * k} ${y}Z`, c, 9 * Math.max(.7, k)); } };
  const flower = (p, x, y, k, c) => { p.ink(`M${x} ${y}Q${x + 10 * k} ${y - 50 * k} ${x + 2 * k} ${y - 96 * k}`, 9 * k, { c: C.dteal }); p.g(`translate(${x + 2 * k} ${y - 104 * k}) scale(${k})`, () => { for (let a = 0; a < 5; a++) p.g(`rotate(${a * 72 + 10})`, () => p.shape(oval(0, -24, 14, 20), c, 6)); p.shape(oval(0, 0, 13), C.mus, 6); }); };
  const loaf = (p, x, y, k, r = 0) => p.g(`translate(${x} ${y}) rotate(${r}) scale(${k})`, () => p.shape('M-120 30C-140-60 120-84 126 16C128 52 90 58 0 58C-90 58-114 56-120 30Z', '#e39a35', 10, { hatch: [0, -40, 126, 58, C.brown, 15, -60, 7] }).ink('M-64-34L-40 4M-10-46L12-4M46-42L64-2', 13, { c: C.cream }));
  const bun = (p, x, y, k) => p.g(`translate(${x} ${y}) scale(${k})`, () => p.shape('M-62 36C-80-50 74-60 66 34C40 48-40 48-62 36Z', '#e39a35', 10).ink('M-24-14L-14-10M8-22L16-16M30 0L38 4', 7, { c: C.cream }));
  const bag = (p, x, y, k, r) => p.g(`translate(${x} ${y}) rotate(${r}) scale(${k})`, () => p.ink('M-54-40C-70-150 60-158 56-40', 16, { c: '#1f6190' }).ink('M-64-44C-82-164 74-170 68-44M-44-40C-58-138 50-140 46-40', 6).shape('M-86-46C-40-58 50-54 84-48C92 0 86 60 74 88C30 100-40 98-72 90C-88 50-92 0-86-46Z', '#2f86bd', 11, { hatch: [10, -40, 84, 90, '#1f6190', 17, -60, 9] }).shape('M-92-52C-40-62 50-60 92-54C88-6 40 26 2 28C-40 26-84-4-92-52Z', '#4fb3d3', 10).shape(oval(2, 24, 15), C.mus, 7).ink('M-50 60Q-34 44-18 58T14 58T44 54', 8, { c: C.cream }));

  const S = {
    cover() {
      const p = N(3, 13);
      p.fill(all, C.sky, { flat: 1 });
      swirl(p, 'M-60 420C200 300 420 520 700 380S1000 120 860 60S640 160 760 250S1080 240 1260 100', 90, C.pale); swirl(p, 'M-60 560C240 470 480 640 760 500S1040 380 1260 420', 56, C.cream); swirl(p, 'M-60 200C160 80 320 210 420 130S360-10 290 50S360 200 520 140', 44, C.cream);
      swirl(p, 'M100 700C300 620 700 760 1300 560', 26, '#fff');
      p.shape('M-60 800C120 700 330 742 520 800S900 900 1260 720V1060H-60Z', C.mus, 13, { hatch: [500, 780, 1240, 1000, C.och, 34, -20, 15] });
      house(p, 210, 812, 120, 130, -26, C.cream, C.tom); house(p, 350, 800, 100, 160, 18, '#f58f7c', C.teal, { win: [[-.2, .7], [.2, .4]] }); house(p, 930, 850, 140, 120, 34, C.cream, C.teal); mill(p, 110, 780, .9, 20, -12); mill(p, 1080, 800, 1.1, 40, 14); house(p, 800, 880, 100, 110, -12, C.tom, C.dbrown, { win: [[0, .6]] });
      p.shape('M-60 930C200 860 420 900 620 930S1000 900 1260 880V1060H-60Z', C.teal, 14, { hatch: [0, 900, 1200, 1040, C.dteal, 40, -12, 16] });
      [[250, 300, -20, 1.1], [905, 330, 16, 1.2], [1040, 560, -10, .9], [180, 540, 24, .8], [420, 210, 8, .7], [790, 170, -24, .8]].forEach(([x, y, r, k]) => env(p, x, y, k, r));
      grass(p, 150, 1030, 1.2, C.dteal); grass(p, 1060, 1040, 1.3, C.dteal); flower(p, 330, 990, .9, C.tom); flower(p, 880, 1000, 1, C.cream); return p.end();
    },
    town() {
      const p = N(21);
      p.fill(all, C.pale, { flat: 1 }); cloud(p, 250, 150, 1.5); cloud(p, 930, 110, 1.2);
      p.shape('M-60 700C100 480 330 330 560 300C800 270 1010 420 1260 640V1060H-60Z', C.leaf, 13, { hatch: [640, 330, 1240, 760, '#5b8a26', 32, -50, 15] });
      mill(p, 560, 316, 1.15, 14, -8); house(p, 420, 420, 120, 120, -30, C.cream, C.teal, { win: [[0, .6]] }); house(p, 710, 410, 130, 130, 34, '#f58f7c', C.dbrown, { win: [[0, .6]] });
      house(p, 270, 560, 170, 170, -46, C.tom, C.dbrown); house(p, 540, 550, 170, 200, 12, C.cream, C.tom); house(p, 800, 566, 170, 160, 30, C.mus, C.teal); house(p, 1010, 640, 190, 190, 52, C.cream, C.tom); mill(p, 1130, 520, 1, 40, 16);
      house(p, 120, 720, 220, 200, -50, C.mus, C.teal);
      p.shape('M-60 730C200 690 520 730 760 716S1100 730 1260 700V1060H-60Z', C.mus, 14, { hatch: [0, 740, 1200, 1040, C.och, 46, -14, 17] });
      p.shape('M520 1060C500 940 640 860 560 726L640 722C760 850 700 940 780 1060Z', C.cream, 11);
      // 曬衣繩橫過整個前景，什麼都垂得直直的
      p.shape('M60 1060L74 380L112 378L118 1060Z', C.brown, 12).shape('M1096 1060L1076 420L1116 418L1140 1060Z', C.brown, 12);
      p.ink('M20 420Q600 560 1190 440', 9);
      const sheet = (d, c, h) => p.shape(d, c, 12, { hatch: h });
      sheet('M150 446L400 494C396 600 402 700 392 800C330 792 250 806 168 782C158 660 166 560 150 446Z', '#fffaf0', [300, 480, 400, 800, '#c9d9dc', 26, 88, 11]); p.ink('M214 470C222 580 206 680 216 770M330 490C322 600 336 700 326 780', 7, { c: '#9fb7bd' });
      sheet('M450 502L640 508L636 560Q650 640 640 640L574 640L548 580L520 640L452 636Q444 570 450 502Z', C.tom); [[490, 540], [600, 548], [540, 556], [486, 600], [612, 604]].forEach(([x, y]) => p.fill(oval(x, y, 12), C.cream));
      sheet('M700 508L748 506L750 610C780 640 760 664 726 662C700 660 698 640 702 610Z', C.sky); p.ink('M702 548L748 546M702 578L750 576', 10, { c: C.cream });
      sheet('M810 498L1010 470C1016 560 1010 660 1018 742C950 760 890 752 822 764C826 660 818 580 810 498Z', C.cream, [920, 480, 1016, 750, C.pale, 24, 86, 11]); p.ink('M880 492C886 600 876 690 884 750', 7, { c: '#c79a5b' });
      [[168, 448], [380, 490], [466, 504], [622, 508], [716, 508], [826, 496], [994, 474]].forEach(([x, y]) => p.shape(`M${x - 8} ${y - 24}L${x + 9} ${y - 24}L${x + 7} ${y + 22}L${x - 6} ${y + 22}Z`, C.och, 6));
      // 掉下來的風箏
      p.g('translate(960 890) rotate(28)', () => p.shape('M0-120L92 0L4 104L-96 4Z', C.tom, 12, { hatch: [0, -100, 92, 100, C.brick, 20, -60, 9] }).ink('M0-120L4 104M-96 4L92 0', 9).ink('M4 104C40 160-40 190-90 160S-190 130-240 190', 8).shape('M-60 150L-96 126L-90 182Z', C.mus, 7).shape('M-60 150L-30 132L-34 184Z', C.mus, 7));
      grass(p, 30, 1050, 1.5, C.teal); grass(p, 1190, 1060, 1.3, C.teal); return p.end();
    },
    tree2() { return S.tree(0); },
    tree(b = 1) {
      const p = N(51, 13);
      p.fill(all, C.pale, { flat: 1 }); for (let i = 0; i < 9; i++) swirl(p, `M${600 + 160 * Math.cos(i * .7)} ${420 + 160 * Math.sin(i * .7)}L${600 + 900 * Math.cos(i * .7)} ${420 + 900 * Math.sin(i * .7)}`, 46, '#c9ebe8');
      // 抬頭看：房子都往外倒
      p.shape('M-60 860C200 780 420 830 600 850S1000 800 1260 870V1060H-60Z', C.mus, 13, { hatch: [0, 860, 1200, 1040, C.och, 42, -14, 16] });
      p.g('translate(120 860) rotate(-24)', () => house(p, 0, 0, 170, 180, -20, C.cream, C.tom)); p.g('translate(1080 860) rotate(23)', () => house(p, 0, 0, 180, 190, 20, C.tom, C.teal)); p.g('translate(270 850) rotate(-14)', () => mill(p, 0, 0, .9, 20)); p.g('translate(940 850) rotate(13)', () => house(p, 0, 0, 110, 120, 6, C.cream, C.dbrown, { win: [[0, .6]] }));
      // 樹葉：後面一層
      p.shape('M-40 330C-90 200 20 120 90 130C60-20 260-90 360-40H900C1010-60 1150 10 1130 130C1230 130 1300 260 1230 350C1250 460 1110 520 1030 460C960 540 820 500 800 440C700 480 480 480 400 430C360 520 210 520 170 450C70 510-60 440-40 330Z', C.dteal, 14);
      // 樹幹，下面很粗，上面很細
      p.shape('M330 1060C420 960 470 820 486 660C494 560 470 480 380 400L300 330L340 300L460 380C500 400 520 380 520 340L500 190L556 180L584 330C594 380 620 380 640 340L720 190L764 212L700 370C690 420 720 420 760 400L900 316L926 352L780 460C720 510 712 580 722 680C740 830 800 960 900 1060Z', C.brown, 16, { hatch: [590, 420, 860, 1040, C.dbrown, 32, 78, 16] });
      p.ink('M520 980C560 860 560 740 548 640M610 1000C606 880 620 800 612 700M470 1010C500 960 510 920 520 880M700 960C670 860 664 780 668 720', 9).shape('M560 560C590 530 640 546 646 590C640 640 590 660 562 630C546 610 546 580 560 560Z', C.dbrown, 11).ink('M580 580Q606 566 626 588Q616 620 590 612', 6, { c: C.brown });
      // 樹葉：前面幾團
      const lf = (x, y, k, r, c) => p.g(`translate(${x} ${y}) rotate(${r}) scale(${k})`, () => p.shape('M-190 40C-250-30-170-110-110-90C-90-170 40-180 70-110C140-150 230-80 190-10C240 50 170 120 110 90C70 150-50 150-80 90C-140 120-190 90-190 40Z', c, 13, { hatch: [0, -80, 190, 120, C.dteal, 26, -58, 13] }).ink('M-110-20Q-90-50-60-30M-20 30Q4 0 30 24M60-50Q84-74 106-48', 8, { c: C.dteal }));
      lf(170, 210, 1.15, -8, C.teal); lf(1040, 220, 1.2, 10, C.teal); lf(430, 90, 1, 4, C.teal); lf(800, 80, 1.05, -6, C.leaf); lf(620, 20, .9, 0, C.teal); lf(40, 420, .8, 16, C.leaf); lf(1170, 440, .8, -14, C.leaf);
      p.ink('M690 430C760 420 830 424 880 450', 26, { c: C.brown }).ink('M690 418C760 406 840 412 890 446M700 444C760 434 820 438 870 462', 8);
      if (b) bag(p, 800, 600, 1.12, 9);
      grass(p, 120, 1050, 1.4, C.dteal); grass(p, 1100, 1060, 1.4, C.dteal); return p.end();
    },
    bakery() {
      const p = N(81, 13);
      p.fill(all, '#f58f7c', { flat: 1 }); for (let i = 0; i < 14; i++) p.fill(`M${i * 96 - 60} -40L${i * 96 - 12} -40L${i * 96 - 30} 760L${i * 96 - 70} 760Z`, '#ee7a66');
      // 烤爐，張著大嘴
      p.shape('M70 760C40 560 60 380 200 340C340 310 440 400 440 560L450 770Z', C.brick, 14, { hatch: [260, 340, 450, 760, '#8c1f24', 26, -70, 13] }).ink('M90 480L200 470M250 400L380 420M84 600L130 598M400 560L440 556M100 690L150 688', 8).shape('M140 700C130 560 170 500 250 500C330 500 370 570 362 700Z', C.dbrown, 12).shape('M170 700C200 640 190 610 226 570C240 620 262 610 274 584C300 620 330 650 336 700Z', C.mus, 9).fill('M214 700C226 670 246 660 252 640C270 664 290 676 290 700Z', C.tom);
      p.shape('M190 346L196 40L300 30L310 340Z', C.brown, 12);
      // 架子都斜斜的，麵包快滑下來了
      p.shape('M500 268L1240 206L1242 238L502 304Z', C.brown, 11).shape('M520 486L1240 456L1240 492L522 524Z', C.brown, 11);
      loaf(p, 640, 206, .9, -5); bun(p, 800, 212, 1); bun(p, 900, 204, .8); loaf(p, 1060, 172, 1, -5); bun(p, 620, 446, 1.1); loaf(p, 790, 440, .95, -2); bun(p, 942, 432, .9); bun(p, 1040, 430, 1.1); loaf(p, 1170, 418, .8, -2);
      p.ink('M740-40C742 40 744 60 740 90', 8).shape('M640 150C660 80 820 80 842 146Q740 176 640 150Z', C.teal, 12).fill(oval(742, 160, 22, 14), C.mus);
      // 櫃台從前面切過去
      p.shape('M-60 770L1260 716V790L-60 850Z', C.cream, 13).shape('M-60 850L1260 790V1080H-60Z', C.mus, 13, { hatch: [0, 850, 1240, 1060, C.och, 40, -78, 18] }).ink('M250 846L240 1040M560 834L556 1040M860 820L866 1040', 9);
      p.g('translate(1050 760)', () => { p.shape('M-90 20L-70 150L80 150L100 14Z', C.brown, 11).ink('M-84 60L94 54M-76 104L88 100', 8); [[-60, -90, -14], [-10, -120, -3], [44, -100, 10]].forEach(([x, y, r]) => p.g(`translate(${x} ${y}) rotate(${r})`, () => p.shape('M-22 130C-34 40-26-40 0-70C28-40 32 40 22 130Z', '#e39a35', 9).ink('M-14 20L12 0M-14 60L14 40M-10-20L10-34', 9, { c: C.cream }))); });
      loaf(p, 90, 930, 2, -14); loaf(p, 1120, 1010, 1.9, 8); return p.end();
    },
    millhill() {
      const p = N(111, 13);
      p.fill(all, C.sky, { flat: 1 });
      p.g('translate(300 210)', () => { for (let i = 0; i < 12; i++) p.g(`rotate(${i * 30 + 6})`, () => p.shape('M-16-128L16-126L6-190L-8-188Z', C.mus, 7)); p.shape(oval(0, 0, 106, 100), C.mus, 12, { hatch: [0, -60, 104, 100, C.och, 22, -58, 11] }); });
      cloud(p, 930, 160, 1.3); cloud(p, 640, 90, .7);
      p.shape('M-60 640C60 600 160 640 300 620S560 540 700 540L1000 1060H-60Z', C.leaf, 12, { hatch: [0, 640, 600, 900, '#5b8a26', 32, -40, 14] });
      house(p, 80, 690, 70, 70, -10, C.cream, C.tom, { win: [], chim: 0 }); house(p, 160, 700, 64, 80, 8, C.mus, C.teal, { win: [] }); house(p, 236, 690, 70, 62, -8, C.tom, C.dbrown, { win: [], chim: 0 }); mill(p, 320, 680, .5, 20);
      // 陡陡的山坡，從左下衝到右上
      p.shape('M-60 980C200 900 360 760 560 650S960 430 1260 400V1060H-60Z', C.mus, 15, { hatch: [560, 560, 1240, 1040, C.och, 46, -32, 19] });
      p.shape('M300 1060C520 1000 700 960 640 890S560 810 760 760S940 690 900 640S1000 540 1090 500L1130 520C1060 580 1010 620 1030 670S1000 780 830 820S820 900 840 960S720 1040 600 1070Z', C.cream, 12);
      const lolly = (x, y, k, c) => p.g(`translate(${x} ${y}) rotate(${hash(x, 3) * 9}) scale(${k})`, () => p.shape('M-12 10L-8-110L12-110L14 10Z', C.brown, 9).shape('M-80-150C-100-250 10-300 60-240C130-220 110-110 40-100C0-80-70-90-80-150Z', c, 12, { hatch: [0, -240, 100, -90, C.dteal, 20, -58, 10] }));
      lolly(1010, 480, .8, C.teal); lolly(1130, 450, 1.1, C.teal); lolly(180, 940, 1.1, C.teal);
      grass(p, 60, 1060, 1.8, C.teal); grass(p, 1150, 1070, 1.8, C.teal); flower(p, 960, 1000, 1.2, C.tom); flower(p, 1040, 960, .9, C.cream); flower(p, 280, 1000, 1, C.tom); flower(p, 460, 940, .7, C.cream); return p.end();
    },
    millwind() {
      const p = N(141, 13);
      p.fill(all, C.mus, { flat: 1 });
      // 風：一圈一圈往外捲，邊邊再甩出幾個小卷
      const spiral = (cx, cy, r0, r1, turn, a0) => { let d = ''; for (let i = 0; i <= 60; i++) { const t = i / 60, a = a0 + t * turn * 6.283, r = r0 + (r1 - r0) * t; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * r * 1.12 | 0) + ' ' + (cy + Math.sin(a) * r | 0); } return d; };
      swirl(p, spiral(600, 400, 60, 760, 2.2, 0), 120, C.cream); swirl(p, spiral(600, 400, 40, 760, 2.2, 1.6), 70, C.sky); swirl(p, spiral(600, 400, 60, 700, 2.1, 3.1), 90, '#fbd35c'); swirl(p, spiral(600, 400, 80, 740, 2.1, 4.5), 44, '#fff');
      swirl(p, spiral(170, 250, 14, 130, 1.5, 2), 34, C.tom); swirl(p, spiral(1050, 300, 14, 140, -1.5, 1), 34, C.tom); swirl(p, spiral(980, 90, 10, 80, 1.4, 3), 26, C.teal);
      p.shape('M-60 900C200 860 360 760 560 700S960 580 1260 560V1060H-60Z', C.teal, 15, { hatch: [400, 700, 1240, 1040, C.dteal, 46, -30, 19] });
      const seed = (x, y, k, r) => p.g(`translate(${x} ${y}) rotate(${r}) scale(${k})`, () => p.ink('M0 60Q6 30 0 0', 7).ink('M0 0L-34-34M0 0L-14-46M0 0L14-46M0 0L36-32', 7, { c: '#fff' }).fill(oval(0, 62, 6, 11), C.brown, { flat: 1 }));
      for (let i = 0; i < 24; i++) seed(600 + 560 * hash(i, 5), 340 + 330 * hash(i, 6), .8 + .5 * hash(i, 8), 30 + 50 * hash(i, 9));
      const puff = (x, y, k) => { p.ink(`M${x} ${y}Q${x + 24 * k} ${y - 110 * k} ${x + 40 * k} ${y - 210 * k}`, 12 * k, { c: C.leaf }); p.g(`translate(${x + 42 * k} ${y - 230 * k}) scale(${k})`, () => { p.fill(oval(0, 0, 62, 60), '#fff'); for (let a = 0; a < 14; a++) p.g(`rotate(${a * 26})`, () => p.ink('M0-10L0-66M0-66L-9-76M0-66L9-76', 5)); p.fill(oval(0, 0, 13), C.brown); }); };
      puff(130, 1020, 1.5); puff(1040, 1030, 1.4); puff(960, 900, .8); puff(280, 960, .9); grass(p, 20, 1070, 1.6, C.leaf); grass(p, 1180, 1070, 1.8, C.leaf); return p.end();
    },
    fork() {
      const p = N(171, 14);
      p.fill(all, C.tom, { flat: 1 }); swirl(p, 'M-60 150C300 90 700 200 1260 120', 80, '#f2694a'); swirl(p, 'M-60 330C300 260 700 380 1260 290', 60, '#f58f7c'); swirl(p, 'M-60 470C300 420 700 520 1260 440', 60, C.mus);
      p.shape(oval(640, 520, 230, 220), C.mus, 14, { hatch: [640, 380, 860, 720, C.och, 32, -58, 15] });
      p.shape('M-60 640C240 560 520 640 700 620S1060 590 1260 640V1060H-60Z', C.och, 13, { hatch: [0, 660, 1200, 1040, C.brown, 60, -14, 17] });
      // 右邊：亮亮的河
      p.shape('M1260 590C1120 620 980 610 960 660S1140 730 1080 800S820 850 860 940S1000 1040 1020 1070H1260Z', C.sky, 13).ink('M1040 660Q1090 646 1140 660M1010 850Q1060 832 1110 850T1200 846M960 930Q1010 912 1060 932M1120 740Q1160 726 1210 742', 11, { c: C.cream });
      // 左邊：黑黑的森林，裡面有人在看
      const pine = (x, y, k, c) => p.g(`translate(${x} ${y}) rotate(${hash(x, 2) * 6}) scale(${k})`, () => p.shape('M-18 20L-14-60L18-60L20 20Z', C.dbrown, 9).shape('M4-420L70-290L38-292L104-170L60-176L136-40Q0-10-130-44L-58-180L-100-172L-36-296L-68-292Z', c, 13, { hatch: [0, -380, 130, -40, '#1d2b3a', 26, -62, 13] }));
      pine(330, 700, .8, C.dteal); pine(60, 760, 1.4, C.dteal); pine(210, 820, 1.35, C.night); pine(-10, 960, 1.9, C.night);
      [[96, 640, 1], [226, 700, .8], [30, 800, .9]].forEach(([x, y, k]) => p.fill(oval(x - 16 * k, y, 13 * k, 10 * k), C.mus, { flat: 1 }).fill(oval(x + 18 * k, y, 13 * k, 10 * k), C.mus, { flat: 1 }).fill(oval(x - 14 * k, y, 5 * k), C.ink, { flat: 1, dx: 0, dy: 0 }).fill(oval(x + 20 * k, y, 5 * k), C.ink, { flat: 1, dx: 0, dy: 0 }));
      p.shape('M430 1070C500 980 560 930 540 880S380 800 330 740L400 720C470 770 580 800 620 860C660 800 800 760 960 680L990 720C880 790 760 840 720 910S780 1010 820 1070Z', C.cream, 13);
      // 大木牌
      p.shape('M560 900L574 90L640 86L650 896Z', C.brown, 15, { hatch: [606, 90, 650, 890, C.dbrown, 28, 84, 12] });
      p.shape('M690 150L330 130L224 214L326 306L694 300Z', C.cream, 15, { hatch: [480, 140, 690, 300, '#e2b978', 26, -10, 11] }).shape('M520 356L880 340L996 424L888 516L516 508Z', C.cream, 15, { hatch: [700, 350, 960, 500, '#e2b978', 26, -10, 11] });
      p.g('translate(400 284)', () => p.shape('M0-120L44-40L-40-38Z', C.teal, 9).shape('M2-80L56 0L-52 2Z', C.teal, 9)); p.g('translate(530 286)', () => p.shape('M0-120L44-40L-40-38Z', C.teal, 9).shape('M2-80L56 0L-52 2Z', C.teal, 9));
      p.ink('M610 400Q650 366 690 398T770 396T860 392', 17, { c: C.sky }).ink('M600 456Q640 424 680 454T760 452T850 448', 17, { c: C.sky });
      [[650, 176], [648, 270], [560, 384], [562, 478]].forEach(([x, y]) => p.fill(oval(x, y, 9), C.ink, { flat: 1 }));
      grass(p, 1180, 1070, 1.2, C.dteal); return p.end();
    },
  };
  function env(p, x, y, k, r, c = C.cream) { p.g(`translate(${x} ${y}) rotate(${r}) scale(${k})`, () => p.shape('M-74-48L72-54L78 46L-70 52Z', c, 10).ink('M-72-46L4 12L70-52', 9).shape('M-8 8C-14-12 14-16 18 2C20 20-4 24-8 8Z', C.tom, 6)); }
  window.SCENES = S; window.SCENEKIT = { N, C, all, house, mill, cloud, swirl, grass, flower, loaf, bun, bag, env };   // scenes2.js 接著用
})();
