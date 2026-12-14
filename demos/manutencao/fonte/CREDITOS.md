# Imagens

## Escavadeira (giro, agenda e fecho)
Modelo 3D genérico feito em código (three.js), sem logo nem nome de fabricante; pintura no estilo da linha SANY
(vermelho com cinza escuro). Fonte em `fonte/escavadeira/`:
- `cena.html`: o modelo, a luz de estúdio e o giro (30° → 148°, devagar perto do perfil); `renderFrame(q)` devolve o
  PNG do quadro e a posição das peças (caçamba, cilindro, motor) para os marcadores.
- `render.cjs`: abre a cena no Chromium do Playwright e grava os 121 quadros (`node render.cjs <saida> 2 all "dist=17.5&elev=6&oy=0.02"`,
  com um servidor estático na pasta da cena e o three.js instalado ao lado: `npm i -E three@0.170.0`).
- `empacotar.py`: reduz para 1600 × 901, grava WebP com alfa e o `manifest.json` (`box` por quadro e a curva `cum`
  pelo ângulo); as coordenadas dos marcadores saem em `spots.json` e vão para `SPOTS` em `src/motion/giro.js`.

## Fotos da fita (Pexels, licença livre para uso comercial)
Originais em `https://images.pexels.com/photos/<ID>/pexels-photo-<ID>.jpeg`, salvos como `px-<ID>.jpg` fora do repositório;
`python3 fonte/fotos.py <pasta>` refaz os WebP.

| arquivo | ID | página |
|---|---|---|
| `detalhe-esteira.webp` | 1139553 | https://www.pexels.com/photo/black-and-red-heavy-equipment-near-gray-rock-1139553/ |
| `detalhe-solda.webp` | 41058214 | https://www.pexels.com/photo/industrial-worker-welding-heavy-machinery-41058214/ |
| `detalhe-radiador.webp` | 7541358 | https://www.pexels.com/photo/person-fixing-the-engine-air-filter-of-a-truck-7541358/ |
| `detalhe-eletrica.webp` | 35290678 | https://www.pexels.com/photo/technician-repairs-industrial-equipment-in-workshop-35290678/ |
