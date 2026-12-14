// Seções depois do giro: manifesto que acende, fita presa com fendas de luz, processo em odômetro com a ordem de
// serviço que se decodifica, agenda com o giro desfocado atrás do card e o fecho com a máquina voltando de frente.
// O scroll dirige só o contínuo (acender, fendas, fita, quadros do fecho); títulos e linhas entram por tempo.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EASE } from './ease.js';
import { split, showLines, hideLines } from './split.js';
import { odometer } from './odometer.js';
import { monotone, frameAt, clamp } from './curve.js';
import { beats } from './beats.js';

const mqMobile = matchMedia('(max-width: 760px)');

/** linhas que entram ao chegar e saem ao voltar acima */
function linesOnEnter(el, { start = 'top 82%', delay = 0, reduced } = {}) {
  split(el);
  if (reduced) return showLines(el, { instant: true });
  ScrollTrigger.create({
    trigger: el, start,
    onEnter: () => showLines(el, { delay }),
    onLeaveBack: () => hideLines(el, { dir: -1 }),
  });
}

function manifesto(reduced) {
  const p = document.querySelector('.manifesto__text');
  const words = p.textContent.trim().split(/\s+/);
  p.innerHTML = words.map((w) => `<span class="w">${w}</span>`).join(' ');
  const ws = [...p.querySelectorAll('.w')];
  if (reduced) { ws.forEach((w) => (w.style.opacity = 1)); return; }
  const EDGE = 5, n = ws.length;
  const set = (v) => ws.forEach((w, i) => { w.style.opacity = (0.17 + 0.83 * clamp((v * (n + EDGE) - i) / EDGE)).toFixed(3); });
  set(0);
  ScrollTrigger.create({ trigger: p, start: 'top 78%', end: 'bottom 42%', onUpdate: (s) => set(s.progress) });
}

