// Cartão de indicador: o Progress Metric Card (ProfitizeBuild) levado de React para JS puro, nas cores da Lupa.
// O número grande à esquerda e, atrás dele, à direita, o gráfico do período (curva com área ou barras arredondadas)
// sobre um fundo de pontos que some para a esquerda. Em cima, a troca curva/barras, a variação e o menu do período;
// no rodapé, a variação do último ponto e o máximo e a média. O mouse, o dedo e as setas marcam um ponto com o balão.
const NS = 'http://www.w3.org/2000/svg';
const reduzido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const CORES = {
  alta: { traco: '#3fe6cc', texto: '#3fe6cc' },
  baixa: { traco: '#ff6b8a', texto: '#ff8fa6' },
  neutra: { traco: '#8f8aa8', texto: '#aca8be' },
  alerta: { traco: '#ffb86b', texto: '#ffb86b' },
};
const PERIODOS = [
  { rotulo: 'Últimos 7 dias', pontos: 7 },
  { rotulo: 'Últimos 14 dias', pontos: 14 },
  { rotulo: 'Últimos 30 dias', pontos: 30 },
];
const REGIAO = 62; // % da largura do card para o gráfico
const NEUTRO = 0.5; // variação abaixo disso fica cinza
const CURVA_MS = 900, BARRA_MS = 700;
const BARRA_FOLGA = 0.12, BARRA_MAX = 18, BARRA_RAIO = 5;

