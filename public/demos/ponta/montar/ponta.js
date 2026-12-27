import { $, $$, esc, brl, hm, dura, diaLongo, diaCurto, agoraMin, iso, proximosDias, guarda, aviso, telas, zap } from '../../base.js';
import { DEFS, FORMAS, DEDOS, mao, leque, soForma, umaUnha } from './unha.js';

document.body.insertAdjacentHTML('afterbegin', DEFS);
const PELES = [['#f3cdb4', '#cf9478'], ['#dca47e', '#a96d49'], ['#a8683f', '#74421f'], ['#6b3f28', '#3d2012']];
const TAMANHOS = { curta: ['Curta', 90, 75], media: ['Média', 130, 100], longa: ['Longa', 170, 125] }; // nome, preço, minutos
const CORES = { '#ff5a86': 'Chiclete', '#c4162f': 'Cereja', '#ff8a3c': 'Tangerina', '#ffd34f': 'Gema', '#58c9a5': 'Menta', '#3f63ff': 'Caneta', '#8f5bff': 'Uva', '#f2d5cb': 'Nude', '#7a3b2e': 'Café', '#fff6ee': 'Leite', '#23232f': 'Nanquim' };
const ACABS = { brilho: ['Brilho', 0], fosco: ['Fosco', 0], glitter: ['Glitter', 3], cromado: ['Cromado', 5], gato: ['Olho de gato', 5] }; // preço por unha
const ARTES = { nada: ['Lisa', 0, 0], francesinha: ['Francesinha', 3, 2], coracao: ['Coração', 4, 2], onda: ['Ondas', 5, 3], flor: ['Flores', 7, 4], chama: ['Chamas', 8, 4] }; // preço e minutos por unha
const un = (cor, acab = 'brilho', arte = 'nada', corArte = '#fff6ee') => ({ cor, acab, arte, corArte });
const IDEIAS = [
  { nome: 'Feira de domingo', forma: 'amendoada', tamanho: 'media', unhas: [un('#ff5a86'), un('#f2d5cb', 'brilho', 'flor', '#ff5a86'), un('#ff8a3c'), un('#ffd34f', 'brilho', 'flor', '#fff6ee'), un('#ff5a86')] },
  { nome: 'Metal líquido', forma: 'stiletto', tamanho: 'longa', unhas: [un('#8f5bff', 'cromado'), un('#8f5bff', 'cromado'), un('#3f63ff', 'cromado'), un('#8f5bff', 'cromado'), un('#3f63ff', 'cromado')] },
  { nome: 'Francesinha de cereja', forma: 'quadrada', tamanho: 'curta', unhas: Array.from({ length: 5 }, () => un('#f2d5cb', 'brilho', 'francesinha', '#c4162f')) },
  { nome: 'Pista de dança', forma: 'bailarina', tamanho: 'longa', unhas: [un('#23232f', 'gato'), un('#23232f', 'brilho', 'chama', '#ff8a3c'), un('#c4162f', 'glitter'), un('#23232f', 'brilho', 'chama', '#ff8a3c'), un('#23232f', 'gato')] },
];
const copia = (x) => JSON.parse(JSON.stringify(x));
const ABRE = 9 * 60, FECHA = 19 * 60, DIAS = proximosDias(6, [0, 1]);

// a mão desenhada vale para as duas: preço e tempo contam as dez unhas
const preco = (d) => TAMANHOS[d.tamanho][1] + 2 * d.unhas.reduce((t, u) => t + ACABS[u.acab][1] + ARTES[u.arte][1], 0);
const tempo = (d) => Math.ceil((TAMANHOS[d.tamanho][2] + 2 * d.unhas.reduce((t, u) => t + ARTES[u.arte][2], 0)) / 15) * 15;
const ocupado = (dia, ini, min) => dados.v.agenda.some((r) => r.dia === dia && ini < r.ini + tempo(r.d) && r.ini < ini + min);

function semente() {
  const nomes = ['Yasmin', 'Carol', 'Dona Lurdes', 'Milena', 'Rafa', 'Thaís', 'Duda', 'Patrícia', 'Bruna', 'Keila', 'Lívia', 'Sueli'];
  const agenda = []; let n = 0;
  DIAS.forEach((dia, k) => { let t = ABRE + (k % 2) * 60; for (let i = 0; i < (k % 3 === 1 ? 3 : 2); i++) { const d = copia(IDEIAS[(k + i) % 4]); agenda.push({ id: ++n, dia, ini: t, nome: nomes[(n * 5) % 12], d }); t += tempo(d) + (i ? 15 : 60); } });
  // volta: quem já passou de 3 semanas da última visita
  const volta = [['Simone', 27, 2], ['Gabi', 24, 0], ['Andressa', 22, 3]].map(([nome, dias, i]) => ({ nome, dias, d: copia(IDEIAS[i]), avisada: false }));
  return { agenda, volta, n };
}
const dados = guarda('ponta', semente);

