// 戰役：地形＋兩邊的部隊。座標：藍軍在 +z，紅軍在 −z。n 是「高畫質」的人數，會依裝置縮小。
// behavior（電腦）：hold 守著、敵人靠近才衝；wait 等 waitT 秒再衝；advance 直接衝；flank 騎兵繞側邊打弓箭手
import { T } from './sim.js';
const S = (type, n, x, z, o = {}) => ({ type, n, x, z, ...o });

export const BATTLES = [
  {
    id: 'plain', name: '平原對決', icon: '⚔️',
    intro: '第一戰！兩邊都是劍盾兵。先點一隊（或按「全選」），再點地上讓他們走過去；按「📏 排隊形」再在地上拖一條線，可以排成一橫排。拖曳畫面只會移動鏡頭，不會亂下命令。準備好按「開戰」。',
    tip: '把三隊排成一直線，比較不會被包圍。旗子下面金色的細線是士氣：同伴倒下、被從背後打都會掉，掉光整隊會嚇跑。騎馬的是將軍，地上那圈光裡面的隊伍比較勇敢；打倒敵人的將軍，敵人全軍都會慌。',
    terrain: {},
    blue: [S(T.SWORD, 125, -26, 30), S(T.SWORD, 125, 0, 30), S(T.SWORD, 125, 26, 30)],
    red: [S(T.SWORD, 110, -26, -30, { behavior: 'wait', waitT: 4 }), S(T.SWORD, 110, 0, -30, { behavior: 'wait', waitT: 4 }), S(T.SWORD, 110, 26, -30, { behavior: 'wait', waitT: 4 })],
  },
  {
    id: 'hill', name: '弓箭手的山丘', icon: '🏹',
    intro: '敵人比較多！你的弓箭手站在山丘上，射得比較遠。讓劍盾兵在山腳擋住敵人，弓箭手一直射。',
    tip: '劍盾兵的盾牌可以擋一半的箭；站在高處的弓箭手射程多 25%。',
    terrain: { hills: [{ x: 0, z: 34, r: 34, h: 7 }] },
    blue: [S(T.ARCHER, 100, -18, 36), S(T.ARCHER, 100, 18, 36), S(T.SWORD, 110, -20, 14), S(T.SWORD, 110, 20, 14)],
    red: [-48, -24, 0, 24, 48].map((x) => S(T.SWORD, 72, x, -40, { behavior: 'wait', waitT: 3 })),
  },
  {
    id: 'river', name: '過河', icon: '🌉',
    intro: '敵人守在河對岸。走進河裡會變很慢，還會被弓箭射。中間有座橋，兩邊各有一個淺灘（走得比較快）。',
    tip: '騎兵從淺灘繞過去，打敵人的弓箭手！',
    terrain: { river: { z: 0, amp: 5, f: 0.03, w: 6, fords: [-70, 70], bridges: [0] } },
    blue: [S(T.SWORD, 110, -14, 32), S(T.SWORD, 110, 14, 32), S(T.ARCHER, 90, 0, 46), S(T.CAV, 60, -50, 40), S(T.CAV, 60, 50, 40)],
    red: [S(T.ARCHER, 90, -20, -20, { behavior: 'hold' }), S(T.ARCHER, 90, 20, -20, { behavior: 'hold' }), S(T.SWORD, 110, -12, -34, { behavior: 'hold' }), S(T.SWORD, 110, 12, -34, { behavior: 'hold' })],
  },
  {
    id: 'flank', name: '騎兵包抄', icon: '🐎',
    intro: '敵人有一整排弓箭手躲在後面。正面衝會被射成刺蝟，試試看讓騎兵從旁邊繞過去。',
    tip: '騎兵跑很快、衝鋒的第一下傷害有 2.5 倍（還會嚇到敵人，士氣大掉），但不要讓他們一直跟劍盾兵纏鬥。',
    terrain: { hills: [{ x: -70, z: 0, r: 25, h: 4 }, { x: 70, z: 0, r: 25, h: 4 }] },
    blue: [S(T.SWORD, 110, -16, 30), S(T.SWORD, 110, 16, 30), S(T.CAV, 70, -60, 36), S(T.CAV, 70, 60, 36)],
    red: [S(T.ARCHER, 90, -30, -52, { behavior: 'hold' }), S(T.ARCHER, 90, 0, -54, { behavior: 'hold' }), S(T.ARCHER, 90, 30, -52, { behavior: 'hold' }),
      S(T.SWORD, 100, -20, -30, { behavior: 'wait', waitT: 10 }), S(T.SWORD, 100, 20, -30, { behavior: 'wait', waitT: 10 })],
  },
  {
    id: 'forest', name: '森林伏擊', icon: '🌲',
    intro: '敵人的弓箭手很多，還有騎兵會從旁邊繞過來。樹林可以擋掉一半的箭，但在裡面走得比較慢。',
    tip: '弓箭手躲進樹林，劍盾兵守在樹林前面。',
    terrain: { forests: [{ x: -42, z: 14, r: 18 }, { x: 42, z: 14, r: 18 }, { x: 0, z: -45, r: 12 }] },
    blue: [S(T.SWORD, 110, -20, 30), S(T.SWORD, 110, 0, 30), S(T.SWORD, 110, 20, 30), S(T.ARCHER, 90, -14, 44), S(T.ARCHER, 90, 14, 44)],
    red: [S(T.ARCHER, 54, -36, -36, { behavior: 'wait', waitT: 8 }), S(T.ARCHER, 54, -12, -38, { behavior: 'wait', waitT: 8 }), S(T.ARCHER, 54, 12, -38, { behavior: 'wait', waitT: 8 }), S(T.ARCHER, 54, 36, -36, { behavior: 'wait', waitT: 8 }),
      S(T.CAV, 25, -70, -30, { behavior: 'flank' }), S(T.CAV, 25, 70, -30, { behavior: 'flank' })],
  },
  {
    id: 'pike', name: '長槍陣', icon: '🔱',
    intro: '新兵種：長槍兵！敵人派了一大群騎兵衝過來。長槍兵的槍很長，打騎兵傷害 3 倍，騎兵衝進槍陣反而會受傷。',
    tip: '把長槍兵排在最前面擋騎兵，弓箭手躲在後面射。長槍兵沒有盾，怕箭，不要讓他們站在敵人弓箭手前面發呆。',
    terrain: { hills: [{ x: 0, z: 48, r: 26, h: 4 }] },
    blue: [S(T.SPEAR, 110, -24, 26), S(T.SPEAR, 110, 24, 26), S(T.ARCHER, 90, -16, 44), S(T.ARCHER, 90, 16, 44)],
    red: [S(T.CAV, 70, -50, -40, { behavior: 'advance' }), S(T.CAV, 70, 0, -44, { behavior: 'advance' }), S(T.CAV, 70, 50, -40, { behavior: 'advance' }),
      S(T.SWORD, 70, -18, -60, { behavior: 'wait', waitT: 22 }), S(T.SWORD, 70, 18, -60, { behavior: 'wait', waitT: 22 })],
  },
  {
    id: 'pass', name: '山谷關口', icon: '⛰️',
    intro: '敵軍要穿過兩座山中間的關口。守住出口！敵人有劍盾兵、長槍兵和騎兵，兵種要互相剋：長槍剋騎兵、劍盾兵擋箭、騎兵繞後打弓箭手和槍兵。',
    tip: '關口很窄，敵人會擠在一起，弓箭手站在兩邊的山上射最痛。',
    terrain: { hills: [{ x: -62, z: 0, r: 40, h: 9 }, { x: 62, z: 0, r: 40, h: 9 }], forests: [{ x: -95, z: 40, r: 14 }, { x: 95, z: 40, r: 14 }] },
    blue: [S(T.SWORD, 120, -14, 30), S(T.SPEAR, 110, 14, 30), S(T.ARCHER, 90, -44, 12), S(T.ARCHER, 90, 44, 12), S(T.CAV, 70, 0, 52)],
    red: [S(T.SWORD, 80, -14, -40, { behavior: 'advance' }), S(T.SWORD, 80, 14, -40, { behavior: 'advance' }), S(T.SPEAR, 60, 0, -56, { behavior: 'advance' }),
      S(T.ARCHER, 50, 0, -70, { behavior: 'wait', waitT: 6 }), S(T.CAV, 35, -30, -64, { behavior: 'advance' }), S(T.CAV, 35, 30, -64, { behavior: 'advance' })],
  },
  {
    id: 'bridge', name: '守住石橋', icon: '🌁',
    intro: '敵人要過河打過來，這條河只有中間一座橋，河水很深，涉水過來非常慢。人比我們多，不要讓他們全部一起上岸！',
    tip: '敵人在河裡走得很慢，又不能好好打架：趁他們一隊一隊爬上岸的時候衝上去打，弓箭手站在河邊一直射。',
    terrain: { river: { z: 0, amp: 2, f: 0.02, w: 7, fords: [], bridges: [0], deep: true }, forests: [{ x: -70, z: 40, r: 16 }, { x: 70, z: 40, r: 16 }] },
    blue: [S(T.SPEAR, 100, 0, 16), S(T.SWORD, 100, -22, 18), S(T.SWORD, 100, 22, 18), S(T.ARCHER, 80, -34, 30), S(T.ARCHER, 80, 34, 30)],
    red: [-48, -16, 16, 48].map((x) => S(T.SWORD, 66, x, -38, { behavior: 'wait', waitT: 6 })).concat([S(T.CAV, 40, -30, -60, { behavior: 'wait', waitT: 14 }), S(T.CAV, 40, 30, -60, { behavior: 'wait', waitT: 14 }), S(T.ARCHER, 50, 0, -26, { behavior: 'hold' })]),
  },
  {
    id: 'raw', name: '嚇跑新兵', icon: '😱',
    intro: '敵人人很多，但都是剛來的新兵，士氣比較低（旗子下面的金色線比較短）。正面硬拚會輸，從側面或後面衝他們，整隊就會嚇跑，旁邊的隊伍也會跟著慌！',
    tip: '劍盾兵在正面擋住，騎兵從兩邊繞到後面衝。敵人只要嚇跑了就不算還在打。',
    terrain: { hills: [{ x: 0, z: 50, r: 24, h: 4 }] },
    blue: [S(T.SWORD, 110, -14, 26), S(T.SWORD, 110, 14, 26), S(T.CAV, 70, -60, 34), S(T.CAV, 70, 60, 34)],
    red: [-56, -28, 0, 28, 56].map((x) => S(T.SWORD, 100, x, -26, { behavior: 'wait', waitT: 10, morale: 55 })).concat([S(T.ARCHER, 80, -20, -48, { behavior: 'hold', morale: 55 }), S(T.ARCHER, 80, 20, -48, { behavior: 'hold', morale: 55 })]),
  },
  {
    id: 'siege', name: '投石車來了', icon: '🪨',
    intro: '敵人在後面架了投石車，石頭會從很遠的地方砸過來，一砸就是一片！我們也有一隊投石車。',
    tip: '投石車打不到很近的敵人：派騎兵從旁邊繞過去衝投石車。我們的投石車可以先砸敵人的弓箭手。',
    terrain: { hills: [{ x: 0, z: -58, r: 26, h: 5 }], forests: [{ x: -72, z: -10, r: 14 }, { x: 72, z: -10, r: 14 }] },
    blue: [S(T.SWORD, 110, -26, 20), S(T.SWORD, 110, 0, 20), S(T.SWORD, 110, 26, 20), S(T.ARCHER, 90, -14, 38), S(T.ARCHER, 90, 14, 38), S(T.CAV, 60, -66, 30), S(T.CAV, 60, 66, 30), S(T.CAT, 4, 0, 56)],
    red: [-30, 0, 30].map((x) => S(T.SWORD, 110, x, -24, { behavior: 'wait', waitT: 25 })).concat([S(T.ARCHER, 90, 0, -40, { behavior: 'hold' }), S(T.CAV, 40, -60, -40, { behavior: 'flank' }), S(T.CAV, 40, 60, -40, { behavior: 'flank' }), S(T.CAT, 5, -18, -60, { behavior: 'hold' }), S(T.CAT, 5, 18, -60, { behavior: 'hold' })]),
  },
  {
    id: 'castle', name: '城牆攻防戰', icon: '🏯',
    intro: '我們守城！弓箭手站在城牆上，射得比較遠、也比較不怕箭。敵人會用投石車和劍盾兵猛攻城門——城門破了，他們就會衝進來。',
    tip: '城牆上的弓箭手往下射特別痛，不要讓他們下來。守在城門後面也能贏，但會打得很辛苦；趁敵人擠在城門口時從城門衝出去，再去拆投石車和弓箭手，可以剩下更多人。',
    terrain: {
      walls: [{ x0: -122, z0: 22, x1: -6, z1: 22 }, { x0: 6, z0: 22, x1: 122, z1: 22 }],
      gates: [{ x0: -6, z0: 22, x1: 6, z1: 22, hp: 4000 }],
      hills: [{ x: 0, z: 62, r: 30, h: 2 }], forests: [{ x: -80, z: -40, r: 14 }, { x: 84, z: -46, r: 12 }],
    },
    blue: [-62, -26, 26, 62].map((x) => S(T.ARCHER, 70, x, 22, { onWall: true, width: 38 })).concat([
      S(T.SPEAR, 110, 0, 32), S(T.SWORD, 120, -16, 40), S(T.SWORD, 120, 16, 40), S(T.CAV, 50, -50, 52), S(T.CAV, 50, 50, 52)]),
    red: [-60, -36, -12, 12, 36, 60].map((x) => S(T.SWORD, 82, x, -28, { behavior: 'advance' })).concat([
      S(T.ARCHER, 70, -30, -44, { behavior: 'advance' }), S(T.ARCHER, 70, 30, -44, { behavior: 'advance' }),
      S(T.CAT, 5, -22, -62, { behavior: 'hold' }), S(T.CAT, 5, 22, -62, { behavior: 'hold' }),
      S(T.CAV, 45, -80, -50, { behavior: 'wait', waitT: 50 }), S(T.CAV, 45, 80, -50, { behavior: 'wait', waitT: 50 })]),
  },
  {
    id: 'grand', name: '萬軍大決戰', icon: '🏰',
    intro: '最後一戰：兩邊加起來快三千人。弓箭手、劍盾兵、騎兵全部用上！',
    tip: '先用弓箭手消耗敵人，劍盾兵頂住，騎兵等敵人纏住了再從側面衝。',
    terrain: { hills: [{ x: -60, z: 40, r: 30, h: 6 }, { x: 60, z: -40, r: 30, h: 6 }], forests: [{ x: 75, z: 25, r: 16 }, { x: -78, z: -28, r: 16 }] },
    blue: [-60, -36, -12, 12, 36, 60].map((x) => S(T.SWORD, 140, x, 22)).concat([S(T.ARCHER, 120, -60, 42), S(T.ARCHER, 120, -20, 42), S(T.ARCHER, 120, 20, 42), S(T.CAV, 80, -90, 30), S(T.CAV, 80, 90, 30)]),
    red: [-72, -48, -24, 0, 24, 48, 72].map((x) => S(T.SWORD, 122, x, -24, { behavior: 'wait', waitT: 12 })).concat([S(T.ARCHER, 110, -40, -46, { behavior: 'hold' }), S(T.ARCHER, 120, 0, -48, { behavior: 'hold' }), S(T.ARCHER, 110, 40, -46, { behavior: 'hold' }),
      S(T.CAV, 80, -95, -30, { behavior: 'flank' }), S(T.CAV, 80, 95, -30, { behavior: 'flank' })]),
  },
];

