import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/inter';
import './tokens.css';
import './style.css';
import { gsap } from 'gsap';
import { SERVICOS, BANCADAS, HORAS, agendaInicial, livres } from './dados.js';
import { DEMO, novoRoteiro, responder } from './roteiro.js';

const $ = (s) => document.querySelector(s);
const conversa = $('[data-conversa]');
const form = $('[data-form]');
const input = $('[data-input]');
const status = $('[data-status]');
const elAgenda = $('[data-agenda]');
const toast = $('[data-toast]');
const btnDemo = $('[data-demo]');
const palco = $('.palco');
const params = new URLSearchParams(location.search);
const VIDEO = params.has('video');
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

const estado = {
  sessao: novoId(),
  agenda: agendaInicial(),
  roteiro: novoRoteiro(),
  ia: false, // o servidor tem chave?
  ocupado: false,
  demo: false,
  marcadosIa: 0,
  respondidas: 0,
  ultimoAutor: null,
  geracao: 0, // muda no recomeçar: respostas antigas são ignoradas
};

function novoId() {
  return (crypto.randomUUID?.() || String(Math.random()).slice(2)) + Date.now().toString(36);
}
const espera = (ms) => new Promise((ok) => setTimeout(ok, calmo ? Math.min(ms, 150) : ms));
const agoraHM = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// formatação do WhatsApp: *negrito* e _itálico_
const wa = (t) => esc(t).replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>').replace(/(^|\s)_([^_\n]+)_/g, '$1<em>$2</em>').replace(/\n/g, '<br>');

/* ---------------- escala do quadro ?video ---------------- */
if (VIDEO) {
  document.body.classList.add('video');
  palco.append(toast);
  const encaixa = () => {
    const s = Math.min(innerWidth / 470, innerHeight / 820);
    palco.style.transform = `scale(${s})`;
  };
  encaixa();
  addEventListener('resize', encaixa);
}
const escala = () => palco.getBoundingClientRect().width / palco.offsetWidth || 1;

/* ---------------- painel ---------------- */
$('[data-data]').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

function desenharAgenda() {
  const linhas = [`<div class="agenda__cab" role="columnheader">Hora</div>`, ...BANCADAS.map((b) => `<div class="agenda__cab" role="columnheader">${b}</div>`)];
  for (const h of HORAS) {
    linhas.push(`<div class="agenda__hora" role="rowheader">${h}</div>`);
    BANCADAS.forEach((_, i) => {
      const a = estado.agenda.find((x) => x.hora === h && x.bancada === i);
      linhas.push(a ? vaga(a) : `<div class="vaga vaga--livre" role="cell" data-vaga="${h}|${i}">livre</div>`);
    });
  }
  elAgenda.innerHTML = linhas.join('');
  $('[data-kpi-livres]').textContent = livres(estado.agenda).length;
}

function vaga(a) {
  const ia = a.origem === 'ia';
  const origem = ia ? 'IA · WhatsApp' : a.origem;
  return `<div class="vaga vaga--cheia${ia ? ' vaga--ia' : ''}" role="cell" data-vaga="${a.hora}|${a.bancada}">
    <span class="vaga__txt"><span class="vaga__pet">${esc(a.pet)}</span><span class="vaga__info">${SERVICOS[a.servico].nome} · ${a.especie}, ${a.porte}</span></span>
    <span class="vaga__origem">${esc(origem)}</span>
  </div>`;
}

function contar(sel, para) {
  const el = $(sel);
  const obj = { v: Number(el.textContent) || 0 };
  gsap.to(obj, { v: para, duration: 0.6, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(obj.v)) });
  gsap.fromTo(el, { scale: 1.35, transformOrigin: '0 100%' }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.45)' });
}

/* ---------------- conversa ---------------- */
function rolar() {
  conversa.scrollTo({ top: conversa.scrollHeight, behavior: calmo ? 'auto' : 'smooth' });
}

