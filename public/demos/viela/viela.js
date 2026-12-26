import { $, $$, esc, brl, guarda, aviso, telas, zap } from '../base.js';
import { roupa, desenho, cotas } from './roupa.js';

const TAM = ['P', 'M', 'G', 'GG'];
const escada = (base, passo) => Object.fromEntries(TAM.map((t, i) => [t, Object.fromEntries(Object.entries(base).map(([k, v]) => [k, v + i * passo[k]]))]));
const PECAS = [
  { id: 'fundos', nome: 'Camiseta Fundos', preco: 139, tipo: 'camiseta', estampa: 'viela', tecido: 'Algodão pesado, 240 g/m², modelagem larga.',
    cores: [['Cal', '#e9e4d6', '#b3301f'], ['Asfalto', '#3f4a4e', '#ffb43a'], ['Tijolo', '#b0452c', '#f3e6cf']], medidas: escada({ largura: 56, altura: 70, manga: 23 }, { largura: 3, altura: 2, manga: 1 }) },
  { id: 'poste', nome: 'Moletom Poste', preco: 289, tipo: 'moletom', estampa: 'nada', tecido: 'Moletom flanelado, capuz duplo, bolso canguru.',
    cores: [['Sódio', '#f0a02c', '#3b2410'], ['Musgo', '#5f7351', '#efe8d2'], ['Asfalto', '#3f4a4e', '#ffb43a']], medidas: escada({ largura: 59, altura: 68, manga: 60 }, { largura: 3, altura: 2, manga: 2 }) },
  { id: 'atalho', nome: 'Camiseta Atalho', preco: 129, tipo: 'camiseta', estampa: 'mapa', tecido: 'Algodão médio, 200 g/m², estampa em silk.',
    cores: [['Piscina', '#5fb7bd', '#0b2f33'], ['Cal', '#e9e4d6', '#22666b']], medidas: escada({ largura: 54, altura: 71, manga: 22 }, { largura: 3, altura: 2, manga: 1 }) },
  { id: 'laje', nome: 'Calça Laje', preco: 259, tipo: 'calca', estampa: 'nada', tecido: 'Sarja com seis bolsos, barra ajustável.',
    cores: [['Cimento', '#a9aa9f', '#fff'], ['Musgo', '#5f7351', '#fff']], medidas: escada({ cintura: 38, altura: 102, barra: 22 }, { cintura: 3, altura: 1, barra: 1 }) },
  { id: 'lampada', nome: 'Camiseta Lâmpada', preco: 139, tipo: 'camiseta', estampa: 'poste', tecido: 'Algodão pesado, 240 g/m², modelagem larga.',
    cores: [['Asfalto', '#3f4a4e', '#ffb43a'], ['Sódio', '#f0a02c', '#3b2410']], medidas: escada({ largura: 56, altura: 70, manga: 23 }, { largura: 3, altura: 2, manga: 1 }) },
  { id: 'esquina', nome: 'Boné Esquina', preco: 99, tipo: 'bone', estampa: 'nada', tecido: 'Sarja, seis gomos, fecho de metal.', unico: true,
    cores: [['Tijolo', '#b0452c', '#f3e6cf'], ['Cal', '#e9e4d6', '#b3301f'], ['Piscina', '#5fb7bd', '#0b2f33']], medidas: { U: { 'circunferência': 58, aba: 7 } } },
];
const peca = (id) => PECAS.find((p) => p.id === id);
const tams = (p) => (p.unico ? ['U'] : TAM);
const nomeTam = (t) => (t === 'U' ? 'Único' : t);
const ch = (id, c, t) => `${id}/${c}/${t}`;
const RESERVA = 10 * 60 * 1000;

