// O formulário de reserva: escolhe a máquina, a retirada, as diárias e a entrega; o orçamento se refaz na hora
// (a cada 7 dias seguidos, paga 5). "Reservar" valida, envia a reserva para o painel do topo (vc:reservou)
// e mostra o número que ela ganhou lá. Nada sai da página: é uma demonstração.
import { FROTA, LINHAS, maquina, orcamento } from '../dados.js';
import { brl2, conta } from './numeros.js';
import { lenis } from './rolagem.js';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const dataCurta = d => `${d.getDate()} ${MESES[d.getMonth()]}`;
const real = n => 'R$ ' + n.toLocaleString('pt-BR');

export function reserva() {
  const f = document.querySelector('[data-reservador]');
  if (!f) return;
  const $ = s => f.querySelector(s);
  const sel = $('[data-r-maquina]');
  const inicio = $('[data-r-inicio]');
  const diasEl = $('[data-r-dias]');
  const cliente = $('[data-r-cliente]');
  const totalEl = $('[data-r-total]');
  const ok = $('[data-r-ok]');
  const btn = $('[data-r-enviar]');
  const btnTxt = $('[data-r-enviar-txt]');

  for (const [k, nome] of Object.entries(LINHAS)) {
    const g = document.createElement('optgroup');
    g.label = nome;
    for (const m of FROTA.filter(x => x.linha === k)) {
      const o = document.createElement('option');
      o.value = m.id;
      o.textContent = `${m.nome} · ${real(m.diaria)}/dia`;
      g.append(o);
    }
    sel.append(g);
  }
  sel.value = 'mini';

  let dias = 3;
  let total = 0;

  function refaz(anima) {
    const m = maquina(sel.value);
    const o = orcamento(m.diaria, dias);
    $('[data-r-conta]').textContent = `${dias} ${dias === 1 ? 'diária' : 'diárias'} × ${real(m.diaria)}`;
    $('[data-r-bruto]').textContent = brl2(dias * m.diaria);
    $('[data-r-desconto-linha]').hidden = o.desconto === 0;
    $('[data-r-desconto]').textContent = `− ${brl2(o.desconto)}`;
    $('[data-r-frete]').hidden = f.entrega.value !== 'obra';
    const d = new Date(`${inicio.value || '2026-12-15'}T12:00:00`);
    d.setDate(d.getDate() + dias - 1);
    $('[data-r-devolve]').textContent = `Devolve ${dataCurta(d)}`;
    if (anima && o.total !== total) conta(totalEl, total, o.total, brl2, 600);
    else totalEl.textContent = brl2(o.total);
    total = o.total;
    diasEl.textContent = dias;
  }

  const muda = n => { dias = Math.max(1, Math.min(30, dias + n)); refaz(true); };
  $('[data-r-menos]').addEventListener('click', () => muda(-1));
  $('[data-r-mais]').addEventListener('click', () => muda(1));
  f.addEventListener('change', () => refaz(true));
  cliente.addEventListener('input', () => cliente.closest('.campo').classList.remove('is-erro'));
  document.addEventListener('vc:escolheu', e => { sel.value = e.detail; refaz(true); });
  refaz(false);

  f.addEventListener('submit', e => {
    e.preventDefault();
    const nome = cliente.value.trim();
    const campo = cliente.closest('.campo');
    if (nome.length < 2) {
      campo.classList.remove('is-erro');
      void campo.offsetWidth;
      campo.classList.add('is-erro');
      cliente.focus();
      return;
    }
    const m = maquina(sel.value);
    btn.classList.add('is-enviando');
    btnTxt.textContent = 'Reservando...';
    setTimeout(() => {
      document.dispatchEvent(new CustomEvent('vc:reservou', {
        detail: {
          cliente: nome,
          curto: m.nome,
          dias,
          total,
          confirma: numero => {
            ok.replaceChildren();
            const t = document.createElement('span');
            t.textContent = `✓ Reserva #${numero} no painel da locadora.`;
            const a = document.createElement('a');
            a.href = '#topo';
            a.textContent = 'Ver no painel ↑';
            a.addEventListener('click', ev => {
              ev.preventDefault();
              if (lenis) lenis.scrollTo(0, { duration: 1.6 }); else scrollTo({ top: 0 });
            });
            ok.append(t, a);
            ok.classList.remove('is-on');
            void ok.offsetWidth;
            ok.classList.add('is-on');
          },
        },
      }));
      btn.classList.remove('is-enviando');
      btnTxt.textContent = 'Reservar outra';
      cliente.value = '';
    }, 700);
  });
}