/** 3150 → "3,15 mil", 1200000 → "1,2 mi", 166 → "166". */
export function compacto(n) {
  const abs = Math.abs(n);
  const tira = v => v.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
  if (abs >= 1e6) return tira(n / 1e6) + ' mi';
  if (abs >= 1e3) return tira(n / 1e3) + ' mil';
  return n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

const ICONES = {
  curva: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/>',
  barras: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  sobe: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  desce: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  lado: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  seta: '<path d="m6 9 6 6 6-6"/>',
  visto: '<path d="M20 6 9 17l-5-5"/>',
};
const icone = (k, t = 15, w = 2) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[k]}</svg>`;
let uid = 0;

/**
 * cartaoMetrica(el, { titulo, dados: [{ value, date }], unidade, formato(n), compactar(n), agrega: 'soma'|'media'|'ultimo',
 *   vista: 'curva'|'barras', periodo: 7|14|30, cor: 'alerta' (fixa) , inverso: true (subir é ruim), rotuloDelta })
 */
export function cartaoMetrica(el, op) {
  const id = ++uid;
  const fmt = op.formato || (n => n.toLocaleString('pt-BR') + (op.unidade ? ` ${op.unidade}` : ''));
  const curto = op.compactar || compacto;
  let vista = op.vista || 'curva';
  let periodo = PERIODOS.find(p => p.pontos === (op.periodo || 7)) || PERIODOS[0];
  let marcado = null; // { i, y }
  let desenho = null; // a forma desenhada por último (para andar até a nova)
  let raf = 0;

  el.classList.add('pmc');
  el.innerHTML = `
    <div class="pmc__regiao" style="width:${REGIAO}%">
      <div class="pmc__brilho"></div>
      <svg class="pmc__pontos" aria-hidden="true"><defs><pattern id="pmc-p${id}" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="currentColor"/></pattern></defs><rect width="100%" height="100%" fill="url(#pmc-p${id})"/></svg>
      <div class="pmc__grafico"><svg class="pmc__svg" role="application" tabindex="0"></svg><div class="pmc__balao" hidden><b></b><span></span></div></div>
    </div>
    <div class="pmc__conteudo">
      <div class="pmc__topo">
        <div class="pmc__inicio">
          <h3 class="pmc__titulo">${op.titulo}</h3>
          <div class="pmc__troca" role="group" aria-label="Tipo de gráfico">
            <button type="button" data-vista="curva" aria-label="Curva" title="Curva">${icone('curva')}</button>
            <button type="button" data-vista="barras" aria-label="Barras" title="Barras">${icone('barras')}</button>
          </div>
        </div>
        <div class="pmc__fim">
          <span class="pmc__tendencia"></span>
          <div class="pmc__periodo">
            <button type="button" class="pmc__periodo-btn" aria-haspopup="listbox" aria-expanded="false"><span></span>${icone('seta', 14)}</button>
            <div class="pmc__menu" role="listbox" aria-label="Período" hidden>
              ${PERIODOS.map(p => `<button type="button" role="option" data-pontos="${p.pontos}"><span>${p.rotulo}</span>${icone('visto', 13)}</button>`).join('')}
            </div>
          </div>
        </div>
      </div>
      <div class="pmc__total" aria-live="polite"></div>
    </div>
    <div class="pmc__pe"><div><b class="pmc__delta"></b> <span class="pmc__mudo">${op.rotuloDelta || 'ontem'}</span></div><div class="pmc__stats"></div></div>`;

  const $ = s => el.querySelector(s);
  const svg = $('.pmc__svg');
  const caixa = $('.pmc__grafico');
  const balao = $('.pmc__balao');
  const menu = $('.pmc__menu');
  const btnPeriodo = $('.pmc__periodo-btn');

  const janela = () => op.dados.slice(-periodo.pontos);

  function contas(vals) {
    const soma = vals.reduce((a, b) => a + b, 0);
    const prim = vals[0] ?? 0, ult = vals.at(-1) ?? 0, pen = vals.at(-2) ?? prim;
    const liq = ult - prim;
    return { soma, media: soma / (vals.length || 1), pct: prim ? (liq / prim) * 100 : 0, passo: ult - pen, max: Math.max(...vals), min: Math.min(...vals), ult };
  }

  function forma(vals, w, h) {
    const topo = 34;
    const n = vals.length;
    const lo = Math.min(...vals), hi = Math.max(...vals);
    const [d0, d1] = vista === 'barras' ? [0, hi + (hi || 1) * 0.08] : [lo - (Math.abs(lo) || 1) * 0.14 - (hi === lo ? 1 : 0), hi + (Math.abs(hi) || 1) * 0.02 + (hi === lo ? 1 : 0)];
    const span = d1 - d0 || 1;
    const y = v => topo + ((d1 - v) / span) * (h - topo);
    if (vista === 'curva') return { vista, pts: vals.map((v, i) => ({ x: n > 1 ? (i * w) / (n - 1) : w / 2, y: y(v) })) };
    const banda = w / n, folga = banda * BARRA_FOLGA;
    const cheia = Math.max(1, Math.floor(banda - 2 * folga)), larg = Math.min(cheia, BARRA_MAX);
    return { vista, banda, barras: vals.map((v, i) => { const t = y(v); return { x: i * banda + folga + (cheia - larg) / 2, y: t, w: larg, h: h - t }; }) };
  }

  function mistura(de, para, t, h) {
    if (para.vista === 'curva') {
      if (!de || de.vista !== 'curva') return para;
      return { ...para, pts: para.pts.map((p, i) => { const q = de.pts[Math.floor((i * de.pts.length) / para.pts.length)]; return q ? { x: q.x + (p.x - q.x) * t, y: q.y + (p.y - q.y) * t } : p; }) };
    }
    const ant = de && de.vista === 'barras' ? de.barras : null;
    return { ...para, barras: para.barras.map((r, i) => {
      const q = ant?.[Math.floor((i * ant.length) / para.barras.length)];
      if (q) return { x: q.x + (r.x - q.x) * t, y: q.y + (r.y - q.y) * t, w: q.w + (r.w - q.w) * t, h: q.h + (r.h - q.h) * t };
      const g = r.h * t;
      return { ...r, y: h - g, h: g };
    }) };
  }

  function render(animar) {
    const pts = janela();
    const vals = pts.map(p => p.value);
    const c = contas(vals);
    const sentido = op.cor ? 'fixa' : Math.abs(c.pct) < NEUTRO ? 'neutra' : (c.pct >= 0) !== Boolean(op.inverso) ? 'alta' : 'baixa';
    const cor = CORES[op.cor || sentido];
    const seta = Math.abs(c.pct) < NEUTRO ? 'lado' : c.pct >= 0 ? 'sobe' : 'desce';
    el.style.setProperty('--pmc-cor', cor.traco);
    el.style.setProperty('--pmc-cor-texto', cor.texto);
    const total = op.agrega === 'media' ? c.media : op.agrega === 'ultimo' ? c.ult : c.soma;
    $('.pmc__total').textContent = (op.formatoTotal || curto)(total);
    $('.pmc__tendencia').innerHTML = `${icone(seta, 14, 2.5)}${Math.abs(c.pct).toFixed(1).replace('.', ',')}%`;
    $('.pmc__delta').textContent = (c.passo >= 0 ? '+' : '−') + curto(Math.abs(c.passo));
    $('.pmc__stats').innerHTML = `<span><b>${curto(c.max)}</b> máx</span><i>·</i><span><b>${curto(op.agrega === 'ultimo' ? c.min : Math.round(c.media * 100) / 100)}</b> ${op.agrega === 'ultimo' ? 'mín' : 'média'}</span>`;
    btnPeriodo.firstElementChild.textContent = periodo.rotulo;
    menu.querySelectorAll('[role=option]').forEach(b => b.setAttribute('aria-selected', String(Number(b.dataset.pontos) === periodo.pontos)));
    el.querySelectorAll('[data-vista]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vista === vista)));
    svg.setAttribute('aria-label', `${op.titulo}: gráfico de ${vista}, ${periodo.rotulo.toLowerCase()}. Use as setas para percorrer os pontos.`);

    const w = Math.floor(caixa.clientWidth), h = Math.floor(caixa.clientHeight);
    if (!w || !h) return;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const alvo = forma(vals, w, h);
    const de = desenho && desenho.vista === alvo.vista ? desenho : null;
    cancelAnimationFrame(raf);
    const dur = vista === 'curva' ? CURVA_MS : BARRA_MS;
    const quadro = t => {
      const f = t >= 1 ? alvo : mistura(de, alvo, ease(t), h);
      desenha(f, alvo, w, h, !de && vista === 'curva' && t < 1 ? t : 1);
      desenho = f;
    };
    if (!animar || reduzido()) { quadro(1); return; }
    let t0 = 0;
    raf = requestAnimationFrame(function passo(agora) {
      if (!t0) t0 = agora + 32;
      const t = Math.max(0, Math.min(1, (agora - t0) / dur));
      quadro(t);
      if (t < 1) raf = requestAnimationFrame(passo);
    });
  }

  function desenha(f, alvo, w, h, revela) {
    const i = marcado ? Math.min(marcado.i, janela().length - 1) : null;
    let html = '';
    if (f.vista === 'curva') {
      const linha = monotona(f.pts);
      const area = `${linha}L${f.pts.at(-1).x},${h}L${f.pts[0].x},${h}Z`;
      html = `<defs><linearGradient id="pmc-a${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--pmc-cor)" stop-opacity=".34"/><stop offset=".55" stop-color="var(--pmc-cor)" stop-opacity=".08"/><stop offset="1" stop-color="var(--pmc-cor)" stop-opacity="0"/></linearGradient>
        <clipPath id="pmc-c${id}"><rect x="0" y="0" width="${w * revela}" height="${h}"/></clipPath></defs>
        <g clip-path="url(#pmc-c${id})"><path d="${area}" fill="url(#pmc-a${id})"/><path d="${linha}" fill="none" stroke="var(--pmc-cor)" stroke-width="2"/></g>`;
      if (i != null && revela >= 1) html += `<circle cx="${alvo.pts[i].x}" cy="${alvo.pts[i].y}" r="5.5" fill="var(--pmc-cor)" stroke="var(--pmc-fundo)" stroke-width="4"/>`;
    } else {
      html = `<defs><linearGradient id="pmc-b${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--pmc-cor)" stop-opacity=".95"/><stop offset="1" stop-color="var(--pmc-cor)" stop-opacity=".3"/></linearGradient></defs>`
        + f.barras.map((r, k) => `<path d="${topoRedondo(r)}" fill="${k === i ? 'var(--pmc-cor)' : `url(#pmc-b${id})`}"/>`).join('');
    }
    svg.innerHTML = html;
    if (i == null) { balao.hidden = true; return; }
    const p = janela()[i];
    const x = alvo.vista === 'curva' ? alvo.pts[i].x : (i + 0.5) * alvo.banda;
    const yb = marcado.y ?? (34 + h) / 2;
    balao.hidden = false;
    balao.firstElementChild.textContent = fmt(p.value);
    balao.lastElementChild.textContent = p.date;
    balao.classList.toggle('is-direita', x < balao.offsetWidth + 24);
    balao.style.transform = `translate(${x}px, ${yb}px)`;
  }

  const marca = (i, y) => { const n = janela().length; marcado = i == null ? null : { i: Math.max(0, Math.min(n - 1, i)), y }; render(false); };
  const ondeEsta = e => {
    const r = svg.getBoundingClientRect();
    const n = janela().length;
    const x = (e.clientX - r.left) / r.width;
    return [vista === 'curva' ? Math.round(x * (n - 1)) : Math.floor(x * n), e.clientY - r.top];
  };
  svg.addEventListener('pointermove', e => marca(...ondeEsta(e)));
  svg.addEventListener('pointerdown', e => marca(...ondeEsta(e)));
  svg.addEventListener('pointerleave', () => marca(null));
  svg.addEventListener('keydown', e => {
    const n = janela().length;
    const i = marcado?.i;
    if (e.key === 'Escape') { if (i == null) return; e.preventDefault(); marca(null); return; }
    const k = { ArrowLeft: (i ?? n) - 1, ArrowRight: (i ?? n - 2) + 1, Home: 0, End: n - 1 }[e.key];
    if (k == null) return;
    e.preventDefault();
    marca(k);
  });

  el.querySelectorAll('[data-vista]').forEach(b => b.addEventListener('click', () => {
    if (vista === b.dataset.vista) return;
    vista = b.dataset.vista;
    marcado = { i: janela().length - 1 };
    desenho = null;
    render(true);
  }));

  const abre = sim => { menu.hidden = !sim; btnPeriodo.setAttribute('aria-expanded', String(sim)); };
  btnPeriodo.addEventListener('click', () => abre(menu.hidden));
  menu.addEventListener('click', e => {
    const b = e.target.closest('[role=option]');
    if (!b) return;
    periodo = PERIODOS.find(p => p.pontos === Number(b.dataset.pontos));
    marcado = { i: periodo.pontos - 1 };
    abre(false);
    btnPeriodo.focus();
    render(true);
  });
  $('.pmc__periodo').addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden) { e.preventDefault(); abre(false); btnPeriodo.focus(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const itens = [...menu.querySelectorAll('[role=option]')];
    if (menu.hidden) { abre(true); requestAnimationFrame(() => menu.querySelector('[aria-selected=true]')?.focus()); return; }
    const at = itens.indexOf(document.activeElement);
    itens[at < 0 ? 0 : (at + (e.key === 'ArrowDown' ? 1 : -1) + itens.length) % itens.length].focus();
  });
  document.addEventListener('pointerdown', e => { if (!menu.hidden && !$('.pmc__periodo').contains(e.target)) abre(false); });

  new ResizeObserver(() => render(false)).observe(caixa);
  marcado = { i: janela().length - 1 };
  return { mostra: () => { desenho = null; render(true); } };
}

/* ---------- as contas do desenho (as mesmas do componente original) ---------- */
function monotona(pts) {
  const n = pts.length;
  if (n < 2) return n ? `M${pts[0].x},${pts[0].y}` : '';
  if (n === 2) return `M${pts[0].x},${pts[0].y}L${pts[1].x},${pts[1].y}`;
  const sinal = v => (v < 0 ? -1 : 1);
  const tg = new Array(n);
  for (let i = 1; i < n - 1; i++) {
    const h0 = pts[i].x - pts[i - 1].x, h1 = pts[i + 1].x - pts[i].x;
    const s0 = (pts[i].y - pts[i - 1].y) / (h0 || 1e-9), s1 = (pts[i + 1].y - pts[i].y) / (h1 || 1e-9);
    const p = (s0 * h1 + s1 * h0) / (h0 + h1);
    tg[i] = (sinal(s0) + sinal(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0;
  }
  const ponta = (a, b, t) => { const hx = b.x - a.x; return hx ? ((3 * (b.y - a.y)) / hx - t) / 2 : t; };
  tg[0] = ponta(pts[0], pts[1], tg[1]);
  tg[n - 1] = ponta(pts[n - 2], pts[n - 1], tg[n - 2]);
  const r = v => Math.round(v * 1000) / 1000;
  let d = `M${r(pts[0].x)},${r(pts[0].y)}`;
  for (let i = 0; i < n - 1; i++) {
    const a = pts[i], b = pts[i + 1], dx = (b.x - a.x) / 3;
    d += `C${r(a.x + dx)},${r(a.y + dx * tg[i])},${r(b.x - dx)},${r(b.y - dx * tg[i + 1])},${r(b.x)},${r(b.y)}`;
  }
  return d;
}

function topoRedondo({ x, y, w, h }) {
  if (h <= 0 || w <= 0) return '';
  const r = Math.min(BARRA_RAIO, w / 2, h);
  return `M${x},${y + r}A${r},${r},0,0,1,${x + r},${y}L${x + w - r},${y}A${r},${r},0,0,1,${x + w},${y + r}L${x + w},${y + h}L${x},${y + h}Z`;
}

// a curva da marca (ease-in-out), a mesma do componente: cubic-bezier(0.42, 0, 0.58, 1)
function ease(x) {
  const cx = 1.26, bx = -0.78, ax = 0.52, cy = 0, by = 3, ay = -2;
  const xAt = t => ((ax * t + bx) * t + cx) * t;
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 30; i++) { const v = xAt(t); if (Math.abs(v - x) < 1e-7) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
  return ((ay * t + by) * t + cy) * t;
}
