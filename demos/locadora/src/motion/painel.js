// O painel do hero (base: Prado): monta o gráfico (barras em HTML, sem grade), a dica no hover/toque, o
// seletor de período e o estado vivo: a reserva que chega pelo site e a retroescavadeira que volta ao pátio.
// Dados de exemplo da locadora, dezembro, hoje = dia 14. As reservas da seção "Reservar" também caem aqui.
import { reduzido } from './rolagem.js';
import { brl, brl2, conta } from './numeros.js';
import { HOJE, RESERVA, maquina, orcamento } from '../dados.js';

const H = HOJE.dia;
const DIAS = ['Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom', 'Seg']; // 1º de dezembro de 2026 é terça
// locação (R$ por dia) e manutenção; do dia 15 em diante é o já reservado
const ENT = [5480, 6120, 6890, 5960, 4210, 3150, 6340, 6720, 7180, 6050, 5870, 4380, 3290, 4650,
  6210, 6480, 5950, 4300, 3100, 5800, 6100, 5400, 2100, 0, 3900, 2800, 2200, 4600, 4900, 3800, 1200];
const SAI = [380, 920, 0, 1450, 260, 0, 640, 2100, 310, 0, 880, 420, 0, 1240,
  300, 0, 760, 0, 0, 1800, 410, 0, 0, 0, 520, 0, 0, 1100, 0, 300, 0];
const SEMANAS = { rot: ['set', 'out', 'nov', 'dez'], e: [31200, 33800, 36900, 35100, 38400, 40200, 37600, 41900, 39300, 42800, 40100, 43600, 34800], s: [3100, 2400, 4800, 2900, 3600, 5200, 2700, 4100, 3300, 2600, 4400, 3900, 4100], hoje: 11 };
const MESES = { rot: ['jan', 'abr', 'jul', 'set', 'dez'], e: [128400, 136900, 151200, 162800, 147300, 118600, 109800, 121500, 139700, 158400, 171900, 76290], s: [11200, 9800, 14300, 16900, 12100, 9400, 8800, 10300, 12600, 15800, 17200, 4630], hoje: 11 };
const NOMES_MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const reserva = maquina(RESERVA.maquina);
const VALOR = orcamento(reserva.diaria, RESERVA.dias).total; // 3 diárias da miniescavadeira = R$ 2.070
const ANTES = { faturado: 74220, hojeRes: 2580 };

