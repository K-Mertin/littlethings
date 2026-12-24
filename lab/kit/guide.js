// MW 實驗室共用的「看圖就會玩」：怎麼玩的圖解面板（❓）和第一次用手指玩的手勢示範。
// how.js（會動的小圖）、lesson.js（手勢示範）和遊戲大廳其他款是同一套；這裡是把它們包成 ES 模組，再加上面板。
//
// openGuide({ title, rows: [[說明文字, [格子…]], …], replay, close }) 打開面板：replay 有給就多一顆「👆 示範一次」；close 關掉時呼叫。
// Lesson.start({ steps, when, end })：見 lesson.js。tapHand／holdHand 是最常用的兩種大手。
// pickCell(列出的圖示, 要按哪一個)：圖解裡「先按這顆工具鈕」的那一格。
import './how.js';
import './lesson.js';

export const { HowStrip, Lesson } = window;
export const TOUCH = matchMedia('(pointer: coarse)').matches;

const CSS = `
  #guide{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(4,8,18,.74);touch-action:pan-y}
  #guide .gd-box{display:flex;flex-direction:column;width:min(900px,100%);max-height:calc(100dvh - 24px);border-radius:20px;background:#fffaf0;color:#33304a;box-shadow:0 18px 60px rgba(0,0,0,.5);overflow:hidden}
  #guide h2{margin:0;padding:12px 16px 8px;font-size:19px;letter-spacing:.04em}
  #guide .gd-rows{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,262px),1fr));gap:10px;padding:2px 12px 12px;align-content:start}
  #guide .gd-row{padding:9px 9px 8px;border-radius:16px;background:#fff;border:2px solid #efe4cc}
  #guide .gd-row p{margin:7px 2px 0;text-align:center;font-size:14px;font-weight:700;line-height:1.4}
  #guide .how{display:flex;align-items:center;justify-content:center;gap:5px}
  #guide .how canvas{display:block;flex:0 1 118px;min-width:0;width:100%;max-width:118px;height:auto;aspect-ratio:1;border-radius:14px;box-shadow:0 0 0 2px rgba(40,30,60,.16)}
  #guide .how i{flex:none;font-style:normal;font-weight:900;font-size:17px;color:#f08a1c}
  #guide .how i.or{align-self:stretch;width:2px;margin:6px 4px;border-radius:2px;background:rgba(43,35,64,.15)}
  #guide .gd-foot{display:flex;gap:10px;justify-content:flex-end;padding:10px 12px max(10px,env(safe-area-inset-bottom));border-top:2px solid #efe4cc}
  #guide .gd-foot button{min-height:48px;padding:0 20px;border-radius:14px;border:2px solid #e2d5b8;background:#fff;color:#33304a;font-weight:700;font-size:16px;cursor:pointer;touch-action:manipulation}
  #guide .gd-foot .go{background:#ffc93d;border-color:#e0a500}
  @media (max-height:460px){#guide h2{padding:8px 14px 5px;font-size:16px}#guide .gd-foot{padding-top:7px;padding-bottom:7px}#guide .gd-foot button{min-height:44px}}`;
{ const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }

let cur = null;
export const guideOpen = () => !!cur;
export function closeGuide() { if (!cur) return; const c = cur; cur = null; removeEventListener('keydown', c.key, true); c.el.remove(); if (c.close) c.close(); }
export function openGuide({ title, rows, replay, close }) {
  closeGuide();
  const el = document.createElement('div'); el.id = 'guide'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', title);
  const box = document.createElement('div'); box.className = 'gd-box'; el.appendChild(box);
  const h = document.createElement('h2'); h.textContent = title; box.appendChild(h);
  const list = document.createElement('div'); list.className = 'gd-rows'; box.appendChild(list);
  for (const [text, spec] of rows) { const r = document.createElement('div'); r.className = 'gd-row'; r.appendChild(HowStrip.make(spec, text)); const p = document.createElement('p'); p.textContent = text; r.appendChild(p); list.appendChild(r); }
  const foot = document.createElement('div'); foot.className = 'gd-foot'; box.appendChild(foot);
  const btn = (t, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = t; b.onclick = fn; foot.appendChild(b); };
  if (replay) btn('👆 示範一次', 'again', () => { closeGuide(); replay(); });
  btn('知道了 ✓', 'go', closeGuide);
  el.addEventListener('click', (e) => { if (e.target === el) closeGuide(); });
  for (const ev of ['pointerdown', 'touchstart', 'wheel']) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });   // 不要傳到遊戲裡
  // 面板開著的時候，鍵盤也不要
  const key = (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); closeGuide(); } };
  addEventListener('keydown', key, true);
  document.body.appendChild(el); cur = { el, key, close }; HowStrip.wake();
}

