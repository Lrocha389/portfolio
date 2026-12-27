import { $, $$, esc, brl, guarda, aviso, telas, zap } from '../../base.js';
import { roupa, desenho, cotas } from './roupa.js';
import { LISTA } from './pecas.js';

const TAM = ['P', 'M', 'G', 'GG'], PE = ['38', '39', '40', '41', '42', '43'];
const escada = (grade, base, passo) => Object.fromEntries(grade.map((t, i) => [t, Object.fromEntries(Object.entries(base).map(([k, v]) => [k, +(v + i * passo[k]).toFixed(1)]))]));
// por tipo: grade, medidas em cm, a medida que compara com a peça da pessoa, o que medir e a faixa que faz sentido
const GRADES = {
  camiseta: [TAM, { largura: 56, altura: 70, manga: 23 }, { largura: 3, altura: 2, manga: 1 }, 'largura', 'uma camiseta sua, de uma axila à outra', 30, 90],
  moletom: [TAM, { largura: 59, altura: 64, manga: 60 }, { largura: 3, altura: 2, manga: 2 }, 'largura', 'um moletom seu, de uma axila à outra', 30, 90],
  cortavento: [TAM, { largura: 61, altura: 66, manga: 61 }, { largura: 3, altura: 2, manga: 2 }, 'largura', 'uma jaqueta sua, de uma axila à outra', 30, 90],
  calca: [TAM, { cintura: 38, altura: 102, barra: 25 }, { cintura: 3, altura: 1, barra: 1 }, 'cintura', 'uma calça sua, de um lado ao outro da cintura', 28, 70],
  bermuda: [TAM, { cintura: 38, altura: 64, barra: 34 }, { cintura: 3, altura: 1, barra: 1 }, 'cintura', 'uma bermuda sua, de um lado ao outro da cintura', 28, 70],
  pe: [PE, { palmilha: 25 }, { palmilha: 0.65 }, 'palmilha', 'a palmilha de um tênis seu, do calcanhar à ponta', 20, 33],
};
const PECAS = LISTA.map((p) => { const [grade, base, passo, chave, oque, de, ate] = GRADES[p.tipo]; return { ...p, grade, medidas: escada(grade, base, passo), chave, oque, de, ate }; });
const foto = (p, preguica = true) => `<img src="../loja/pecas/${p.id}.webp" alt=""${preguica ? ' loading="lazy"' : ''} decoding="async">`;
const peca = (id) => PECAS.find((p) => p.id === id);
const ch = (id, t) => `${id}/${t}`;
const RESERVA = 10 * 60 * 1000;

function semente() {
  const estoque = {}, giro = [7, 4, 9, 2, 5, 8, 3, 6, 1, 7, 0, 5, 4]; let k = 0;
  PECAS.forEach((p) => p.grade.forEach((t) => { estoque[ch(p.id, t)] = giro[k++ % giro.length]; }));
  estoque[ch('01-1', 'M')] = 2; estoque[ch('01-1', 'G')] = 6; estoque[ch('04-1', 'M')] = 1;
  const espera = { [ch('04-1', 'GG')]: 5, [ch('08-3', '41')]: 2 };
  Object.keys(espera).forEach((c) => { estoque[c] = 0; });
  return { estoque, espera, sacola: [], ate: 0, pedidos: [], n: 1040, lista: 0 };
}
const dados = guarda('viela-loja', semente);
const naSacola = (c) => dados.v.sacola.filter((x) => x === c).length;
const livre = (c) => Math.max(0, dados.v.estoque[c] - naSacola(c));
const partes = (c) => { const [id, t] = c.split('/'); return { p: peca(id), t }; };
// três peças do mesmo look saem com 10% (mesma conta do provador, em src/secoes/painel.js)
const desconto = (itens) => [...new Set(PECAS.map((p) => p.id.slice(0, 2)))].reduce((s, l) => {
  const q = [1, 2, 3].map((n) => itens.filter((c) => c.startsWith(`${l}-${n}/`)).length);
  return s + Math.min(...q) * 0.1 * [1, 2, 3].reduce((t, n) => t + peca(`${l}-${n}`).preco, 0);
}, 0);
const total = (itens) => itens.reduce((s, c) => s + partes(c).p.preco, 0) - desconto(itens);