function semente() {
  const estoque = {}, giro = [7, 4, 9, 2, 5, 8, 3, 6, 1, 7, 0, 5, 4]; let k = 0;
  PECAS.forEach((p) => p.cores.forEach((_, c) => tams(p).forEach((t) => { estoque[ch(p.id, c, t)] = giro[k++ % giro.length]; })));
  estoque[ch('fundos', 0, 'M')] = 2; estoque[ch('fundos', 0, 'G')] = 6; estoque[ch('poste', 0, 'M')] = 1; estoque[ch('poste', 0, 'GG')] = 0; estoque[ch('poste', 0, 'P')] = 4;
  const espera = { [ch('poste', 0, 'GG')]: 5, [ch('fundos', 2, 'M')]: 2 };
  Object.keys(espera).forEach((c) => { estoque[c] = 0; });
  return { estoque, espera, sacola: [], ate: 0, pedidos: [], n: 1040, lista: 0 };
}
const dados = guarda('viela', semente);
const naSacola = (c) => dados.v.sacola.filter((x) => x === c).length;
const livre = (c) => Math.max(0, dados.v.estoque[c] - naSacola(c));
const partes = (c) => { const [id, cor, t] = c.split('/'); const p = peca(id); return { p, cor: p.cores[+cor], c: +cor, t }; };
const total = (itens) => itens.reduce((s, c) => s + partes(c).p.preco, 0);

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
const corVitrine = {}; // cor em exibição em cada card
const restam = (p, c) => tams(p).reduce((s, t) => s + livre(ch(p.id, c, t)), 0);
function desenhaVitrine() {
  $('#pecas').innerHTML = PECAS.map((p) => {
    const c = corVitrine[p.id] ?? 0, cor = p.cores[c], q = restam(p, c);
    return `<li class="peca"><button type="button" class="peca__foto" data-abre="${p.id}" aria-label="Ver ${p.nome}">${roupa(p.tipo, cor[1], p.estampa, cor[2])}</button>
      <div class="peca__pe"><h3>${p.nome}</h3><p>${brl(p.preco)}</p><div class="cores" role="group" aria-label="Cor">${p.cores.map((x, i) => `<button type="button" class="cor" data-pinta="${p.id}" data-c="${i}" aria-pressed="${i === c}" aria-label="${x[0]}" title="${x[0]}" style="--c:${x[1]}"></button>`).join('')}</div>
      <p class="peca__resta">${q === 0 ? 'Esgotada nesta cor' : q <= 5 ? `Só ${q} nesta cor` : ''}</p></div></li>`;
  }).join('');
}
const ver = { id: null, c: 0, t: null, minha: '' };
function abre(id) {
  if (ver.id && (peca(ver.id).tipo === 'calca') !== (peca(id).tipo === 'calca')) ver.minha = ''; // cintura e largura não se misturam
  Object.assign(ver, { id, c: corVitrine[id] ?? 0, t: peca(id).unico ? 'U' : 'M' }); desenhaPeca(); if (!$('#peca').open) $('#peca').showModal(); }
