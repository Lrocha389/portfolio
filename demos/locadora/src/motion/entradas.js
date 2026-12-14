// Entradas por marco: quando o topo do elemento passa da linha (12% acima do pé da tela), ele ganha .is-in
// uma vez só e a transição (duração fixa, no CSS) termina no estado final. A checagem é pela posição, a cada
// quadro de rolagem: rolando muito rápido, um bloco pode atravessar a tela inteira entre dois quadros, e um
// IntersectionObserver nunca o veria cruzar; aqui ele entra mesmo assim (e já está pronto quando se volta).
const pendentes = new Set();      // elementos que esperam a linha
const avisos = new Map();         // elemento → { fracao, fn } para quandoVisivel
let agendado = false;

function confere() {
  agendado = false;
  const h = innerHeight;
  for (const el of pendentes) {
    if (el.getBoundingClientRect().top < h * 0.88) {
      pendentes.delete(el);
      el.classList.add('is-in');
    }
  }
  for (const [el, a] of avisos) {
    if (el.getBoundingClientRect().top < h * a.fracao) {
      avisos.delete(el);
      a.fn();
    }
  }
}
const pede = () => {
  if (agendado) return;
  agendado = true;
  requestAnimationFrame(confere);
};
addEventListener('scroll', pede, { passive: true });
addEventListener('resize', pede, { passive: true });

export function entradas(raiz = document) {
  raiz.querySelectorAll('.entra, .entra-linhas, [data-entra], [data-cartao], .pessoa').forEach(el => {
    if (!el.closest('[data-hero]')) pendentes.add(el);
  });
  pede();
}

/** chama fn uma vez quando o topo de el passa de `fracao` da altura da tela (0,82 = 18% acima do pé) */
export function quandoVisivel(el, fn, fracao = 0.82) {
  if (!el) return;
  avisos.set(el, { fracao, fn });
  pede();
}
