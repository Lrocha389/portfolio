// Busca: filtros, a lista e os pinos do mapa ficam em sincronia. Escolher um imóvel (pino, cartão, card do hero ou o
// endereço #imovel-<id>) faz o voo do mapa até ele e abre a ficha. Fechar a ficha devolve a câmera à cidade inteira.
import { IMOVEIS, precoCurto, resumo, TIPO, porId, foto } from './imoveis.js';
import { mapa as criaMapa } from '../mapa/mapa.js';
import { ficha as criaFicha } from './ficha.js';

const celular = matchMedia('(max-width: 760px)');
const TETO = { venda: 15000000, aluguel: 15000 };
const escrevePreco = (v, negocio) => (negocio === 'aluguel'
  ? `R$ ${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil/mês`
  : `R$ ${(v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`);

export function busca() {
  const secao = document.querySelector('.busca');
  const form = secao.querySelector('.filtros');
  const lista = secao.querySelector('[data-lista]');
  const conta = secao.querySelector('[data-conta]');
  const vazio = secao.querySelector('[data-vazio]');
  const teto = secao.querySelector('[data-teto]');
  const raizMapa = secao.querySelector('[data-mapa]');
  let aberto = null;
  // marca um rádio pelo valor (o RadioNodeList não aceita o valor vazio de "Todos")
  const poe = (nome, valor) => { const r = form.querySelector(`input[name="${nome}"][value="${valor}"]`); if (r) r.checked = true; };

  const ficha = criaFicha({ aoFechar: () => fecha() });
  const m = criaMapa(raizMapa, { aoEscolher: (id) => abre(id) });

  // pinos e cartões
  const cartoes = new Map();
  IMOVEIS.forEach((im) => {
    m.pino(im, `<span class="pino__preco">${precoCurto(im)}</span><span class="pino__nome">${im.nome}</span>`);
    const li = document.createElement('li');
    li.className = 'cartao';
    li.dataset.id = im.id;
    li.innerHTML = `
      <button type="button" class="cartao__btn" aria-label="${im.nome}, ${precoCurto(im)}. Ver no mapa">
        <span class="cartao__foto"><img src="${foto(im.fotos[0][0])}" alt="" width="1280" height="853" loading="lazy" decoding="async"></span>
        <span class="cartao__info">
          <span class="cartao__selo">${TIPO[im.tipo]} · ${im.bairro}</span>
          <span class="cartao__nome">${im.nome}</span>
          <span class="cartao__resumo">${resumo(im)}</span>
          <span class="cartao__preco">${precoCurto(im)}</span>
        </span>
      </button>`;
    li.querySelector('button').addEventListener('click', () => abre(im.id));
    // passar o mouse no cartão acende o pino, e vice-versa
    const acende = (sim) => { m.pinos.get(im).classList.toggle('is-quente', sim); li.classList.toggle('is-quente', sim); };
    li.addEventListener('pointerenter', () => acende(true));
    li.addEventListener('pointerleave', () => acende(false));
    m.pinos.get(im).addEventListener('pointerenter', () => acende(true));
    m.pinos.get(im).addEventListener('pointerleave', () => acende(false));
    lista.append(li);
    cartoes.set(im, li);
  });

  // filtros
  const filtra = () => {
    const f = new FormData(form);
    const negocio = f.get('negocio');
    const tipo = f.get('tipo');
    const quartos = +f.get('quartos');
    const limite = (TETO[negocio] * +f.get('preco')) / 100;
    teto.textContent = +f.get('preco') >= 100 ? 'qualquer preço' : escrevePreco(limite, negocio);
    form.querySelectorAll('label.aba, label.chip').forEach((l) => l.classList.toggle('is-ativa', l.querySelector('input').checked));
    let n = 0;
    let ordem = 0;
    for (const im of IMOVEIS) {
      const sim = im.negocio === negocio
        && (!tipo || im.tipo === tipo)
        && (!quartos || im.quartos >= quartos)
        && (+f.get('preco') >= 100 || im.preco <= limite);
      const pino = m.pinos.get(im);
      pino.classList.toggle('is-fora', !sim);
      pino.style.setProperty('--atraso', `${sim ? ordem++ * 0.06 : 0}s`);
      pino.tabIndex = sim ? 0 : -1;
      cartoes.get(im).hidden = !sim;
      if (sim) n++;
      if (!sim && aberto === im) fecha();
    }
    conta.textContent = `${n} ${n === 1 ? 'imóvel' : 'imóveis'}`;
    vazio.hidden = n > 0;
  };
  form.addEventListener('input', filtra);
  form.addEventListener('submit', (e) => e.preventDefault());
  filtra();

  // controles do mapa
  raizMapa.addEventListener('click', (e) => {
    const z = e.target.closest('[data-zoom]');
    if (z) m.zoom(+z.dataset.zoom);
    if (e.target.closest('[data-centra]')) m.centra();
  });

  // abre: rola até o mapa, voa e abre a ficha no meio do voo
  function abre(id) {
    const im = porId(id);
    if (!im) return;
    if (aberto === im) return;
    // o imóvel precisa estar nos filtros: se não estiver, ajusta o negócio e limpa o resto
    if (m.pinos.get(im).classList.contains('is-fora')) {
      poe('negocio', im.negocio);
      poe('tipo', '');
      poe('quartos', '0');
      form.elements.preco.value = '100';
      filtra();
    }
    aberto = im;
    secao.classList.add('com-ficha');
    document.documentElement.classList.add('com-ficha');
    m.pinos.forEach((el, i) => el.classList.toggle('is-ativo', i === im));
    cartoes.forEach((el, i) => el.classList.toggle('is-ativo', i === im));
    const alvo = celular.matches ? raizMapa : secao;
    const r = alvo.getBoundingClientRect();
    if (Math.abs(r.top) > 4) scrollTo({ top: scrollY + r.top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const largura = celular.matches ? 0 : ficha.largura();
    const tl = m.voa(im, largura, celular.matches ? raizMapa.offsetHeight * 0.3 : 0);
    tl.call(() => ficha.mostra(im), null, celular.matches ? 1.1 : 1.25);
    history.replaceState(null, '', `#imovel-${im.id}`);
  }

  function fecha() {
    if (!aberto) return;
    aberto = null;
    secao.classList.remove('com-ficha');
    document.documentElement.classList.remove('com-ficha');
    m.pinos.forEach((el) => el.classList.remove('is-ativo'));
    cartoes.forEach((el) => el.classList.remove('is-ativo'));
    ficha.esconde();
    m.volta();
    history.replaceState(null, '', location.pathname + location.search);
  }

  // saiu da seção com a ficha aberta: fecha
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && aberto) fecha(); }, { threshold: 0.15 }).observe(secao);

  // links de fora: [data-abre="id"] e #imovel-<id> no endereço
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-abre]');
    if (!a) return;
    e.preventDefault();
    abre(a.dataset.abre);
  });
  const doEndereco = () => {
    const id = location.hash.match(/^#imovel-([\w-]+)/)?.[1];
    if (id) setTimeout(() => abre(id), 300);
  };
  addEventListener('hashchange', doEndereco);
  if (document.documentElement.classList.contains('pronto')) doEndereco();
  else addEventListener('enxame:fim', doEndereco, { once: true });

  // ?tour: o passeio para gravar o vídeo (rola até o mapa, mexe nos filtros, voa até a Casa Ardósia e passa as fotos)
  if (/[?&]tour\b/.test(location.search)) {
    const espera = (s) => new Promise((ok) => setTimeout(ok, s * 1000));
    const marca = (nome, valor) => { poe(nome, valor); filtra(); };
    const passeio = async () => {
      await espera(0.8);
      secao.scrollIntoView({ behavior: 'smooth' });
      await espera(1.6);
      marca('tipo', 'apartamento');
      await espera(1.2);
      marca('tipo', 'casa');
      await espera(1.2);
      marca('tipo', '');
      await espera(1.2);
      abre('ardosia');
      await espera(4.2);
      for (let k = 0; k < 3; k++) { document.querySelector('.galeria__seta--prox').click(); await espera(1.4); }
    };
    if (document.documentElement.classList.contains('pronto')) passeio();
    else addEventListener('enxame:fim', passeio, { once: true });
  }

  // pílulas de tipo do hero e links do rodapé: filtram o mapa
  return {
    escolheTipo(tipo) {
      poe('negocio', 'venda');
      poe('tipo', tipo);
      filtra();
      if (aberto) fecha();
    },
    abre,
    fecha,
  };
}
