// O nome gigante do rodapé: medido a 100 px e escalado para a largura do vidro.
export function marca() {
  const el = document.querySelector('[data-marca]');
  if (!el) return;
  const span = el.firstElementChild;
  const mede = () => {
    el.style.setProperty('--marca-tam', '100px');
    const w = span.getBoundingClientRect().width;
    const livre = el.clientWidth;
    if (w > 0) el.style.setProperty('--marca-tam', `${((livre / w) * 100 * 0.995).toFixed(2)}px`);
  };
  mede();
  addEventListener('resize', mede, { passive: true });
  document.fonts?.ready.then(mede);
}
