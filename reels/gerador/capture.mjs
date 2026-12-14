// Grava o site quadro a quadro com o relógio da página controlado (sem engasgos).
// uso: node capture.mjs <saida_dir> <w> <h> <dsf> <segundos> [query] [acoes.json]
// acoes: [{ "t": 3.2, "js": "código rodado na página" }]
import pw from '/opt/node-tools/node_modules/playwright/index.js';
const { chromium } = pw;
import fs from 'node:fs';

const [out, w, h, dsf, secs, query = '', acoesArq] = process.argv.slice(2);
const fps = 30;
const acoes = acoesArq ? JSON.parse(fs.readFileSync(acoesArq, 'utf8')) : [];
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dsf, hasTouch: +w <= 760 });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.error('pageerror', e.message));
await page.clock.install({ time: new Date('2026-12-14T12:00:00') });
await page.clock.pauseAt(new Date('2026-12-14T12:00:01'));
await page.goto(`http://localhost:5300/${query}`, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
const total = Math.round(+secs * fps);
let ai = 0;
for (let i = 0; i < total; i++) {
  const t = i / fps;
  while (ai < acoes.length && acoes[ai].t <= t) await page.evaluate(acoes[ai++].js);
  await page.clock.runFor(1000 / fps);
  await page.screenshot({ path: `${out}/f${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 90 });
  if (i % 60 === 0) process.stdout.write(`${i}/${total} `);
}
await browser.close();
console.log('ok');
