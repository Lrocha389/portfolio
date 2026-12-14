// O CSS entra pelo JS no dev do Vite: até ele chegar a página fica escondida (style inline no index.html).
// Aqui marca que o estilo chegou e, depois de calcular o layout uma vez, libera as transições.
const html = document.documentElement;
html.classList.add('com-estilo');
void document.body.offsetHeight;
requestAnimationFrame(() => html.classList.add('assentou'));
