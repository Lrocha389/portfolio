// Peças desenhadas em SVG (quadro 400 x 440), no estilo da ficha técnica da confecção. A cor e a estampa trocam na hora.
const ESTAMPAS = {
  viela: (c) => `<g fill="${c}" font-family="Shoulders" font-weight="900" text-anchor="middle"><text x="200" y="190" font-size="74" textLength="128" lengthAdjust="spacingAndGlyphs">VIELA</text><text x="200" y="214" font-size="20" textLength="128" lengthAdjust="spacingAndGlyphs">ENTRADA PELOS FUNDOS</text></g>`,
  mapa: (c) => `<g fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><path d="M142 150H190V196H168V262M190 172H232V150M232 172V226H258M168 226H204V262H244V248M142 196H168"/><circle cx="258" cy="226" r="8" fill="${c}"/></g>`,
  poste: (c) => `<g transform="translate(200 0)"><path d="M-46 258L-14 168H22L62 258Z" fill="${c}" opacity=".9"/><path d="M-60 262V150Q-60 138 -48 138H-6" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/><path d="M-18 160L-12 138H20L26 160Z" fill="${c}"/></g>`,
  nada: () => '',
};
const COSTURA = 'fill="none" stroke="#000" stroke-opacity=".38" stroke-width="2" stroke-dasharray="5 4"';
const LINHA = 'fill="none" stroke="#000" stroke-opacity=".5" stroke-width="2.5" stroke-linecap="round"';
const DOBRA = 'fill="#000" fill-opacity=".14"';

const MOLDES = {
  camiseta: (c, e, ce) => `
    <path d="M148 62C166 82 234 82 252 62L304 82C322 90 334 104 341 122L372 204L306 226L298 196V392H102V196L94 226L28 204L59 122C66 104 78 90 96 82Z" fill="${c}"/>
    <path d="M102 196C112 260 108 330 124 392H102ZM298 196C286 250 294 330 270 392H298Z" ${DOBRA}/>
    <path d="M148 62C166 82 234 82 252 62L262 66C240 98 160 98 138 66Z" fill="#000" fill-opacity=".22"/>
    <path d="M102 196L96 128M298 196L304 128" ${LINHA}/><path d="M102 382H298M35 194L97 215M365 194L303 215" ${COSTURA}/>${ESTAMPAS[e](ce)}`,
  moletom: (c, e, ce) => `
    <path d="M142 92L96 108C76 116 66 130 60 152L30 356L82 366L106 226V396H294V226L318 366L370 356L340 152C334 130 324 116 304 108L258 92Z" fill="${c}"/>
    <path d="M142 96C132 40 164 22 200 22S268 40 258 96C240 126 160 126 142 96Z" fill="${c}"/><path d="M160 92C152 54 172 42 200 42S248 54 240 92C226 112 174 112 160 92Z" fill="#000" fill-opacity=".42"/>
    <path d="M106 226C120 290 112 340 126 396H106ZM294 226C280 290 290 340 272 396H294ZM60 152L30 356L48 359L80 190Z" ${DOBRA}/>
    <path d="M142 96C160 126 240 126 258 96M106 226L100 150M294 226L300 150" ${LINHA}/>
    <path d="M148 372L164 302H236L252 372Z" fill="#000" fill-opacity=".1" stroke="#000" stroke-opacity=".45" stroke-width="2.5"/>
    <path d="M106 374H294M34 332L86 341M366 332L314 341" ${COSTURA}/><path d="M178 110L174 176M222 110L227 168" fill="none" stroke="${ce}" stroke-width="5" stroke-linecap="round"/><g transform="translate(40 40) scale(.8)">${ESTAMPAS[e](ce)}</g>`,
  calca: (c) => `
    <path d="M124 34H276L298 214L304 414H222L204 170H196L178 414H96L102 214Z" fill="${c}"/><path d="M124 34H276L279 60H121Z" fill="#000" fill-opacity=".18"/>
    <path d="M96 414C112 330 104 280 122 214L132 414ZM222 414C236 350 226 260 214 200L244 414Z" ${DOBRA}/>
    <path d="M200 60V170M121 60H279M128 64C132 100 124 112 112 122M272 64C268 100 276 112 288 122" ${LINHA}/>
    <path d="M97 224H152V304H94ZM303 224H248V304H306Z" fill="${c}"/><path d="M97 224H152V304H94ZM303 224H248V304H306Z" fill="#000" fill-opacity=".12" stroke="#000" stroke-opacity=".5" stroke-width="2.5"/>
    <path d="M96 224H153V246H95ZM304 224H247V246H305Z" fill="#000" fill-opacity=".16"/><circle cx="124" cy="238" r="4"/><circle cx="276" cy="238" r="4"/>
    <path d="M97 402H178M222 402H303" ${COSTURA}/><path d="M150 32V62M250 32V62M184 32V62M216 32V62" stroke="#000" stroke-opacity=".45" stroke-width="6"/>`,
  bone: (c, e, ce) => `
    <path d="M86 268C80 158 134 112 200 112S320 158 314 268Z" fill="${c}"/><path d="M86 268C80 158 134 112 200 112C156 130 136 190 138 268Z" ${DOBRA}/>
    <path d="M200 112C176 150 166 210 168 268M200 112C224 150 234 210 232 268" ${LINHA}/><circle cx="200" cy="110" r="9" fill="${c}" stroke="#000" stroke-opacity=".5" stroke-width="2.5"/>
    <path d="M78 262C140 238 260 238 322 262C352 290 346 316 330 324C270 292 130 292 70 324C54 316 48 290 78 262Z" fill="${c}"/><path d="M78 262C140 238 260 238 322 262C352 290 346 316 330 324C270 292 130 292 70 324C54 316 48 290 78 262Z" fill="#000" fill-opacity=".2"/>
    <path d="M74 308C136 280 264 280 326 308M80 290C140 264 260 264 320 290" ${COSTURA}/><text x="200" y="226" font-family="Shoulders" font-weight="900" font-size="62" text-anchor="middle" fill="${ce}">V</text>`,
  cortavento: (c, e, ce) => `
    <path d="M150 76L98 98C78 106 68 122 62 144L32 350L84 362L108 222V384H292V222L316 362L368 350L338 144C332 122 322 106 302 98L250 76Z" fill="${c}"/>
    <path d="M98 98C78 106 68 122 62 144L52 210L108 222V190L200 160L292 190V222L348 210L338 144C332 122 322 106 302 98L250 76H150Z" fill="${ce}"/>
    <path d="M150 78L156 38H244L250 78C230 96 170 96 150 78Z" fill="${c}"/><path d="M156 38H244L247 58H153Z" fill="#000" fill-opacity=".25"/>
    <path d="M108 222C120 280 114 340 128 384H108ZM292 222C280 280 288 340 270 384H292Z" ${DOBRA}/>
    <path d="M200 44V384" stroke="#0a1719" stroke-width="7"/><path d="M200 44V384" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-dasharray="3 3"/>
    <path d="M108 190L200 160L292 190M128 276L160 322M272 276L240 322" ${LINHA}/><path d="M108 370H292M36 330L88 341M364 330L312 341" ${COSTURA}/>
    <text x="246" y="246" font-family="Shoulders" font-weight="900" font-size="26" text-anchor="middle" fill="${ce}">VIELA</text>`,
};
export const desenho = (tipo, cor, estampa = 'nada', corEstampa = '#fff') => MOLDES[tipo](cor, estampa, corEstampa);
export const roupa = (...a) => `<svg viewBox="0 0 400 440" aria-hidden="true">${desenho(...a)}</svg>`;

