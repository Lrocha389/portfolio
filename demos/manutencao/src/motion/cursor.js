// Cursor próprio só com mouse: ponto que segue na hora e anel que chega depois; nos links o anel cresce.
import { gsap } from 'gsap';

export function cursor() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const root = document.documentElement;
  const el = document.querySelector('.cursor');
  const dot = el.querySelector('.cursor__dot'), ring = el.querySelector('.cursor__ring');
  root.classList.add('has-cursor');
  const dx = gsap.quickTo(dot, 'x', { duration: 0.05 }), dy = gsap.quickTo(dot, 'y', { duration: 0.05 });
  const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3.out' }), ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3.out' });
  let first = true;
  addEventListener('pointermove', (e) => {
    if (first) { first = false; gsap.set([dot, ring], { x: e.clientX, y: e.clientY }); gsap.to(el, { opacity: 1, duration: 0.3 }); }
    dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
    el.classList.toggle('is-link', !!e.target.closest?.('a, button, label, input'));
  }, { passive: true });
  document.addEventListener('pointerleave', () => gsap.to(el, { opacity: 0, duration: 0.2 }));
  document.addEventListener('pointerenter', () => gsap.to(el, { opacity: 1, duration: 0.2 }));
}
