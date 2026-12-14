// Nav: vidro claro depois de 80 px; some ao descer e volta ao subir.
import { rolagem } from './rolagem.js';

export function nav() {
  const el = document.querySelector('[data-nav]');
  if (!el) return;
  let ultimo = scrollY;
  rolagem(() => {
    const y = scrollY;
    el.classList.toggle('is-vidro', y > 80);
    if (Math.abs(y - ultimo) > 6) {
      el.classList.toggle('is-escondida', y > ultimo && y > 240);
      ultimo = y;
    }
    return false;
  });
}
