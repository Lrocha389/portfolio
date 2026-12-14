// O mapa: a cidade de cidade.js desenhada num <canvas> 2D com uma câmera em perspectiva própria (alvo, zoom,
// inclinação e giro) e os pinos dos imóveis em HTML por cima, presos ao telhado de cada um.
// O momento forte: `voa(id)` inclina a câmera, gira, aproxima e os prédios sobem em onda a partir do imóvel, que
// acende na luz quente. `volta()` desfaz tudo e os prédios baixam de fora para dentro.
// Nada de serviço de mapa: funciona sem chave, sem rede e sempre igual (bom para gravar).
import { gsap } from 'gsap';
import { geraCidade, LARGURA, ALTURA, costa, BAIRROS } from './cidade.js';

const COR = {
  rua: '#1a2231',
  quadra: '#111824',
  praca: '#102019',
  morro: '#0f1d17',
  arvore: '#1d3a2b',
  mar: '#070d17',
  marLinha: 'rgba(110, 160, 230, 0.07)',
  areia: 'rgba(214, 190, 150, 0.16)',
  rotulo: 'rgba(255, 255, 255, 0.22)',
  rotuloMar: 'rgba(120, 170, 235, 0.28)',
  quente: [255, 179, 92],
};
const BASE = 0.32;          // altura dos prédios na vista geral (o voo leva a 1)
const VISAO = { pitch: 0.5, bearing: 0 };
const VOO = { pitch: 0.92, bearing: -0.55, zoom: 2.3 };
const LUZ = [-0.55, -0.8];  // de onde vem a luz no chão (lado iluminado das fachadas)

