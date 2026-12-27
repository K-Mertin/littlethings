// SVG 人像轉透明 PNG。PW=playwright-core 的路徑 CHROME=瀏覽器 node portrait.shot.js [只轉哪個人]
(async () => {
  const { chromium } = require(process.env.PW || 'playwright'), fs = require('fs'), d = '/tmp/f13p/', only = process.argv[2] || '';
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--single-process', '--no-zygote'] });
  const p = await b.newPage({ viewport: { width: 640, height: 896 }, deviceScaleFactor: 1.5 });
  for (const f of fs.readdirSync(d).filter(f => f.endsWith('.svg') && f.startsWith(only))) { const sv = fs.readFileSync(d + f, 'utf8'), [w, h] = sv.match(/width="(\d+)" height="(\d+)"/).slice(1).map(Number); await p.setViewportSize({ width: w, height: h }); await p.setContent('<style>*{margin:0;background:transparent}</style>' + sv); await p.screenshot({ path: d + f.replace('.svg', '.png'), omitBackground: true }); }
  await b.close();
})();
