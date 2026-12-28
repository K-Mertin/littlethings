// 把 scenes.js 畫好的背景加上乾筆、紙紋，存成 PNG；再用 pack.py 轉 webp。
// 用法：起一個網站指到 repo 根目錄，CHROME=… PW=… node windmail/tools/bake.js <輸出資料夾> [town,tree]
const { chromium } = require(process.env.PW || 'playwright-core'), W = 1500, H = 1250;
const flt = (id, bf, seed, hole, k = .75) => `<filter id="${id}" x="-1300" y="-1300" width="2700" height="2700" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="${seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="11" result="s"/>
  <feTurbulence type="fractalNoise" baseFrequency="${bf}" numOctaves="4" seed="${seed + 4}" result="b"/>
  <feColorMatrix in="b" values="0 0 0 0 .2  0 0 0 0 .08  0 0 0 0 .12  ${k} 0 0 0 ${-.5 * k}" result="d"/><feColorMatrix in="b" values="0 0 0 0 1  0 0 0 0 .96  0 0 0 0 .82  0 ${k} 0 0 ${-.5 * k}" result="l"/>
  ${hole ? `<feColorMatrix in="b" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 -9 0 5.6" result="h"/><feComposite in="s" in2="h" operator="in" result="s"/>` : ''}
  <feComposite in="d" in2="s" operator="in" result="d2"/><feComposite in="l" in2="s" operator="in" result="l2"/><feMerge><feMergeNode in="s"/><feMergeNode in="d2"/><feMergeNode in="l2"/></feMerge></filter>`;
const defs = `<defs><pattern id="wmtex" width="320" height="320" patternUnits="userSpaceOnUse"><image href="/windmail/img/grain.webp" width="320" height="320"/></pattern>${flt('paint0', '.006 .06', 3)}${flt('paint1', '.055 .007', 13)}${flt('paint2', '.02 .032', 23, 0, .6)}${flt('dry', '.012 .11', 9, 1)}<filter id="inkf" x="-1300" y="-1300" width="2700" height="2700" filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="5" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter></defs>`;
(async () => {
  const [, , out, only] = process.argv, b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox', '--single-process', '--no-zygote'] }), p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', e => console.log('ERR', e.message)); p.setDefaultTimeout(120000);
  await p.goto('http://localhost:8123/windmail/index.html'); for (const f of ['scenes', 'scenes2']) await p.addScriptTag({ url: `/windmail/tools/${f}.js` });
  for (const k of only ? only.split(',') : await p.evaluate(() => Object.keys(SCENES))) {
    await p.evaluate(([k, d]) => { document.body.innerHTML = `<style>html,body{margin:0;overflow:hidden}</style><svg viewBox="0 0 1200 1000" style="position:fixed;inset:0;width:100vw;height:100vh">${d}${SCENES[k]()}</svg>`; }, [k, defs]);
    const t = Date.now(); await p.screenshot({ path: `${out}/${k}.png`, timeout: 120000 }); console.log(k, Date.now() - t, 'ms');
  }
  await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
