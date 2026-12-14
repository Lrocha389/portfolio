// Hero: posiciona a paisagem para a crista passar logo abaixo dos cartões de saldo e, rolando,
// faz as colinas descerem até o app aparecer inteiro. A página rola normal (suave pelo Lenis): o app anda
// junto com ela, só as camadas da paisagem têm parallax (lidas do scrollY num rAF).
import crista from './crista.json';
import { lenis, reduzido, rolagem } from './rolagem.js';

const DESCE = 0.3;      // quanto as colinas descem na tela por px rolado, em média, durante a revelação
const CEU = 0.34;       // o céu desce devagar dentro do card (fica mais longe)
const FAIXA = { desktop: 72, celular: 64 }; // grama que sobra embaixo do app quando ele aparece inteiro

// telas em retrato (celular e tablet em pé) usam a paisagem retrato; a mesma regra está nos <source> do hero.html
const RETRATO = matchMedia('(max-width: 760px), (orientation: portrait) and (max-width: 1100px)');

export function hero({ aoRevelar } = {}) {
  const card = document.querySelector('[data-hero-card]');
  if (!card) return;
  const app = card.querySelector('[data-hero-app]');
  const ceu = card.querySelector('[data-camada="ceu"]');
  const colinas = card.querySelector('[data-camada="colinas"]');
  const prova = card.querySelector('[data-prova]');

  // medidas de layout (offsetTop), não do retângulo: a entrada do app usa transform
  const topoEm = (el, ate) => { let y = 0; while (el && el !== ate) { y += el.offsetTop; el = el.offsetParent; } return y; };
  let g = null;      // geometria medida
  let atual = 0;     // rolagem suavizada
  let revelou = false;

  function medir() {
    const celular = RETRATO.matches;
    const L = crista[celular ? 'celular' : 'desktop'];
    // no desktop a crista passa logo abaixo da linha do gráfico (o topo das barras aparece no vale entre as colinas);
    // no celular, logo abaixo dos cartões de saldo
    const compacto = app.offsetWidth <= 620; // o app troca de layout pela largura dele (container query)
    const limite = app.querySelector(compacto ? '.app__metricas' : '.grafico__topo');
    const W = card.clientWidth;
    const appTop = topoEm(app, card);
    const appL = app.offsetLeft, appR = appL + app.offsetWidth;
    const alvo = topoEm(limite, card) + limite.offsetHeight + (compacto ? 10 : 6);
    const R = appTop + app.offsetHeight - alvo + 22;      // quanto as colinas descem em relação ao app
    const Sr = R / (1 + DESCE);                            // rolagem até o app aparecer inteiro
    const cardH = Math.round(alvo + R + FAIXA[celular ? 'celular' : 'desktop']);

    // caixa da paisagem: a crista mais alta na largura do app fica em "alvo"; a grama cobre o card até o fim
    let landW = W, caixa;
    for (let i = 0; i < 6; i++) {
      const landH = (landW * L.h) / L.w;
      const left = (W - landW) / 2;
      const x0 = (appL - left) / landW;
      const x1 = (appR - left) / landW;
      let topo = 1;
      L.crista.forEach((c, k) => { const x = k / 40; if (x >= x0 - 0.02 && x <= x1 + 0.02) topo = Math.min(topo, c); });
      const landTop = alvo - topo * landH;
      caixa = { landW, landH, left, landTop };
      const falta = cardH - (landTop + landH);
      if (falta <= 0.5) break;
      landW *= ((landH + falta) / landH) * 1.003;
    }
    g = { ...caixa, celular, Sr, R, cardH };
    const s = card.style;
    s.setProperty('--card-h', `${cardH}px`);
    s.setProperty('--land-w', `${caixa.landW.toFixed(1)}px`);
    s.setProperty('--land-h', `${caixa.landH.toFixed(1)}px`);
    s.setProperty('--land-left', `${caixa.left.toFixed(1)}px`);
    s.setProperty('--land-top', `${caixa.landTop.toFixed(1)}px`);
    s.setProperty('--ceu-ext', L.ext);
    s.setProperty('--ceu-cor', L.cor);
    s.setProperty('--col-top', L.colTop);
    s.setProperty('--col-h', L.colH);
    s.setProperty('--crista', `${alvo.toFixed(1)}px`);
    pinta(true);
  }

  // descida: rápida no começo, assenta (em relação ao card) quando o app está inteiro
  const desce = s => {
    const u = Math.min(1, Math.max(0, s / g.Sr));
    return (1 - Math.pow(1 - u, 1.5)) * g.R;
  };

  function pinta(forca) {
    if (!g) return false;
    const alvo = Math.max(0, scrollY);
    // o Lenis já suaviza a rolagem; sem ele (movimento reduzido), suaviza aqui
    atual = forca || lenis ? alvo : atual + (alvo - atual) * 0.16;
    if (Math.abs(alvo - atual) < 0.1) atual = alvo;
    const r = reduzido();
    const d = r ? 0 : desce(atual);
    const c = r ? 0 : Math.min(atual, g.cardH) * CEU;
    // sem a camada das colinas (versão "só céu"), o resto continua igual
    if (colinas) colinas.style.transform = `translate3d(0, ${d.toFixed(2)}px, 0)`;
    if (prova) {
      prova.style.transform = `translate3d(0, ${d.toFixed(2)}px, 0)`;
      prova.classList.toggle('is-longe', alvo > 36);
    }
    ceu.style.transform = `translate3d(0, ${c.toFixed(2)}px, 0)`;
    if (!revelou && atual > g.Sr * 0.72) { revelou = true; aoRevelar?.(); }
    return Math.abs(alvo - atual) > 0.1;
  }

  medir();
  addEventListener('resize', medir, { passive: true });
  document.fonts?.ready.then(medir);
  new ResizeObserver(medir).observe(app);
  rolagem(() => pinta(false));
  if (reduzido()) { revelou = true; aoRevelar?.(); }
}