function detalhes(reduced) {
  const title = document.querySelector('.detalhes__title');
  const wire = document.querySelector('.detalhes__wire');
  const cap = document.querySelector('.detalhes__cap');
  const btn = document.querySelector('.detalhes__head .btn');
  linesOnEnter(title, { reduced });
  linesOnEnter(cap, { reduced, start: 'top 90%', delay: 0.2 });
  if (!reduced) {
    gsap.set(wire, { scaleY: 0 }); gsap.set(btn, { autoAlpha: 0, y: 12 });
    ScrollTrigger.create({
      trigger: wire, start: 'top 85%',
      onEnter: () => { gsap.to(wire, { scaleY: 1, duration: 0.9, ease: EASE.studio }); gsap.to(btn, { autoAlpha: 1, y: 0, duration: 0.8, ease: EASE.out, delay: 0.35 }); },
      onLeaveBack: () => { gsap.to(wire, { scaleY: 0, duration: 0.3, ease: EASE.in }); gsap.to(btn, { autoAlpha: 0, y: 12, duration: 0.3, ease: EASE.in }); },
    });
  }

  // fita presa: o trilho anda de lado pela distância que sobra
  const fita = document.querySelector('.fita');
  const track = fita.querySelector('.fita__track');
  const cards = [...track.querySelectorAll('.fita__card')];
  const caps = cards.map((c) => c.querySelector('figcaption'));
  caps.forEach((c) => split(c));
  if (reduced) { caps.forEach((c) => showLines(c, { instant: true })); return; }
  const nEl = fita.querySelector('.fita__n');
  const bar = fita.querySelector('.fita__bar s');
  let shown = 1;
  const dist = () => Math.max(0, track.scrollWidth - innerWidth);
  const move = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: {
      trigger: fita, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: true, invalidateOnRefresh: true,
      onUpdate: (s) => {
        bar.style.transform = `scaleX(${s.progress.toFixed(4)})`;
        const k = Math.min(cards.length, 1 + Math.floor(s.progress * cards.length * 0.999));
        if (k !== shown) {
          const dir = k > shown ? 1 : -1; shown = k;
          const el = nEl.firstElementChild;
          gsap.killTweensOf(el);
          gsap.timeline()
            .to(el, { yPercent: -100 * dir, duration: 0.22, ease: EASE.in })
            .add(() => { el.textContent = String(k).padStart(2, '0'); })
            .fromTo(el, { yPercent: 100 * dir }, { yPercent: 0, duration: 0.55, ease: EASE.out });
        }
      },
    },
  });
  cards.forEach((card, i) => {
    const slit = card.querySelector('.fita__slit');
    const img = slit.querySelector('img');
    const st = { trigger: card, containerAnimation: move, start: 'left 96%', end: 'left 46%', scrub: true };
    gsap.fromTo(slit, { clipPath: 'inset(49.5% 0% 49.5% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: st });
    gsap.fromTo(img, { scale: 1.32, filter: 'brightness(0.25) grayscale(1)' }, { scale: 1.06, filter: 'brightness(1) grayscale(0)', ease: 'none', scrollTrigger: { ...st } });
    ScrollTrigger.create({
      trigger: card, containerAnimation: move, start: 'left 52%',
      onEnter: () => showLines(caps[i]), onLeaveBack: () => hideLines(caps[i], { dir: -1 }),
    });
  });
}

function ficha(reduced) {
  linesOnEnter(document.querySelector('.ficha__title'), { reduced });
  document.querySelectorAll('.num').forEach((num, i) => {
    const rule = num.querySelector('.num__rule');
    const odo = odometer(num.querySelector('.num__v'));
    if (reduced) return;
    odo.reset();
    gsap.set(rule, { scaleX: 0 });
    ScrollTrigger.create({
      trigger: num, start: 'top 86%',
      onEnter: () => {
        gsap.to(rule, { scaleX: 1, duration: 0.9, ease: EASE.studio, delay: (i % 2) * 0.12 });
        odo.roll({ duration: 1.25, turns: 1, stagger: 0.09, delay: 0.15 + (i % 2) * 0.12 });
      },
      onLeaveBack: () => { gsap.to(rule, { scaleX: 0, duration: 0.3, ease: EASE.in }); odo.reset(); },
    });
  });

  // ordem de serviço: cada valor se decodifica da esquerda para a direita
  const dds = [...document.querySelectorAll('.os [data-dec]')];
  const finals = dds.map((d) => d.textContent);
  if (reduced) return;
  const GLYPHS = 'ABCDEFGHJKLMNPRSTUVXZ0123456789#/·—';
  const scramble = (el, text, delay) => {
    const o = { t: 0 };
    gsap.to(o, {
      t: 1, duration: 0.5 + text.length * 0.018, ease: 'none', delay,
      onUpdate: () => {
        const n = Math.floor(o.t * text.length);
        let out = text.slice(0, n);
        for (let k = n; k < Math.min(text.length, n + 6); k++) out += text[k] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        el.textContent = out;
      },
      onComplete: () => (el.textContent = text),
    });
  };
  dds.forEach((d) => (d.textContent = ''));
  ScrollTrigger.create({
    trigger: '.os', start: 'top 80%',
    onEnter: () => dds.forEach((d, i) => scramble(d, finals[i], i * 0.07)),
    onLeaveBack: () => dds.forEach((d) => { gsap.killTweensOf(d); d.textContent = ''; }),
  });
}

function agenda({ reduced, frames }) {
  const sec = document.querySelector('.drive');
  const card = sec.querySelector('.drive__card');
  const title = sec.querySelector('.drive__title');
  split(title);
  if (reduced) showLines(title, { instant: true });
  else {
    ScrollTrigger.create({
      trigger: sec, start: 'top 62%',
      onEnter: () => { gsap.to(card, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.15, ease: EASE.studio }); showLines(title, { delay: 0.55 }); },
      onLeaveBack: () => { gsap.to(card, { clipPath: 'inset(49.6% 0% 49.6% 0%)', duration: 0.5, ease: EASE.in }); hideLines(title, { dir: -1 }); },
    });
  }

  // o giro em vai e volta: atrás do card (pequeno e desfocado) e na miniatura (24 fps reais)
  const bg = sec.querySelector('.drive__bg'), bgx = bg.getContext('2d');
  const mini = sec.querySelector('.drive__canvas'), mx = mini.getContext('2d');
  const degEl = sec.querySelector('.drive__deg'), timeEl = sec.querySelector('.drive__time');
  const DEG = 118;
  let visible = false, t0 = performance.now(), lastF = -1;
  const fit = (ctx, cv, img, k = 1) => {
    const m = frames().manifest || { width: 1600, height: 901 };
    const s = Math.min(cv.width / m.width, cv.height / m.height) * k;
    const w = m.width * s, h = m.height * s;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(img, (cv.width - w) / 2, (cv.height - h) / 2 + cv.height * 0.02, w, h);
  };
  const tick = () => {
    if (!visible) return;
    const f = frames();
    if (!f.count) return;
    const t = ((performance.now() - t0) / 1000) % (2 * (f.count / 24));
    const dur = f.count / 24;
    const fwd = t < dur;
    const fi = Math.min(f.count - 1, Math.floor(((fwd ? t : 2 * dur - t) * 24)));
    if (fi === lastF) return;
    lastF = fi;
    const img = f.small(fi) || f.images[fi] || f.nearest(fi);
    if (!img) return;
    fit(bgx, bg, img, 1.25);
    fit(mx, mini, f.bitmap(fi) || f.images[fi] || img, 1.12);
    degEl.textContent = `${String(Math.round((fi / (f.count - 1)) * DEG)).padStart(3, '0')}°`;
    const secs = fi / 24;
    timeEl.textContent = `0:${String(Math.floor(secs)).padStart(2, '0')},${Math.floor((secs % 1) * 10)} / 0:05`;
  };
  if (reduced) {
    frames().ready?.then(() => { const f = frames(); const img = f.images[40] || f.nearest(40); if (img) { fit(bgx, bg, img, 1.25); fit(mx, mini, img, 1.12); } });
  } else {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) t0 = performance.now(); }, { rootMargin: '100px' }).observe(sec);
    gsap.ticker.add(tick);
  }

  // agendador: próximos seis dias (sem domingo), horário e local → link do WhatsApp
  const form = sec.querySelector('.drive__form');
  const row = form.querySelector('[data-dias]');
  const SEM = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
  const LONGO = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const dias = [];
  for (let d = new Date(), k = 0; dias.length < 6 && k < 14; k++) {
    d = new Date(Date.now() + (k + 1) * 864e5);
    if (d.getDay() !== 0) dias.push(d);
  }
  row.innerHTML = dias.map((d, i) => `<label class="chip"><input type="radio" name="dia" value="${i}"${i === 0 ? ' checked' : ''} /><span class="micro mono">${SEM[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}</span></label>`).join('');
  const sum = form.querySelector('.drive__sum');
  const wa = form.querySelector('.drive__wa');
  const update = () => {
    const fd = new FormData(form);
    const d = dias[+fd.get('dia')];
    const dd = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    sum.textContent = `${SEM[d.getDay()]} ${dd} · ${fd.get('hora')} · ${fd.get('onde').toUpperCase()}`;
    const msg = `Olá, MI MANUTENÇÕES. Quero agendar um diagnóstico ${fd.get('onde')} na ${LONGO[d.getDay()]}, ${dd}, às ${fd.get('hora')}. Máquina: ___ · Horímetro: ___ · O que ela está fazendo: ___`;
    // telefone [preencher]: sem número, o WhatsApp pede para escolher o contato
    wa.href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };
  form.addEventListener('change', update);
  form.addEventListener('submit', (e) => e.preventDefault());
  update();
}