/* ---------- drop ---------- */
function proximaSexta() {
  const a = new Date(), d = new Date(a.getFullYear(), a.getMonth(), a.getDate() + ((5 - a.getDay() + 7) % 7), 20);
  if (d <= a) d.setDate(d.getDate() + 7);
  return d;
}
let alvo = proximaSexta();
$('#drop-peca').innerHTML = roupa('cortavento', '#d9d2bd', 'nada', '#c13f24');
function bate() {
  if (alvo <= Date.now()) alvo = proximaSexta();
  const s = Math.floor((alvo - Date.now()) / 1000);
  const n = [[Math.floor(s / 86400), 'dias'], [Math.floor(s / 3600) % 24, 'horas'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 'seg']];
  $('#relogio').innerHTML = n.map(([v, r]) => `<span><b>${String(v).padStart(2, '0')}</b>${r}</span>`).join('');
  if (dados.v.sacola.length && dados.v.ate < Date.now()) { dados.v.sacola = []; dados.salva(); aviso('Os 10 minutos acabaram e as peças voltaram para a loja.'); desenhaTudo(); }
  const r = $('#resta'); if (r) { const f = Math.max(0, Math.ceil((dados.v.ate - Date.now()) / 1000)); r.textContent = `${Math.floor(f / 60)}:${String(f % 60).padStart(2, '0')}`; }
}
const drop = $('#drop');
drop.addEventListener('pointermove', (e) => {
  const q = drop.getBoundingClientRect();
  drop.classList.add('na-mao');
  drop.style.setProperty('--x', `${e.clientX - q.left}px`); drop.style.setProperty('--y', `${e.clientY - q.top}px`);
});
$('#lista-drop').addEventListener('submit', (e) => { e.preventDefault(); dados.v.lista++; dados.salva(); e.target.reset(); aviso('Você está na lista do drop de sexta.'); });