// 自由對戰：每邊各種兵幾隊、哪種地形
export const FREE_TERRAINS = {
  plain: { name: '平原', def: {} },
  hills: { name: '山丘', def: { hills: [{ x: -50, z: 35, r: 30, h: 6 }, { x: 50, z: -35, r: 30, h: 6 }] } },
  river: { name: '河流', def: { river: { z: 0, amp: 5, f: 0.03, w: 6, fords: [-60, 60], bridges: [0] } } },
  forest: { name: '樹林', def: { forests: [{ x: -40, z: 0, r: 18 }, { x: 40, z: 0, r: 18 }] } },
  // 城堡：藍軍在城裡守，紅軍在城外攻（城門耐久跟「城牆攻防戰」一樣）
  castle: { name: '城堡', def: { walls: [{ x0: -122, z0: 22, x1: -6, z1: 22 }, { x0: 6, z0: 22, x1: 122, z1: 22 }], gates: [{ x0: -6, z0: 22, x1: 6, z1: 22, hp: 4000 }] } },
};
export function freeBattle(cfg) {
  const side = (team, c) => {
    const out = [], z0 = team === 0 ? 1 : -1;
    const castle = cfg.terrain === 'castle', inside = castle && team === 0;
    const row = (type, k, z, n, o = {}) => { for (let i = 0; i < k; i++) out.push(S(type, n, (i - (k - 1) / 2) * 26, z * z0, team === 1 ? { behavior: castle ? 'advance' : 'wait', waitT: 5, ...o } : o)); };
    if (inside) {
      // 城堡的藍軍：弓箭手站在城牆上（平均分在城門兩邊），近戰在城裡、騎兵在後面、投石車在最後面
      row(T.SWORD, c.sword, 42, 110); row(T.SPEAR, c.spear || 0, 32, 110);
      const na = c.archer; for (let i = 0; i < na; i++) { const side = i % 2 ? 1 : -1, k = Math.floor(i / 2); out.push(S(T.ARCHER, 100, side * (26 + k * 34), 22, { onWall: true, width: 30 })); }
      for (let i = 0; i < (c.cat || 0); i++) out.push(S(T.CAT, 5, (i - ((c.cat || 0) - 1) / 2) * 34, 70));
      for (let i = 0; i < c.cav; i++) out.push(S(T.CAV, 60, (i % 2 ? 1 : -1) * (40 + Math.floor(i / 2) * 18), 56));
      return out;
    }
    row(T.SWORD, c.sword, 26, 110); row(T.SPEAR, c.spear || 0, 14, 110); row(T.ARCHER, c.archer, 44, 100);
    for (let i = 0; i < (c.cat || 0); i++) out.push(S(T.CAT, 5, (i - ((c.cat || 0) - 1) / 2) * 34, 62 * z0, team === 1 ? { behavior: 'hold' } : {}));
    for (let i = 0; i < c.cav; i++) out.push(S(T.CAV, 60, (i % 2 ? 1 : -1) * (75 + Math.floor(i / 2) * 18), 34 * z0, team === 1 ? { behavior: castle ? 'wait' : 'flank', waitT: 40 } : {}));
    return out;
  };
  return { id: 'free', name: '自由對戰', icon: '🎲', intro: '自由對戰！排好隊形就按「開戰」。', tip: '', terrain: FREE_TERRAINS[cfg.terrain].def, blue: side(0, cfg.blue), red: side(1, cfg.red) };
}