/* ---------- cliente ---------- */
const d = { ...copia(IDEIAS[new URLSearchParams(location.search).get('ideia')] ?? IDEIAS[0]), pele: PELES[1] }; // ?ideia=2 abre na ideia clicada na página de entrada
let dedo = null; // null = todas
let dia = DIAS[0], hora = null, nome = '', marcada = false, vai;
const alvo = () => (dedo === null ? d.unhas : [d.unhas[dedo]]);
const comum = (k) => { const v = alvo()[0][k]; return alvo().every((u) => u[k] === v) ? v : null; };

function desenhaMao() {
  $('#mao').innerHTML = mao(d, dedo);
  $('#dica').textContent = dedo === null ? 'Toque em um dedo para pintar só aquela unha.' : `Pintando só: ${DEDOS[dedo].nome.toLowerCase()}.`;
  $('#pele').innerHTML = PELES.map((p, i) => `<button type="button" data-pele="${i}" aria-pressed="${d.pele[0] === p[0]}" aria-label="Tom de pele ${i + 1}" style="background:${p[0]}"></button>`).join('');
}
const grupo = (titulo, itens, classe = '') => `<fieldset class="grupo ${classe}"><legend>${titulo}</legend><div class="opcoes">${itens}</div></fieldset>`;
const op = (chave, v, atual, dentro, rotulo) => `<button type="button" class="op" data-${chave}="${v}" aria-pressed="${atual === v}"${rotulo ? ` aria-label="${rotulo}" title="${rotulo}"` : ''}>${dentro}</button>`;
function desenhaOpcoes() {
  const cor = comum('cor'), acab = comum('acab'), ar = comum('arte'), ca = comum('corArte'), base = alvo()[0];
  const extra = (v) => (v ? `<small>+${brl(v)} cada</small>` : '');
  $('#opcoes').innerHTML = `
    ${grupo('Ideias prontas', IDEIAS.map((x, i) => `<button type="button" class="ideia" data-ideia="${i}">${leque(x)}<span>${x.nome}</span></button>`).join(''), 'ideias')}
    ${grupo('Formato', Object.entries(FORMAS).map(([k, n]) => op('forma', k, d.forma, `${soForma(k)}<span>${n}</span>`)).join(''))}
    ${grupo('Tamanho', Object.entries(TAMANHOS).map(([k, t]) => op('tamanho', k, d.tamanho, `<span>${t[0]}</span><small>${brl(t[1])}</small>`)).join(''))}
    <div class="onde"><button type="button" class="op" data-todas aria-pressed="${dedo === null}">Todas as unhas</button>${DEDOS.map((f, i) => op('so', String(i), dedo === null ? null : String(dedo), f.nome)).join('')}</div>
    ${grupo('Cor', Object.entries(CORES).map(([k, n]) => `<button type="button" class="cor" data-cor="${k}" aria-pressed="${cor === k}" aria-label="${n}" title="${n}" style="--c:${k}"></button>`).join(''), 'cores')}
    ${grupo('Acabamento', Object.entries(ACABS).map(([k, a]) => op('acab', k, acab, `${umaUnha({ ...base, acab: k, arte: 'nada' })}<span>${a[0]}</span>${extra(a[1])}`)).join(''))}
    ${grupo('Arte', Object.entries(ARTES).map(([k, a]) => op('arte', k, ar, `${umaUnha({ ...base, arte: k })}<span>${a[0]}</span>${extra(a[1])}`)).join(''))}
    ${alvo().some((u) => u.arte !== 'nada') ? grupo('Cor da arte', Object.entries(CORES).map(([k, n]) => `<button type="button" class="cor" data-corarte="${k}" aria-pressed="${ca === k}" aria-label="${n}" title="${n}" style="--c:${k}"></button>`).join(''), 'cores') : ''}`;
}
function desenhaConta() {
  $('#conta').innerHTML = `<p><b>${brl(preco(d))}</b> <span>${dura(tempo(d))} de atendimento</span></p><a class="acao" href="#marcar">Escolher horário</a>`;
}
function desenhaQuando() {
  if (marcada) return;
  const min = tempo(d), piso = dia === iso(new Date()) ? agoraMin() + 20 : 0, hs = [];
  for (let t = ABRE; t + min <= FECHA; t += 30) if (t >= piso && !ocupado(dia, t, min)) hs.push(t);
  if (!hs.includes(hora)) hora = null;
  $('#quando').innerHTML = `<div class="dias" role="group" aria-label="Dia">${DIAS.map((x) => botaoDia(x, x === dia)).join('')}</div>
    ${hs.length ? `<div class="horas" role="group" aria-label="Horário">${hs.map((t) => `<button type="button" class="op hora" data-hora="${t}" aria-pressed="${t === hora}">${hm(t)}</button>`).join('')}</div>` : `<p class="dica">Não sobrou um espaço de ${dura(min)} nesse dia. Escolha outro dia ou simplifique a arte.</p>`}
    <form id="fim"><label for="nome">Seu nome</label><input id="nome" autocomplete="given-name" maxlength="40" required value="${esc(nome)}"><button class="acao" ${hora === null ? 'disabled' : ''}>${hora === null ? 'Escolha um horário' : `Marcar às ${hm(hora)}`}</button></form>`;
}
const botaoDia = (x, on) => { const c = diaCurto(x); return `<button type="button" class="op dia" data-dia="${x}" aria-pressed="${on}" aria-label="${diaLongo(x)}">${c.sem}<b>${c.num}</b></button>`; };
function refaz(foco) {
  const rola = $$('.opcoes').map((o) => o.scrollLeft), mesa = $('.mesa').scrollTop;
  desenhaMao(); desenhaOpcoes(); desenhaConta(); desenhaQuando();
  $$('.opcoes').forEach((o, i) => { o.scrollLeft = rola[i] ?? 0; }); $('.mesa').scrollTop = mesa;
  if (foco) $(foco)?.focus({ preventScroll: true });
}