// onde cada medida é desenhada sobre a peça: [x1, y1, x2, y2]
const COTAS = {
  camiseta: { largura: [102, 278, 298, 278], altura: [128, 72, 128, 392], manga: [304, 82, 372, 204] },
  moletom: { largura: [106, 278, 294, 278], altura: [122, 100, 122, 396], manga: [304, 108, 370, 356] },
  calca: { cintura: [124, 22, 276, 22], altura: [318, 34, 318, 414], barra: [96, 428, 178, 428] },
  bone: { circunferência: [84, 96, 316, 96], aba: [340, 262, 340, 324] },
};
export function cotas(tipo, medidas) {
  return Object.entries(COTAS[tipo]).map(([nome, [x1, y1, x2, y2]]) => {
    const a = Math.atan2(y2 - y1, x2 - x1), dx = Math.sin(a) * 7, dy = -Math.cos(a) * 7, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const texto = `${medidas[nome]} cm`, w = texto.length * 8.6 + 14;
    const linha = `M${x1} ${y1}L${x2} ${y2}M${x1 - dx} ${y1 - dy}L${x1 + dx} ${y1 + dy}M${x2 - dx} ${y2 - dy}L${x2 + dx} ${y2 + dy}`;
    return `<g class="cota"><path class="cota__sombra" d="${linha}"/><path d="${linha}"/><rect x="${mx - w / 2}" y="${my - 14}" width="${w}" height="28" rx="4"/><text x="${mx}" y="${my + 6}">${texto}</text></g>`;
  }).join('');
}