function bolha(quem, texto) {
  const el = document.createElement('div');
  const nova = estado.ultimoAutor !== quem;
  el.className = `bolha bolha--${quem}${nova ? ' bolha--nova' : ''}`;
  const lida = quem === 'cliente' ? `<svg aria-hidden="true"><use href="#i-check2"/></svg>` : '';
  el.innerHTML = `${wa(texto)}<span class="bolha__hora">${agoraHM()}${lida}</span>`;
  conversa.append(el);
  estado.ultimoAutor = quem;
  if (!calmo) gsap.from(el, { y: 12, opacity: 0, scale: 0.96, transformOrigin: quem === 'cliente' ? '100% 100%' : '0 100%', duration: 0.35, ease: 'back.out(1.6)' });
  rolar();
  return el;
}

function digitando(ligado) {
  conversa.querySelector('.bolha--digita')?.remove();
  status.textContent = ligado ? 'digitando…' : 'online';
  status.classList.toggle('digitando', ligado);
  if (!ligado) return;
  const el = document.createElement('div');
  el.className = `bolha bolha--ia bolha--digita${estado.ultimoAutor !== 'ia' ? ' bolha--nova' : ''}`;
  el.innerHTML = '<span class="digita" aria-label="digitando"><i></i><i></i><i></i></span>';
  conversa.append(el);
  rolar();
}

function horarios(lista) {
  if (!lista?.length) return;
  const el = document.createElement('div');
  el.className = 'horarios';
  el.innerHTML = lista.map((h) => `<button type="button" data-h="${h}">${h}</button>`).join('');
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || estado.ocupado || estado.demo) return;
    escolherHora(el, b);
    enviar(`Pode ser às ${b.dataset.h}`);
  });
  conversa.append(el);
  estado.ultimoAutor = 'ia';
  if (!calmo) gsap.from(el.children, { y: 10, opacity: 0, scale: 0.8, stagger: 0.06, duration: 0.4, ease: 'back.out(2)' });
  rolar();
  // passar o mouse num horário acende a vaga no painel
  el.addEventListener('pointerover', (e) => marcarAlvo(e.target.closest('button')?.dataset.h));
  el.addEventListener('pointerleave', () => marcarAlvo(null));
}

function escolherHora(grupo, botao) {
  grupo.setAttribute('aria-disabled', 'true');
  botao.classList.add('escolhido');
}

function marcarAlvo(h) {
  elAgenda.querySelectorAll('.alvo').forEach((x) => x.classList.remove('alvo'));
  if (!h) return;
  elAgenda.querySelector(`.vaga--livre[data-vaga^="${h}|"]`)?.classList.add('alvo');
}

function cardReserva(a) {
  const el = document.createElement('div');
  el.className = 'reserva';
  el.innerHTML = `<div class="reserva__faixa"><svg aria-hidden="true"><use href="#i-cal"/></svg>Agendamento confirmado</div>
    <div class="reserva__corpo">
      <span class="reserva__pet">${esc(a.pet)}</span>
      <span class="reserva__info">${SERVICOS[a.servico].nome} · ${a.especie}, porte ${a.porte}</span>
      <span class="reserva__hora">${a.hora}</span>
    </div>`;
  return el;
}

