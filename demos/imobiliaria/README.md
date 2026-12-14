# Quadra Imóveis (conceito)

Demo do portfólio: site de imobiliária com busca no mapa. Marca, bairros, imóveis, preços e o mapa são fictícios.
Base: template Vistal da ProfitizeBuild (licença: uso próprio e de clientes; não revender nem publicar o prompt).

- **Hero**: a montagem da Vistal pelos oito agentes, com o letreiro "quadra" atrás do telhado.
- **Busca** (`src/sections/busca.html`, `src/pagina/busca.js`): filtros (comprar/alugar, tipo, quartos, preço), lista e
  pinos em sincronia.
- **Mapa** (`src/mapa/`): cidade gerada por código em `cidade.js` e desenhada em canvas 2D por `mapa.js`, com câmera
  própria. Clicar num imóvel faz o voo: a câmera inclina e gira, os prédios sobem em onda e o imóvel acende com um facho.
  Não usa serviço de mapa (sem chave, sem rede).
- **Ficha** (`ficha.html`, `src/pagina/ficha.js`): galeria (setas, miniaturas, arrastar, teclado) e "Agendar visita
  pelo WhatsApp" com a mensagem pronta. Número em `src/pagina/imoveis.js` (`WHATSAPP`, hoje `[preencher]`: vazio abre
  o WhatsApp para escolher o contato).
- Imóveis: `src/pagina/imoveis.js` (uma fonte só para mapa, lista, ficha e visita).

## Rodar

```bash
npm ci
npm run dev            # http://localhost:5173
```

- `?pronto` abre o hero já montado.
- `?tour` faz o passeio para gravar o vídeo: rola até o mapa, mexe nos filtros, voa até a Casa Ardósia e passa as fotos.
- `#imovel-ardosia` (ou outro id) abre direto na ficha.

## Publicar

`npm run build` gera o `dist/`; `npm start` serve o `dist/` com `server.mjs` (é o que roda no Railway, serviço
`imobiliaria` do projeto `portfolio-demos`).
