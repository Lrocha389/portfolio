import { $, esc, brl, hm, dura, diaLongo, diaCurto, agoraMin, iso, proximosDias, guarda, aviso, telas, zap } from '../../base.js';

const ABRE = 9 * 60, FECHA = 19 * 60, PASSO = 15, PX = 1.35; // PX: altura de 1 minuto no painel
// etapas: [o que acontece, minutos, a profissional fica livre?]
const SERVICOS = [
  { id: 'corte', nome: 'Corte', preco: 90, tom: '#5a3326', etapas: [['Corte', 45]] },
  { id: 'raiz', nome: 'Retoque de raiz', preco: 160, tom: '#b3532c', etapas: [['Aplicar a cor', 30], ['Tempo de ação', 45, 1], ['Lavar', 15]] },
  { id: 'mechas', nome: 'Mechas', preco: 380, tom: '#dfb667', etapas: [['Separar as mechas', 75], ['Tempo de ação', 60, 1], ['Tonalizar e lavar', 30]] },
  { id: 'hidra', nome: 'Hidratação', preco: 85, tom: '#8e2f45', etapas: [['Aplicar a máscara', 15], ['Tempo de ação', 30, 1], ['Enxaguar', 15]] },
  { id: 'progressiva', nome: 'Progressiva', preco: 290, tom: '#3b2730', etapas: [['Aplicar o produto', 45], ['Tempo de ação', 45, 1], ['Pranchar', 60]] },
  { id: 'escova', nome: 'Escova', preco: 70, tom: '#96603a', etapas: [['Escova', 45]] },
];
const ORDEM = ['progressiva', 'raiz', 'mechas', 'hidra', 'corte', 'escova'];
const PROS = [
  { id: 'rita', nome: 'Rita', tom: '#ee8f54', faz: ['corte', 'raiz', 'mechas', 'escova', 'hidra'], parte: 0.5 },
  { id: 'dalva', nome: 'Dalva', tom: '#efcf92', faz: ['corte', 'escova', 'hidra', 'progressiva', 'raiz'], parte: 0.45 },
  { id: 'joana', nome: 'Joana', tom: '#e58ba0', faz: ['corte', 'escova', 'hidra', 'mechas'], parte: 0.4 },
];
const servico = (id) => SERVICOS.find((s) => s.id === id);
const pro = (id) => PROS.find((p) => p.id === id);
const nomes = (ids) => ids.map((id) => servico(id).nome).join(' + ');
const preco = (ids) => ids.reduce((t, id) => t + servico(id).preco, 0);
const etapasDe = (ids) => ORDEM.filter((id) => ids.includes(id)).flatMap((id) => servico(id).etapas);
const tempo = (ids) => etapasDe(ids).reduce((t, e) => t + e[1], 0);

/** Trechos de uma reserva no relógio: [{ini, fim, livre, nome}] */
function trechos(ids, inicio) {
  let t = inicio;
  return etapasDe(ids).map(([nome, min, livre]) => { const r = { nome, ini: t, fim: t + min, livre: !!livre }; t += min; return r; });
}
const cruza = (a, b) => a.ini < b.fim && b.ini < a.fim;
const daPro = (reservas, dia, p) => reservas.filter((r) => r.dia === dia && r.pro === p);
const maosDe = (r) => trechos(r.servicos, r.ini).filter((t) => !t.livre);
const pausasDe = (r) => trechos(r.servicos, r.ini).filter((t) => t.livre);

/** A profissional só fica ocupada quando está com a mão na massa: o tempo de ação da tinta sobra para outra cliente. */
function cabe(reservas, dia, p, ids, inicio) {
  if (inicio < ABRE || inicio + tempo(ids) > FECHA) return false;
  const minhas = trechos(ids, inicio).filter((t) => !t.livre);
  return daPro(reservas, dia, p).every((r) => maosDe(r).every((o) => minhas.every((m) => !cruza(m, o))));
}
const encaixe = (reservas, dia, p, ids, inicio) => daPro(reservas, dia, p).some((r) => pausasDe(r).some((g) => inicio >= g.ini && inicio < g.fim));

