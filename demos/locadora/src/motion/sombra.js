// A sombra de folhas: camada fixa atrás do conteúdo que acende enquanto um respiro está no meio da tela.
import { rolagem } from './rolagem.js';

export function sombra() {
  const faixas = [...document.querySelectorAll('[data-sombra]')];
  if (!faixas.length) return;
  const el = document.createElement('div');
  el.className = 'sombra';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<img src="/img/sombra-folhas.webp" alt="" decoding="async" />';
  document.body.prepend(el);
  let on = false;
  rolagem(() => {
    const h = innerHeight;
    const agora = faixas.some(f => {
      const r = f.getBoundingClientRect();
      return r.top < h * 0.7 && r.bottom > h * 0.3;
    });
    if (agora !== on) { on = agora; el.classList.toggle('is-on', on); }
    return false;
  });
}
