// 01 Hero + giro: a seção tem 100svh + 520vh (celular 470vh) e o palco fica preso enquanto ela passa.
// O scroll dirige só o contínuo: o quadro do carro, a câmera, a posição dos marcadores e o HUD. Todo texto entra e
// sai por tempo, em marcos do progresso, com direção conforme a rolagem (beats.js).
//
// Roteiro (p = progresso do percurso, 0 → 1; q = quadro do clipe, 1–121; GIRO = q/120 × 160°):
//   0,00–0,05  hero quase parado (q1 → q2)                    COMPETITION, specs do hero
//   0,05–0,28  gira de frente para o perfil (q2 → q50)          ● FRENTE passa; marcador FAROL (0,06–0,25)
//   0,28–0,60  chega ao perfil e deriva devagar (q50 → q88)     530 CV; ● MOTOR e POTÊNCIA passam; FREIO (0,32–0,58)
//   0,60–0,95  gira para a traseira e assenta (q88 → q121)     3,9 S; ● TRASEIRA e ACELERAÇÃO passam; ESCAPE (0,72–0,95)
//   0,95–1,00  a palavra desce, o palco solta e o manifesto vem logo atrás
// A posição no movimento (s) segue a curva acumulada do fluxo óptico (manifest.cum): o carro gira com velocidade
// visual constante dentro de cada trecho, sem o disparo do começo do clipe nem o pulo a cada 24 quadros.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { loadFrames } from './frames.js';
import { monotone, frameAt, clamp } from './curve.js';
import { splitChars } from './split.js';
import { beats } from './beats.js';
import { EASE } from './ease.js';

const DEGREES = 118; // quanto a máquina gira no clipe (30° → 148° do render)

// ?hd no endereço: o conjunto Full HD (1920 px, WebP q92; só local) para gravar a prévia; o loader segura até ele baixar.
export const HD = new URLSearchParams(location.search).has('hd');

