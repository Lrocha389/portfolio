import { cartaoMetrica } from './metric.js';

// Lupa: a tela. Pergunta → a consulta se escreve → o número conta → o gráfico cresce com o destaque.
// ?roteiro faz três perguntas sozinho (para gravar o vídeo); com movimento reduzido, tudo nasce pronto.
const $ = (s, el = document) => el.querySelector(s);
const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const espera = ms => new Promise(r => setTimeout(r, reduzido ? 0 : ms));
const roteiro = new URLSearchParams(location.search).has('roteiro');
if (roteiro) document.documentElement.classList.add('is-roteiro');

const form = $('[data-form]');
const campo = $('[data-campo]');
const caixa = $('[data-resposta]');
const eco = $('[data-eco]');
const origem = $('[data-origem]');
const consulta = $('[data-consulta]');
const sqlEl = $('[data-sql]');
const tituloEl = $('[data-titulo]');
const numEl = $('[data-numero]');
const fraseEl = $('[data-frase]');
const grafico = $('[data-grafico]');
const sugestoes = $('[data-sugestoes]');

// ---------- formatos ----------
const nf = (n, d = 0) => n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
function fmt(v, formato, curto = false) {
  switch (formato) {
    case 'reais':
      if (curto && Math.abs(v) >= 1000) return 'R$ ' + nf(v / 1000, v >= 10000 ? 0 : 1) + ' mil';
      return 'R$ ' + (Math.abs(v) >= 1000 ? nf(Math.round(v)) : nf(v, 2));
    case 'dias': return nf(Math.round(v)) + (Math.round(v) === 1 ? ' dia' : ' dias');
    case 'pedidos': return nf(Math.round(v)) + (curto ? '' : Math.round(v) === 1 ? ' pedido' : ' pedidos');
    case 'unidades': return nf(Math.round(v)) + (curto ? '' : ' un.');
    case 'percentual': return (v > 0 ? '+' : '') + nf(v, Math.abs(v) < 10 ? 1 : 0) + '%';
    default: return nf(v);
  }
}

function conta(el, para, formato, dur = 1100) {
  if (reduzido) { el.textContent = fmt(para, formato); return Promise.resolve(); }
  return new Promise(fim => {
    const t0 = performance.now();
    const passo = t => {
      const u = Math.min(1, (t - t0) / dur);
      const v = para * (1 - Math.pow(1 - u, 3));
      el.textContent = fmt(formato === 'percentual' || formato === 'reais' && para < 1000 ? v : Math.round(v), formato);
      if (u < 1) requestAnimationFrame(passo); else { el.textContent = fmt(para, formato); fim(); }
    };
    requestAnimationFrame(passo);
  });
}