function fecho({ reduced, frames }) {
  const sec = document.querySelector('.fecho');
  const stage = sec.querySelector('.fecho__stage');
  const title = sec.querySelector('.fecho__title');
  const lines = [...title.querySelectorAll('.t-line')];
  const canvas = sec.querySelector('.fecho__canvas'), ctx = canvas.getContext('2d');
  lines.forEach((l) => split(l));
  let cw = 0, ch = 0, dpr = 1, p = 0, last = '';
  // pouso suave nas pontas: parado no começo e no fim
  const ease = monotone([0, 0.08, 0.5, 0.86, 1], [0, 0.02, 0.52, 1, 1]);

  function layout() {
    cw = stage.clientWidth; ch = stage.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    // a frase cabe no espaço acima do rodapé (desktop) e em ~62% da largura
    title.style.removeProperty('--fecho-fs');
    if (!mqMobile.matches) {
      const footH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--foot-h')) || 360;
      const nav = document.querySelector('.nav').offsetHeight;
      const room = ch - footH - (nav + 52) - 30;
      title.style.setProperty('--fecho-fs', '100px');
      const wide = Math.max(...lines.map((l) => l.scrollWidth));
      const fs = Math.min((100 * cw * 0.64) / wide, room / (3 * 0.86), 170);
      title.style.setProperty('--fecho-fs', `${fs.toFixed(1)}px`);
    }
    last = ''; draw();
  }
  function draw() {
    const f = frames();
    if (!f.count || !f.manifest) return;
    const cum = f.manifest.cum;
    // volta da traseira para a frente: s de 1 → 0
    const fr = reduced ? 0 : frameAt(cum, 1 - ease(clamp(p)));
    const i = Math.floor(fr), t = fr - i;
    const a = f.images[i] || f.nearest(i);
    if (!a) return;
    const b = t > 0.03 && a === f.images[i] ? f.images[i + 1] : null;
    const key = `${i}|${b ? t.toFixed(2) : 0}|${cw}`;
    if (key === last) return;
    last = key;
    const m = f.manifest, bx = m.box[i];
    const mobile = mqMobile.matches;
    let s, x, y;
    if (mobile) {
      s = (cw * 0.98) / ((bx[1] - bx[0]) * m.width);
      const tb = title.getBoundingClientRect().bottom - stage.getBoundingClientRect().top;
      x = cw / 2 - ((bx[0] + bx[1]) / 2) * m.width * s;
      y = Math.max(tb + 10, ch * 0.5) - bx[2] * m.height * s;
    } else {
      const footH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--foot-h')) || 360;
      const bottom = ch - footH - 16;
      s = Math.min((cw * 0.56) / m.width, (bottom - ch * 0.18) / m.height / 0.72);
      x = cw * 0.7 - 0.5 * m.width * s;
      y = bottom - 0.86 * m.height * s;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage((a === f.images[i] && f.bitmap(i)) || a, x, y, m.width * s, m.height * s);
    if (b) { ctx.globalAlpha = t; ctx.drawImage(f.bitmap(i + 1) || b, x, y, m.width * s, m.height * s); ctx.globalAlpha = 1; }
    f.warm(fr, -1, { width: mobile ? 1100 : 0 });
  }

  if (reduced) lines.forEach((l) => showLines(l, { instant: true }));
  const marks = beats([0.06, 0.24, 0.42].map((a, k) => ({
    a, b: 9,
    enter: (dir) => showLines(lines[k], { dir }),
    leave: (dir) => hideLines(lines[k], { dir: -dir }),
  })));
  let lastP = 0;
  ScrollTrigger.create({
    trigger: sec, start: 'top top', end: 'bottom bottom',
    onUpdate: (st) => {
      const dir = st.progress >= lastP ? 1 : -1; lastP = st.progress;
      p = st.progress; draw();
      if (!reduced) marks.update(p, dir);
    },
  });
  frames().ready?.then(layout);
  return { layout };
}

export function sections({ reduced, frames }) {
  manifesto(reduced);
  detalhes(reduced);
  ficha(reduced);
  agenda({ reduced, frames });
  const f = fecho({ reduced, frames });
  return { layout: () => f.layout() };
}