/* ---------------- o momento do vídeo: o card voa da conversa para a agenda ---------------- */
async function voar(a) {
  const card = cardReserva(a);
  conversa.append(card);
  estado.ultimoAutor = 'ia';
  if (!calmo) gsap.from(card, { y: 16, opacity: 0, scale: 0.9, transformOrigin: '0 100%', duration: 0.45, ease: 'back.out(1.7)' });
  rolar();
  await espera(900);

  const alvo = elAgenda.querySelector(`[data-vaga="${a.hora}|${a.bancada}"]`);
  const pousar = () => {
    estado.agenda.push(a);
    desenharAgenda();
    const nova = elAgenda.querySelector(`[data-vaga="${a.hora}|${a.bancada}"]`);
    estado.marcadosIa += 1;
    contar('[data-kpi-ia]', estado.marcadosIa);
    avisar(a);
    if (!nova || calmo) return;
    gsap.fromTo(nova, { scale: 1.12 }, { scale: 1, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    const anel = document.createElement('span');
    anel.className = 'vaga__anel';
    nova.append(anel);
    gsap.fromTo(anel, { opacity: 1, scale: 1 }, { opacity: 0, scale: 1.25, duration: 0.9, ease: 'power2.out', onComplete: () => anel.remove() });
  };

  const ra = card.getBoundingClientRect();
  const rb = alvo?.getBoundingClientRect();
  const visivel = (r) => r && r.top >= 0 && r.bottom <= innerHeight;
  if (calmo || !alvo || !visivel(ra) || !visivel(rb)) return pousar();

  // voo em coordenadas do palco (vale também com o quadro ?video escalado)
  const k = escala();
  const rp = palco.getBoundingClientRect();
  const clone = card.cloneNode(true);
  clone.classList.add('voo');
  Object.assign(clone.style, { left: `${(ra.left - rp.left) / k}px`, top: `${(ra.top - rp.top) / k}px`, width: `${ra.width / k}px` });
  palco.append(clone);
  gsap.set(clone, { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, transformOrigin: '0 0' });
  card.classList.add('reserva--fantasma');
  alvo.classList.add('alvo');

  // escala uniforme (texto sem distorcer), centrado na vaga
  const s = Math.max(0.42, Math.min(rb.width / ra.width, rb.height / ra.height));
  const dx = (rb.left - ra.left + (rb.width - ra.width * s) / 2) / k;
  const dy = (rb.top - ra.top + (rb.height - ra.height * s) / 2) / k;
  await new Promise((ok) => {
    gsap
      .timeline({ onComplete: ok })
      .to(clone, { scale: 1.06, rotation: -4, boxShadow: '0 30px 60px -20px rgba(0,0,0,.9)', duration: 0.28, ease: 'power2.out' })
      .to(clone, { x: dx, duration: 0.9, ease: 'power3.inOut' }, '>')
      .to(clone, { y: dy, duration: 0.9, ease: 'back.in(1.2)' }, '<')
      .to(clone, { rotation: 2, scale: s, duration: 0.9, ease: 'power3.inOut' }, '<')
      .to(clone, { opacity: 0, duration: 0.16 }, '>-0.1');
  });
  clone.remove();
  card.classList.remove('reserva--fantasma');
  pousar();
}

function avisar(a) {
  toast.innerHTML = `<span class="aviso-novo__ico"><svg aria-hidden="true"><use href="#bigode"/></svg></span>
    <span><b>Novo agendamento pela IA</b><small>${esc(a.pet)} · ${SERVICOS[a.servico].nome} · ${a.hora}</small></span>`;
  const r = elAgenda.getBoundingClientRect();
  if (!VIDEO && (r.top > innerHeight || r.bottom < 0)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Ver na agenda';
    b.onclick = () => elAgenda.scrollIntoView({ behavior: 'smooth', block: 'center' });
    toast.append(b);
  }
  gsap.killTweensOf(toast);
  gsap
    .timeline()
    .fromTo(toast, { autoAlpha: 0, y: 30, scale: 0.92 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(1.8)' })
    .to(toast, { autoAlpha: 0, y: 12, duration: 0.4, ease: 'power2.in' }, '+=3.2');
}

/* ---------------- envio ---------------- */
async function perguntarServidor(texto) {
  if (!estado.ia) return null;
  try {
    const r = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessao: estado.sessao, texto }),
    });
    const d = await r.json();
    return d.modo === 'ia' ? d : null;
  } catch {
    return null;
  }
}

