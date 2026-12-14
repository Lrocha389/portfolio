// O formulário do fecho (WhatsApp): foco, preenchido (check que se risca), erro (treme e explica) e enviado.
// Demonstração: não envia nada.
export function form() {
  const f = document.querySelector('[data-form]');
  if (!f) return;
  const campo = f.querySelector('[data-form-campo]');
  const msg = document.querySelector('[data-form-msg]');
  const btn = f.querySelector('[data-form-btn]');
  const digitos = () => campo.value.replace(/\D/g, '');
  const valido = () => digitos().length >= 10 && digitos().length <= 11;

  // máscara enquanto digita: (11) 91234-5678
  campo.addEventListener('input', () => {
    const d = digitos().slice(0, 11);
    let v = d;
    if (d.length > 2) v = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 6) v = `(${d.slice(0, 2)}) ${d.slice(2, d.length === 11 ? 7 : 6)}-${d.slice(d.length === 11 ? 7 : 6)}`;
    campo.value = v;
    f.classList.remove('is-erro', 'is-enviado');
    f.classList.toggle('is-valido', valido());
    msg.textContent = '';
    msg.classList.remove('is-erro');
    btn.textContent = 'Pedir orçamento';
  });

  f.addEventListener('submit', e => {
    e.preventDefault();
    if (!valido()) {
      f.classList.remove('is-erro');
      void f.offsetWidth;
      f.classList.add('is-erro');
      msg.textContent = 'Confira o número: DDD e mais 8 ou 9 dígitos.';
      msg.classList.add('is-erro');
      campo.focus();
      return;
    }
    f.classList.add('is-enviado');
    btn.textContent = 'Enviado';
    msg.classList.remove('is-erro');
    msg.textContent = `Pronto. Numa locadora de verdade, o orçamento chegaria em ${campo.value}.`;
  });
}