/* ---------- vitrine e peça ---------- */
const restam = (p) => p.grade.reduce((s, t) => s + livre(ch(p.id, t)), 0);
function desenhaVitrine() {
  $('#pecas').innerHTML = PECAS.map((p) => {
    const q = restam(p);
    return `<li class="peca"><button type="button" class="peca__foto" data-abre="${p.id}" aria-label="Ver ${p.nome}">${foto(p)}</button>
      <div class="peca__pe"><h3>${p.nome}</h3><p>${brl(p.preco)}</p>${q <= 12 ? `<p class="peca__resta">${q ? `Só ${q} no total` : 'Esgotada'}</p>` : ''}</div></li>`;
  }).join('');
}
const ver = { id: null, t: null, medidas: false, minha: '' };
let fila = [], daFila = 0; // peças que vieram da sacola do provador e ainda estão sem tamanho
function abre(id) {
  if (ver.id && peca(ver.id).chave !== peca(id).chave) ver.minha = ''; // cintura, largura e palmilha não se misturam
  const g = peca(id).grade;
  Object.assign(ver, { id, medidas: false, t: g.slice(1).concat(g[0]).find((t) => livre(ch(id, t))) ?? g[1] }); desenhaPeca(); if (!$('#peca').open) $('#peca').showModal();
}
function proximaDaFila() {
  fila.shift();
  if (fila.length) { abre(fila[0]); $('#t-peca').focus(); return; }
  daFila = 0; $('#peca').close(); desenhaTudo(); abreSacola();
}
/** Tamanho com a medida mais próxima da peça que a pessoa já usa. */
function ideal(p) {
  const v = Number(String(ver.minha).replace(',', '.')), k = p.chave;
  if (!v || v < 10) return null; // com um dígito, a pessoa ainda está digitando
  if (v < p.de || v > p.ate) return { erro: 'Confira a medida: é a peça esticada na mesa, em centímetros.' };
  const t = p.grade.reduce((a, b) => (Math.abs(p.medidas[b][k] - v) < Math.abs(p.medidas[a][k] - v) ? b : a));
  return { t, dif: +(p.medidas[t][k] - v).toFixed(1) };
}
const cm = (n) => `${String(n).replace('.', ',')} cm`;
function desenhaPeca() {
  const p = peca(ver.id), k = ch(p.id, ver.t), q = livre(k), i = ideal(p), pe = p.tipo === 'pe';
  const conselho = !i ? '' : i.erro ?? (Math.abs(i.dif) > (pe ? 1.5 : 6) ? 'Nenhum tamanho chega perto dessa medida. Confira a fita ou fale com a loja.' : `O ${i.t} é o mais parecido: ${i.dif === 0 ? 'mesma medida da sua' : `${cm(Math.abs(i.dif))} ${i.dif > 0 ? 'maior' : 'menor'} que a sua`}.`);
  const arte = p.cor && ver.medidas ? `<svg viewBox="0 0 400 440" role="img" aria-label="${p.nome}, tamanho ${ver.t}, com as medidas">${desenho(p.tipo, p.cor, 'nada', '#fff')}${cotas(p.tipo, p.medidas[ver.t])}</svg>` : `<img src="../loja/pecas/${p.id}.webp" alt="${p.alt}">`;
  $('#peca-dentro').innerHTML = `<button type="button" class="fecha" data-fecha aria-label="Fechar">✕</button>
    <div class="mesa-corte${p.cor && ver.medidas ? '' : ' mesa-corte--foto'}">${arte}${p.cor ? `<div class="vistas" role="group" aria-label="Ver"><button type="button" data-vista="foto" aria-pressed="${!ver.medidas}">Foto</button><button type="button" data-vista="medidas" aria-pressed="${ver.medidas}">Medidas</button></div>` : ''}</div>
    <div class="ficha">${daFila > 1 ? `<p class="suave">Peça ${daFila - fila.length + 1} de ${daFila} da sua sacola</p>` : ''}<h2 id="t-peca" tabindex="-1">${p.nome}</h2><p class="ficha__preco">${brl(p.preco)}</p>
      <fieldset><legend>Tamanho</legend><div class="tams">${p.grade.map((t) => { const l = livre(ch(p.id, t)); return `<button type="button" class="tam${l ? '' : ' zero'}" data-tam="${t}" aria-pressed="${t === ver.t}"><b>${t}</b><small>${l === 0 ? 'acabou' : l <= 3 ? `só ${l}` : `${l} un.`}</small></button>`; }).join('')}</div></fieldset>
      <p class="suave">${Object.entries(p.medidas[ver.t]).map(([n, v]) => `${n[0].toUpperCase()}${n.slice(1)} ${cm(v)}`).join(', ')}.</p>
      <div class="minha"><label for="minha">Meça ${p.oque}</label><span><input id="minha" inputmode="decimal" maxlength="5" value="${esc(ver.minha)}"> cm</span><p id="conselho" aria-live="polite">${conselho}</p></div>
      ${q ? '<button type="button" class="acao" data-poe>Colocar na sacola</button>' : `<button type="button" class="acao vazada" data-espera>${dados.v.estoque[k] ? 'Avise-me se a reserva cair' : 'Avise-me quando voltar'}</button>`}${fila.length ? '<button type="button" class="pula" data-pula>Deixar esta de fora</button>' : ''}</div>`;
}
$('#peca').addEventListener('input', (e) => {
  if (e.target.id !== 'minha') return;
  ver.minha = e.target.value; const i = ideal(peca(ver.id));
  if (i?.t) ver.t = i.t;
  const pos = e.target.selectionStart; desenhaPeca(); const n = $('#minha'); n.focus(); n.setSelectionRange(pos, pos);
});
$('#peca').addEventListener('close', () => { fila = []; daFila = 0; });
$('#peca').addEventListener('click', (e) => {
  if (e.target.id === 'peca') { e.target.close(); return; }
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if ('fecha' in s) { $('#peca').close(); return; }
  if ('pula' in s) { proximaDaFila(); return; }
  const k = ch(ver.id, ver.t); let foco = '.acao';
  if (s.vista) { ver.medidas = s.vista === 'medidas'; foco = `[data-vista="${s.vista}"]`; }
  else if (s.tam) { ver.t = s.tam; foco = `[data-tam="${s.tam}"]`; }
  else if ('poe' in s && livre(k)) {
    if (!dados.v.sacola.length) dados.v.ate = Date.now() + RESERVA;
    dados.v.sacola.push(k); dados.salva();
    if (fila.length) { proximaDaFila(); return; }
    $('#peca').close(); desenhaTudo(); abreSacola(); return;
  } else if ('espera' in s) { dados.v.espera[k] = (dados.v.espera[k] || 0) + 1; dados.salva(); aviso(`Anotado. O dono já vê que alguém quer o ${ver.t}.`); }
  desenhaTudo(); desenhaPeca(); $(foco, $('#peca'))?.focus();
});
$('#pecas').addEventListener('click', (e) => { const b = e.target.closest('[data-abre]'); if (b) abre(b.dataset.abre); });