const DIAS = proximosDias(6);
function semente() {
  const clientes = ['Bianca', 'Sônia', 'Letícia', 'Marlene', 'Tainá', 'Cris', 'Odete', 'Priscila', 'Vera', 'Jéssica', 'Núbia', 'Aline', 'Fátima', 'Camila', 'Ivone', 'Rosana'];
  const pedidos = { rita: [['raiz'], ['corte'], ['mechas'], ['escova'], ['raiz', 'escova']], dalva: [['progressiva'], ['escova'], ['hidra', 'corte'], ['raiz']], joana: [['corte'], ['mechas'], ['corte'], ['hidra']] };
  const r = []; let n = 0;
  DIAS.forEach((dia, d) => PROS.forEach((p, k) => {
    const fila = pedidos[p.id].map((_, i, a) => a[(i + d) % a.length]).slice(0, d < 2 ? 5 : 3);
    let folga = ABRE + k * 15;
    fila.forEach((servicos) => {
      for (let t = folga; t < FECHA; t += PASSO) if (cabe(r, dia, p.id, servicos, t)) {
        r.push({ id: ++n, dia, pro: p.id, servicos, ini: t, cliente: clientes[(n * 5 + d) % clientes.length], pronto: false });
        folga = d % 2 ? t + 30 : ABRE + k * 15; break;
      }
    });
  }));
  return { reservas: r, n };
}
const dados = guarda('mecha', semente);

/* ---------- cliente ---------- */
const pedido = { servicos: ['raiz'], pro: null, dia: DIAS[0], hora: null, com: null, nome: '' };
const pedidoNoSite = new URLSearchParams(location.search).get('servico'); // o serviço clicado na página de entrada
if (servico(pedidoNoSite)) pedido.servicos = [pedidoNoSite];
const podem = () => PROS.filter((p) => pedido.servicos.every((s) => p.faz.includes(s)));

function horarios() {
  const minimo = pedido.dia === iso(new Date()) ? agoraMin() + 20 : 0;
  const lista = [];
  for (let t = ABRE; t < FECHA; t += PASSO) {
    if (t < minimo) continue;
    const quem = podem().filter((p) => (!pedido.pro || p.id === pedido.pro) && cabe(dados.v.reservas, pedido.dia, p.id, pedido.servicos, t));
    if (quem.length) lista.push({ t, pro: quem[0].id, encaixe: encaixe(dados.v.reservas, pedido.dia, quem[0].id, pedido.servicos, t) });
  }
  return lista;
}

function desenhaServicos() {
  $('#servicos').innerHTML = SERVICOS.map((s) => `<li><button type="button" class="servico" data-servico="${s.id}" aria-pressed="${pedido.servicos.includes(s.id)}" style="--tom:${s.tom}">
    <span class="servico__fio"></span><span class="servico__nome">${s.nome}</span><span class="servico__info">${brl(s.preco)}, ${dura(tempo([s.id]))}</span></button></li>`).join('');
}
function botaoDia(d, marcado) {
  const c = diaCurto(d);
  return `<button type="button" class="dia" data-dia="${d}" aria-pressed="${marcado}" aria-label="${diaLongo(d)}">${c.sem}<b>${c.num}</b></button>`;
}
function desenhaMarcar() {
  const ids = pedido.servicos;
  if (!ids.length) {
    $('#resumo').innerHTML = '<p class="vazio">Escolha um ou mais serviços na cartela. O preço, o tempo e os horários livres aparecem aqui.</p>';
    $('#quando').innerHTML = ''; return;
  }
  const et = etapasDe(ids);
  $('#resumo').innerHTML = `<p class="total">${brl(preco(ids))}<small>${dura(tempo(ids))} no salão</small></p>
    <div class="etapas">${et.map((e) => `<span class="etapa${e[2] ? ' pausa' : ''}" style="flex:${e[1]} 1 0"><i></i>${e[0]}, ${e[1]} min</span>`).join('')}</div>`;
  if (!podem().length) {
    $('#quando').innerHTML = '<p class="vazio">Nenhuma profissional faz essa combinação na mesma visita. Tire um dos serviços para ver os horários.</p>'; return;
  }
  const hs = horarios();
  if (!hs.some((h) => h.t === pedido.hora)) pedido.hora = null;
  $('#quando').innerHTML = `
    <fieldset class="campo"><legend>Com quem?</legend><div class="pros">
      <button type="button" class="pro" data-pro="" aria-pressed="${!pedido.pro}" style="--tom:#d3a9b0"><b>?</b>Tanto faz</button>
      ${podem().map((p) => `<button type="button" class="pro" data-pro="${p.id}" aria-pressed="${pedido.pro === p.id}" style="--tom:${p.tom}"><b>${p.nome[0]}</b>${p.nome}</button>`).join('')}</div></fieldset>
    <fieldset class="campo"><legend>Que dia?</legend><div class="dias">${DIAS.map((d) => botaoDia(d, d === pedido.dia)).join('')}</div></fieldset>
    <fieldset class="campo"><legend>Que horas?</legend>${hs.length ? `<div class="horas">${hs.map((h) => `<button type="button" class="hora" data-hora="${h.t}" data-com="${h.pro}" aria-pressed="${h.t === pedido.hora}">${hm(h.t)}${h.encaixe ? '<small>encaixe</small>' : ''}</button>`).join('')}</div>` : '<p class="dica">Esse dia está cheio. Tente o próximo.</p>'}</fieldset>
    <form id="fim"><div class="campo"><label for="nome">Seu nome</label><input id="nome" autocomplete="given-name" maxlength="40" required value="${esc(pedido.nome)}"></div>
    <button class="acao" ${pedido.hora === null ? 'disabled' : ''}>${pedido.hora === null ? 'Escolha um horário' : `Marcar com ${pro(pedido.com).nome} às ${hm(pedido.hora)}`}</button></form>`;
}
function refaz(foco) {
  const rolagem = $('.horas')?.scrollTop ?? 0;
  desenhaServicos(); desenhaMarcar();
  if ($('.horas')) $('.horas').scrollTop = rolagem;
  if (foco) $(foco)?.focus({ preventScroll: true });
}

