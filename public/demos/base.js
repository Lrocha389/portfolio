// Peças comuns às três demos: seleção, texto seguro, dinheiro, datas, dados no navegador e avisos.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const TROCA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => TROCA[c]);
export const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: v % 1 ? 2 : 0 });
const dois = (n) => String(n).padStart(2, '0');
export const hm = (m) => `${dois(Math.floor(m / 60))}:${dois(m % 60)}`;
export const dura = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? dois(m % 60) : ''}`);

export const iso = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
export const deIso = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
export const maisDias = (n, base = new Date()) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + n);
export const diaLongo = (s) => deIso(s).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
export const diaCurto = (s) => ({ sem: deIso(s).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''), num: deIso(s).getDate() });
export const agoraMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

/** Próximos `n` dias de trabalho (folga: dias da semana fechados, 0 = domingo). Depois das 16h, começa amanhã. */
export function proximosDias(n, folga = [0]) {
  const r = [];
  for (let i = agoraMin() >= 16 * 60 ? 1 : 0; r.length < n; i++) { const d = maisDias(i); if (!folga.includes(d.getDay())) r.push(iso(d)); }
  return r;
}

/** Dados da demo no navegador de quem visita. Recomeçam a cada dia, para a agenda nunca ficar velha. */
export function guarda(chave, semente) {
  const k = `demo-${chave}`;
  const hoje = iso(new Date());
  let lido = null;
  try { lido = JSON.parse(localStorage.getItem(k)); } catch { /* sem armazenamento: vale só nesta visita */ }
  const caixa = {
    v: lido && lido.dia === hoje ? lido.dados : semente(),
    salva() { try { localStorage.setItem(k, JSON.stringify({ dia: hoje, dados: caixa.v })); } catch { /* idem */ } },
    zera() { caixa.v = semente(); caixa.salva(); },
  };
  return caixa;
}

let relogio;
export function aviso(texto) {
  const el = $('#aviso');
  el.textContent = texto;
  if (el.popover) { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } // por cima do <dialog> aberto
  el.classList.add('on');
  clearTimeout(relogio);
  relogio = setTimeout(() => el.classList.remove('on'), 3600);
}

/** Abas de cima (cliente e dono). aoTrocar(nome) redesenha a tela aberta. */
export function telas(aoTrocar) {
  const vai = (nome) => {
    $$('[data-tela]').forEach((t) => { t.hidden = t.dataset.tela !== nome; });
    $$('[data-vai]').forEach((b) => (b.dataset.vai === nome ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    aoTrocar(nome);
    window.scrollTo(0, 0);
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-vai]'); if (b) vai(b.dataset.vai); });
  vai(location.hash === '#painel' ? 'painel' : 'cliente');
  return vai;
}

export const zap = (texto) => `https://wa.me/?text=${encodeURIComponent(texto)}`;