/** Tamanho com a largura mais próxima da peça que a pessoa já usa. */
function ideal(p) {
  const v = Number(String(ver.minha).replace(',', '.')), k = p.tipo === 'calca' ? 'cintura' : 'largura';
  if (!v || v < 10 || p.unico) return null; // com um dígito, a pessoa ainda está digitando
  if (v < 30 || v > 90) return { erro: 'Confira a medida: é a peça esticada na mesa, de um lado ao outro, em centímetros.' };
  const t = TAM.reduce((a, b) => (Math.abs(p.medidas[b][k] - v) < Math.abs(p.medidas[a][k] - v) ? b : a));
  return { t, dif: +(p.medidas[t][k] - v).toFixed(1) };
}
function desenhaPeca() {
  const p = peca(ver.id), cor = p.cores[ver.c], k = ch(p.id, ver.c, ver.t), q = livre(k), i = ideal(p);
  const conselho = !i ? '' : i.erro ?? (Math.abs(i.dif) > 6 ? 'Nenhum tamanho chega perto dessa medida. Confira a fita ou fale com a loja.' : `O ${i.t} é o mais parecido: ${i.dif === 0 ? 'mesma largura da sua' : `${String(Math.abs(i.dif)).replace('.', ',')} cm ${i.dif > 0 ? 'mais largo' : 'mais justo'} que a sua`}.`);
  $('#peca-dentro').innerHTML = `<button type="button" class="fecha" data-fecha aria-label="Fechar">✕</button>
    <div class="mesa-corte"><svg viewBox="0 0 400 440" role="img" aria-label="${p.nome} ${cor[0]}, tamanho ${nomeTam(ver.t)}, com as medidas">${desenho(p.tipo, cor[1], p.estampa, cor[2])}${cotas(p.tipo, p.medidas[ver.t])}</svg></div>
    <div class="ficha"><h2 id="t-peca">${p.nome}</h2><p class="ficha__preco">${brl(p.preco)}</p><p class="suave">${p.tecido}</p>
      <fieldset><legend>Cor: ${cor[0]}</legend><div class="cores">${p.cores.map((x, n) => `<button type="button" class="cor" data-cor="${n}" aria-pressed="${n === ver.c}" aria-label="${x[0]}" style="--c:${x[1]}"></button>`).join('')}</div></fieldset>
      <fieldset><legend>Tamanho</legend><div class="tams">${tams(p).map((t) => { const l = livre(ch(p.id, ver.c, t)); return `<button type="button" class="tam${l ? '' : ' zero'}" data-tam="${t}" aria-pressed="${t === ver.t}"><b>${nomeTam(t)}</b><small>${l === 0 ? 'acabou' : l <= 3 ? `só ${l}` : `${l} peças`}</small></button>`; }).join('')}</div></fieldset>
      ${p.unico ? '' : `<div class="minha"><label for="minha">Meça uma ${p.tipo === 'calca' ? 'calça sua, de um lado ao outro da cintura' : 'peça sua, de uma axila à outra'}</label><span><input id="minha" inputmode="decimal" maxlength="5" value="${esc(ver.minha)}"> cm</span><p id="conselho" aria-live="polite">${conselho}</p></div>`}
      ${q ? `<button type="button" class="acao" data-poe>Colocar na sacola</button>` : `<button type="button" class="acao vazada" data-espera>${dados.v.estoque[k] ? 'Avise-me se a reserva cair' : 'Avise-me quando voltar'}</button>`}</div>`;
}
$('#peca').addEventListener('input', (e) => {
  if (e.target.id !== 'minha') return;
  ver.minha = e.target.value; const i = ideal(peca(ver.id));
  if (i?.t) ver.t = i.t;
  const pos = e.target.selectionStart; desenhaPeca(); const n = $('#minha'); n.focus(); n.setSelectionRange(pos, pos);
});
$('#peca').addEventListener('click', (e) => {
  if (e.target.id === 'peca') { e.target.close(); return; }
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if ('fecha' in s) { $('#peca').close(); return; }
  const k = ch(ver.id, ver.c, ver.t); let foco = '.acao';
  if (s.cor) { ver.c = +s.cor; corVitrine[ver.id] = ver.c; foco = `[data-cor="${s.cor}"]`; }
  else if (s.tam) { ver.t = s.tam; foco = `[data-tam="${s.tam}"]`; }
  else if ('poe' in s && livre(k)) {
    if (!dados.v.sacola.length) dados.v.ate = Date.now() + RESERVA;
    dados.v.sacola.push(k); dados.salva(); $('#peca').close(); desenhaTudo(); abreSacola(); return;
  } else if ('espera' in s) { dados.v.espera[k] = (dados.v.espera[k] || 0) + 1; dados.salva(); aviso(`Anotado. O dono já vê que alguém quer o ${nomeTam(ver.t)}.`); }
  desenhaTudo(); desenhaPeca(); $(foco, $('#peca'))?.focus();
});
$('#pecas').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.abre) abre(b.dataset.abre);
  else { corVitrine[b.dataset.pinta] = +b.dataset.c; desenhaVitrine(); $(`[data-pinta="${b.dataset.pinta}"][data-c="${b.dataset.c}"]`).focus(); }
});