const tela = $('[data-tela=cliente]');
function escolheDedo(i, foco) { dedo = dedo === i ? null : i; refaz(foco); }
tela.addEventListener('click', (e) => {
  const g = e.target.closest('[data-dedo]');
  if (g) { escolheDedo(+g.dataset.dedo, `[data-dedo="${g.dataset.dedo}"]`); return; }
  const b = e.target.closest('button'); if (!b || b.form) return;
  const s = b.dataset, chave = Object.keys(s)[0];
  if (!chave && b.id !== 'outra') return;
  marcada = false;
  if (b.id === 'outra') { hora = null; refaz('#quando .dia'); return; }
  if (chave === 'ideia') { Object.assign(d, copia(IDEIAS[+s.ideia])); dedo = null; }
  else if (chave === 'forma' || chave === 'tamanho') d[chave] = s[chave];
  else if (chave === 'todas') dedo = null;
  else if (chave === 'so') dedo = +s.so;
  else if (chave === 'pele') d.pele = PELES[+s.pele];
  else if (chave === 'corarte') alvo().forEach((u) => { u.corArte = s.corarte; });
  else if (['cor', 'acab', 'arte'].includes(chave)) alvo().forEach((u) => { u[chave] = s[chave]; if (u.arte !== 'nada' && u.corArte === u.cor) u.corArte = u.cor === '#fff6ee' ? '#c4162f' : '#fff6ee'; });
  else if (chave === 'dia') { dia = s.dia; hora = null; }
  else if (chave === 'hora') hora = +s.hora;
  else return;
  refaz(`[data-${chave}="${s[chave]}"]`);
});
tela.addEventListener('keydown', (e) => {
  const g = e.target.closest('[data-dedo]');
  if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); escolheDedo(+g.dataset.dedo, `[data-dedo="${g.dataset.dedo}"]`); }
});
tela.addEventListener('input', (e) => { if (e.target.id === 'nome') nome = e.target.value; });
// olho de gato: o reflexo segue o ponteiro, como o ímã na unha de verdade
$('.palco').addEventListener('pointermove', (e) => { $('.palco').style.setProperty('--ima', `${((e.clientY / innerHeight) - 0.5) * 60}px`); });
tela.addEventListener('submit', (e) => {
  e.preventDefault();
  const quem = nome.trim();
  if (!quem) { aviso('Escreva seu nome para marcar.'); $('#nome').focus(); return; }
  if (hora === null || ocupado(dia, hora, tempo(d))) { aviso('Esse horário acabou de ser ocupado. Escolha outro.'); refaz(); return; }
  const { pele, ...desenho } = d;
  dados.v.agenda.push({ id: ++dados.v.n, dia, ini: hora, nome: quem, d: copia(desenho), novo: true }); dados.salva();
  marcada = true; vista = dia;
  $('#quando').innerHTML = `<div class="feito"><h3 tabindex="-1">Marcado, ${esc(quem)}!</h3><p>${diaLongo(dia)}, às ${hm(hora)}. Seu desenho já foi junto com o horário.</p>
    <a class="acao" target="_blank" rel="noopener noreferrer" href="${zap(`Oi! Marquei ${diaLongo(dia)} às ${hm(hora)}. ${resumo(d)}. Total: ${brl(preco(d))}. Nome: ${quem}.`)}">Enviar no WhatsApp</a><button type="button" class="acao leve" data-vai="painel">Ver como chega para a nail designer</button><button type="button" class="acao leve" id="outra">Marcar outro horário</button></div>`;
  $('.feito h3').focus({ preventScroll: true });
});
const unicos = (x, f) => [...new Set(x.unhas.map(f))];
const resumo = (x) => `Unha ${FORMAS[x.forma].toLowerCase()} ${TAMANHOS[x.tamanho][0].toLowerCase()}, cores ${unicos(x, (u) => CORES[u.cor]).join(', ')}${unicos(x, (u) => u.arte).some((a) => a !== 'nada') ? `, arte ${unicos(x, (u) => u.arte).filter((a) => a !== 'nada').map((a) => ARTES[a][0].toLowerCase()).join(' e ')}` : ''}`;

