// 反彈神射手：在背景算提示、產生每日挑戰（解題要一點時間，放在 Worker 才不會讓畫面卡住）
importScripts('core.js', 'levels.js', 'gen.js');
onmessage = e => {
  const Core = self.RicoCore, d = e.data;
  if (d.type === 'daily') { postMessage({ id: d.id, def: self.RicoGen.daily(d.date) }); return; }
  if (d.type === 'solve') {               // 關卡編輯器的「檢查」
    const w = Core.build(d.def);
    const r = Core.solve(w, Core.newState(w), d.shots, { step: 0.2, minWin: 0.6, maxStates: 400 });
    postMessage({ id: d.id, min: r.min, plan: r.plan, capped: r.capped });
    return;
  }
  const w = Core.build(d.def);
  const st = d.st;
  const s = { dead: new Set(st.dead), boom: new Set(st.boom), glass: new Set(st.glass), turn: st.turn, hp: st.hp, bossHp: st.bossHp.slice(), hostage: false };
  const r = Core.solve(w, s, d.shots, { step: 0.2, minWin: 0.6, maxStates: 400 });
  postMessage({ id: d.id, plan: r.plan });
};