/* ---------- sacola ---------- */
function desenhaSacola() {
  const s = dados.v.sacola;
  $('#qtd').textContent = s.length;
  $('#sacola-dentro').innerHTML = `<button type="button" class="fecha" data-fecha aria-label="Fechar">✕</button><h2 id="t-sacola">Sacola</h2>
    ${s.length ? `<p class="segura">Suas peças estão guardadas por <b id="resta"></b></p><ul class="itens">${s.map((c, i) => { const x = partes(c); return `<li>${foto(x.p)}<div><b>${x.p.nome}</b><small>Tamanho ${x.t}</small><button type="button" data-tira="${i}">Tirar</button></div><span>${brl(x.p.preco)}</span></li>`; }).join('')}</ul>
      ${desconto(s) ? `<p class="soma soma--menos"><span>Look completo</span><b>−${brl(desconto(s))}</b></p>` : ''}<p class="soma"><span>Total</span><b>${brl(total(s))}</b></p><button type="button" class="acao" data-fecha-pedido>Fechar pedido</button>`
    : '<p class="suave">Nada aqui ainda. Escolha uma peça e ela fica guardada por 10 minutos.</p><button type="button" class="acao vazada" data-fecha>Ver as peças</button>'}`;
  bate();
}
function abreSacola() { desenhaSacola(); if (!$('#sacola').open) $('#sacola').showModal(); }
$('#abre-sacola').addEventListener('click', abreSacola);
$('#sacola').addEventListener('click', (e) => {
  if (e.target.id === 'sacola') { e.target.close(); return; }
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if ('fecha' in s) $('#sacola').close();
  if (s.tira) { dados.v.sacola.splice(+s.tira, 1); dados.salva(); desenhaTudo(); }
  if ('fechaPedido' in s) {
    const itens = [...dados.v.sacola], v = dados.v;
    itens.forEach((c) => { v.estoque[c] = Math.max(0, v.estoque[c] - 1); });
    const n = ++v.n; v.pedidos.unshift({ n, itens, quando: Date.now() }); v.sacola = []; dados.salva(); desenhaTudo();
    const texto = `Oi, Viela! Pedido ${n}:\n${itens.map((c) => { const x = partes(c); return `- ${x.p.nome}, tamanho ${x.t}: ${brl(x.p.preco)}`; }).join('\n')}\nTotal: ${brl(total(itens))}`;
    $('#sacola-dentro').innerHTML = `<button type="button" class="fecha" data-fecha aria-label="Fechar">✕</button><h2 id="t-sacola">Pedido ${n} feito</h2><p class="suave">O estoque já baixou. Combine o pagamento e a entrega pelo WhatsApp.</p>
      <a class="acao" target="_blank" rel="noopener noreferrer" href="${zap(texto)}">Enviar no WhatsApp</a><button type="button" class="acao vazada" data-painel>Ver como chega para o dono</button>`;
  }
  if ('painel' in s) { $('#sacola').close(); vai('painel'); }
});

