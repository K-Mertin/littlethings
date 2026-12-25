// 彈彈球大冒險 · 無頭測試用的小外殼
// 載入 levels.js＋game.js，給一個假的 DOM／Canvas（什麼都不畫），
// 拿到遊戲自己的 window.__bounce 把手（start、step、snapshot、restore…）。不需要安裝任何套件。
//
//   import { loadGame } from './harness.mjs';
//   const g = loadGame();             // 預設讀 bounce/levels.js、bounce/game.js
//   g.api.start(12); g.api.step(120); // 第 13 關，跑 1 秒
import fs from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
export const BOUNCE_DIR = path.resolve(HERE, '..');

// 什麼呼叫都接受、什麼都不做的物件（假的 2D context、漸層、DOM 元素都用它）
function sink() {
  const fn = function () { return proxy; };
  const store = {};
  const proxy = new Proxy(fn, {
    get(_, k) {
      if (k in store) return store[k];
      if (k === 'measureText') return () => ({ width: 10 });
      if (k === Symbol.toPrimitive) return () => '';
      if (k === 'classList') return { add() {}, remove() {}, contains() { return false; }, toggle() {} };
      if (k === 'style') return { setProperty() {} };
      if (k === 'hidden' || k === 'width' || k === 'height') return store[k] || 0;
      return proxy;
    },
    set(_, k, v) { store[k] = v; return true; },
    apply() { return proxy; },
  });
  return proxy;
}

export function loadGame({ game = path.join(BOUNCE_DIR, 'game.js'), levels = path.join(BOUNCE_DIR, 'levels.js'), width = 1280, height = 720, errors = [] } = {}) {
  const els = new Map();
  const el = id => { if (!els.has(id)) els.set(id, sink()); return els.get(id); };
  const storage = new Map();
  const win = {
    innerWidth: width, innerHeight: height, devicePixelRatio: 1,
    addEventListener() {}, removeEventListener() {},
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame() {},
    performance: { now: () => 0 },
    localStorage: { getItem: k => storage.has(k) ? storage.get(k) : null, setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) },
    document: {
      getElementById: el,
      createElement: () => sink(),
      querySelectorAll: () => [],
      body: { classList: { add() {}, remove() {}, contains() { return false; } } },
    },
    console, Math, JSON, Map, Set, Uint8Array, Object, Array, Number, String, Date, Infinity, NaN, parseInt, parseFloat, isFinite, Promise, Symbol, Error,
  };
  win.window = win; win.self = win; win.globalThis = win;
  // 把假的 window 的每個欄位當成函式參數傳進去（用 vm 的話每次讀 Math 都要繞一圈，慢好幾倍）
  const names = Object.keys(win);
  for (const f of [levels, game]) {
    try { new Function(...names, fs.readFileSync(f, 'utf8') + `\n//# sourceURL=${f}`)(...names.map(k => win[k])); }
    catch (e) { errors.push(`${path.basename(f)}: ${e.stack || e}`); throw e; }
  }
  const api = win.__bounce;
  api.fast = true; api.hold = true;
  return { win, api, storage, levels: win.BOUNCE_LEVELS, worlds: win.BOUNCE_WORLDS, errors };
}