// ---------- SQL colorido, escrito aos poucos ----------
const PALAVRAS = /^(select|from|where|join|left|inner|on|group|by|order|limit|as|and|or|between|with|desc|asc|having|case|when|then|else|end|distinct|using|in|not|is|null)$/i;
function tokens(sql) {
  const out = [];
  const re = /('(?:[^']|'')*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\wáéíóúçãõâêô]*)(?=\s*\()|([A-Za-z_][\wáéíóúçãõâêô]*)|(\s+)|([^\sA-Za-z_'\d]+)/g;
  let m;
  while ((m = re.exec(sql))) {
    if (m[1]) out.push(['s', m[1]]);
    else if (m[2]) out.push(['n', m[2]]);
    else if (m[3]) out.push(['f', m[3]]);
    else if (m[4]) out.push([PALAVRAS.test(m[4]) ? 'k' : '', m[4]]);
    else out.push(['', m[5] || m[6]]);
  }
  return out;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const pinta = toks => toks.map(([c, t]) => (c ? `<span class="${c}">${esc(t)}</span>` : esc(t))).join('');

async function escreve(sql) {
  const toks = tokens(sql);
  if (reduzido) { sqlEl.innerHTML = pinta(toks); return; }
  const total = sql.length;
  const dur = Math.min(1500, 450 + total * 4);
  const t0 = performance.now();
  await new Promise(fim => {
    const passo = t => {
      const n = Math.round(Math.min(1, (t - t0) / dur) * total);
      let resto = n;
      const parte = [];
      for (const [c, txt] of toks) {
        if (resto <= 0) break;
        parte.push([c, txt.slice(0, resto)]);
        resto -= txt.length;
      }
      sqlEl.innerHTML = pinta(parte);
      const pre = sqlEl.parentElement;
      pre.scrollTop = pre.scrollHeight;
      if (n < total) requestAnimationFrame(passo); else fim();
    };
    requestAnimationFrame(passo);
  });
}

// ---------- destaque e frase ----------
function calcula(r) {
  const L = r.linhas;
  const soma = L.reduce((s, l) => s + l.valor, 0);
  let iMaior = 0, iMenor = 0;
  L.forEach((l, i) => { if (l.valor > L[iMaior].valor) iMaior = i; if (l.valor < L[iMenor].valor) iMenor = i; });
  const idx = { maior: iMaior, menor: iMenor, ultimo: L.length - 1, primeiro: 0, total: iMaior }[r.destaque] ?? iMaior;
  const valor = r.destaque === 'total' ? soma : L[idx].valor;
  return { idx, valor, soma, iMaior, iMenor };
}

function frase(r, c) {
  const L = r.linhas;
  const troca = {
    '{valor}': `<b>${fmt(c.valor, r.formato)}</b>`,
    '{total}': `<b>${fmt(c.soma, r.formato)}</b>`,
    '{rotulo}': `<b>${esc(L[c.idx]?.rotulo ?? '')}</b>`,
    '{maior_rotulo}': `<b>${esc(L[c.iMaior]?.rotulo ?? '')}</b>`,
    '{menor_rotulo}': `<b>${esc(L[c.iMenor]?.rotulo ?? '')}</b>`,
  };
  let html = esc(r.frase).replace(/\{(valor|total|rotulo|maior_rotulo|menor_rotulo)\}/g, m => troca[m]);
  // cada palavra vira um pedaço que entra em sequência (as tags ficam inteiras)
  let k = 0;
  html = html.replace(/(<b>.*?<\/b>|[^\s<]+)(\s*)/g, (_, p, sp) => `<span class="p" style="transition-delay:${(k++ * 0.035).toFixed(3)}s">${p}${sp}</span>`);
  return html;
}

// ---------- gráficos ----------
function barras(r, c) {
  const max = Math.max(...r.linhas.map(l => l.valor), 1);
  const n = r.linhas.length;
  const vao = n > 16 ? '4px' : n > 9 ? '7px' : '12px';
  const passoEixo = n > 16 ? Math.ceil(n / 8) : 1;
  const col = r.linhas.map((l, i) => `<div class="barra${i === c.idx ? ' is-destaque' : ''}" style="--h:${(Math.max(0, l.valor) / max) * 100}%;--d:${(i * Math.min(70, 600 / n)) | 0}ms"><i></i><b>${fmt(l.valor, r.formato, true)}</b></div>`).join('');
  const eixo = r.linhas.map((l, i) => `<span class="${i === c.idx ? 'is-destaque' : ''}">${i % passoEixo === 0 || i === c.idx ? esc(l.rotulo) : ''}</span>`).join('');
  return `<div class="barras" style="--vao:${vao}">${col}</div><div class="eixo" style="--vao:${vao}">${eixo}</div>`;
}

function ranking(r, c) {
  const max = Math.max(...r.linhas.map(l => Math.abs(l.valor)), 1);
  return `<ol class="ranking">${r.linhas.slice(0, 8).map((l, i) => `<li class="${i === c.idx ? 'is-destaque' : ''}" style="--d:${i * 90}ms"><span title="${esc(l.rotulo)}">${esc(l.rotulo)}</span><div class="trilho"><i style="--w:${(Math.abs(l.valor) / max) * 100}%;--d:${i * 90 + 120}ms"></i></div><b data-v="${l.valor}">${fmt(l.valor, r.formato)}</b></li>`).join('')}</ol>`;
}

function linha(r, c) {
  const L = r.linhas;
  const w = grafico.clientWidth || 600, h = grafico.clientWidth < 500 ? 170 : 210;
  const max = Math.max(...L.map(l => l.valor)) * 1.08, min = Math.min(0, ...L.map(l => l.valor));
  const x = i => (L.length === 1 ? w / 2 : (i / (L.length - 1)) * (w - 16) + 8);
  const y = v => h - 26 - ((v - min) / (max - min || 1)) * (h - 46);
  const pts = L.map((l, i) => [x(i), y(l.valor)]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2;
    d += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
  }
  const area = `${d} L${pts.at(-1)[0]},${h - 26} L${pts[0][0]},${h - 26} Z`;
  const alvo = r.destaque === 'total' ? c.iMaior : c.idx;
  const [ax, ay] = pts[alvo];
  const passo = Math.ceil(L.length / (w < 500 ? 4 : 7));
  const rot = L.map((l, i) => (i % passo === 0 || i === L.length - 1 ? `<text x="${x(i)}" y="${h - 4}" text-anchor="${i === 0 ? 'start' : i === L.length - 1 ? 'end' : 'middle'}">${esc(l.rotulo)}</text>` : '')).join('');
  return `<div class="linha"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="lupa-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a5cff" stop-opacity=".38"/><stop offset="1" stop-color="#6a5cff" stop-opacity="0"/></linearGradient>
    <linearGradient id="lupa-traco" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9b7dff"/><stop offset=".55" stop-color="#5b8dff"/><stop offset="1" stop-color="#36e6c8"/></linearGradient></defs>
    <path class="area" d="${area}"/><path class="traco" d="${d}" style="--comp:${Math.ceil(w * 2.2)}"/>
    <circle class="halo" cx="${ax}" cy="${ay}" r="6"/><circle class="marco" cx="${ax}" cy="${ay}" r="5"/>
    <g fill="#7d7992" font-family="Geist Mono, monospace" font-size="11">${rot}</g></svg>
    <span class="etq" style="left:${(ax / w) * 100}%;top:${(ay / h) * 100}%">${esc(L[alvo].rotulo)} · ${fmt(L[alvo].valor, r.formato, true)}</span></div>`;
}

// ---------- o ciclo da resposta ----------
let vez = 0;
async function pergunta({ texto, id }) {
  const minha = ++vez;
  const vivo = () => minha === vez;
  form.classList.add('is-ocupado');
  caixa.dataset.estado = 'pensando';
  eco.innerHTML = `<b>${esc(texto)}</b>`;
  origem.textContent = '';
  sqlEl.textContent = '';
  tituloEl.textContent = numEl.textContent = '';
  fraseEl.className = 'resultado__frase'; fraseEl.innerHTML = '';
  grafico.className = 'grafico'; grafico.innerHTML = '';
  consulta.classList.remove('is-rodando');
  [...sugestoes.children].forEach(b => b.classList.toggle('is-atual', b.dataset.id === id));

  let r;
  try {
    const [res] = await Promise.all([
      fetch('/api/perguntar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(id ? { id } : { pergunta: texto }) }),
      espera(id ? 520 : 0),
    ]);
    r = await res.json();
  } catch {
    r = { erro: 'Sem conexão com o painel. Tente de novo.' };
  }
  if (!vivo()) return;

  if (r.erro || !r.possivel || !r.linhas?.length) {
    form.classList.remove('is-ocupado');
    caixa.dataset.estado = 'erro';
    const msg = r.erro || (r.possivel ? 'A base não tem dados para essa pergunta.' : r.frase.replace(/\{[a-z_]+\}/g, ''));
    grafico.innerHTML = `<p class="aviso">${esc(msg)}</p>`;
    return;
  }

  origem.textContent = r.origem === 'claude' ? 'gerada pela Claude API' : 'pergunta sugerida';
  caixa.dataset.estado = 'escrevendo';
  await escreve(r.sql);
  if (!vivo()) return;
  consulta.classList.add('is-rodando');
  await espera(380);
  if (!vivo()) return;

  caixa.dataset.estado = 'resposta';
  form.classList.remove('is-ocupado');
  const c = calcula(r);
  tituloEl.textContent = r.titulo;
  fraseEl.innerHTML = frase(r, c);
  grafico.innerHTML = r.grafico === 'linha' && r.linhas.length > 1 ? linha(r, c) : r.grafico === 'ranking' ? ranking(r, c) : barras(r, c);
  void grafico.offsetWidth;
  requestAnimationFrame(() => grafico.classList.add('is-in'));
  const contou = conta(numEl, c.valor, r.formato);
  setTimeout(() => vivo() && fraseEl.classList.add('is-in'), reduzido ? 0 : 500);
  await contou;
  await espera(500);
  if (vivo()) grafico.classList.add('is-fim');
}

form.addEventListener('submit', e => {
  e.preventDefault();
  const texto = campo.value.trim();
  if (!texto) { campo.focus(); return; }
  const pronta = SUGESTOES.find(s => s.pergunta.toLowerCase() === texto.toLowerCase());
  pergunta(pronta ? { texto, id: pronta.id } : { texto });
});

let SUGESTOES = [];
function sugere(id) {
  const s = SUGESTOES.find(x => x.id === id);
  if (!s) return;
  campo.value = s.pergunta;
  pergunta({ texto: s.pergunta, id });
}
sugestoes.addEventListener('click', e => { const b = e.target.closest('button'); if (b) sugere(b.dataset.id); });
document.querySelectorAll('[data-atalho]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); sugere(a.dataset.atalho); }));

// ---------- resumo do topo ----------
async function resumo() {
  const r = await fetch('/api/resumo').then(x => x.json());
  SUGESTOES = r.sugestoes;
  sugestoes.innerHTML = r.sugestoes.map(s => `<button type="button" data-id="${s.id}">${esc(s.pergunta)}</button>`).join('');
  const d = new Date(r.hoje + 'T12:00:00');
  $('[data-hoje]').textContent = d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '');
  const motor = $('[data-motor]');
  if (!r.temChave) { motor.classList.add('is-pronto'); motor.lastElementChild.textContent = 'Perguntas sugeridas'; }
  const reais = n => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const cartoes = [
    cartaoMetrica($('[data-cartao="vendas"]'), { titulo: 'Vendas', dados: r.vendas, formato: reais, vista: 'barras', agrega: 'soma', formatoTotal: n => 'R$ ' + nf(Math.round(n)) }),
    cartaoMetrica($('[data-cartao="ticket"]'), { titulo: 'Ticket médio', dados: r.ticket, formato: reais, vista: 'curva', agrega: 'media', formatoTotal: n => 'R$ ' + nf(n, 2) }),
    cartaoMetrica($('[data-cartao="parados"]'), { titulo: 'Produtos parados', dados: r.parados, formato: n => n + (n === 1 ? ' produto' : ' produtos'), vista: 'curva', agrega: 'ultimo', cor: 'alerta', inverso: true, formatoTotal: n => String(n) }),
  ];
  await espera(700);
  cartoes.forEach((c, i) => setTimeout(() => c.mostra(), reduzido ? 0 : i * 140));
}

// ---------- roteiro: três perguntas sozinho ----------
async function digita(texto) {
  campo.value = '';
  campo.focus({ preventScroll: true });
  for (const ch of texto) { campo.value += ch; await espera(38 + Math.random() * 40); }
}
async function rodaRoteiro() {
  await espera(1500);
  for (const id of ['semana', 'parado', 'canal']) {
    const s = SUGESTOES.find(x => x.id === id);
    await digita(s.pergunta);
    await espera(250);
    await pergunta({ texto: s.pergunta, id });
    await espera(2600);
  }
}

// placeholder que troca de exemplo
const EXEMPLOS = ['Quanto vendi na última semana?', 'Qual produto está parado?', 'Qual canal mais cresceu este mês?', 'Qual o horário de pico?'];
let ex = 0;
setInterval(() => { if (!campo.value && document.activeElement !== campo) campo.placeholder = EXEMPLOS[++ex % EXEMPLOS.length]; }, 3200);

resumo().then(() => { if (roteiro) rodaRoteiro(); }).catch(() => {});
