// Ficha do imóvel: preenche o painel com os dados de imoveis.js e cuida da galeria (dissolve entre fotos, setas,
// miniaturas, arrastar com o dedo e as setas do teclado). O WhatsApp abre com a mensagem da visita já escrita.
import { precoLongo, TIPO, foto, whats } from './imoveis.js';

export function ficha({ aoFechar }) {
  const el = document.querySelector('.ficha');
  const palco = el.querySelector('[data-palco]');
  const minis = el.querySelector('[data-miniaturas]');
  const contaFoto = el.querySelector('[data-conta-foto]');
  const $ = (s) => el.querySelector(s);
  let fotos = [];
  let i = 0;
  let saida;

  const mostraFoto = (n) => {
    i = (n + fotos.length) % fotos.length;
    palco.querySelectorAll('img').forEach((img, k) => img.classList.toggle('is-ativa', k === i));
    minis.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-current', k === i));
    contaFoto.textContent = `${i + 1} / ${fotos.length}`;
  };

  el.addEventListener('click', (e) => {
    const passo = e.target.closest('[data-passo]');
    if (passo) mostraFoto(i + +passo.dataset.passo);
    const mini = e.target.closest('[data-mini]');
    if (mini) mostraFoto(+mini.dataset.mini);
    if (e.target.closest('.ficha__fecha')) aoFechar();
    if (e.target.closest('[data-horario]')) aoFechar();
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') aoFechar();
    if (e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowRight') mostraFoto(i + 1);
    if (e.key === 'ArrowLeft') mostraFoto(i - 1);
  });
  // arrastar a foto (dedo ou mouse)
  let x0 = null;
  palco.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  palco.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 40) mostraFoto(i + (dx < 0 ? 1 : -1));
  });

  return {
    largura: () => Math.min(500, innerWidth * 0.4) + 24,
    mostra(im) {
      clearTimeout(saida);
      fotos = im.fotos;
      palco.innerHTML = fotos.map(([arq, alt], k) => `<img src="${foto(arq)}" alt="${alt}" width="1280" height="853" decoding="async"${k ? ' loading="lazy"' : ''}>`).join('');
      minis.innerHTML = fotos.length > 1
        ? fotos.map(([arq], k) => `<button type="button" data-mini="${k}" aria-label="Foto ${k + 1}"><img src="${foto(arq)}" alt="" loading="lazy" decoding="async"></button>`).join('')
        : '';
      el.classList.toggle('so-uma', fotos.length < 2);
      $('[data-selo]').textContent = `${TIPO[im.tipo]} · ${im.bairro} · ${im.negocio === 'venda' ? 'à venda' : 'para alugar'}`;
      $('[data-nome]').textContent = im.nome;
      $('[data-preco]').textContent = precoLongo(im);
      const dados = im.tipo === 'terreno'
        ? [['Área', `${im.area.toLocaleString('pt-BR')} m²`], ['Código', im.id.toUpperCase()]]
        : [['Quartos', im.quartos], ['Vagas', im.vagas], ['Área', `${im.area} m²`], ['Código', im.id.toUpperCase()]];
      $('[data-dados]').innerHTML = dados.map(([d, v]) => `<div><dt>${d}</dt><dd>${v}</dd></div>`).join('');
      $('[data-texto]').textContent = im.texto;
      $('[data-itens]').innerHTML = im.itens.map((t) => `<li>${t}</li>`).join('');
      $('[data-whats]').href = whats(`Olá, Quadra! Quero agendar uma visita ao imóvel ${im.nome} (código ${im.id.toUpperCase()}, ${im.bairro}). Quais dias e horários vocês têm?`);
      $('[data-horario]').dataset.imovel = im.nome;
      $('.ficha__rola').scrollTop = 0;
      mostraFoto(0);
      el.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('aberta')));
      $('.ficha__fecha').focus({ preventScroll: true });
    },
    esconde() {
      el.classList.remove('aberta');
      saida = setTimeout(() => { el.hidden = true; }, 600);
    },
  };
}
