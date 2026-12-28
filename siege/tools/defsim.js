// 萬軍守城模擬：node siege/tools/defsim.js [policy=smart|nocls|lazy|center] [runs] [stages=1-12] [up]
// 頭目關（19–24、27）：smart 會看頭目的弱點走那一邊的兵種門，nocls 不管弱點（其他和 smart 一樣）
// 環境變數 K='{"flow":1.1}' 可以試平衡係數、DS='{"26":{"df":1.3},"sea":{"dockT":4}}' 試某一關的設定；GAME=1 只跑遊戲裡真正用的那個種子
const fs = require('fs'), vm = require('vm'), path = require('path');
const dir = path.join(__dirname, '..', 'js');
const ctx = { console, Math, JSON, localStorage: { getItem() { return null; }, setItem() { } } };
vm.createContext(ctx);
vm.runInContext(['core.js', 'levels.js', 'game.js', 'defense.js'].map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n;\n') +
  '\n;this.api={newDefense,defStep,defLaunchGiant,defPathGain,defPickCard,DEF_K,DSTAGES,SEA,get G(){return G}};', ctx);
const A = ctx.api;
if (process.env.K) Object.assign(A.DEF_K, JSON.parse(process.env.K));
if (process.env.DS) { const d = JSON.parse(process.env.DS); for (const k in d) Object.assign(k === 'sea' ? A.SEA : A.DSTAGES[k - 1], d[k]); }
const policy = process.argv[2] || 'smart', runs = +(process.argv[3] || 5);
const [s0, s1] = (process.argv[4] || '1-12').split('-').map(Number);
const upL = +(process.argv[5] || 0);
const pickCard = (G) => {
  const c = G.card;
  if (policy === 'center') return c[0];
  if (policy === 'lazy') return c[Math.floor(Math.random() * c.length)];
  if (c.includes('fix') && G.castle < G.castleMax * 0.6) return 'fix';
  for (const k of ['squad', 'rate', 'armor', 'gate', 'giant', 'fix']) if (c.includes(k)) return k;
};
let all = { w: 0, n: 0 };
for (let s = s0; s <= s1; s++) {
  let w = 0, tt = 0, cs = 0, bl = 0, to = 0;
  const n = runs;
  for (let r = 0; r < n; r++) {
    A.newDefense(s, { sim: true, seed: process.env.GAME ? undefined : 900 + r * 31 + s, up: { rate: upL, wall: upL, power: upL, giant: upL, card: Math.min(4, upL) } });
    let G = A.G, t = 0, tx = 0, thinkT = 0;
    while (G.st !== 'win' && G.st !== 'lost' && t < 300) {
      if (G.card) { A.defPickCard(pickCard(G)); continue; }
      thinkT -= 1 / 60;
      if (thinkT <= 0) {
        thinkT = policy === 'lazy' ? 1.6 : 0.3;
        const gates = G.objs.filter(o => o.t === 'gate' || o.t === 'dgap' || o.t === 'dtrench');
        let best = -1, bx = 0;
        // 有怪物快到城了就過去擋
        let ex = null, ez = 1e9;
        for (const e of G.objs) if (e.t === 'en' && !e.dead && e.z < (policy === 'lazy' ? 7 : 12) && e.z < ez) { ez = e.z; ex = e.x; }
        const bombs = G.objs.filter(o => o.t === 'lob' && o.def);
        const whirls = G.objs.filter(o => o.t === 'dwhirl'), tent = G.boss && G.boss.tent && G.boss.tent.t > 0 ? G.boss.tent : null;   // 海底：漩渦、觸手
        for (let x = -3.6; x <= 3.61; x += 0.3) {
          let v = A.defPathGain(gates, x, G.t + 1.5);
          if (G.objs.some(o => o.t === 'dwall' && Math.abs(x - o.x) < o.w)) v *= 0.4;
          if (policy === 'lazy') v = A.defPathGain(gates, x, G.t) + Math.random() * 2;
          if (G.boss && !G.boss.dead && policy === 'smart') {
            // 小兵跑過去要幾秒，弱點牌子一閃就先換邊；有怪物快到城的時候沒那麼堅持
            const cg = G.objs.find(o => o.t === 'gate' && o.k === 'cls' && Math.abs(x - o.x) <= o.w);
            const wk = G.L.swap && G.boss.swapT <= 3 ? (G.boss.weak === 'ham' ? 'bow' : 'ham') : G.boss.weak;
            v *= !cg ? 1 : cg.v === wk ? (ex != null ? 1.6 : 3) : (ex != null ? 0.8 : 0.5);
          }
          if (ex != null) v = (v + 1) / (1 + Math.abs(x - ex) * (policy === 'lazy' ? 0.8 : 1.5));
          if (policy === 'smart' || policy === 'nocls') for (const b of bombs) if (Math.abs(b.tx - x) < b.rad + 0.3) v *= 0.5;
          if (policy === 'smart' || policy === 'nocls') { for (const w of whirls) if (Math.abs(w.x - x) < w.r * 0.8) v *= 0.4; if (tent && Math.abs(x - tent.x) < 1.9) v *= 0.3; }
          if ((policy === 'smart' || policy === 'nocls') && G.gust && G.gust.warn <= 0) v = A.defPathGain(gates, x + G.gust.dir * 1.2, G.t + 1.5) > 0 ? v : v * 0.3;   // 強風時往上風處偏一點
          if (v > best) { best = v; bx = x; }
        }
        tx = policy === 'center' ? 0 : bx;
      }
      if (G.giant >= G.giantMax) A.defLaunchGiant();
      A.defStep(1 / 60, { abs: tx });
      G = A.G; t += 1 / 60;
    }
    if (G.st === 'win') { w++; cs += G.castle / G.castleMax; } else { bl += G.boss ? G.boss.hp / G.boss.max : G.base.hp / G.base.max; if (t >= 300) to++; }
    tt += t;
  }
  all.w += w; all.n += n;
  console.log(`D${String(s).padStart(2, "0")} ${policy} win ${w}/${n} castle ${w ? Math.round(100 * cs / w) : '-'}% t ${(tt / n).toFixed(0)}s lostBase ${n - w ? Math.round(100 * bl / (n - w)) : '-'}% timeout ${to}`);
}
console.log(`total ${policy} ${all.w}/${all.n}`);