export function painel() {
  const app = document.querySelector('[data-app]');
  if (!app) return {};
  const grafico = app.querySelector('[data-grafico]');
  const area = app.querySelector('[data-barras]');
  const eixo = app.querySelector('[data-eixo]');
  const dica = app.querySelector('[data-dica]');
  const seg = app.querySelector('[data-seg]');
  const val = k => app.querySelector(`[data-valor="${k}"]`);
  const nota = k => app.querySelector(`[data-nota="${k}"]`);
  const lista = app.querySelector('[data-recebidos]');
  const linhaSite = app.querySelector('[data-pix-linha]');
  const total = app.querySelector('[data-recebido]');
  const volta = app.querySelector('[data-conta-hoje]');
  const estado = volta.querySelector('[data-estado]');
  const estadoTxt = volta.querySelector('[data-estado-txt]');
  const saida = app.querySelector('[data-estado-saida]');
  const aviso = app.querySelector('[data-aviso]');
  const sino = app.querySelector('[data-sino]');
  const movimento = !reduzido();

  // o que já entrou hoje (cresce a cada reserva nova)
  let faturado = ANTES.faturado + VALOR;
  let hojeRes = ANTES.hojeRes + VALOR;
  let chegou = !movimento;
  let voltou = !movimento;

  // ---------- gráfico ----------
  let serie = null;
  let periodo = '30';
  const umDe = n => `${n} ${n === 1 ? 'máquina' : 'máquinas'}`;

  function dados(p) {
    if (p === '90') return { ...SEMANAS, n: 13, max: [46000, 6000], nome: i => `Semana ${i + 1}`, prev: () => false };
    if (p === '12') {
      const e = MESES.e.slice();
      e[11] = faturado - (chegou ? 0 : VALOR);
      return { ...MESES, e, n: 12, max: [180000, 18000], nome: i => NOMES_MES[i], prev: () => false };
    }
    const e = ENT.slice();
    e[H - 1] = hojeRes - (chegou ? 0 : VALOR);
    return { e, s: SAI.slice(), n: 31, hoje: H - 1, max: [7600, 2400], rot: null, nome: i => `${DIAS[i % 7]}, ${i + 1} dez`, prev: i => i > H - 1 };
  }

  function monta(p, crescer) {
    periodo = p;
    serie = dados(p);
    area.style.setProperty('--vao', serie.n > 20 ? (area.clientWidth < 420 ? '3px' : '5px') : '10px');
    area.innerHTML = '';
    for (let i = 0; i < serie.n; i++) {
      const d = document.createElement('div');
      d.className = 'dia' + (serie.prev(i) ? ' is-prev' : '') + (i === serie.hoje ? ' is-hoje' : '');
      d.innerHTML = '<i class="dia__e"></i><i class="dia__s"></i>';
      d.style.setProperty('--d', `${crescer ? i * 16 : 0}ms`);
      area.append(d);
    }
    eixo.innerHTML = '';
    const marcas = p === '30' ? [[0, '1 dez'], [6, '7'], [13, '14'], [20, '21'], [30, '31 dez']]
      : serie.rot.map((r, k) => [Math.round((k * (serie.n - 1)) / (serie.rot.length - 1)), r]);
    for (const [i, r] of marcas) {
      const s = document.createElement('span');
      s.textContent = r;
      s.style.left = `${((i + 0.5) / serie.n) * 100}%`;
      eixo.append(s);
    }
    eixo.firstChild.style.left = '0%';
    eixo.lastChild.style.left = '100%';
    if (crescer && movimento) requestAnimationFrame(() => requestAnimationFrame(alturas));
    else alturas();
  }

  function alturas() {
    const h = area.clientHeight;
    [...area.children].forEach((d, i) => {
      const e = Math.min(1, serie.e[i] / serie.max[0]);
      const s = Math.min(1, serie.s[i] / serie.max[1]);
      d.style.setProperty('--e', `${(e * 100).toFixed(1)}%`);
      d.style.setProperty('--s', `${(s * 100).toFixed(1)}%`);
      if (i === serie.hoje) d.style.setProperty('--e-px', `${(e * h * 0.66).toFixed(1)}px`);
    });
  }
  const atualizaSerie = () => { serie = dados(periodo); alturas(); };

  function moveFundo() {
    const b = seg.querySelector('[aria-selected="true"]');
    seg.style.setProperty('--x', `${b.offsetLeft}px`);
    seg.style.setProperty('--w', `${b.offsetWidth}px`);
  }
  seg.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.getAttribute('aria-selected') === 'true') return;
    seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    moveFundo();
    escondeDica();
    monta(b.dataset.periodo, true);
  });

  // dica: segue a barra sob o ponteiro (mouse) ou a tocada (dedo)
  let foco = -1;
  function mostraDica(i) {
    if (i === foco) return;
    foco = i;
    const cols = [...area.children];
    cols.forEach((c, k) => c.classList.toggle('is-foco', k === i));
    grafico.classList.add('is-foco');
    const prev = serie.prev(i);
    dica.innerHTML = `<b>${serie.nome(i)}${prev ? ' · reservado' : ''}</b><span>Locação <i>${brl(serie.e[i])}</i></span><span>Manutenção <i>${brl(serie.s[i])}</i></span>`;
    const c = cols[i];
    const gx = c.offsetLeft + c.offsetWidth / 2;
    const w = dica.offsetWidth || 150;
    const x = Math.max(0, Math.min(grafico.clientWidth - w, gx - w / 2));
    const topoBarra = area.offsetTop + area.clientHeight * 0.66 * (1 - Math.min(1, serie.e[i] / serie.max[0]));
    const y = Math.max(-8, topoBarra - (dica.offsetHeight || 70) - 10);
    dica.style.setProperty('--dx', `${x}px`);
    dica.style.setProperty('--dy', `${y}px`);
    dica.classList.add('is-on');
  }
  function escondeDica() {
    foco = -1;
    dica.classList.remove('is-on');
    grafico.classList.remove('is-foco');
    area.querySelectorAll('.is-foco').forEach(c => c.classList.remove('is-foco'));
  }
  const indice = x => {
    const r = area.getBoundingClientRect();
    return Math.max(0, Math.min(serie.n - 1, Math.floor(((x - r.left) / r.width) * serie.n)));
  };
  area.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || document.documentElement.classList.contains('is-scrolling')) return;
    mostraDica(indice(e.clientX));
  });
  area.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') escondeDica(); });
  area.addEventListener('click', e => {
    const i = indice(e.clientX);
    if (i === foco) escondeDica(); else mostraDica(i);
  });
  addEventListener('scroll', () => { if (foco >= 0 && matchMedia('(hover: none)').matches) escondeDica(); }, { passive: true });

  // ---------- estado de antes (o HTML traz o estado final) ----------
  if (movimento) {
    val('faturado').textContent = brl(ANTES.faturado);
    nota('faturado').innerHTML = `<em>+ ${brl(ANTES.hojeRes)}</em> hoje`;
    val('rua').textContent = '18 de 26';
    nota('rua').textContent = '69% da frota';
    val('voltam').textContent = umDe(2);
    linhaSite.classList.add('is-recolhida');
    total.textContent = brl2(ANTES.hojeRes);
    estado.className = 'estado estado--hoje';
    estadoTxt.textContent = 'Volta hoje';
    saida.textContent = 'Vistoria';
    saida.className = 'estado';
  } else {
    sino.classList.add('is-on');
  }
  monta('30', movimento);
  moveFundo();
  addEventListener('resize', () => { moveFundo(); alturas(); }, { passive: true });
  document.fonts?.ready.then(moveFundo);

  // o card "Vistoria" libera o rolo compactador: o painel mostra o mesmo estado
  document.addEventListener('vc:liberou', () => { saida.textContent = 'Liberada'; saida.className = 'estado estado--agendado'; });

  // ---------- estado vivo ----------
  function avisa(tit, sub, valor) {
    app.querySelector('[data-aviso-tit]').textContent = tit;
    app.querySelector('[data-aviso-sub]').textContent = sub;
    app.querySelector('[data-aviso-val]').textContent = valor;
    aviso.classList.remove('is-on');
    void aviso.offsetWidth;
    aviso.classList.add('is-on');
    sino.classList.add('is-on');
    clearTimeout(avisa.t);
    avisa.t = setTimeout(() => aviso.classList.remove('is-on'), 4200);
  }

  function abreLinha(li) {
    li.classList.add('is-abrindo');
    requestAnimationFrame(() => {
      li.classList.remove('is-recolhida');
      li.classList.add('is-acesa');
    });
    setTimeout(() => li.classList.remove('is-acesa'), 2600);
  }

  // a primeira reserva: Construtora Leme, pelo site, logo depois de o painel subir
  function chega() {
    if (chegou) return;
    chegou = true;
    avisa('Nova reserva pelo site', `${RESERVA.cliente} · agora`, `+ ${brl2(VALOR)}`);
    conta(val('faturado'), ANTES.faturado, faturado);
    conta(total, ANTES.hojeRes, hojeRes, brl2);
    nota('faturado').innerHTML = `<em>+ ${brl(hojeRes)}</em> hoje`;
    abreLinha(linhaSite);
    atualizaSerie();
  }

  // quando o painel aparece inteiro, a retroescavadeira volta ao pátio
  function volta_() {
    if (movimento) app.classList.add('is-revelado');
    if (voltou) return;
    voltou = true;
    estado.className = 'estado estado--pago is-virando';
    estadoTxt.textContent = 'Devolvida';
    volta.classList.add('is-paga');
    val('rua').textContent = '17 de 26';
    val('rua').classList.add('is-mudou');
    nota('rua').textContent = '65% da frota';
    val('voltam').textContent = umDe(1);
    document.dispatchEvent(new CustomEvent('vc:voltou'));
  }

  // reservas feitas na seção "Reservar" desta página
  let seq = Number(RESERVA.numero);
  document.addEventListener('vc:reservou', e => {
    const r = e.detail;
    seq += 1;
    r.numero = String(seq).padStart(4, '0');
    if (!chegou) chega();
    const antes = faturado, antesHoje = hojeRes;
    faturado += r.total;
    hojeRes += r.total;
    const li = document.createElement('li');
    li.className = 'conta conta--nova is-recolhida';
    li.innerHTML = `<span class="conta__ico conta__ico--verde"><svg class="ico" aria-hidden="true"><use href="#i-calendario" /></svg></span>
      <span class="conta__nome"></span><span class="conta__data num">agora</span>
      <span class="conta__val conta__val--mais num">+ ${brl2(r.total)}</span>`;
    const nome = li.querySelector('.conta__nome');
    nome.textContent = r.cliente;
    const small = document.createElement('small');
    small.textContent = `${r.curto} · ${r.dias} ${r.dias === 1 ? 'diária' : 'diárias'} · site`;
    nome.append(small);
    lista.prepend(li);
    // a lista fica com três linhas: a mais antiga sai
    while (lista.children.length > 3) lista.lastElementChild.remove();
    abreLinha(li);
    avisa('Nova reserva pelo site', `${r.cliente} · agora`, `+ ${brl2(r.total)}`);
    conta(val('faturado'), antes, faturado);
    conta(total, antesHoje, hojeRes, brl2);
    nota('faturado').innerHTML = `<em>+ ${brl(hojeRes)}</em> hoje`;
    atualizaSerie();
    e.detail.confirma?.(r.numero);
  });

  return { pix: chega, paga: volta_ };
}
