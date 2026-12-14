// uso: node render.mjs <saida_dir> <ini_s> <fim_s> [passo_quadros]
import pw from '/opt/node-tools/node_modules/playwright/index.js';
import fs from 'node:fs';
const { chromium } = pw;
const [out, ini, fim, passo = '1'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const conta = (d) => (fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith('.jpg')).length : 1);
const cfg = { mob: conta('mob'), desk: conta('desk'), d_sobre: conta('d_sobre'), d_contato: conta('d_contato') };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
p.on('pageerror', (e) => console.error('pageerror', e.message));
await p.goto('http://localhost:5400/comp/index.html');
await p.evaluate((c) => { setCfg(c); return inicia(); }, cfg);
for (let i = Math.round(+ini * 30); i < Math.round(+fim * 30); i += +passo) {
  await p.evaluate((t) => render(t), i / 30);
  await p.screenshot({ path: `${out}/r${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 93 });
}
await b.close();
console.log('ok', cfg);
