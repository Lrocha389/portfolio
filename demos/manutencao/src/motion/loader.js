// Loader: um conta-giros de diesel. O número e a barra sobem de 0 a 2.200 rpm conforme os quadros do giro baixam (nunca em
// menos de 1,5 s); a zona de corte tem as três cores M. No corte, a barra fica vermelha e pisca duas vezes, o
// número sai por blur, a faixa de luz do estúdio acende no meio e os dois painéis pretos se abrem; o carro acende
// e MANUTENÇÃO sobe de trás dela. No ?hd, o ponteiro segura até o conjunto Full HD baixar inteiro, sem limite.
import { gsap } from 'gsap';
import { EASE } from './ease.js';

const MIN_TIME = 1.5;   // s: o ponteiro nunca chega no corte antes disso
const NEED = 0.4;       // fração dos quadros para liberar (o resto chega enquanto o visitante lê o hero)
const MAX_WAIT = 7;     // s: sem ?hd, libera mesmo com rede lenta (o giro usa o quadro mais próximo)

export function loader({ frames, hd, lenis, onReveal }) {
  const root = document.documentElement;
  const el = document.querySelector('.loader');
  const done = () => { root.classList.remove('is-loading'); el?.remove(); lenis?.start(); };
  if (!el || !root.classList.contains('is-loading')) { done(); onReveal?.(true); return; }

  lenis?.stop();
  history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  const n = el.querySelector('.loader__n');
  const fill = el.querySelector('.tach__fill');
  const count = el.querySelector('.loader__count');
  if (hd) el.querySelector('.loader__what').textContent = 'QUADROS HD · 1920 PX';
  const t0 = performance.now();
  const shown = { v: 0 };
  let finishing = false, lastTxt = '';

  const tick = () => {
    const f = frames();
    const elapsed = (performance.now() - t0) / 1000;
    const loadF = hd ? f.progress() : Math.min(1, f.progress() / NEED);
    const timeF = Math.min(1, elapsed / MIN_TIME);
    let target = Math.min(loadF, timeF);
    if (!hd && elapsed > MAX_WAIT && f.loaded > 0) target = timeF;
    // ponteiro com inércia (sobe rápido e assenta), como um conta-giros de verdade
    shown.v += (target - shown.v) * 0.12;
    if (target >= 1 && shown.v > 0.992) shown.v = 1;
    const rpm = Math.round((shown.v * 2200) / 10) * 10;
    const txt = rpm.toLocaleString('pt-BR');
    if (txt !== lastTxt) { n.textContent = txt; lastTxt = txt; }
    fill.style.transform = `scaleX(${shown.v.toFixed(4)})`;
    count.textContent = `${String(f.loaded).padStart(3, '0')} / ${f.count || '—'}`;
    if (shown.v >= 1 && !finishing) { finishing = true; gsap.ticker.remove(tick); cut(); }
  };
  gsap.ticker.add(tick);

  function cut() {
    const canvas = document.querySelector('.giro__canvas');
    const tl = gsap.timeline({ onComplete: done });
    tl.add(() => el.classList.add('is-cut'))
      .to('.tach__zone, .tach__fill', { opacity: 0.25, duration: 0.07, repeat: 3, yoyo: true, ease: 'steps(1)' })
      .to('.loader__gauge', { opacity: 0, filter: 'blur(12px)', y: -10, duration: 0.38, ease: EASE.in }, '+=0.02')
      .to('.loader__strip', { scaleX: 1, duration: 0.55, ease: EASE.studio }, '-=0.12')
      .addLabel('open')
      .to('.loader__panel--top', { yPercent: -100, duration: 1, ease: EASE.studio }, 'open')
      .to('.loader__panel--bottom', { yPercent: 100, duration: 1, ease: EASE.studio }, 'open')
      .to('.loader__strip', { opacity: 0, scaleY: 6, duration: 0.5, ease: 'power2.out' }, 'open+=0.1')
      .fromTo(canvas, { filter: 'brightness(0.08)' }, { filter: 'brightness(1)', duration: 1.1, ease: EASE.out, clearProps: 'filter' }, 'open+=0.12')
      .add(() => onReveal?.(false), 'open+=0.22')
      .fromTo('.nav', { opacity: 0 }, { opacity: 1, duration: 0.7, ease: EASE.out }, 'open+=0.55');
  }
}
