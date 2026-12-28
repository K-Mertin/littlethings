// 故事檢查：走遍一款故事所有走得到的分支。
//   node tools/story/check.mjs [windmail|frame13|thatcase] [--paths]
// 檢查：跳到不存在的場景、走不到的場景／選項、卡住（沒有選項能選）、走不到的結局、沒宣告的變數、
//       不存在的背景／角色／表情／圖示／音樂／音效、簡體字、孩子那款太長的句子。有錯就 exit 1。
// 走法：從第一個場景開始做廣度搜尋；「之後再也不會用到的變數」不算不同狀態，所以章節變多也走得完。
import { load } from './load.mjs';
const GAMES = ['windmail', 'frame13', 'thatcase'], args = process.argv.slice(2), showPaths = args.includes('--paths');
const only = args.filter(a => !a.startsWith('-')), LIMIT = 700000;
// 只收「繁體裡不會出現」的常見簡體字
const SIMP = new Set([...'们这个么为说时来对会过还没发经问题东车门开关听见觉让给从谁钱风飞马鸟鱼书长张间头话语请谢难现实业务专产两严丧丰临丽举义乐习乡买乱争于亏亚亲亿仅仓仪价众优伙伞伟传伤伦伪体佣侠侣侦侧侨俭债倾偿储儿党兰兴养兽冈册写军农冯冲决况冻净凉减凑凤凭凯击划刘则刚创删别剂剑剧劝办动励劲劳势勋匀华协单卖卢卫却厂厅历厉压厌厕厦县参双变叠叶号叹吓吕吗吨启吴呐员呛呜咏咙响哑哗哟唤啸喷嘱团园围图圆圣场坏块坚坛坝坟坠垄垒垦垫墙壮声壳处备复够夹夺奋奖妆妇妈娱婴孙学宁宝审宪宫宽宾对寻导寿将尔尘尝层属岁岛岭峡币帅师帐帘带帮庄庆库应庙废广异弃弥弯弹强归录彻径忆忧怀态怜总恋恶恼悬惊惧惨惯愤愿懒战户扑执扩扫扬扰抚抛抢护报拟拥拦拧择挂挡挣挤挥损捡换据掷携摄摆摇撑敌数斋斩断无旧昼显晋晒晓晕暂术机杀杂权条杨极构枪枫柜标栈栋栏树样桥桨梦检楼横欢欧歼残毁毕毙气汇汉汤沟沪泪泼泽洁洒浅浆浇测济浑浓涛润涨渊渐渔温湾湿滚满滤滥滨滩潜灭灯灵灾炉炼烂烛烟烦烧热爱爷牵牺状犹狮独狱猎猪猫献环玛电画畅疗疯痒监盖盘着睁矿码砖础硕确碍礼祸离种积称稳穷窃窝竖竞笔筑签简粮纠红约级纪纯纱纲纳纵纷纸线练组细织终绍经绑绒结绕绘给络绝统绢绣继绩绪续维绵综绿缓编缘缝缠缩缴网罗罚职联聪肃肠肤肿胀胁胆胜脉脏脑脚脱脸舰艺节芜苏苹范茎荐荡荣药莲获萝营萧蓝蔷虑虽虾蚀蚁蛮补衬装规视览觉触誉计订认讨训议记讲许论设访证评识诉词译试诗诚详误诱谈谋谎谐谓谜谨谱贝负贡财责贤败货质贩贪贫购贯贱贴贵贷贸费贺贼资赏赔赖赚赛赞赠赶赵趋跃践踪轨转轮软轰轻载较辅辆辈辉输辞边达迁迈运进远违连迟适选逊递逻遗邓邮邻郑酱酿释鉴针钉钓钟钢钥钩铁铃铅铜银铺链销锁锅错锋锦键锯镇镜闪闭闯闲闹闻阁阅阔队阳阴阵阶际陆陈险随隐隶难雾静韩页顶项顺须顾顿预领颇频颗颜额颤饥饭饮饰饱饿馆馒驰驱驳驶驻驾骂骄验骑骗骚鲜鸡鸣鸭鸽鹅鹤麦黄齐齿龄龙'].filter(c => !'着范余于系别划夸台只干斗冲吓占征汇吁叶号协向周岁千秋克托采谷松板里面丑了几'.includes(c)));
for (const c of '叶胡后吃才台占只向布周秋冬克托面里了几丑谷松余系干斗征千划夸') SIMP.delete(c);
let bad = 0;
for (const slug of (only.length ? only : GAMES)) {
  const errs = [], warns = [], err = s => errs.push(s), warn = s => warns.push(s);
  const { SK, SKA, SKD, STORY, S, missing } = load(slug), { meta, art, texts } = STORY;
  for (const f of missing) err(`story/${f} 沒有在 index.html 載入`);
  const kid = !!(meta.ui || {}).pics, all = Object.values(S.scenes);
  // ---- 靜態檢查 ----
  const nameOK = (n, at) => {
    if (n.startsWith('seen.')) { if (!S.scenes[n.slice(5)]) err(`${at} 用到不存在的場景 ${n}`); }
    else if (n.startsWith('item.')) { if (!meta.items[n.slice(5)]) err(`${at} 沒有這樣東西 ${n}`); }
    else if (n.startsWith('clue.')) { if (!meta.clues[n.slice(5)]) err(`${at} 沒有這條線索 ${n}`); }
    else if (!meta.vars[n]) err(`${at} 變數沒宣告 ${n}`);
  };
  const reads = {}, next = {}, writes = new Set(), readAll = new Set();
  const inline = t => [...String(t).matchAll(/\{([^|{}]+)\|/g)].flatMap(m => SK.expr(m[1]).names);
  for (const sc of all) {
    const r = reads[sc.id] = new Set(), n = next[sc.id] = new Set(), at = `${sc.ch}/${sc.id}`;
    const use = l => l.forEach(x => { nameOK(x, at); r.add(x); readAll.add(x); });
    const go = to => { if (!S.scenes[to]) err(`${at} 跳到不存在的場景 ${to}`); else n.add(to); };
    for (const op of sc.ops) {
      if (op.cond) use(op.cond.names); if (op.test) use(op.test.names);
      if (op.t === 'set') op.fx.forEach(f => { nameOK(f.k, at); writes.add(f.k); });
      if (op.t === 'goto') go(op.to);
      if (op.t === 'next') { const c = SK.nextChapter(S, sc.ch); if (c && c.comp) go(c.comp.start); }
      if (op.t === 'end' && !meta.endings[op.id]) err(`${at} 沒有這個結局 ${op.id}`);
      if (op.t === 'get') { nameOK(op.kind + '.' + op.id, at); if (op.kind === 'item') use(['item.' + op.id]); }
      if (op.t === 'lose') { nameOK('item.' + op.id, at); }
      if (op.t === 'bg' && !art.bg[op.id]) err(`${at} 沒有背景 ${op.id}`);
      if (op.t === 'music' && op.id !== 'off' && !SKA.MOODS[op.id]) err(`${at} 沒有音樂 ${op.id}`);
      if (op.t === 'sfx' && !SKA.SFX[op.id]) err(`${at} 沒有音效 ${op.id}`);
      if (op.t === 'fx' && !['shake', 'flash', 'dark'].includes(op.id)) err(`${at} 沒有效果 ${op.id}`);
      if (op.t === 'show' && !art.char[op.who]) err(`${at} 沒有角色圖 ${op.who}`);
      if (op.t === 'show' && op.side && !['left', 'center', 'right'].includes(op.side)) err(`${at} 位置不對 ${op.side}`);
      if (op.t === 'say') { if (op.who && !meta.cast[op.who]) err(`${at} 沒有這個人 ${op.who}`); use(inline(op.text)); if (kid && op.text.length > 40) warn(`${at} 句子 ${op.text.length} 字：${op.text}`); }
      if (op.t === 'card') { op.lines.forEach(l => use(inline(l))); if (op.kind === 'photo' && !art.photo[op.id]) err(`${at} 沒有照片 ${op.id}`); if (!['photo', 'letter', 'note', 'mail', 'chat'].includes(op.kind)) err(`${at} 卡片種類不對 ${op.kind}`); }
      if ((op.t === 'show' || op.t === 'say') && op.face && !SKD.FACE[op.face] && !(kid && ['grumpy', 'sleep'].includes(op.face)) && !((art.char[op.who] || {}).faces || []).includes(op.face)) err(`${at} 沒有表情 ${op.face}`);
    }
    for (const c of sc.choices) {
      go(c.to); if (c.cond) use(c.cond.names); if (c.once) use(['seen.' + c.to]); if (c.need && c.need !== '*') use([c.need]);
      c.fx.forEach(f => { nameOK(f.k, at); writes.add(f.k); });
      if (kid && !c.need && !art.icon[c.icon]) err(`${at} 選項沒有圖：${c.text}（${c.icon}）`);
    }
    if (sc.ask && !sc.choices.some(c => c.need === '*')) err(`${at} ~ask 少了「= * -> …」`);
  }
  for (const k of ['items', 'clues']) for (const [id, d] of Object.entries(meta[k] || {})) if (!art.icon[d.icon]) err(`${k}.${id} 沒有圖示 ${d.icon}`);
  for (const [k, d] of Object.entries(meta.vars)) if (d.icon && !art.icon[d.icon]) err(`變數 ${k} 沒有圖示 ${d.icon}`);
  for (const [k, d] of Object.entries(meta.endings)) if (!art.bg[d.art]) err(`結局 ${k} 沒有圖 ${d.art}`);
  for (const c of meta.chapters) if (c.cover && !art.bg[c.cover]) err(`章 ${c.id} 沒有封面 ${c.cover}`);
  const later = Object.keys(meta.vars).filter(k => writes.has(k) && !readAll.has(k) && !meta.vars[k].label && !k.startsWith('met.'));
  const whole = JSON.stringify(meta) + Object.values(texts).map(t => t.text).join('');
  const simp = [...new Set([...whole].filter(c => SIMP.has(c)))]; if (simp.length) err('可能是簡體字：' + simp.join(' '));

  // ---- 走遍所有分支 ----
  const live = Object.fromEntries(all.map(s => [s.id, new Set(reads[s.id])]));
  for (let ch = true; ch;) { ch = false; for (const s of all) for (const n of next[s.id]) for (const x of live[n]) if (!live[s.id].has(x)) { live[s.id].add(x); ch = true; } }
  const key = st => st.sc + '|' + Object.keys(st.v).filter(k => live[st.sc].has(k)).sort().map(k => k + '=' + st.v[k]).join(',');
  const back = [[]], fin = [];   // 倒著走，確認每個狀態都到得了結局或章尾
  const slim = st => { const v = {}; for (const k in st.v) if (live[st.sc].has(k)) v[k] = st.v[k]; return { sc: st.sc, ip: 0, v }; };
  const seenSc = new Set(), seenOpt = new Set(), ends = {}, tobe = new Set(), q = [{ st: SK.newState(S), path: null }], done = new Map([[key(q[0].st), 0]]);
  const pathOf = n => { const o = []; for (; n; n = n.up) if (n.pick != null) o.unshift(n.pick); return o; };
  let head = 0, stuck = 0;
  while (head < q.length && q.length < LIMIT) {
    const me = head, node = q[head]; q[head++] = null; const st = node.st; let e;
    try { do { seenSc.add(st.sc); e = SK.step(S, st); seenSc.add(st.sc); } while (!['choices', 'ask', 'end', 'tobe'].includes(e.t)); }
    catch (x) { err(x.message); break; }
    if (e.t === 'end' || e.t === 'tobe') fin.push(me);
    if (e.t === 'end') { if (!ends[e.id]) ends[e.id] = pathOf(node); continue; }
    if (e.t === 'tobe') { tobe.add(e.from); continue; }
    const can = e.list.filter(o => !o.locked);
    if (!can.length) { if (!stuck++) err(`卡住：${st.sc}，走法：${pathOf(node).join(' → ')}`); continue; }
    for (const o of can) {
      seenOpt.add(st.sc + '#' + o.i);
      const n = { sc: st.sc, ip: st.ip, v: { ...st.v } }; SK.choose(S, n, o.i); const k = key(n);
      let t = done.get(k);
      if (t == null) { t = q.length; done.set(k, t); back.push([]); q.push({ st: slim(n), up: node, pick: o.text || o.need }); }
      back[t].push(me);
    }
  }
  if (q.length < LIMIT) { const ok = new Uint8Array(q.length), todo = [...fin]; todo.forEach(i => ok[i] = 1); while (todo.length) for (const p of back[todo.pop()]) if (!ok[p]) { ok[p] = 1; todo.push(p); } const n = q.length - ok.reduce((a, b) => a + b, 0); if (n) err(`有 ${n} 種狀態會一直繞圈，走不到任何結局`); }
  if (q.length >= LIMIT) {   // 狀態太多：改成大量隨機走，確認每個場景、選項、結局都走得到
    let sd = 11; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, W = 40000;
    for (let r = 0; r < W; r++) { const st = SK.newState(S), tried = {}, way = []; for (let g = 0; g < 3000; g++) { let e; do { seenSc.add(st.sc); e = SK.step(S, st); seenSc.add(st.sc); } while (!['choices', 'ask', 'end', 'tobe'].includes(e.t)); if (e.t === 'end') { if (!ends[e.id]) ends[e.id] = way; break; } if (e.t === 'tobe') { tobe.add(e.from); break; } const can = e.list.filter(o => !o.locked); if (!can.length) { if (!stuck++) err(`卡住：${st.sc}，走法：${way.join(' → ')}`); break; } const m = Math.min(...can.map(o => tried[st.sc + o.i] || 0)), pool = can.filter(o => (tried[st.sc + o.i] || 0) === m), o = pool[Math.floor(rn() * pool.length)]; tried[st.sc + o.i] = m + 1; seenOpt.add(st.sc + '#' + o.i); way.push(o.text || o.need); SK.choose(S, st, o.i); if (g === 2999) err('隨機走 3000 步還沒到結局：' + st.sc); } }
    warn(`狀態超過 ${LIMIT} 種，前面的全部走過，後面用 ${W} 趟隨機走補`);
  }
  for (const s of all) { if (!seenSc.has(s.id)) err(`走不到的場景：${s.ch}/${s.id}`); else s.choices.forEach((c, i) => { if (!seenOpt.has(s.id + '#' + i)) err(`永遠選不到的選項：${s.id}「${c.text || c.need}」`); }); }
  const full = S.chapters.length === meta.chapters.length;
  if (full) for (const k of Object.keys(meta.endings)) if (!ends[k]) err('走不到的結局：' + k);

  // ---- 份量 ----
  const len = {}; let total = 0; for (const s of all) for (const op of s.ops) { const n = op.t === 'say' ? op.text.length : op.t === 'card' ? op.title.length + op.lines.join('').length : 0; len[s.ch] = (len[s.ch] || 0) + n; total += n; }
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, runs = [];
  for (let r = 0; r < 300; r++) { const st = SK.newState(S), tried = {}; let n = 0, c = 0; for (let g = 0; g < 20000; g++) { const e = SK.step(S, st); if (e.t === 'say') n += e.text.length; else if (e.t === 'card') n += e.title.length + e.lines.join('').length; else if (e.t === 'end' || e.t === 'tobe') break; else if (e.t === 'choices' || e.t === 'ask') { const t = o => tried[st.sc + o.i] || 0, can = e.list.filter(o => !o.locked), m = Math.min(...can.map(t)), pool = can.filter(o => t(o) === m), o = pool[Math.floor(rnd() * pool.length)]; tried[st.sc + o.i] = t(o) + 1; SK.choose(S, st, o.i); c++; } } runs.push([n, c]); }
  const avg = i => Math.round(runs.reduce((a, r) => a + r[i], 0) / runs.length), speed = kid ? 190 : 380;
  console.log(`\n【${meta.title}】${S.chapters.length}/${meta.chapters.length} 章，${all.length} 個場景，${total} 字；一趟平均 ${avg(0)} 字、${avg(1)} 次選擇，約 ${Math.round(avg(0) / speed)} 分鐘`);
  console.log(`  走過 ${done.size} 種狀態；到得了的結局 ${Object.keys(ends).length}/${Object.keys(meta.endings).length}：${Object.keys(ends).map(k => meta.endings[k].name).join('、') || '（還沒寫到）'}${tobe.size ? `；走得到 ${[...tobe].join('、')} 的結尾` : ''}`);
  if (later.length && !full) console.log('  這些選擇已經記下、等後面章節用到：' + later.join(' '));
  if (later.length && full) warn('記了但沒有用到的變數：' + later.join(' '));
  if (showPaths) for (const [k, p] of Object.entries(ends)) console.log(`  ${meta.endings[k].name}：${p.join(' → ')}`);
  warns.forEach(w => console.log('  注意：' + w)); errs.forEach(e => console.log('  錯誤：' + e)); console.log(errs.length ? `  ${errs.length} 個錯誤` : '  沒有錯誤');
  bad += errs.length;
}
process.exit(bad ? 1 : 0);
