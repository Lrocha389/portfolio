// Desenho da mão e das unhas em SVG. A unha nasce na cutícula (0,0) e cresce para cima.
export const FORMAS = { redonda: 'Redonda', quadrada: 'Quadrada', amendoada: 'Amendoada', bailarina: 'Bailarina', stiletto: 'Stiletto' };
const N = (v) => +v.toFixed(1);

/** Contorno da unha: w = largura, h = altura total. */
export function contorno(forma, w, h) {
  const m = w / 2, c = w * 0.34; // c: altura da curva da cutícula
  const base = `M${N(-m)} ${N(-c)}C${N(-m)} ${N(c * 0.1)} ${N(-m * 0.5)} 0 0 0S${N(m)} ${N(c * 0.1)} ${N(m)} ${N(-c)}`;
  const reto = -h * 0.5; // até aqui a lateral sobe reta
  const topo = {
    quadrada: `L${N(m * 0.98)} ${N(-h + 4)}Q${N(m * 0.98)} ${-h} ${N(m * 0.98 - 5)} ${-h}L${N(-m * 0.98 + 5)} ${-h}Q${N(-m * 0.98)} ${-h} ${N(-m * 0.98)} ${N(-h + 4)}Z`,
    redonda: `L${N(m)} ${N(-h + m)}C${N(m)} ${N(-h + m * 0.35)} ${N(m * 0.55)} ${-h} 0 ${-h}S${N(-m)} ${N(-h + m * 0.35)} ${N(-m)} ${N(-h + m)}Z`,
    amendoada: `L${N(m)} ${N(reto)}C${N(m * 0.96)} ${N(-h * 0.78)} ${N(m * 0.5)} ${-h} 0 ${-h}S${N(-m * 0.96)} ${N(-h * 0.78)} ${N(-m)} ${N(reto)}Z`,
    bailarina: `L${N(m)} ${N(reto)}L${N(m * 0.52)} ${N(-h + 3)}Q${N(m * 0.48)} ${-h} ${N(m * 0.38)} ${-h}L${N(-m * 0.38)} ${-h}Q${N(-m * 0.48)} ${-h} ${N(-m * 0.52)} ${N(-h + 3)}L${N(-m)} ${N(reto)}Z`,
    stiletto: `L${N(m)} ${N(reto)}C${N(m * 0.8)} ${N(-h * 0.76)} ${N(m * 0.2)} ${N(-h * 0.93)} 0 ${-h}C${N(-m * 0.2)} ${N(-h * 0.93)} ${N(-m * 0.8)} ${N(-h * 0.76)} ${N(-m)} ${N(reto)}Z`,
  }[forma];
  return base + topo;
}

// pontos fixos do glitter (fração da largura e da altura): sempre o mesmo desenho
const BRILHOS = Array.from({ length: 46 }, (_, i) => [((i * 37) % 47) / 47 - 0.5, ((i * 29 + 7) % 53) / 53, 0.7 + ((i * 13) % 5) * 0.35]);
const CORACAO = 'M0 5C-9 -1 -6 -8 -2.6 -7C-1 -6.6 0 -5 0 -4C0 -5 1 -6.6 2.6 -7C6 -8 9 -1 0 5Z';

function arte(tipo, cor, w, h) {
  const m = w / 2;
  switch (tipo) {
    case 'francesinha': return `<path d="M${-m - 2} ${-h - 2}H${m + 2}V${N(-h * 0.66)}Q0 ${N(-h * 0.86)} ${-m - 2} ${N(-h * 0.66)}Z" fill="${cor}"/>`;
    case 'coracao': return `<path d="${CORACAO}" fill="${cor}" transform="translate(0 ${N(-h * 0.46)}) scale(${N(w / 26)})"/>`;
    case 'flor': {
      const flor = (x, y, r) => `<g transform="translate(${N(x)} ${N(y)})">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="${N(r * 0.52)}" ry="${N(r * 0.8)}" cy="${N(-r * 0.75)}" fill="${cor}" transform="rotate(${a})"/>`).join('')}<circle r="${N(r * 0.4)}" fill="#ffc53d"/></g>`;
      return flor(m * 0.3, -h * 0.62, w * 0.17) + flor(-m * 0.42, -h * 0.3, w * 0.12);
    }
    case 'chama': return `<path d="M${-m - 2} 4V${N(-h * 0.3)}Q${N(-m * 0.75)} ${N(-h * 0.42)} ${N(-m * 0.62)} ${N(-h * 0.7)}Q${N(-m * 0.35)} ${N(-h * 0.4)} ${N(-m * 0.12)} ${N(-h * 0.36)}Q${N(m * 0.1)} ${N(-h * 0.5)} ${N(m * 0.12)} ${N(-h * 0.84)}Q${N(m * 0.46)} ${N(-h * 0.52)} ${N(m * 0.56)} ${N(-h * 0.34)}Q${N(m * 0.8)} ${N(-h * 0.44)} ${N(m * 0.84)} ${N(-h * 0.6)}Q${m} ${N(-h * 0.4)} ${m + 2} ${N(-h * 0.3)}V4Z" fill="${cor}"/>`;
    case 'onda': return [0.3, 0.46, 0.62].map((k, i) => `<path d="M${-m - 2} ${N(-h * k)}Q${N(-m * 0.4)} ${N(-h * k - w * 0.3)} 0 ${N(-h * k)}T${m + 2} ${N(-h * k)}" fill="none" stroke="${cor}" stroke-width="${N(w * (0.1 - i * 0.02))}"/>`).join('');
    default: return '';
  }
}

let conta = 0;
/** Uma unha pintada. u = {cor, acab, arte, corArte} */
export function unha(u, forma, w, h) {
  const id = `u${++conta}`, d = contorno(forma, w, h), m = w / 2;
  let capa = '';
  if (u.acab === 'brilho') capa = `<path d="M${N(-m * 0.58)} ${N(-h * 0.2)}V${N(-h * 0.62)}" stroke="#fff" stroke-opacity=".62" stroke-width="${N(w * 0.1)}" stroke-linecap="round"/><path d="M${N(-m * 0.58)} ${N(-h * 0.72)}v-.1" stroke="#fff" stroke-opacity=".62" stroke-width="${N(w * 0.1)}" stroke-linecap="round"/>`;
  if (u.acab === 'cromado') capa = `<rect x="${-m}" y="${-h}" width="${w}" height="${h}" fill="url(#cromo)" style="mix-blend-mode:hard-light"/>`;
  if (u.acab === 'gato') capa = `<rect class="gato" x="${N(-w * 1.5)}" y="${N(-h * 0.5 - w * 0.55)}" width="${N(w * 3)}" height="${N(w * 1.1)}" fill="url(#gato)"/>`;
  if (u.acab === 'glitter') capa = BRILHOS.map(([x, y, r]) => `<circle cx="${N(x * w)}" cy="${N(-y * h)}" r="${N((r * w) / 44)}" fill="#fff" fill-opacity="${r > 1.5 ? 0.95 : 0.55}"/>`).join('');
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="${u.cor}"/><rect x="${-m}" y="${-h}" width="${w}" height="${h}" fill="url(#volume)"/>${u.acab === 'gato' ? capa : ''}${arte(u.arte, u.corArte, w, h)}${u.acab === 'gato' ? '' : capa}</g>`;
}

