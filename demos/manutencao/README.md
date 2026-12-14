# MI MANUTENÇÕES (conceito)

Demo do portfólio: o site de uma oficina de manutenção de escavadeiras e da linha pesada, com foco em máquinas SANY.
Telefone, e-mail, redes, cidade, prazos e valores ficam `[preencher]`; a ordem de serviço é um exemplo ilustrativo.
Base: template M4 Competition da ProfitizeBuild (licença: uso próprio e de clientes; não revender nem publicar o prompt).
Sem logo de fabricante: o rodapé avisa que é demonstração, sem vínculo com a SANY.

## O que a página mostra
- **Loader**: conta-giros de diesel (0 → 2.200 rpm) que segue o carregamento dos quadros; no corte, a faixa de luz e os painéis.
- **Giro** (`src/motion/giro.js`): a escavadeira 3D presa ao palco gira com o scroll (frente → perfil → traseira) na frente
  de MANUTENÇÃO → HIDRÁULICA → MOTOR (celular: MI → ÓLEO → MOTOR), com marcadores na caçamba, no cilindro da lança e no
  motor, HUD de giro e blocos que passam com a página.
- **O serviço**: parágrafo que acende palavra a palavra.
- **Na oficina**: fita presa com quatro fotos que abrem por uma fenda de luz.
- **O processo**: 01–04 em odômetro e a ordem de serviço que se decodifica.
- **Agenda**: o giro desfocado atrás do card de vidro; dia, horário e local montam a mensagem do WhatsApp
  (sem número: o WhatsApp pede o contato até o telefone ser preenchido em `src/motion/sections.js`).
- **Fecho**: a máquina volta para a frente enquanto "MÁQUINA PARADA É OBRA PARADA." entra; o rodapé sobe por cima.

## Rodar

```bash
npm install
npm run dev          # http://localhost:5330
npm run build
npm start            # serve o dist/ com server.mjs (Railway)
```

Conferir a 1456 × 840 e a 390 × 844, com e sem movimento reduzido. Imagens e o modelo 3D: `fonte/CREDITOS.md`.