export function mapa(raiz, { aoEscolher } = {}) {
  const tela = raiz.querySelector('canvas');
  const ctx = tela.getContext('2d');
  const camadaPinos = raiz.querySelector('.mapa__pinos');
  const cidade = geraCidade();
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // câmera: x, y = ponto do chão no centro; zoom em px por metro; onda = prédios subindo a partir do alvo
  const cam = { x: LARGURA / 2, y: ALTURA / 2, zoom: 1, pitch: VISAO.pitch, bearing: 0, onda: 0, ox: 0, oy: 0, brilho: 0 };
  const alvo = { x: 0, y: 0 };
  let W = 0;
  let H = 0;
  let dpr = 1;
  let ativo = null;
  let sujo = true;
  let geral = 1;              // zoom da vista geral (cabe a cidade)
  let deslocaFicha = 0;       // quanto a ficha aberta tapa do lado direito

  // o meio da vista geral: no celular a câmera desce para a cidade subir na tela
  const centro = () => (W < 600 ? { x: LARGURA * 0.56, y: ALTURA * 0.68 } : { x: LARGURA / 2, y: ALTURA * 0.56 });

  // ---- projeção -------------------------------------------------------------------------------------------------
  let cb; let sb; let cp; let sp; let D;
  const prepara = () => {
    cb = Math.cos(cam.bearing); sb = Math.sin(cam.bearing);
    cp = Math.cos(cam.pitch); sp = Math.sin(cam.pitch);
    D = (H * 2.6) / cam.zoom;      // distância da câmera em metros: perspectiva constante na tela
  };
  // devolve [x, y, escala, profundidade]
  const projeta = (x, y, z = 0) => {
    const dx = x - cam.x;
    const dy = y - cam.y;
    const rx = dx * cb - dy * sb;
    const ry = dx * sb + dy * cb;
    const prof = -ry * sp - z * cp;
    const yv = ry * cp - z * sp;
    const s = D / (D + prof);
    return [W / 2 + cam.ox + rx * cam.zoom * s, H * 0.54 + cam.oy + yv * cam.zoom * s, s, prof];
  };

  const poligono = (pts) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  };
  const retangulo = (x, y, w, d, z = 0) => [projeta(x, y, z), projeta(x + w, y, z), projeta(x + w, y + d, z), projeta(x, y + d, z)];

  // altura de cada prédio: a onda sobe do alvo para fora
  const fator = (p) => {
    if (cam.onda <= 0) return BASE;
    const dist = Math.hypot(p.x + p.w / 2 - alvo.x, p.y + p.d / 2 - alvo.y);
    const k = Math.min(1, Math.max(0, (cam.onda * 2200 - dist) / 260));
    const suave = k * k * (3 - 2 * k);
    return BASE + (1 - BASE) * suave;
  };

  const mistura = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = (c, a = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;

  // ---- desenho --------------------------------------------------------------------------------------------------
  function desenha() {
    sujo = false;
    prepara();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = COR.mar;
    ctx.fillRect(0, 0, W, H);

    // terra (a cor da rua: as quadras por cima deixam as ruas aparecendo)
    const margem = 600;
    const terra = [projeta(-margem, -margem), projeta(LARGURA + margem, -margem)];
    for (let x = LARGURA + margem; x >= -margem; x -= 40) terra.push(projeta(x, costa(x)));
    poligono(terra);
    ctx.fillStyle = COR.rua;
    ctx.fill();

    // areia na linha da costa e as ondas
    ctx.beginPath();
    for (let x = -margem, i = 0; x <= LARGURA + margem; x += 40, i++) {
      const [px, py] = projeta(x, costa(x) - 4);
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.lineWidth = Math.max(2, 10 * cam.zoom);
    ctx.strokeStyle = COR.areia;
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = COR.marLinha;
    for (let o = 40; o < 520; o += 46) {
      ctx.beginPath();
      for (let x = -margem, i = 0; x <= LARGURA + margem; x += 60, i++) {
        const [px, py] = projeta(x, costa(x) + o + Math.sin(x / 90 + o) * 6);
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.stroke();
    }

    // chão: quadras e praças
    ctx.fillStyle = COR.quadra;
    for (const q of cidade.quadras) { poligono(retangulo(q.x, q.y, q.w, q.d)); ctx.fill(); }
    for (const q of cidade.pracas) {
      ctx.fillStyle = q.morro ? COR.morro : COR.praca;
      poligono(retangulo(q.x, q.y, q.w, q.d));
      ctx.fill();
    }
    ctx.fillStyle = COR.arvore;
    for (const a of cidade.arvores) {
      const [x, y, s] = projeta(a.x, a.y, 2);
      ctx.beginPath();
      ctx.ellipse(x, y, a.r * cam.zoom * s, a.r * cam.zoom * s * (0.45 + 0.55 * cp), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // nomes dos bairros no chão
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const b of BAIRROS) {
      const [x, y, s] = projeta(b.x, b.y);
      const corpo = Math.max(9, Math.min(15, 11 * cam.zoom * s));
      ctx.font = `500 ${corpo}px "Geist Mono Variable", ui-monospace, monospace`;
      ctx.fillStyle = b.mar ? COR.rotuloMar : COR.rotulo;
      ctx.fillText(b.nome.split('').join(' '), x, y);
    }

    // anel no chão do imóvel escolhido
    if (ativo && cam.brilho > 0.01) {
      const p = ativo.predio;
      const cx = p.x + p.w / 2;
      const cy = p.y + p.d / 2;
      for (let k = 0; k < 2; k++) {
        const raio = 46 + k * 34;
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const a = (i / 48) * Math.PI * 2;
          const [x, y] = projeta(cx + Math.cos(a) * raio, cy + Math.sin(a) * raio);
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.strokeStyle = rgb(COR.quente, (0.5 - k * 0.25) * cam.brilho);
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // prédios, do mais longe para o mais perto
    const fila = [];
    for (const p of cidade.predios) {
      const prof = projeta(p.x + p.w / 2, p.y + p.d / 2)[3];
      fila.push([prof, p]);
    }
    fila.sort((a, b) => b[0] - a[0]);
    for (const [, p] of fila) predio(p);
    if (ativo && cam.brilho > 0.01) farol(ativo.predio);
  }

  // o facho de luz que sobe do imóvel escolhido
  function farol(p) {
    const cx = p.x + p.w / 2;
    const cy = p.y + p.d / 2;
    const h = p.h * fator(p);
    const [x1, y1] = projeta(cx, cy, h);
    const [x2, y2] = projeta(cx, cy, h + 150);
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, rgb(COR.quente, 0.85 * cam.brilho));
    g.addColorStop(1, rgb(COR.quente, 0));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = g;
    ctx.lineCap = 'round';
    ctx.shadowColor = rgb(COR.quente, 0.8);
    ctx.shadowBlur = 24;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function predio(p) {
    const eh = ativo && p.im === ativo;
    const quente = eh ? cam.brilho : 0;
    if (p.terreno) {
      // terreno: só a demarcação no chão
      const pts = retangulo(p.x, p.y, p.w, p.d, 0.5);
      poligono(pts);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = rgb(mistura([150, 170, 200], COR.quente, quente), 0.7);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = rgb(COR.quente, 0.12 * quente);
      ctx.fill();
      return;
    }
    const h = p.h * fator(p);
    // perto demais da câmera: não desenha (evita a parede que tapa a tela)
    if (projeta(p.x + p.w / 2, p.y + p.d / 2, h)[2] > 2.2) return;
    const b = retangulo(p.x, p.y, p.w, p.d);
    const t = retangulo(p.x, p.y, p.w, p.d, h);
    // as quatro fachadas: só as viradas para a câmera (área com sinal na tela)
    const normais = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const area = (b[j][0] - b[i][0]) * (t[i][1] - b[i][1]) - (b[j][1] - b[i][1]) * (t[i][0] - b[i][0]);
      if (area >= 0) continue;
      const luz = 0.55 + 0.45 * Math.max(0, -(normais[i][0] * LUZ[0] + normais[i][1] * LUZ[1]));
      const base = [24 + 22 * luz, 31 + 26 * luz, 46 + 32 * luz].map(Math.round);
      const cor = mistura(base, mistura(COR.quente, [120, 70, 30], 0.35), quente * 0.85);
      poligono([b[i], b[j], t[j], t[i]]);
      ctx.fillStyle = rgb(cor);
      ctx.fill();
      // janelas acesas nos prédios altos: faixas finas a cada andar
      if (p.h > 30 && h > 8) {
        const andares = Math.floor(h / 9);
        ctx.strokeStyle = rgb(COR.quente, (0.1 + 0.14 * p.janelas) * (1 - quente) + 0.5 * quente);
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = 1; k <= andares; k++) {
          const f = (k * 9) / h;
          const a1 = [b[i][0] + (t[i][0] - b[i][0]) * f, b[i][1] + (t[i][1] - b[i][1]) * f];
          const a2 = [b[j][0] + (t[j][0] - b[j][0]) * f, b[j][1] + (t[j][1] - b[j][1]) * f];
          ctx.moveTo(a1[0] + (a2[0] - a1[0]) * 0.12, a1[1] + (a2[1] - a1[1]) * 0.12);
          ctx.lineTo(a1[0] + (a2[0] - a1[0]) * 0.88, a1[1] + (a2[1] - a1[1]) * 0.88);
        }
        ctx.stroke();
      }
    }
    // telhado
    poligono(t);
    ctx.fillStyle = rgb(mistura([46, 58, 80], COR.quente, quente));
    if (eh && quente > 0.05) { ctx.shadowColor = rgb(COR.quente, 0.9); ctx.shadowBlur = 30 * quente; }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.stroke();
  }

  // ---- pinos ----------------------------------------------------------------------------------------------------
  const pinos = new Map();
  function posicionaPinos() {
    for (const [im, el] of pinos) {
      const p = im.predio;
      const [x, y] = projeta(p.x + p.w / 2, p.y + p.d / 2, p.h * fator(p));
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  }
  function pino(im, html) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'pino';
    el.dataset.id = im.id;
    el.innerHTML = html;
    el.addEventListener('click', () => aoEscolher?.(im.id));
    camadaPinos.append(el);
    pinos.set(im, el);
    return el;
  }

  // ---- laço -----------------------------------------------------------------------------------------------------
  gsap.ticker.add(() => {
    if (!sujo) return;
    desenha();
    posicionaPinos();
  });
  const pede = () => { sujo = true; };

  function mede() {
    const r = raiz.getBoundingClientRect();
    W = r.width;
    H = r.height;
    dpr = Math.min(devicePixelRatio || 1, 2);
    tela.width = Math.round(W * dpr);
    tela.height = Math.round(H * dpr);
    // a cidade inteira cabe, com folga
    // no celular a cidade passa das bordas (os pinos do meio ficam grandes o bastante para o dedo)
    geral = W < 600 ? W / (LARGURA * 0.6) : Math.min(W / (LARGURA * 0.92), H / (ALTURA * 0.82));
    if (!ativo) { cam.zoom = geral; cam.ox = 0; Object.assign(cam, centro()); }
    else cam.ox = -deslocaFicha / 2;
    pede();
  }
  new ResizeObserver(mede).observe(raiz);
  mede();

  // ---- arrastar (mouse) e zoom pelos botões ----------------------------------------------------------------------
  let arrasto = null;
  tela.addEventListener('pointerdown', (e) => {
    if (ativo) return;
    // no toque só arrasta para o lado: o vertical continua rolando a página (touch-action: pan-y)
    arrasto = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, toque: e.pointerType !== 'mouse' };
    tela.setPointerCapture(e.pointerId);
    raiz.classList.add('arrastando');
  });
  tela.addEventListener('pointermove', (e) => {
    if (!arrasto) return;
    const dx = (e.clientX - arrasto.x) / cam.zoom;
    const dy = arrasto.toque ? 0 : (e.clientY - arrasto.y) / (cam.zoom * Math.max(0.4, Math.cos(cam.pitch)));
    cam.x = Math.min(LARGURA, Math.max(0, arrasto.cx - (dx * cb + dy * sb)));
    cam.y = Math.min(ALTURA, Math.max(0, arrasto.cy - (-dx * sb + dy * cb)));
    pede();
  });
  const solta = () => { arrasto = null; raiz.classList.remove('arrastando'); };
  tela.addEventListener('pointerup', solta);
  tela.addEventListener('pointercancel', solta);

  const dur = (s) => (reduz ? 0 : s);
  const vaiPara = (props, s, ease = 'power3.inOut') => gsap.to(cam, { ...props, duration: dur(s), ease, overwrite: 'auto', onUpdate: pede });

  return {
    pino,
    pinos,
    zoom(k) {
      if (ativo) return;
      vaiPara({ zoom: Math.min(geral * 3, Math.max(geral * 0.8, cam.zoom * k)) }, 0.5, 'power2.out');
    },
    centra() {
      if (ativo) return;
      vaiPara({ ...centro(), zoom: geral, ...VISAO }, 0.8);
    },
    // o voo até o imóvel: a câmera inclina, gira e aproxima; os prédios sobem em onda; o imóvel acende
    // ficha: quanto a ficha tapa à direita (px); acima: quanto ela tapa embaixo (celular)
    voa(im, ficha = 0, acima = 0) {
      ativo = im;
      deslocaFicha = ficha;
      const p = im.predio;
      alvo.x = p.x + p.w / 2;
      alvo.y = p.y + p.d / 2;
      raiz.classList.add('voando');
      const tl = gsap.timeline({ onUpdate: pede });
      tl.to(cam, {
        x: alvo.x, y: alvo.y, zoom: geral * VOO.zoom, pitch: VOO.pitch, bearing: VOO.bearing,
        ox: -ficha / 2, oy: -acima, duration: dur(2.2), ease: 'power3.inOut', overwrite: 'auto',
      }, 0);
      tl.fromTo(cam, { onda: 0 }, { onda: 1, duration: dur(2.4), ease: 'power2.inOut' }, dur(0.35));
      tl.to(cam, { brilho: 1, duration: dur(0.9), ease: 'power2.out' }, dur(1.3));
      return tl;
    },
    volta() {
      if (!ativo) return;
      const tl = gsap.timeline({ onUpdate: pede, onComplete: () => { ativo = null; raiz.classList.remove('voando'); pede(); } });
      tl.to(cam, { brilho: 0, duration: dur(0.4) }, 0);
      tl.to(cam, { onda: 0, duration: dur(1.4), ease: 'power2.inOut' }, 0);
      tl.to(cam, { ...centro(), zoom: geral, ox: 0, oy: 0, ...VISAO, duration: dur(1.6), ease: 'power3.inOut', overwrite: 'auto' }, dur(0.1));
      return tl;
    },
    redesenha: pede,
  };
}