/** Degradês usados por todas as unhas: entram uma vez na página, num SVG sempre presente. */
export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="volume"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".25" stop-color="#000" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
<linearGradient id="cromo" x1="0" y1="0" x2="1" y2=".5"><stop offset="0" stop-color="#5b5b6b"/><stop offset=".28" stop-color="#fff"/><stop offset=".46" stop-color="#6d6d80"/><stop offset=".62" stop-color="#f4f4ff"/><stop offset="1" stop-color="#4c4c5c"/></linearGradient>
<radialGradient id="gato"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
</defs></svg>`;

// dedos: x do centro, y da ponta, largura, giro. Do polegar ao mindinho.
export const DEDOS = [
  { nome: 'Polegar', x: 118, y: 418, l: 88, g: -24 }, { nome: 'Indicador', x: 232, y: 236, l: 78, g: -5 }, { nome: 'Médio', x: 325, y: 196, l: 80, g: 0 },
  { nome: 'Anelar', x: 417, y: 226, l: 76, g: 4 }, { nome: 'Mindinho', x: 502, y: 312, l: 66, g: 10 },
];
export const ALTURAS = { curta: 1.25, media: 1.7, longa: 2.25 };

export function mao(d, escolhida) {
  const [clara, escura] = d.pele;
  const dedo = (f, i) => {
    const m = f.l / 2, w = f.l * 0.66, h = w * ALTURAS[d.tamanho], fundo = 640;
    return `<g class="dedo${escolhida === i ? ' sel' : ''}" data-dedo="${i}" role="button" tabindex="0" aria-pressed="${escolhida === i}" aria-label="${f.nome}" transform="translate(${f.x} ${f.y}) rotate(${f.g})">
      <path d="M${-m} ${fundo}V${m}C${-m} ${N(m * 0.35)} ${N(-m * 0.62)} 0 0 0S${m} ${N(m * 0.35)} ${m} ${m}V${fundo}Z" fill="${clara}"/>
      <path d="M${N(m * 0.55)} ${N(m * 0.5)}C${N(m * 0.72)} ${m} ${N(m * 0.62)} 160 ${N(m * 0.6)} ${fundo}H${m}V${m}C${m} ${N(m * 0.7)} ${N(m * 0.8)} ${N(m * 0.55)} ${N(m * 0.55)} ${N(m * 0.5)}Z" fill="${escura}" opacity=".45"/>
      ${[0, 9].map((k) => `<path d="M${N(-m * 0.5)} ${N(f.l * 1.75 + k)}Q0 ${N(f.l * 1.83 + k)} ${N(m * 0.5)} ${N(f.l * 1.75 + k)}" fill="none" stroke="${escura}" stroke-width="2.5" stroke-linecap="round"/>`).join('')}
      <g transform="translate(0 ${N(w * 1.12)})"><path d="${contorno('redonda', w + 7, w * 1.1)}" transform="translate(0 3)" fill="${escura}" opacity=".6"/>${unha(d.unhas[i], d.forma, w, h)}<path class="mira" d="${contorno(d.forma, w + 12, h + 12)}" transform="translate(0 6)"/></g></g>`;
  };
  return `<svg viewBox="40 40 520 560" role="group" aria-label="Mão com as unhas escolhidas">${DEDOS.map(dedo).join('')}</svg>`;
}

/** Miniatura: só as cinco unhas em leque. */
export function leque(d) {
  const w = 30, h = w * ALTURAS[d.tamanho];
  return `<svg viewBox="-92 -76 184 82" aria-hidden="true">${d.unhas.map((u, i) => `<g transform="translate(${(i - 2) * 36} ${Math.abs(i - 2) * 3})">${unha(u, d.forma, w, h)}</g>`).join('')}</svg>`;
}
export const soForma = (forma) => `<svg viewBox="-20 -52 40 54" aria-hidden="true"><path d="${contorno(forma, 30, 50)}" fill="currentColor"/></svg>`;
export const umaUnha = (u) => `<svg viewBox="-20 -50 40 52" aria-hidden="true">${unha(u, 'amendoada', 32, 48)}</svg>`;