let vistaDia = DIAS[0], aberta = null, vai;
$('[data-tela=cliente]').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.servico) {
    pedido.servicos = pedido.servicos.includes(d.servico) ? pedido.servicos.filter((s) => s !== d.servico) : [...pedido.servicos, d.servico];
    if (pedido.pro && !podem().some((p) => p.id === pedido.pro)) pedido.pro = null;
    refaz(`[data-servico=${d.servico}]`);
  } else if ('pro' in d) { pedido.pro = d.pro || null; pedido.hora = null; refaz(`[data-pro="${d.pro}"]`); }
  else if (d.dia) { pedido.dia = d.dia; pedido.hora = null; refaz(`[data-dia="${d.dia}"]`); }
  else if (d.hora) { pedido.hora = +d.hora; pedido.com = d.com; refaz(`[data-hora="${d.hora}"]`); }
  else if (b.id === 'outra') { pedido.hora = null; refaz('.servico'); }
});
$('[data-tela=cliente]').addEventListener('input', (e) => { if (e.target.id === 'nome') pedido.nome = e.target.value; });
$('[data-tela=cliente]').addEventListener('submit', (e) => {
  e.preventDefault();
  const nome = pedido.nome.trim();
  if (!nome) { aviso('Escreva seu nome para marcar.'); $('#nome').focus(); return; }
  if (!cabe(dados.v.reservas, pedido.dia, pedido.com, pedido.servicos, pedido.hora)) { aviso('Esse horário acabou de ser ocupado. Escolha outro.'); refaz(); return; }
  const r = { id: ++dados.v.n, dia: pedido.dia, pro: pedido.com, servicos: [...pedido.servicos], ini: pedido.hora, cliente: nome, pronto: false, novo: true };
  dados.v.reservas.push(r); dados.salva();
  vistaDia = r.dia; aberta = r.id;
  const texto = `Oi! Marquei ${nomes(r.servicos)} com ${pro(r.pro).nome}, ${diaLongo(r.dia)} às ${hm(r.ini)}. Nome: ${nome}.`;
  $('#resumo').innerHTML = `<div class="feito"><h3 tabindex="-1">Marcado, ${esc(nome)}!</h3><p>${nomes(r.servicos)} com ${pro(r.pro).nome}</p><p>${diaLongo(r.dia)}, às ${hm(r.ini)}. Você sai por volta das ${hm(r.ini + tempo(r.servicos))}.</p></div>`;
  $('#quando').innerHTML = `<a class="acao" target="_blank" rel="noopener noreferrer" href="${zap(texto)}">Enviar no WhatsApp</a>
    <button type="button" class="acao leve" data-vai="painel">Ver como chega na agenda do salão</button><button type="button" class="acao leve" id="outra">Marcar outro horário</button>`;
  $('.feito h3').focus({ preventScroll: true });
  $('.marcar').scrollIntoView({ block: 'nearest' });
});