/* ---------- painel ---------- */
function desenhaPainel() {
  const v = dados.v, unidades = Object.values(v.estoque).reduce((a, b) => a + b, 0);
  const valor = Object.entries(v.estoque).reduce((s, [c, q]) => s + q * partes(c).p.preco, 0);
  const zeradas = Object.values(v.estoque).filter((q) => !q).length;
  $('#p-resumo').innerHTML = `<b>${unidades}</b> peças na prateleira, que valem <b>${brl(valor)}</b>. <b>${zeradas}</b> tamanhos acabaram.`;
  $('#matrizes').innerHTML = PECAS.map((p) => `<section class="matriz"><div class="matriz__peca">${foto(p)}<h2>${p.nome}</h2></div>
    <table><thead><tr>${p.grade.map((t) => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody><tr>${p.grade.map((t) => { const k = ch(p.id, t), q = v.estoque[k]; return `<td class="${q === 0 ? 'q0' : q <= 2 ? 'q1' : ''}"><div><button type="button" data-menos="${k}" aria-label="Tirar 1 de ${p.nome} ${t}">−</button><b>${q}</b><button type="button" data-mais="${k}" aria-label="Somar 1 em ${p.nome} ${t}">+</button></div></td>`; }).join('')}</tr></tbody></table></section>`).join('');
  const fila = Object.entries(v.espera).filter(([c, n]) => n && !v.estoque[c]).sort((a, b) => b[1] - a[1]);
  $('#lado').innerHTML = `<section><h2>Repor primeiro</h2><p class="suave">Gente que pediu aviso de peça esgotada.</p><ul class="fila">${fila.map(([c, n]) => { const x = partes(c); return `<li><b>${n}</b><span>${x.p.nome}<small>Tamanho ${x.t}</small></span><button type="button" data-repoe="${c}">Repor ${n}</button></li>`; }).join('') || '<li class="suave">Ninguém esperando reposição.</li>'}</ul></section>
    <section><h2>Pedidos</h2><ul class="pedidos">${v.pedidos.map((o) => `<li><b>${o.n}</b><span>${o.itens.map((c) => { const x = partes(c); return `${x.p.nome} ${x.t}`; }).join(', ')}</span><b>${brl(total(o.itens))}</b></li>`).join('') || '<li class="suave">Faça um pedido na loja para ver ele chegar aqui.</li>'}</ul></section>
    <section><h2>Drop de sexta</h2><p class="suave">${v.lista ? `${v.lista} ${v.lista === 1 ? 'pessoa entrou' : 'pessoas entraram'} na lista de aviso.` : 'Ninguém entrou na lista de aviso ainda.'}</p></section>`;
}
$('[data-tela=painel]').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset, v = dados.v;
  if (s.mais) v.estoque[s.mais]++;
  else if (s.menos) v.estoque[s.menos] = Math.max(naSacola(s.menos), v.estoque[s.menos] - 1);
  else if (s.repoe) { v.estoque[s.repoe] += v.espera[s.repoe]; aviso(`Reposto. ${v.espera[s.repoe]} ${v.espera[s.repoe] === 1 ? 'pessoa seria avisada' : 'pessoas seriam avisadas'} agora.`); delete v.espera[s.repoe]; }
  dados.salva(); desenhaPainel();
  const k = s.mais ? 'mais' : s.menos ? 'menos' : null; if (k) $(`[data-${k}="${s[k]}"]`).focus({ preventScroll: true });
});

function desenhaTudo() { desenhaVitrine(); desenhaSacola(); if (!$('[data-tela=painel]').hidden) desenhaPainel(); }
$('#zera').addEventListener('click', () => { dados.zera(); $$('dialog').forEach((x) => x.close()); aviso('Demonstração recomeçada.'); vai('cliente'); });
const vai = telas((n) => { if (n === 'painel') desenhaPainel(); else { desenhaVitrine(); desenhaSacola(); } });
bate(); setInterval(bate, 1000);
// veio do provador com peças na sacola: escolhe o tamanho de uma por uma
const vieram = (new URLSearchParams(location.search).get('pecas') ?? '').split(',').filter((id) => peca(id));
if (vieram.length) { history.replaceState(null, '', location.pathname); fila = vieram; daFila = vieram.length; abre(fila[0]); }
else if (location.hash === '#loja') $('.vitrine').scrollIntoView();
