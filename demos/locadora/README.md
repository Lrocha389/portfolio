# Valdemir Cândido Locações (conceito)

Demo do portfólio: o site e o sistema de uma locadora de máquinas leves, pesadas e agrícolas.
Máquinas, clientes e valores são **de exemplo**; telefone, endereço e CNPJ ficam `[preencher]`.
Base: template Prado da ProfitizeBuild (licença: uso próprio e de clientes; não revender nem publicar o prompt).

## O que a página mostra
- **Hero**: o painel da locadora em HTML de verdade, escondido atrás das colinas. Ao abrir, chega uma reserva
  pelo site (Construtora Leme, miniescavadeira, 3 diárias); rolando, as colinas descem e a retroescavadeira volta ao pátio.
- **Três cards** (`produto.html`, `motion/widgets.js`): reserva com contrato anexado, vistoria de saída que libera o
  rolo compactador (o painel do topo muda junto) e a revisão por horímetro.
- **Frota** (`frota.html`, `motion/frota.js`): 12 máquinas em três linhas, com filtro; o botão de cada uma leva ao formulário.
- **Reservar** (`reserva.html`, `motion/reserva.js`): orçamento na hora (a cada 7 dias, paga 5) e a reserva cai no
  painel do topo (`vc:reservou` → `motion/painel.js`).
- **Fecho**: pedido de orçamento pelo WhatsApp (só demonstração, não envia nada) e o rodapé de vidro.

Dados num lugar só: `src/dados.js` (frota, diárias, regra do orçamento e a reserva que atravessa a página).

## Rodar

```bash
npm install
npm run dev          # http://localhost:5320
npm run build
npm start            # serve o dist/ com server.mjs (Railway)
```

Conferir a 1456 × 840 e a 390 × 844: a reserva chega ~2 s depois de abrir; rolar até o painel inteiro devolve a retro;
o filtro da frota, o "Reservar" de cada máquina, o formulário (vazio dá erro) e o "Ver no painel ↑".

## Fotos
Reais, do Pexels (créditos e IDs em `fonte/CREDITOS.md`; `fonte/fotos.py` recorta e converte).