// 大手：點一下（tap）、按住不放（hold）。指尖在小畫布的 (40, 30)，和 lesson.js 的 hands 對齊
export const tapHand = (g, H) => { const q = (H.p * 2) % 1, d = H.still || (q > 0.3 && q < 0.62); if (d) { g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.beginPath(); g.arc(40, 30, 11, 0, 7); g.stroke(); } H.hand(40 + (d ? 0 : 6), 30 + (d ? 0 : 8), { press: d ? 1 : 0, size: 0.95 }); };
export const holdHand = (g, H) => { const d = H.still || (H.p > 0.14 && H.p < 0.86); if (d) { const k = H.still ? 0.7 : (H.p - 0.14) / 0.72; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 5; g.beginPath(); g.arc(40, 30, 14, 0, 7); g.stroke(); g.strokeStyle = '#ffd23f'; g.beginPath(); g.arc(40, 30, 14, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); g.stroke(); } H.hand(40 + (d ? 0 : 6), 30 + (d ? 0 : 8), { press: d ? 1 : 0, size: 0.95 }); };
// 按住左右畫：在小畫布上來回拖（大手的 size 要大一點）
export const dragHand = (dx = 26, dy = 0) => (g, H) => { const w = H.still ? 1 : Math.sin(H.p * Math.PI * 2); g.strokeStyle = 'rgba(255,210,63,.75)'; g.lineWidth = 4; g.lineCap = 'round'; g.setLineDash([1, 7]); g.beginPath(); g.moveTo(40 - dx, 30 - dy); g.lineTo(40 + dx, 30 + dy); g.stroke(); g.setLineDash([]); H.hand(40 + w * dx, 30 + w * dy, { press: 1, size: 0.8 }); };

// 「先按這一顆」：深色工具列裡三顆鈕，手點中間那顆，點到的時候亮起來
export function pickCell(icons, on = 1, o = {}) {
  return (g, H) => {
    H.bg(o.bg || '#1b2a3a', o.bg2 || '#101a26');
    const hit = H.still || H.p > 0.35, n = icons.length;
    icons.forEach((ic, i) => {
      const w = n === 1 ? 52 : 34, x = 50 + (i - on) * 40, y = 46, s = i === on, sc = s && !H.still && Math.abs(H.p - 0.4) < 0.06 ? 0.92 : 1, r = w / 2 * sc + (s ? 4 : 0);
      g.save(); g.globalAlpha = s ? 1 : 0.45; g.fillStyle = s && hit ? '#5a4a1c' : '#2c3e50'; g.strokeStyle = s && hit ? '#ffd23f' : 'rgba(255,255,255,.25)'; g.lineWidth = s && hit ? 3.5 : 1.5;
      g.beginPath(); g.moveTo(x - r + 8, y - r); g.arcTo(x + r, y - r, x + r, y + r, 8); g.arcTo(x + r, y + r, x - r, y + r, 8); g.arcTo(x - r, y + r, x - r, y - r, 8); g.arcTo(x - r, y - r, x + r, y - r, 8); g.closePath(); g.fill(); g.stroke();
      H.emoji(ic, x, y + 1, s ? 27 : 20); g.restore();
    });
    H.tap(54, 56, { size: 0.95 });
  };
}
