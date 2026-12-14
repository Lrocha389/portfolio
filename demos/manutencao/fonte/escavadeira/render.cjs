// uso: node render.cjs <saida> <ss> <q1,q2,...|all> [query extra]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [out, ss, list, extra = ''] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage();
  p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
  p.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await p.goto(`http://localhost:5401/cena.html?ss=${ss}&${extra}`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const qs = list === 'all' ? Array.from({ length: 121 }, (_, i) => i + 1) : list.split(',').map(Number);
  const meta = {};
  for (const q of qs) {
    const t = Date.now();
    const r = await p.evaluate((q) => window.renderFrame(q), q);
    fs.writeFileSync(`${out}/${String(q).padStart(4, '0')}.png`, Buffer.from(r.url.split(',')[1], 'base64'));
    meta[q] = { theta: r.theta, spots: r.spots };
    process.stdout.write(`${q}(${Date.now() - t}ms) `);
  }
  fs.writeFileSync(`${out}/meta.json`, JSON.stringify(meta));
  await b.close();
})();