/* ---------- painel ---------- */
let vista = DIAS[0];
function desenhaPainel() {
  const lista = dados.v.agenda.filter((r) => r.dia === vista).sort((a, b) => a.ini - b.ini);
  $('#p-dia').textContent = diaLongo(vista);
  $('#p-dias').innerHTML = DIAS.map((x) => botaoDia(x, x === vista)).join('');
  $('#lista').innerHTML = lista.length ? lista.map((r) => `<li class="hora-item${r.novo ? ' novo' : ''}"><p class="hora-item__h">${hm(r.ini)}<small>até ${hm(r.ini + tempo(r.d))}</small></p>
    <div class="hora-item__leque">${leque(r.d)}</div>
    <div><h2>${esc(r.nome)}</h2><p>${resumo(r.d)}.</p><p><b>${brl(preco(r.d))}</b></p></div>
    <button type="button" class="tira" data-tira="${r.id}" aria-label="Cancelar horário de ${esc(r.nome)}">Cancelar</button></li>`).join('') : '<li class="dica">Nenhuma cliente marcada neste dia.</li>';
  const usa = {};
  lista.forEach((r) => r.d.unhas.forEach((u) => { usa[u.cor] = (usa[u.cor] || 0) + 2; if (u.arte !== 'nada') usa[u.corArte] = usa[u.corArte] || 0; }));
  $('#lado').innerHTML = `<section><h2>Separe para este dia</h2><p class="dica">Esmaltes que os desenhos do dia pedem.</p><ul class="vidros">${Object.entries(usa).sort((a, b) => b[1] - a[1]).map(([c, n]) => `<li style="--c:${c}"><i></i><span>${CORES[c]}<small>${n ? `${n} unhas` : 'só na arte'}</small></span></li>`).join('')}</ul></section>
    <section><h2>Hora da manutenção</h2><p class="dica">Clientes com mais de 3 semanas desde a última visita.</p><ul class="volta">${dados.v.volta.map((v, i) => `<li><div>${leque(v.d)}</div><p><b>${v.nome}</b><small>${v.dias} dias</small></p>${v.avisada ? '<span class="dica">Chamada</span>' : `<a class="acao" data-chama="${i}" target="_blank" rel="noopener noreferrer" href="${zap(`Oi, ${v.nome}! Já faz ${v.dias} dias da sua última unha. Vamos marcar a manutenção?`)}">Chamar</a>`}</li>`).join('')}</ul></section>
    <p class="fecho">Dia fechado em <b>${brl(lista.reduce((t, r) => t + preco(r.d), 0))}</b> com ${lista.length} ${lista.length === 1 ? 'cliente' : 'clientes'}.</p>`;
}
$('[data-tela=painel]').addEventListener('click', (e) => {
  const c = e.target.closest('[data-chama]');
  if (c) { dados.v.volta[+c.dataset.chama].avisada = true; dados.salva(); setTimeout(desenhaPainel); return; }
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.dia) { vista = b.dataset.dia; desenhaPainel(); $(`#p-dias [data-dia="${vista}"]`).focus({ preventScroll: true }); }
  if (b.dataset.tira) { dados.v.agenda = dados.v.agenda.filter((r) => r.id !== +b.dataset.tira); dados.salva(); aviso('Horário cancelado. A vaga voltou para o site.'); desenhaPainel(); }
});
$('#zera').addEventListener('click', () => { dados.zera(); marcada = false; hora = null; aviso('Demonstração recomeçada.'); vai('cliente'); });
vai = telas((n) => { if (n === 'painel') desenhaPainel(); else { marcada = false; hora = null; refaz(); } });
