// Números em reais com tabular-nums; a contagem anda com a curva da marca e termina no valor exato.
import { reduzido } from './rolagem.js';

export const brl = n => 'R$ ' + Math.round(n).toLocaleString('pt-BR');
export const brl2 = n => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function conta(el, de, para, fmt = brl, dur = 1100) {
  if (!el) return;
  if (reduzido()) { el.textContent = fmt(para); return; }
  const t0 = performance.now();
  const passo = t => {
    const u = Math.min(1, (t - t0) / dur);
    el.textContent = fmt(de + (para - de) * (1 - Math.pow(1 - u, 3)));
    if (u < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
  el.classList.remove('is-mudou');
  void el.offsetWidth;
  el.classList.add('is-mudou');
}
