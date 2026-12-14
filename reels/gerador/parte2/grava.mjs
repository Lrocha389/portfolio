// Grava uma demo quadro a quadro (relógio controlado) com ações roteirizadas.
// uso: node grava.mjs <saida> <url> <segundos> <pula_s> '<acoes json>'
// acoes: [{t, js} | {t, click: "texto ou seletor"} | {t, rola: px, dur: s} | {t, digita: "seletor", texto, cps} | {t, tecla}]
import pw from '/opt/node-tools/node_modules/playwright/index.js';
import fs from 'node:fs';
const [out, url, secs, pula = '0', acoesTx = '[]'] = process.argv.slice(2);
const acoes = JSON.parse(acoesTx).sort((a, b) => a.t - b.t);
const fps = 30;
fs.mkdirSync(out, { recursive: true });
const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 405, height: 720 }, deviceScaleFactor: 1080 / 405, hasTouch: true, isMobile: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => console.error('pageerror', e.message.slice(0, 120)));
await p.clock.install({ time: new Date('2026-12-14T10:00:00') });
await p.clock.pauseAt(new Date('2026-12-14T10:00:01'));
await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 });
await p.evaluate(() => document.fonts.ready);
for (let k = 0; k < +pula * 10; k++) { await p.clock.runFor(100); await p.waitForTimeout(30); }
const digitando = [];
let ai = 0;
const total = Math.round(+secs * fps);
for (let i = 0; i < total; i++) {
  const t = i / fps;
  while (ai < acoes.length && acoes[ai].t <= t) {
    const a = acoes[ai++];
    try {
      if (a.js) await p.evaluate(a.js);
      if (a.click) {
        const loc = /^[.#\[]/.test(a.click) ? p.locator(a.click).first() : p.getByText(a.click, { exact: true }).first();
        await loc.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
        await loc.click({ timeout: 5000, noWaitAfter: true });
      }
      if (a.rola != null) {
        await p.evaluate(({ y, d }) => {
          const y0 = scrollY, t0 = performance.now();
          const f = () => { const q = Math.min(1, (performance.now() - t0) / (d * 1000)); const e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2; scrollTo(0, y0 + (y - y0) * e); if (q < 1) requestAnimationFrame(f); };
          requestAnimationFrame(f);
        }, { y: a.rola, d: a.dur || 2 });
      }
      if (a.digita) { await p.locator(a.digita).first().click({ timeout: 5000 }); digitando.push({ texto: [...a.texto], i: 0, cps: a.cps || 14, t0: t }); }
      if (a.tecla) await p.keyboard.press(a.tecla);
    } catch (e) { console.error('acao falhou', JSON.stringify(a).slice(0, 80), e.message.slice(0, 80)); }
  }
  for (const d of digitando) {
    const alvo = Math.min(d.texto.length, Math.floor((t - d.t0) * d.cps));
    while (d.i < alvo) await p.keyboard.type(d.texto[d.i++]);
  }
  await p.clock.runFor(1000 / fps);
  await p.screenshot({ path: `${out}/f${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 90 });
}
await b.close();
console.log('ok', out);