// roteiro: progresso → quadro (convertido em posição no movimento quando o manifest chega)
const SCRIPT = { p: [0, 0.05, 0.28, 0.36, 0.56, 0.62, 0.8, 0.95, 1], q: [1, 2, 50, 64, 82, 90, 117, 121, 121] };
// câmera: escala e altura (fração da tela) por progresso; leve, sempre presa ao scroll
const CAM = { p: [0, 0.28, 0.46, 0.62, 0.84, 1], s: [1, 0.99, 0.98, 0.99, 1.0, 1.0], dy: [0, 0, 0.006, 0.003, -0.006, -0.006] };
// celular: largura do carro em relação à tela; de frente ele vaza ~15% de cada lado (como o busto da referência),
// no perfil quase cabe inteiro, na traseira volta a crescer
const CAM_M = { p: [0, 0.22, 0.34, 0.6, 0.78, 1], k: [1.3, 1.16, 1.04, 1.04, 1.16, 1.16] };
// capítulos: janelas das palavras e do HUD
const CHAPTERS = [[0, 0.28], [0.28, 0.6], [0.6, 0.95]];
const HIDE_Y = 140; // % da caixa da letra: passa do corte (linha de base + 0,19em da vírgula)
// marcadores: peça da máquina por quadro (frações do quadro, projetadas do modelo 3D a cada 4 quadros) e janela no progresso
const SPOTS = {
  dentes: { win: [0.06, 0.25], side: 'right', keys: [[1, 0.3754, 0.7795], [5, 0.3651, 0.7726], [9, 0.3556, 0.7655], [13, 0.347, 0.7583], [17, 0.3395, 0.7511], [21, 0.3332, 0.744], [25, 0.3281, 0.7372], [29, 0.3243, 0.7308], [33, 0.3215, 0.7247], [37, 0.3197, 0.7191], [41, 0.3188, 0.714], [45, 0.3186, 0.7095], [49, 0.319, 0.7055], [53, 0.3196, 0.7025], [57, 0.3201, 0.7006], [61, 0.3207, 0.699], [65, 0.3215, 0.6971], [69, 0.3226, 0.6948], [73, 0.324, 0.6926], [77, 0.3257, 0.6902], [81, 0.3278, 0.6878], [85, 0.3301, 0.6854], [89, 0.3333, 0.6825], [93, 0.3392, 0.6784], [97, 0.3475, 0.6739], [101, 0.3581, 0.6695], [105, 0.3707, 0.6657], [109, 0.3846, 0.6628], [113, 0.3989, 0.6608], [117, 0.4123, 0.6596], [121, 0.4224, 0.6591]] },
  cilindro: { win: [0.32, 0.58], side: 'right', keys: [[1, 0.4998, 0.4523], [5, 0.4974, 0.4526], [9, 0.495, 0.4528], [13, 0.4925, 0.4529], [17, 0.4902, 0.453], [21, 0.4879, 0.4531], [25, 0.4857, 0.4531], [29, 0.4837, 0.4531], [33, 0.4819, 0.453], [37, 0.4802, 0.4529], [41, 0.4787, 0.4527], [45, 0.4774, 0.4526], [49, 0.4763, 0.4524], [53, 0.4755, 0.4523], [57, 0.475, 0.4522], [61, 0.4746, 0.4521], [65, 0.4741, 0.452], [69, 0.4736, 0.4518], [73, 0.473, 0.4517], [77, 0.4724, 0.4515], [81, 0.4719, 0.4513], [85, 0.4714, 0.451], [89, 0.4708, 0.4507], [93, 0.47, 0.4503], [97, 0.4693, 0.4496], [101, 0.4689, 0.4488], [105, 0.4689, 0.4479], [109, 0.4692, 0.447], [113, 0.4698, 0.446], [117, 0.4707, 0.4452], [121, 0.4715, 0.4446]] },
  motor: { win: [0.72, 0.95], side: 'left', keys: [[1, 0.6925, 0.4626], [5, 0.7008, 0.4653], [9, 0.7084, 0.4681], [13, 0.7153, 0.4711], [17, 0.7212, 0.4742], [21, 0.726, 0.4774], [25, 0.7296, 0.4807], [29, 0.7321, 0.4839], [33, 0.7334, 0.4871], [37, 0.7336, 0.4903], [41, 0.7328, 0.4932], [45, 0.7313, 0.496], [49, 0.7293, 0.4985], [53, 0.7271, 0.5005], [57, 0.7256, 0.5017], [61, 0.7241, 0.5028], [65, 0.722, 0.5042], [69, 0.7193, 0.5057], [73, 0.7162, 0.5074], [77, 0.7125, 0.5092], [81, 0.7081, 0.5111], [85, 0.7032, 0.513], [89, 0.6965, 0.5153], [93, 0.6846, 0.5188], [97, 0.6677, 0.523], [101, 0.6461, 0.5273], [105, 0.6203, 0.5314], [109, 0.5917, 0.535], [113, 0.5624, 0.5377], [117, 0.5349, 0.5396], [121, 0.5146, 0.5406]] },
};
// onde a máquina está no quadro (medido no alfa): topo a ~17%; o ponto a 58% fica a 65,5% da tela (a esteira não corta embaixo)
const CAR = { top: 0.17, cy: 0.58 };
// palavras: largura máxima (fração da tela), teto da altura da fonte (fração da altura da tela), quanto o teto do
// carro cobre da caixa da palavra e em que quadro/progresso medir o teto
const WORDS = {
  desktop: [
    { maxW: (cw, gut) => (cw - gut * 2) * 0.92, maxFs: 0.34, cover: 0.42, q: 1, p: 0.1 },
    { maxW: (cw) => cw * 0.86, maxFs: 0.4, cover: 0.46, q: 72, p: 0.45 },
    { maxW: (cw) => cw * 0.56, maxFs: 0.4, cover: 0.42, q: 117, p: 0.85 },
  ],
  mobile: [
    { maxW: (cw, gut) => cw - gut * 2, maxFs: 0.5, cover: 0.6, q: 1, p: 0.1 },
    { maxW: (cw, gut) => cw - gut * 2, maxFs: 0.4, cover: 0.62, q: 72, p: 0.45 },
    // no celular o carro grande sobe à esquerda (capô): a palavra fica mais alta para a vírgula de 3,9 aparecer
    { maxW: (cw, gut) => cw - gut * 2, maxFs: 0.4, cover: 0.9, q: 117, p: 0.85 },
  ],
};

