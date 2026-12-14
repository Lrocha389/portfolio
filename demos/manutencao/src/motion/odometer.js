// Odômetro: cada dígito vira uma coluna 0–9 (quatro voltas) atrás de uma janela de uma linha; rolar até um número
// gira as colunas sempre para a frente, com stagger da direita para a esquerda (como um contador mecânico).
// Vírgulas e pontos ficam parados. O texto acessível fica no aria-label. A janela tem clip nos dois eixos.
import { gsap } from 'gsap';
import { EASE } from './ease.js';

/** el: elemento com o texto (ou data-odo); digits: <span> já existentes para virar colunas (palavras gigantes);
 *  turns: voltas na coluna (2 nas palavras gigantes: cada célula tem meia tela de altura) */
export function odometer(el, digits, { turns: TURNS = 4 } = {}) {
  const cells = [];
  const reelOf = (holder, d) => {
    holder.textContent = '';
    holder.classList.add('odo__d');
    const reel = document.createElement('span');
    reel.className = 'odo__reel';
    reel.innerHTML = Array.from({ length: 10 * TURNS }, (_, i) => `<span>${i % 10}</span>`).join('');
    holder.appendChild(reel);
    cells.push({ reel, pos: d, target: d });
    gsap.set(reel, { yPercent: (-100 * d) / (10 * TURNS) });
  };
  if (digits) {
    digits.forEach((s) => reelOf(s, Number(s.dataset.d)));
  } else {
    const text = el.dataset.odo ?? el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.textContent = '';
    for (const ch of text) {
      const s = document.createElement('span');
      s.setAttribute('aria-hidden', 'true');
      el.appendChild(s);
      if (/\d/.test(ch)) reelOf(s, Number(ch));
      else { s.className = 'odo__s'; s.textContent = ch; }
    }
  }
  const at = (reel, row) => gsap.set(reel, { yPercent: (-100 * row) / (10 * TURNS) });

  return {
    cells,
    /** janela vazia (a coluna uma linha abaixo dela), ponto de partida da primeira rolagem */
    reset() { cells.forEach((c) => { gsap.killTweensOf(c.reel); c.pos = -1; at(c.reel, -1); }); },
    /** rola até os dígitos-alvo; turns = voltas inteiras a mais */
    roll({ duration = 1.4, turns = 1, stagger = 0.08, delay = 0, instant = false } = {}) {
      cells.forEach((c, i) => {
        const from = c.pos < 0 ? -1 : c.pos % 10;
        at(c.reel, from);
        const row = c.target + 10 * Math.min(TURNS - 1, turns);
        c.pos = c.target;
        if (instant) return at(c.reel, c.target);
        gsap.to(c.reel, { yPercent: (-100 * row) / (10 * TURNS), duration, ease: EASE.out, delay: delay + (cells.length - 1 - i) * stagger, overwrite: true });
      });
    },
  };
}
