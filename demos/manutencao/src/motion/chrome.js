// Relógio ao vivo, porcentagem do scroll e nav que some ao descer depois do giro (volta ao subir).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EASE } from './ease.js';

export function chrome({ giroSt }) {
  const times = [...document.querySelectorAll('[data-tz]')].map((el) => ({
    el, fmt: new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: el.dataset.tz }),
  }));
  const clock = () => times.forEach((t) => (t.el.textContent = t.fmt.format(new Date())));
  clock(); setInterval(clock, 15000);

  const pct = document.querySelector('.scrollpct');
  const pctN = pct.querySelector('span');
  const nav = document.querySelector('.nav');
  let hidden = false, last = 0;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (s) => {
      pctN.textContent = Math.round(s.progress * 100);
      const y = s.scroll();
      const past = y > giroSt.end - 40;
      const down = y > last + 2, up = y < last - 2;
      if (past && down && !hidden) { hidden = true; gsap.to(nav, { yPercent: -110, duration: 0.5, ease: EASE.in, overwrite: true }); }
      else if ((up || !past) && hidden) { hidden = false; gsap.to(nav, { yPercent: 0, duration: 0.7, ease: EASE.out, overwrite: true }); }
      last = y;
    },
  });
  // o "scroll (n%)" some quando o rodapé entra
  ScrollTrigger.create({
    trigger: '.foot', start: 'top 92%',
    onEnter: () => gsap.to(pct, { autoAlpha: 0, duration: 0.3 }),
    onLeaveBack: () => gsap.to(pct, { autoAlpha: 1, duration: 0.4 }),
  });
}
