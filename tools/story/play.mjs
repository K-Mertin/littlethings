// 真的在瀏覽器裡玩：隨機選，一路玩到章尾或結局，中途重新整理、回上一個選擇、快轉，找出畫面錯誤。
//   python3 -m http.server 8123（repo 根目錄），再跑：
//   PW=<playwright 模組路徑> CHROME=<chromium 執行檔> node tools/story/play.mjs <遊戲> [次數] [p|l|d]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright');
const [slug, runs = '3', vp = 'p'] = process.argv.slice(2), size = { p: [390, 844], l: [844, 390], d: [1280, 800], s: [320, 568] }[vp];
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--single-process', '--no-zygote', '--mute-audio'].slice(0, process.env.CHROME ? 4 : 0) });
const p = await b.newPage({ viewport: { width: size[0], height: size[1] } }), errs = [];
p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load|404/.test(m.text()) && errs.push(m.text()));
const wait = ms => p.waitForTimeout(ms), url = `http://localhost:${process.env.PORT || 8123}/${slug}/index.html`;
await p.addInitScript(() => { const s = document.createElement('style'); s.textContent = '*{animation-duration:.01ms!important;transition-duration:.01ms!important}'; addEventListener('DOMContentLoaded', () => document.head.appendChild(s)); });
await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.evaluate(() => localStorage.clear());
let steps = 0, reloads = 0, backs = 0; const over = new Set(), ends = {};
const get = () => p.evaluate(() => { const D = SKDebug, o = []; const W = innerWidth;
  for (const n of document.querySelectorAll('#opts button,#text>*,#bar button,#cover.on button')) { const r = n.getBoundingClientRect(); if (r.width && (r.left < -2 || r.right > W + 2)) o.push(D.st && D.st.sc + ' 超出畫面 ' + n.className); }
  const c = document.querySelector('#cover'); return { mode: D.mode, sc: D.st && D.st.sc, at: D.st && D.st.at, n: D.opts.length, over: o, cover: c.className, big: !!c.querySelector('.big'), fin: c.classList.contains('fin') && c.querySelector('h1').textContent, v: D.st && JSON.stringify(D.st.v) }; });
for (let r = 0; r < +runs; r++) {
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.evaluate(() => { const s = SKDebug.save; s.cur = null; s.set = { voice: false, music: false, sfx: false }; localStorage.setItem(STORY.meta.slug + ':v1', JSON.stringify(s)); }); await p.reload({ waitUntil: 'domcontentloaded' });
  await p.click('[data-m=new]'); let i = 0;
  for (; i < 3000; i++) {
    const s = await get(); s.over.forEach(x => over.add(x)); steps++;
    if (s.fin) { ends[s.fin] = (ends[s.fin] || 0) + 1; break; }
    if (s.cover && s.big) { await p.click('#cover .big'); continue; }
    if (s.mode === 'say') {
      if (Math.random() < .02) {   // 重新整理：要回到同一句、同一份狀態
        await p.reload({ waitUntil: 'domcontentloaded' }); await p.click('[data-m=go]'); const t = await get(); reloads++;
        if (t.sc !== s.sc || t.at !== s.at || t.v !== s.v) errs.push(`接續不對：${s.sc}@${s.at} → ${t.sc}@${t.at}`);
      } else await p.keyboard.press('ArrowRight');
      continue;
    }
    if (s.mode === 'choices') {
      if (Math.random() < .06) { await p.click('[data-a=back]'); backs++; const t = await get(); if (t.mode !== 'choices' && t.mode !== 'ask') errs.push('回上一個選擇後不是選項：' + s.sc + ' → ' + t.mode); continue; }
      const k = Math.floor(Math.random() * s.n) + 1; await p.click(`#opts .opt:nth-child(${k})`); const t = await get(); if (t.sc === s.sc && t.mode === 'choices' && t.at === s.at) await p.click(`#opts .opt:nth-child(${k})`); continue;
    }
    if (s.mode === 'ask') { const n = await p.locator('.thing').count(); if (!n || Math.random() < .2) await p.click('.pass'); else { await p.locator('.thing').nth(Math.floor(Math.random() * n)).click(); await p.click('.go'); } continue; }
    errs.push('不知道在哪裡：' + JSON.stringify(s)); break;
  }
  if (i >= 3000) errs.push('玩了 3000 步還沒到章尾');
}
for (const id of ['menu', 'log', 'book', 'chap', 'ends', 'set', 'new']) { await p.evaluate(x => SKDebug.openSheet(x), id); (await get()).over.forEach(x => over.add('視窗 ' + id + ' ' + x)); }
console.log(`${slug} ${vp}：${runs} 趟、${steps} 步、重新整理 ${reloads} 次、回上一步 ${backs} 次；走到 ${Object.entries(ends).map(([k, n]) => k + '×' + n).join('、')}`);
over.forEach(x => console.log('  ' + x)); [...new Set(errs)].forEach(x => console.log('  錯誤：' + x)); if (!errs.length && !over.size) console.log('  沒有錯誤');
await b.close(); process.exit(errs.length || over.size ? 1 : 0);
