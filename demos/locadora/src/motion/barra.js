// Barra de rolagem própria, fina e sobreposta: aparece ao rolar ou com o mouse na borda, arrasta pelo Lenis.
import { lenis, rolagem } from './rolagem.js';

export function barra() {
  if (matchMedia('(hover: none)').matches) return;
  const el = document.createElement('div');
  el.className = 'barra';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="barra__polegar"></div>';
  document.body.append(el);
  const pol = el.firstElementChild;
  let t = 0;
  const mede = () => {
    const doc = document.documentElement.scrollHeight;
    const h = innerHeight;
    const ph = Math.max(48, (h / doc) * h);
    const y = (scrollY / Math.max(1, doc - h)) * (h - ph);
    pol.style.setProperty('--h', `${ph}px`);
    pol.style.setProperty('--y', `${y}px`);
  };
  rolagem(() => {
    mede();
    el.classList.add('is-on');
    clearTimeout(t);
    t = setTimeout(() => el.classList.remove('is-on'), 900);
    return false;
  });
  addEventListener('resize', mede, { passive: true });
  addEventListener('pointermove', e => { if (e.clientX > innerWidth - 18) { el.classList.add('is-on'); clearTimeout(t); t = setTimeout(() => el.classList.remove('is-on'), 900); } }, { passive: true });

  let y0 = 0, s0 = 0;
  pol.addEventListener('pointerdown', e => {
    e.preventDefault();
    pol.setPointerCapture(e.pointerId);
    el.classList.add('is-arrastando');
    y0 = e.clientY; s0 = scrollY;
  });
  pol.addEventListener('pointermove', e => {
    if (!el.classList.contains('is-arrastando')) return;
    const doc = document.documentElement.scrollHeight;
    const h = innerHeight;
    const ph = Math.max(48, (h / doc) * h);
    const alvo = s0 + ((e.clientY - y0) / (h - ph)) * (doc - h);
    if (lenis) lenis.scrollTo(alvo, { immediate: true }); else scrollTo(0, alvo);
  });
  const solta = () => el.classList.remove('is-arrastando');
  pol.addEventListener('pointerup', solta);
  pol.addEventListener('pointercancel', solta);
  mede();
}