async function enviar(texto, { local = false } = {}) {
  texto = texto.trim();
  if (!texto || estado.ocupado) return;
  const ger = estado.geracao;
  estado.ocupado = true;
  bolha('cliente', texto);
  marcarAlvo(null);
  await espera(450);
  if (ger !== estado.geracao) return;
  digitando(true);

  const t0 = performance.now();
  let res = local ? null : await perguntarServidor(texto);
  if (ger !== estado.geracao) return;
  if (!res) res = responder(estado.roteiro, estado.agenda.map((a) => ({ ...a })), texto);
  // a agenda real muda só quando o card pousa
  await espera(Math.max(0, 900 - (performance.now() - t0)));

  const agendado = res.eventos.find((e) => e.tipo === 'agendado');
  const horas = res.eventos.find((e) => e.tipo === 'horarios');
  for (let i = 0; i < res.respostas.length; i++) {
    if (ger !== estado.geracao) return;
    digitando(false);
    bolha('ia', res.respostas[i]);
    estado.respondidas += 1;
    contar('[data-kpi-msgs]', estado.respondidas);
    if (i === 0 && horas) horarios(horas.lista);
    if (i === 0 && agendado) await voar(agendado.agendamento);
    if (i < res.respostas.length - 1) {
      await espera(350);
      digitando(true);
      await espera(Math.min(1400, 500 + res.respostas[i + 1].length * 12));
    }
  }
  digitando(false);
  if (res.agenda) {
    // o servidor manda a agenda dele; mantém a ordem de chegada local
    const daqui = new Set(estado.agenda.map((a) => `${a.hora}|${a.bancada}`));
    res.agenda.forEach((a) => !daqui.has(`${a.hora}|${a.bancada}`) && estado.agenda.push(a));
    desenharAgenda();
  }
  estado.ocupado = false;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (estado.demo) return;
  const t = input.value;
  input.value = '';
  enviar(t);
});

/* ---------------- demonstração roteirizada ---------------- */
async function digitarNoCampo(texto, ger) {
  input.value = '';
  for (const c of texto) {
    if (ger !== estado.geracao) return;
    input.value += c;
    await espera(28 + Math.random() * 30);
  }
  await espera(250);
}

async function demonstrar() {
  recomecar();
  const ger = estado.geracao;
  estado.demo = true;
  btnDemo.disabled = true;
  await espera(500);
  for (const passo of DEMO) {
    if (ger !== estado.geracao) return;
    if (passo.quem !== 'cliente') continue;
    await digitarNoCampo(passo.texto, ger);
    if (ger !== estado.geracao) return;
    input.value = '';
    // destaca o horário escolhido nos botões, como se o cliente tivesse tocado
    const h = passo.texto.match(/(\d{1,2})h/)?.[1];
    const grupo = [...conversa.querySelectorAll('.horarios')].at(-1);
    const botao = h && grupo?.querySelector(`[data-h="${h.padStart(2, '0')}:00"]`);
    if (botao) escolherHora(grupo, botao);
    await enviar(passo.texto, { local: true });
    await espera(700);
  }
  if (ger !== estado.geracao) return;
  estado.demo = false;
  btnDemo.disabled = false;
}

function recomecar() {
  estado.geracao += 1;
  estado.sessao = novoId();
  estado.agenda = agendaInicial();
  estado.roteiro = novoRoteiro();
  estado.ocupado = false;
  estado.demo = false;
  estado.marcadosIa = 0;
  estado.respondidas = 0;
  estado.ultimoAutor = null;
  btnDemo.disabled = false;
  palco.querySelectorAll('.voo').forEach((x) => x.remove());
  conversa.querySelectorAll('.bolha, .horarios, .reserva').forEach((x) => x.remove());
  digitando(false);
  $('[data-kpi-ia]').textContent = '0';
  $('[data-kpi-msgs]').textContent = '0';
  gsap.set(toast, { autoAlpha: 0 });
  desenharAgenda();
}

btnDemo.addEventListener('click', demonstrar);
$('[data-recomecar]').addEventListener('click', recomecar);

/* ---------------- início ---------------- */
desenharAgenda();
fetch('/api/estado')
  .then((r) => r.json())
  .then((d) => (estado.ia = Boolean(d.ia)))
  .catch(() => (estado.ia = false))
  .finally(() => {
    const m = $('[data-modo]');
    m.textContent = estado.ia ? 'IA: Claude' : 'Modo roteiro';
    m.dataset.ligado = estado.ia ? 'ia' : 'roteiro';
    m.title = estado.ia ? 'Respostas geradas pela Claude API' : 'Sem chave da API: respostas do roteiro local';
  });

if (VIDEO && params.has('auto')) setTimeout(demonstrar, 1200);
