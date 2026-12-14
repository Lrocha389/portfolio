import { enxame } from './motion/enxame.js';
import { rolando, revela, nav, atalhos } from './pagina/pagina.js';
import { busca } from './pagina/busca.js';
import { ardosia } from './pagina/ardosia.js';
import { visita } from './pagina/visita.js';

enxame();
// religa as transições depois do primeiro quadro pintado (index.html): nada anima do estilo de antes do CSS
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('assentou')));

rolando();
revela();
nav();
ardosia();
const mapa = busca();
atalhos({ escolheTipo: mapa.escolheTipo, escolheImovel: visita() });
