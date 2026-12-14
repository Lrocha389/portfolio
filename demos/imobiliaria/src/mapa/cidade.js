// A cidade fictícia do mapa, gerada por código (sempre a mesma): uma grade de quadras inclinada pela costa, o mar no
// canto de baixo, praças, os bairros escritos no chão e, em cada quadra, lotes com prédios ou casas. Os imóveis da
// lista ocupam o lote que o `lote` deles aponta ([coluna, linha, lote]). Unidade: 1 = 1 m, mais ou menos.
import { IMOVEIS } from '../pagina/imoveis.js';

export const PASSO = 116;            // quadra de 100 m + rua de 16
export const QUADRA = 100;
export const COLS = 14;
export const LINHAS = 8;
export const LARGURA = COLS * PASSO;
export const ALTURA = LINHAS * PASSO;

// a linha da costa: o mar fica abaixo dela (y maior)
export const costa = (x) => 990 - 0.33 * x + 38 * Math.sin(x / 170);

// sorteio que se repete: o mesmo mapa em toda visita
function sorteio(semente) {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PRACAS = new Set(['4,3', '8,1', '2,6', '10,3']);
const MORRO = new Set(['4,0', '5,0', '6,0', '5,1']);     // o Mirante: mata no alto, quase sem casa
const MATA = new Set(['0,0', '1,0', '2,0', '3,0', '0,1', '1,1', '2,1', '3,1', '0,2']);

export const BAIRROS = [
  { nome: 'ALTO DA MATA', x: 230, y: 60 },
  { nome: 'MIRANTE', x: 640, y: 40 },
  { nome: 'CENTRO', x: 760, y: 330 },
  { nome: 'VALE DO RIO', x: 210, y: 600 },
  { nome: 'ORLA NORTE', x: 1000, y: 610 },
  { nome: 'PORTO VELHO', x: 1440, y: 300 },
  { nome: 'OCEANO', x: 1240, y: 860, mar: true },
];

// divisões de uma quadra em lotes (frações de 0 a 1 dentro da quadra, já com o recuo)
const DIVISOES = [
  [[0, 0, 0.48, 0.48], [0.52, 0, 0.48, 0.48], [0, 0.52, 0.48, 0.48], [0.52, 0.52, 0.48, 0.48]],
  [[0, 0, 1, 0.3], [0, 0.35, 0.48, 0.65], [0.52, 0.35, 0.48, 0.65]],
  [[0, 0, 0.3, 1], [0.35, 0, 0.3, 1], [0.7, 0, 0.3, 1]],
  [[0, 0, 0.62, 0.62], [0.67, 0, 0.33, 0.45], [0.67, 0.5, 0.33, 0.5], [0, 0.67, 0.62, 0.33]],
];

const naTerra = (x, y) => y < costa(x) - 14;

export function geraCidade() {
  const quadras = [];
  const predios = [];
  const pracas = [];
  const arvores = [];

  for (let c = 0; c < COLS; c++) {
    for (let l = 0; l < LINHAS; l++) {
      const x0 = c * PASSO + 8;
      const y0 = l * PASSO + 8;
      const cantos = [[x0, y0], [x0 + QUADRA, y0], [x0, y0 + QUADRA], [x0 + QUADRA, y0 + QUADRA]];
      if (!cantos.every(([x, y]) => naTerra(x, y))) continue;
      const chave = `${c},${l}`;
      const r = sorteio(c * 131 + l * 977 + 7);
      if (PRACAS.has(chave) || MORRO.has(chave)) {
        pracas.push({ x: x0, y: y0, w: QUADRA, d: QUADRA, morro: MORRO.has(chave) });
        const n = MORRO.has(chave) ? 16 : 9;
        for (let i = 0; i < n; i++) arvores.push({ x: x0 + 10 + r() * 80, y: y0 + 10 + r() * 80, r: 4 + r() * 4 });
        // o terreno do Mirante fica no morro
        const im = IMOVEIS.find((m) => `${m.lote[0]},${m.lote[1]}` === chave);
        if (im) predios.push({ x: x0 + 30, y: y0 + 30, w: 40, d: 40, h: 0, im, terreno: true });
        continue;
      }
      quadras.push({ x: x0, y: y0, w: QUADRA, d: QUADRA });

      const distMar = costa(x0 + 50) - (y0 + 50);           // perto do mar: prédios altos
      const centro = Math.hypot(c - 6.5, l - 3) < 2.6;
      const mata = MATA.has(chave);
      const div = DIVISOES[Math.floor(r() * DIVISOES.length)];
      div.forEach(([fx, fy, fw, fd], i) => {
        const im = IMOVEIS.find((m) => `${m.lote[0]},${m.lote[1]}` === chave && m.lote[2] % div.length === i);
        const x = x0 + 6 + fx * 88;
        const y = y0 + 6 + fy * 88;
        const w = fw * 88;
        const d = fd * 88;
        let h;
        if (distMar < 170) h = 34 + r() * 80;
        else if (centro) h = 22 + r() * 52;
        else h = 7 + r() * 14;
        if (mata) h = 6 + r() * 6;
        const vizinho = IMOVEIS.some((m) => m.tipo !== 'apartamento' && `${m.lote[0]},${m.lote[1]}` === chave);
        if (vizinho && !im) h = Math.min(h, 9 + r() * 6);   // em volta de uma casa da lista, só casas: ela aparece no voo
        if (im) h = im.tipo === 'casa' ? 15 : im.tipo === 'apartamento' ? Math.max(h, 70) : 0;
        if (mata && !im && r() < 0.4) { arvores.push({ x: x + w / 2, y: y + d / 2, r: 5 + r() * 4 }); return; }
        predios.push({ x, y, w, d, h, im, terreno: im?.tipo === 'terreno', janelas: r() });
      });
    }
  }
  for (const p of predios) if (p.im) p.im.predio = p;
  return { quadras, predios, pracas, arvores };
}