export function giro({ section, reduced }) {
  const stage = section.querySelector('.giro__stage');
  const canvas = section.querySelector('.giro__canvas');
  const ctx = canvas.getContext('2d');
  const navEl = document.querySelector('.nav');
  const mqMobile = matchMedia('(max-width: 760px)');

  // palavras: dois conjuntos (desktop e celular), em letras que sobem e descem pela linha de base
  const sets = { desktop: [], mobile: [] };
  section.querySelectorAll('.word').forEach((w) => {
    const unit = w.dataset.unit;
    const chars = splitChars(w);
    if (unit) {
      const u = document.createElement('span');
      u.className = 'ch word__u'; u.textContent = unit; u.setAttribute('aria-hidden', 'true');
      w.appendChild(u); chars.push(u);
      w.setAttribute('aria-label', `${w.getAttribute('aria-label')} ${unit}`);
    }
    gsap.set(chars, { yPercent: HIDE_Y });
    sets[w.classList.contains('word--m') ? 'mobile' : 'desktop'][+w.dataset.word] = { el: w, chars };
  });
  let mode = mqMobile.matches ? 'mobile' : 'desktop';
  const words = () => sets[mode];

  // quadros
  let frames = loadFrames({ base: HD ? 'frames/giro-hd' : 'frames/giro', concurrency: HD ? 8 : 6 });
  if (HD) frames.ready.catch(() => { frames = loadFrames({ base: 'frames/giro' }); frames.onLoad = onLoad; });
  let toS = null, toFrame = null; // progresso → posição no movimento → quadro
  const camS = monotone(CAM.p, CAM.s), camDy = monotone(CAM.p, CAM.dy), camK = monotone(CAM_M.p, CAM_M.k);
  const spotFns = Object.fromEntries(Object.entries(SPOTS).map(([k, v]) => [k, {
    x: monotone(v.keys.map((r) => r[0] - 1), v.keys.map((r) => r[1])),
    y: monotone(v.keys.map((r) => r[0] - 1), v.keys.map((r) => r[2])),
  }]));
  function buildScript() {
    const m = frames.manifest;
    const cum = m?.cum;
    if (!cum) { toFrame = (p) => monotone(SCRIPT.p, SCRIPT.q)(p) - 1; return; }
    const s = SCRIPT.q.map((q) => cum[Math.min(cum.length - 1, q - 1)]);
    toS = monotone(SCRIPT.p, s);
    toFrame = (p) => frameAt(cum, toS(p));
  }

  // ---- encaixe do quadro ----
  let cw = 0, ch = 0, dpr = 1, travel = 1, navH = 88;
  const box = { x: 0, y: 0, w: 0, h: 0 };
  function place(f, p, out = box) {
    const m = frames.manifest || { width: 1600, height: 901 };
    const iw = m.width, ih = m.height;
    const s0 = camS(p), dy = camDy(p) * ch;
    if (mode === 'mobile') {
      const bx = m.box?.[Math.round(f)] || [0.15, 0.85, 0.264, 0.805];
      const fit = ([x0, x1, y0, y1]) => Math.min((cw * camK(p)) / ((x1 - x0) * iw), (ch * 0.3) / ((y1 - y0) * ih));
      const s = fit(bx);
      out.w = iw * s; out.h = ih * s;
      out.x = cw / 2 - ((bx[0] + bx[1]) / 2) * out.w;
      out.y = ch * 0.47 - bx[2] * out.h;
      return out;
    }
    const s = Math.min((ch * 1.08) / ih, (cw * 0.97) / iw) * s0;
    out.w = iw * s; out.h = ih * s;
    out.x = cw / 2 - 0.5 * out.w;
    out.y = ch * 0.655 + dy - CAR.cy * out.h;
    return out;
  }

  // ---- desenho: quadro atual + o próximo por cima na fração (crossfade), só quando muda ----
  let lastKey = '', state = { p: 0, f: 0 }, dir = 1;
  function draw(force) {
    if (!frames.count || !toFrame) return;
    const p = state.p;
    let f = toFrame(p);
    if (reduced) { const k = CHAPTERS.findIndex(([, b]) => p < b); f = [0, 71, 120][k < 0 ? 2 : k]; }
    state.f = f;
    const i = Math.floor(f), t = f - i;
    const a = frames.images[i] || frames.nearest(i);
    if (!a) return;
    const b = t > 0.03 && a === frames.images[i] ? frames.images[i + 1] : null;
    const key = `${i}|${b ? t.toFixed(2) : 0}|${p.toFixed(4)}|${a.src}`;
    if (key === lastKey && !force) return;
    lastKey = key;
    place(f, p);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    // bitmap já decodificado quando existe (frames.js); senão o <img>
    ctx.drawImage((a === frames.images[i] && frames.bitmap(i)) || a, box.x, box.y, box.w, box.h);
    if (b) { ctx.globalAlpha = t; ctx.drawImage(frames.bitmap(i + 1) || b, box.x, box.y, box.w, box.h); ctx.globalAlpha = 1; }
    frames.warm(f, dir, { width: mode === 'mobile' ? 1100 : 0 });
    spotsAt(f);
    hudAt(p, f);
  }
  function onLoad(i) {
    if (!toFrame && frames.manifest) buildScript();
    if (Math.abs(i - state.f) < 3 || !lastKey) draw(true);
  }
  frames.onLoad = onLoad;

  // ---- marcadores ----
  const spots = Object.fromEntries([...section.querySelectorAll('.spot')].map((el) => {
    el.dataset.side = SPOTS[el.dataset.spot].side;
    return [el.dataset.spot, el];
  }));
  function spotsAt(f) {
    for (const [k, el] of Object.entries(spots)) {
      const fn = spotFns[k];
      const x = box.x + fn.x(f) * box.w, y = box.y + fn.y(f) * box.h;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  }
  const spotParts = (el) => ({ ring: el.querySelector('.spot__ring'), line: el.querySelector('.spot__line'), lines: el.querySelectorAll('.spot__label p') });
  function spotIn(el) {
    el._on = true;
    const { ring, line, lines } = spotParts(el);
    gsap.killTweensOf([ring, line, ...lines]);
    gsap.set(el, { visibility: 'visible' });
    spotsAt(state.f);
    if (reduced) return gsap.set([ring, line, ...lines], { clearProps: 'all' });
    // no celular a etiqueta abre sempre para a direita (para a esquerda ela sairia da tela)
    const rot = el.dataset.side === 'left' && mode !== 'mobile' ? -132 : -48;
    gsap.fromTo(ring, { scale: 0 }, { scale: 1, duration: 0.7, ease: EASE.out });
    gsap.fromTo(line, { scaleX: 0, rotate: rot }, { scaleX: 1, rotate: rot, duration: 0.55, ease: EASE.out, delay: 0.12 });
    gsap.fromTo(lines, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.6, ease: EASE.out, stagger: 0.07, delay: 0.3 });
  }
  function spotOut(el) {
    el._on = false;
    const { ring, line, lines } = spotParts(el);
    gsap.killTweensOf([ring, line, ...lines]);
    if (reduced) return gsap.set(el, { visibility: 'hidden' });
    gsap.to(lines, { clipPath: 'inset(0 0 0 100%)', duration: 0.3, ease: EASE.in, stagger: 0.03 });
    gsap.to(line, { scaleX: 0, duration: 0.3, ease: EASE.in, delay: 0.08 });
    gsap.to(ring, { scale: 0, duration: 0.3, ease: EASE.in, delay: 0.12, onComplete: () => { if (!el._on) gsap.set(el, { visibility: 'hidden' }); } });
  }

  // ---- HUD ----
  const hud = section.querySelector('.hud');
  const hudN = hud.querySelector('.hud__n');
  const needle = hud.querySelector('.hud__needle');
  const arc = hud.querySelector('.hud__arc');
  const chs = [...hud.querySelectorAll('.hud__ch li')];
  const fills = chs.map((li) => li.querySelector('s'));
  const ticks = hud.querySelector('.hud__ticks');
  const R = 21.5, pt = (deg, r) => [24 + r * Math.sin((deg * Math.PI) / 180), 24 - r * Math.cos((deg * Math.PI) / 180)];
  ticks.innerHTML = Array.from({ length: 9 }, (_, k) => {
    const d = -80 + k * 20; const [x1, y1] = pt(d, 15.5); const [x2, y2] = pt(d, 18.5);
    return `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" />`;
  }).join('');
  let lastDeg = -1;
  function hudAt(p, f) {
    const deg = Math.round((f / 120) * DEGREES);
    if (deg !== lastDeg) {
      lastDeg = deg;
      hudN.textContent = `${String(deg).padStart(3, '0')}°`;
      const a = -80 + deg;
      needle.setAttribute('transform', `rotate(${a} 24 24)`);
      const [x0, y0] = pt(-80, R), [x1, y1] = pt(a, R);
      arc.setAttribute('d', deg > 0 ? `M${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}` : '');
    }
    CHAPTERS.forEach(([a, b], k) => {
      const v = clamp((p - a) / (b - a));
      fills[k].style.transform = `scaleX(${v.toFixed(3)})`;
      chs[k].classList.toggle('is-on', p >= a && (p < b || k === 2));
    });
  }

  // ---- blocos que passam com a página ----
  const flows = [...section.querySelectorAll('.flow')];
  const flowParts = (el) => [...(el.classList.contains('window') ? [el] : []), ...el.querySelectorAll('[data-ln]')];
  function flowIn(el, { delay = 0 } = {}) {
    const parts = flowParts(el);
    gsap.killTweensOf(parts);
    if (reduced) return gsap.set(parts, { clipPath: 'inset(0 0% 0 0)' });
    gsap.fromTo(parts, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.7, ease: EASE.out, stagger: 0.065, delay });
  }
  function flowOut(el) {
    const parts = flowParts(el);
    gsap.killTweensOf(parts);
    if (reduced) return gsap.set(parts, { clipPath: 'inset(0 100% 0 0)' });
    gsap.to(parts, { clipPath: 'inset(0 0 0 100%)', duration: 0.32, ease: EASE.in, stagger: 0.025, onComplete: () => gsap.set(parts, { clipPath: 'inset(0 100% 0 0)' }) });
  }

  // ---- palavras ----
  function wordIn(k, { delay = 0 } = {}) {
    const w = words()[k];
    if (!w) return;
    gsap.killTweensOf(w.chars);
    gsap.set(w.el, { visibility: 'visible' });
    if (reduced) { gsap.set(w.chars, { yPercent: 0 }); return; }
    // as letras sobem de trás do carro, da esquerda para a direita, e pousam devagar
    gsap.fromTo(w.chars, { yPercent: HIDE_Y }, { yPercent: 0, duration: 1.05, ease: EASE.out, stagger: 0.034, delay, overwrite: true });
  }
  function wordOut(k) {
    const w = words()[k];
    if (!w) return;
    gsap.killTweensOf(w.chars);
    if (reduced) { gsap.set(w.chars, { yPercent: HIDE_Y }); gsap.set(w.el, { visibility: 'hidden' }); return; }
    // descem para dentro da linha de base (atrás do teto), mais rápido do que sobem
    gsap.to(w.chars, { yPercent: HIDE_Y, duration: 0.42, ease: EASE.in, stagger: 0.014, overwrite: true, onComplete: () => gsap.set(w.el, { visibility: 'hidden' }) });
  }

  // ---- marcos ----
  const wordsOn = () => words().some((w) => w && w.el.style.visibility === 'visible');
  const items = [
    ...CHAPTERS.map(([a, b], k) => ({ a, b, enter: () => wordIn(k, { delay: wordsOn() ? 0.32 : 0.05 }), leave: () => wordOut(k) })),
    ...Object.entries(SPOTS).map(([k, v]) => ({ a: v.win[0], b: v.win[1], enter: () => spotIn(spots[k]), leave: () => spotOut(spots[k]) })),
    // o HUD sai quando o palco solta e volta ao subir
    { a: 0.985, b: 9, enter: () => gsap.to(hud, { opacity: 0, duration: 0.4, ease: EASE.in, overwrite: true }), leave: () => gsap.to(hud, { opacity: 1, duration: 0.6, ease: EASE.out, overwrite: true }) },
  ];
  const flowItems = flows.filter((el) => el.dataset.at).map((el) => ({ el, a: 0, b: 2, enter: () => flowIn(el), leave: () => flowOut(el) }));
  const beat = beats([...items, ...flowItems]);
  const heroItem = { el: section.querySelector('.flow--hero'), top: null, o: -1 };
  let started = false; // o loader libera o hero (wordIn da primeira palavra) antes dos marcos

  // ---- medidas ----
  function measureWord(w) {
    w.el.style.setProperty('--fs', '100px');
    const r = w.el.getBoundingClientRect();
    const first = w.chars[0].getBoundingClientRect(), last = w.chars[w.chars.length - 1].getBoundingClientRect();
    return { inner: last.right - first.left, left: r.left };
  }
  function fadeFlows() {
    const y = state.p * travel;
    for (const it of [...flowItems, heroItem]) {
      if (it.top == null) continue;
      const top = it.top - y;
      const o = clamp((top - (navH - 10)) / 70);
      if (o !== it.o) { it.o = o; it.el.style.opacity = o; }
    }
  }
  function layout() {
    mode = mqMobile.matches ? 'mobile' : 'desktop';
    cw = stage.clientWidth; ch = stage.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    navH = navEl.offsetHeight;
    travel = Math.max(1, section.offsetHeight - ch);
    const gut = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gut')) || 40;
    const tmp = { x: 0, y: 0, w: 0, h: 0 };
    const tops = [];
    WORDS[mode].forEach((spec, k) => {
      const w = words()[k];
      if (!w) return;
      const { inner } = measureWord(w);
      let fs = Math.min((100 * spec.maxW(cw, gut)) / inner, ch * spec.maxFs);
      place(spec.q - 1, spec.p, tmp);
      const m = frames.manifest;
      const carTop = tmp.y + (m?.box?.[spec.q - 1]?.[2] ?? CAR.top) * tmp.h;
      let top = carTop - spec.cover * 0.74 * fs;
      const minTop = navH + (mode === 'mobile' ? 34 : 14);
      if (top < minTop) { fs = (carTop - minTop) / (spec.cover * 0.74); top = minTop; }
      w.el.style.setProperty('--fs', `${fs.toFixed(1)}px`);
      w.el.style.setProperty('--top', `${top.toFixed(1)}px`);
      tops[k] = { top, h: 0.74 * fs };
    });
    // specs do hero acima do fim da palavra (desktop) ou logo abaixo da nav (celular)
    const hero = section.querySelector('.flow--hero');
    const t0 = tops[0];
    if (hero && t0) {
      const above = t0.top - hero.offsetHeight - 18;
      // celular: logo acima da palavra, à esquerda, como o texto curto acima de VITALINA na referência
      // a máquina é mais alta que o carro: no desktop, sem espaço acima da palavra, os specs vão logo abaixo dela, à direita
      const ht = mode === 'mobile' ? Math.max(navH + 8, t0.top - hero.offsetHeight - 14) : (above >= navH + 8 ? above : t0.top + t0.h + 22);
      hero.style.top = `${ht}px`;
      heroItem.top = ht + 40; heroItem.o = -1; // some um pouco antes: está colado na nav
    }
    // blocos: o topo passa por 62% da tela quando p = data-at; entram (por tempo) quando o topo cruza 90% da tela
    flowItems.forEach((it) => {
      const at = parseFloat(it.el.dataset.at);
      const top = at * travel + ch * 0.62;
      it.el.style.top = `${top.toFixed(0)}px`;
      it.top = top; it.o = -1;
      it.a = (top - ch * (mode === 'mobile' ? 0.8 : 0.88)) / travel; // no celular, acima do HUD do pé
    });
    lastKey = '';
    draw(true);
    fadeFlows();
  }

  // ---- scroll ----
  let lastP = 0;
  const st = ScrollTrigger.create({
    trigger: section, start: 'top top', end: 'bottom bottom', refreshPriority: 1,
    onUpdate: (self) => {
      state.p = self.progress;
      if (self.progress !== lastP) dir = self.progress > lastP ? 1 : -1;
      draw();
      fadeFlows();
      if (started) beat.update(state.p, dir);
      lastP = self.progress;
    },
    onRefresh: (self) => { state.p = self.progress; },
  });

  frames.first.then(() => { buildScript(); layout(); });
  mqMobile.addEventListener('change', () => {
    Object.values(sets).flat().forEach((w) => { gsap.killTweensOf(w.chars); gsap.set(w.chars, { yPercent: HIDE_Y }); gsap.set(w.el, { visibility: 'hidden' }); });
    layout();
    if (started) { beat.reset(); beat.update(state.p, 1); }
  });

  return {
    frames: () => frames,
    layout,
    /** o loader chama no fim: COMPETITION sobe de trás do carro e os specs do hero entram */
    heroIn() {
      started = true;
      const hero = section.querySelector('.flow--hero');
      if (hero) flowIn(hero, { delay: 0.45 });
      gsap.fromTo(hud, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: EASE.out, delay: 0.6 });
      beat.update(state.p, 1);
    },
    st,
  };
}
