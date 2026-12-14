import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/geist-mono/index.css';
import './styles/tokens.css';
import './styles/base.css';
import './sections/loader.css';
import './sections/nav.css';
import './sections/giro.css';
import './sections/manifesto.css';
import './sections/detalhes.css';
import './sections/ficha.css';
import './sections/drive.css';
import './sections/fecho.css';
import './sections/footer.css';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { giro, HD } from './motion/giro.js';
import { loader } from './motion/loader.js';
import { sections } from './motion/sections.js';
import { smoothScroll } from './motion/smooth.js';
import { chrome } from './motion/chrome.js';
import { cursor } from './motion/cursor.js';

gsap.registerPlugin(ScrollTrigger);
window.__booted = true;

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mqMobile = matchMedia('(max-width: 760px)');
const root = document.documentElement;

function footH() {
  const f = document.querySelector('.foot');
  root.style.setProperty('--foot-h', mqMobile.matches ? '0px' : `${f.offsetHeight}px`);
}

(async () => {
  await Promise.race([
    Promise.all([
      document.fonts.load('860 100px "Archivo Variable"'),
      document.fonts.load('700 12px "Archivo Variable"'),
      document.fonts.load('500 12px "Geist Mono Variable"'),
    ]),
    new Promise((r) => setTimeout(r, 2500)),
  ]).catch(() => {});

  footH();
  const g = giro({ section: document.querySelector('.giro'), reduced });
  const s = sections({ reduced, frames: g.frames });
  const lenis = reduced ? null : smoothScroll();
  chrome({ giroSt: g.st });
  cursor();
  loader({ frames: g.frames, hd: HD, lenis, onReveal: () => g.heroIn() });

  // links internos: rolam com o Lenis; HIDRÁULICA para no trecho do perfil do giro
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    let alvo = a.getAttribute('href');
    if (a.hasAttribute('data-motor')) alvo = g.st.start + 0.42 * (g.st.end - g.st.start);
    else if (alvo === '#topo') alvo = 0;
    if (lenis) lenis.scrollTo(alvo, { duration: 1.6 });
    else if (typeof alvo === 'number') scrollTo(0, alvo);
    else document.querySelector(alvo)?.scrollIntoView();
  });

  const relayout = () => { footH(); g.layout(); s.layout(); ScrollTrigger.refresh(); lenis?.resize(); };
  document.fonts.ready.then(relayout);
  let w = innerWidth, t;
  addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (mqMobile.matches && innerWidth === w) return;
      w = innerWidth; relayout();
    }, 150);
  });
})();
