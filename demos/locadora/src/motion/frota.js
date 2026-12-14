// A frota: monta os cards a partir de src/dados.js, filtra por linha (o fundo escuro desliza até a aba) e,
// no botão de cada máquina, leva a escolha para o formulário de reserva.
import { FROTA, LINHAS } from '../dados.js';
import { reduzido } from './rolagem.js';
import { lenis } from './rolagem.js';

const brl = n => 'R$ ' + n.toLocaleString('pt-BR');

export function frota() {
  const grade = document.querySelector('[data-grade]');
  const filtros = document.querySelector('[data-filtros]');
  if (!grade || !filtros) return;

  for (const m of FROTA) {
    const li = document.createElement('li');
    li.className = 'maq';
    li.dataset.linha = m.linha;
    li.innerHTML = `
      <div class="maq__foto">
        <img src="/img/${m.foto}.webp" alt="" loading="lazy" decoding="async" width="760" height="1013" />
        <span class="maq__linha-tag"></span>
        <p class="maq__uso"></p>
      </div>
      <div class="maq__info">
        <div><b class="maq__nome serifa"></b><span class="maq__preco">a partir de <b class="num"></b>/dia</span></div>
        <button class="maq__btn" type="button" data-escolhe="${m.id}"><svg class="ico" aria-hidden="true"><use href="#i-calendario" /></svg></button>
      </div>`;
    li.querySelector('img').alt = m.nome;
    li.querySelector('.maq__linha-tag').textContent = LINHAS[m.linha].replace('Linha ', '');
    li.querySelector('.maq__uso').textContent = m.uso;
    li.querySelector('.maq__nome').textContent = m.nome;
    li.querySelector('.maq__preco b').textContent = brl(m.diaria);
    li.querySelector('.maq__btn').setAttribute('aria-label', `Reservar ${m.nome}`);
    grade.append(li);
  }
  const cards = [...grade.children];

  // contagem por linha nos filtros
  filtros.querySelector('[data-conta-linha="todas"]').textContent = FROTA.length;
  for (const k of Object.keys(LINHAS)) filtros.querySelector(`[data-conta-linha="${k}"]`).textContent = FROTA.filter(m => m.linha === k).length;

  // entrada em cascata quando a grade chega (por posição, uma vez)
  let entrou = false;
  const confere = () => {
    if (entrou || grade.getBoundingClientRect().top > innerHeight * 0.88) return;
    entrou = true;
    cards.forEach((c, i) => { c.style.setProperty('--d', `${(i % 4) * 0.08 + Math.floor(i / 4) * 0.06}s`); c.classList.add('is-in'); });
    removeEventListener('scroll', confere);
  };
  addEventListener('scroll', confere, { passive: true });
  requestAnimationFrame(confere);

  // toque mostra a frase de uso
  grade.addEventListener('click', e => {
    const card = e.target.closest('.maq');
    if (!card || e.target.closest('button')) return;
    cards.forEach(c => c.classList.toggle('is-toque', c === card && !c.classList.contains('is-toque')));
  });

  // filtros
  const fundo = () => {
    const b = filtros.querySelector('[aria-selected="true"]');
    filtros.style.setProperty('--x', `${b.offsetLeft}px`);
    filtros.style.setProperty('--w', `${b.offsetWidth}px`);
  };
  filtros.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.getAttribute('aria-selected') === 'true') return;
    filtros.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    fundo();
    const f = b.dataset.filtro;
    const mostra = c => f === 'todas' || c.dataset.linha === f;
    if (reduzido()) { cards.forEach(c => { c.hidden = !mostra(c); }); return; }
    cards.forEach(c => c.classList.add('is-saindo'));
    setTimeout(() => {
      let k = 0;
      cards.forEach(c => {
        c.hidden = !mostra(c);
        c.classList.remove('is-in', 'is-saindo');
        if (!c.hidden) c.style.setProperty('--d', `${(k++) * 0.05}s`);
      });
      grade.scrollLeft = 0;
      requestAnimationFrame(() => requestAnimationFrame(() => cards.forEach(c => { if (!c.hidden) c.classList.add('is-in'); })));
    }, 300);
  });
  fundo();
  addEventListener('resize', fundo, { passive: true });
  document.fonts?.ready.then(fundo);

  // escolher uma máquina leva ao formulário de reserva com ela marcada
  grade.addEventListener('click', e => {
    const b = e.target.closest('[data-escolhe]');
    if (!b) return;
    document.dispatchEvent(new CustomEvent('vc:escolheu', { detail: b.dataset.escolhe }));
    const alvo = document.querySelector('[data-reservador]');
    if (lenis) lenis.scrollTo(alvo, { offset: -110 });
    else alvo.scrollIntoView({ block: 'center' });
  });
}