/* ---------- sacola ---------- */
function desenhaSacola() {
  const s = dados.v.sacola;
  $('#qtd').textContent = s.length;
  $('#sacola-dentro').innerHTML = `<button type="button" class="fecha" data-fecha aria-label="Fechar">✕</button><h2 id="t-sacola">Sacola</h2>
    ${s.length ? `<p class="segura">Suas peças estão guardadas por <b id="resta"></b></p><ul class="itens">${s.map((c, i) => { const x = partes(c); return `<li>${roupa(x.p.tipo, x.cor[1], x.p.estampa, x.cor[2])}<div><b>${x.p.nome}</b><small>${x.cor[0]}, ${nomeTam(x.t)}</small><button type="button" data-tira="${i}">Tirar</button></div><span>${brl(x.p.preco)}</span></li>`; }).join('')}</ul>
      <p class="soma"><span>Total</span><b>${brl(total(s))}</b></p><button type="button" class="acao" data-fecha-pedido>Fechar pedido</button>`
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
    const texto = `Oi, Viela! Pedido ${n}:\n${itens.map((c) => { const x = partes(c); return `- ${x.p.nome}, ${x.cor[0]}, ${nomeTam(x.t)}: ${brl(x.p.preco)}`; }).join('\n')}\nTotal: ${brl(total(itens))}`;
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
  $('#p-resumo').innerHTML = `<b>${unidades}</b> peças na prateleira, que valem <b>${brl(valor)}</b>. <b>${zeradas}</b> combinações de cor e tamanho acabaram.`;
  $('#matrizes').innerHTML = PECAS.map((p) => `<section class="matriz"><div class="matriz__peca">${roupa(p.tipo, p.cores[0][1], p.estampa, p.cores[0][2])}<h2>${p.nome}</h2></div>
    <table><thead><tr><th scope="col"><span class="so-leitor">Cor</span></th>${tams(p).map((t) => `<th scope="col">${nomeTam(t)}</th>`).join('')}</tr></thead><tbody>${p.cores.map((c, i) => `<tr><th scope="row"><i style="background:${c[1]}"></i><span>${c[0]}</span></th>${tams(p).map((t) => { const k = ch(p.id, i, t), q = v.estoque[k]; return `<td class="${q === 0 ? 'q0' : q <= 2 ? 'q1' : ''}"><div><button type="button" data-menos="${k}" aria-label="Tirar 1 de ${p.nome} ${c[0]} ${nomeTam(t)}">−</button><b>${q}</b><button type="button" data-mais="${k}" aria-label="Somar 1 em ${p.nome} ${c[0]} ${nomeTam(t)}">+</button></div></td>`; }).join('')}</tr>`).join('')}</tbody></table></section>`).join('');
  const fila = Object.entries(v.espera).filter(([c, n]) => n && !v.estoque[c]).sort((a, b) => b[1] - a[1]);
  $('#lado').innerHTML = `<section><h2>Repor primeiro</h2><p class="suave">Gente que pediu aviso de peça esgotada.</p><ul class="fila">${fila.map(([c, n]) => { const x = partes(c); return `<li><b>${n}</b><span>${x.p.nome}<small>${x.cor[0]}, ${nomeTam(x.t)}</small></span><button type="button" data-repoe="${c}">Repor ${n}</button></li>`; }).join('') || '<li class="suave">Ninguém esperando reposição.</li>'}</ul></section>
    <section><h2>Pedidos</h2><ul class="pedidos">${v.pedidos.map((o) => `<li><b>${o.n}</b><span>${o.itens.map((c) => { const x = partes(c); return `${x.p.nome} ${nomeTam(x.t)}`; }).join(', ')}</span><b>${brl(total(o.itens))}</b></li>`).join('') || '<li class="suave">Faça um pedido na loja para ver ele chegar aqui.</li>'}</ul></section>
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
