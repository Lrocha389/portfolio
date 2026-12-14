import '@fontsource-variable/newsreader/standard.css';
import '@fontsource-variable/newsreader/standard-italic.css';
import '@fontsource-variable/geist/wght.css';
import '@fontsource-variable/geist-mono/wght.css';
import './styles/tokens.css';
import './styles/base.css';
import './sections/nav.css';
import './sections/app.css';
import './sections/hero.css';
import './sections/respiro.css';
import './sections/produto.css';
import './sections/frota.css';
import './sections/reserva.css';
import './sections/fecho.css';
import './estilo.js';

import { reduzido } from './motion/rolagem.js';
import { entradas } from './motion/entradas.js';
import { hero } from './motion/hero.js';
import { painel } from './motion/painel.js';
import { widgets } from './motion/widgets.js';
import { frota } from './motion/frota.js';
import { reserva } from './motion/reserva.js';
import { form } from './motion/form.js';
import { sombra } from './motion/sombra.js';
import { marca } from './motion/marca.js';
import { nav } from './motion/nav.js';
import { menu } from './motion/menu.js';
import { barra } from './motion/barra.js';

const vivo = painel();
hero({ aoRevelar: () => vivo.paga?.() });
widgets();
frota();
reserva();
form();
sombra();
marca();
nav();
menu();
barra();
entradas();

// a entrada do hero espera as imagens do topo decodificarem e as fontes carregarem; a reserva cai 1,9 s depois
const topo = document.querySelector('[data-hero]');
const imgs = [...topo.querySelectorAll('img')];
const prontas = Promise.all(imgs.map(i => (i.decode ? i.decode().catch(() => {}) : Promise.resolve())));
const limite = new Promise(r => setTimeout(r, 2500));
Promise.race([Promise.all([prontas, document.fonts?.ready]), limite]).then(() => {
  topo.classList.add('is-pronto');
  topo.querySelector('.hero__titulo')?.classList.add('is-in');
  setTimeout(() => vivo.pix?.(), reduzido() ? 0 : 1900);
});