/* ---------- painel ---------- */
function desenhaPainel() {
  const todas = dados.v.reservas;
  const doDia = todas.filter((r) => r.dia === vistaDia);
  $('#p-dia').textContent = diaLongo(vistaDia);
  $('#p-dias').innerHTML = DIAS.map((d) => botaoDia(d, d === vistaDia)).join('');

  // minutos trabalhados dentro da pausa de outra cliente da mesma profissional
  let ganho = 0; const encaixadas = new Set();
  doDia.forEach((r) => doDia.filter((o) => o.pro === r.pro && o.id !== r.id).forEach((o) => pausasDe(o).forEach((g) => maosDe(r).forEach((m) => {
    const min = Math.min(g.fim, m.fim) - Math.max(g.ini, m.ini);
    if (min > 0) { ganho += min; if (r.ini >= g.ini) encaixadas.add(r.id); }
  }))));
  $('#p-ganho').innerHTML = ganho ? `Enquanto a tinta agia, a equipe atendeu outras clientes por <b>${dura(ganho)}</b>. Numa agenda comum, esse tempo ficaria parado.`
    : 'Nenhum encaixe neste dia. As faixas listradas são pausas em que ainda cabe outra cliente.';

  const y = (m) => (m - ABRE) * PX;
  const horas = Array.from({ length: (FECHA - ABRE) / 60 + 1 }, (_, i) => ABRE + i * 60);
  const agora = agoraMin();
  const linha = vistaDia === iso(new Date()) && agora > ABRE && agora < FECHA ? `<span class="agora" style="top:${y(agora)}px"></span>` : '';
  const g = $('#grade');
  g.style.setProperty('--alto', `${(FECHA - ABRE) * PX}px`); g.style.setProperty('--hora', `${60 * PX}px`);
  g.innerHTML = `<span></span>${PROS.map((p) => `<p class="grade__pro" style="--tom:${p.tom}"><i></i>${p.nome}</p>`).join('')}
    <div class="grade__horas">${horas.map((h) => `<span style="top:${y(h)}px">${hm(h)}</span>`).join('')}</div>
    ${PROS.map((p) => `<div class="coluna" style="--tom:${p.tom}">${linha}${doDia.filter((r) => r.pro === p.id).map((r) => trechos(r.servicos, r.ini).map((t, i) => {
      const alto = (t.fim - t.ini) * PX - 2;
      const classe = `bloco${alto < 26 ? " curto" : ""}${t.livre ? ' pausa' : ''}${encaixadas.has(r.id) ? ' dentro' : ''}${r.novo ? ' novo' : ''}${r.pronto ? ' pronto' : ''}`;
      const pos = `style="top:${y(t.ini) + 1}px;height:${alto}px"`;
      if (t.livre) return `<div class="${classe}" ${pos}></div>`;
      return `<button type="button" class="${classe}" data-reserva="${r.id}" ${pos} aria-label="${esc(r.cliente)}, ${t.nome}, ${hm(t.ini)}"><strong>${esc(r.cliente)}</strong>${alto > 34 ? (i ? t.nome : `${hm(t.ini)} ${t.nome}`) : ''}</button>`;
    }).join('')).join('')}</div>`).join('')}`;

  const r = doDia.find((x) => x.id === aberta);
  const ficha = r ? `<div class="ficha"><h2>${esc(r.cliente)}</h2><p>${nomes(r.servicos)}</p><p>${pro(r.pro).nome}, ${hm(r.ini)} às ${hm(r.ini + tempo(r.servicos))}</p><p>${brl(preco(r.servicos))}</p>
    <button type="button" class="acao" data-pronto="${r.id}">${r.pronto ? 'Reabrir atendimento' : 'Concluir atendimento'}</button><button type="button" class="acao leve" data-tira="${r.id}">Cancelar horário</button></div>`
    : '<div class="ficha"><h2>Atendimento</h2><p>Toque em uma cliente na agenda para concluir ou cancelar.</p></div>';
  const linhas = PROS.map((p) => { const v = doDia.filter((x) => x.pro === p.id).reduce((t, x) => t + preco(x.servicos), 0); return { p, v, c: v * p.parte }; });
  $('#lado').innerHTML = `${ficha}<h2>Comissão do dia</h2><table><thead><tr><th scope="col">Profissional</th><th scope="col">Serviços</th><th scope="col">Recebe</th></tr></thead>
    <tbody>${linhas.map((l) => `<tr><th scope="row">${l.p.nome} (${l.p.parte * 100}%)</th><td>${brl(l.v)}</td><td>${brl(l.c)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row">Total</th><td>${brl(linhas.reduce((t, l) => t + l.v, 0))}</td><td>${brl(linhas.reduce((t, l) => t + l.c, 0))}</td></tr></tfoot></table>`;
}
$('[data-tela=painel]').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.dia) { vistaDia = d.dia; aberta = null; }
  else if (d.reserva) aberta = +d.reserva;
  else if (d.pronto) { const r = dados.v.reservas.find((x) => x.id === +d.pronto); r.pronto = !r.pronto; dados.salva(); aviso(r.pronto ? 'Atendimento concluído.' : 'Atendimento reaberto.'); }
  else if (d.tira) { dados.v.reservas = dados.v.reservas.filter((x) => x.id !== +d.tira); aberta = null; dados.salva(); aviso('Horário cancelado. A vaga voltou para o site.'); }
  desenhaPainel();
  if (d.dia) $(`#p-dias [data-dia="${d.dia}"]`).focus({ preventScroll: true });
  if (d.reserva && innerWidth < 940) $('#lado').scrollIntoView({ block: 'nearest' });
});
$('#zera').addEventListener('click', () => { dados.zera(); aberta = null; pedido.hora = null; aviso('Demonstração recomeçada.'); vai('cliente'); });

vai = telas((nome) => { if (nome === 'painel') desenhaPainel(); else refaz(); });
