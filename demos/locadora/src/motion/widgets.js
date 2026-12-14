// Os três cards do sistema: cada estado vivo acontece uma vez, na ordem da história.
// Reservar: o contrato é gerado e anexado; abas Diária/Semanal; "Enviar" vira "Enviado".
// Vistoria: "Liberar" vira "Liberada" na frente de quem rola (e avisa o painel do topo: vc:liberou).
// Revisão: as horas contam até 496 h e a curva se desenha até hoje.
import { quandoVisivel } from './entradas.js';
import { reduzido } from './rolagem.js';

const movimento = !reduzido();

function abas(raiz) {
  const caixa = raiz.querySelector('[data-abas]');
  if (!caixa) return;
  const fundo = () => {
    const b = caixa.querySelector('[aria-selected="true"]');
    caixa.style.setProperty('--x', `${b.offsetLeft}px`);
    caixa.style.setProperty('--w', `${b.offsetWidth}px`);
  };
  caixa.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    caixa.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    raiz.querySelectorAll('[data-detalhe]').forEach(d => { d.hidden = d.dataset.detalhe !== b.dataset.aba; });
    fundo();
  });
  fundo();
  addEventListener('resize', fundo, { passive: true });
  document.fonts?.ready.then(fundo);
}

function reservar() {
  const w = document.querySelector('[data-widget="reserva"]');
  if (!w) return;
  abas(w);
  const enviar = w.querySelector('[data-enviar]');
  const txt = w.querySelector('[data-enviar-txt]');
  enviar.addEventListener('click', () => {
    if (enviar.classList.contains('is-ok')) return;
    enviar.classList.add('is-ok');
    txt.textContent = 'Enviado';
    setTimeout(() => { enviar.classList.remove('is-ok'); txt.textContent = 'Enviar'; }, 1800);
  });
  const pe = w.querySelector('[data-contrato]');
  const peTxt = w.querySelector('[data-contrato-txt]');
  if (!movimento) return;
  pe.classList.add('is-gerando');
  peTxt.textContent = 'Gerando o contrato...';
  quandoVisivel(w, () => setTimeout(() => {
    pe.classList.remove('is-gerando');
    peTxt.textContent = 'Contrato nº 1.284 anexado';
  }, 1500), 0.75);
}

function vistoria() {
  const w = document.querySelector('[data-widget="vistoria"]');
  if (!w) return;
  const btn = w.querySelector('[data-liberar]');
  const txt = w.querySelector('[data-liberar-txt]');
  const libera = () => {
    if (btn.classList.contains('is-ok')) return;
    btn.classList.add('is-ok');
    txt.textContent = 'Liberada';
    btn.setAttribute('aria-pressed', 'true');
    document.dispatchEvent(new CustomEvent('vc:liberou'));
  };
  btn.addEventListener('click', libera);
  if (!movimento) { libera(); return; }
  quandoVisivel(btn, () => setTimeout(libera, 900), 0.62);
}

function revisao() {
  const w = document.querySelector('[data-widget="revisao"]');
  if (!w) return;
  const horas = w.querySelector('[data-horas]');
  const curva = w.querySelector('[data-curva]');
  const ponto = w.querySelector('[data-ponto]');
  if (!movimento) return;
  horas.textContent = '0 h';
  curva.style.strokeDashoffset = '1';
  ponto.style.opacity = '0';
  quandoVisivel(w, () => {
    curva.style.transition = 'stroke-dashoffset 1.8s cubic-bezier(0.22, 1, 0.36, 1)';
    curva.style.strokeDashoffset = '0';
    ponto.style.transition = 'opacity 0.5s 1.5s';
    ponto.style.opacity = '1';
    const t0 = performance.now();
    const passo = t => {
      const u = Math.min(1, (t - t0) / 1700);
      horas.textContent = `${Math.round(496 * (1 - Math.pow(1 - u, 3)))} h`;
      if (u < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }, 0.78);
}

export function widgets() {
  reservar();
  vistoria();
  revisao();
}
