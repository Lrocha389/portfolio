// Menu do celular: a folha clara desce de cima; o Lenis para enquanto ela está aberta.
import { lenis } from './rolagem.js';

export function menu() {
  const folha = document.querySelector('[data-folha]');
  const abre = document.querySelector('[data-menu-abre]');
  if (!folha || !abre) return;
  const fecha = folha.querySelector('[data-menu-fecha]');
  const abrir = () => {
    folha.hidden = false;
    requestAnimationFrame(() => folha.classList.add('is-aberta'));
    abre.setAttribute('aria-expanded', 'true');
    lenis?.stop();
    fecha.focus();
  };
  const fechar = () => {
    folha.classList.remove('is-aberta');
    abre.setAttribute('aria-expanded', 'false');
    lenis?.start();
    setTimeout(() => { if (!folha.classList.contains('is-aberta')) folha.hidden = true; }, 700);
  };
  abre.addEventListener('click', abrir);
  fecha.addEventListener('click', () => { fechar(); abre.focus(); });
  folha.addEventListener('click', e => { if (e.target.closest('a')) fechar(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && folha.classList.contains('is-aberta')) { fechar(); abre.focus(); } });
}
