# Bigode Pet · Atendente com IA no WhatsApp (conceito)

Demo do portfólio: uma conversa de WhatsApp em que a IA (Claude API) tira dúvidas, mostra os horários livres e marca banho e tosa. Ao lado, o painel da loja recebe o agendamento na hora: o card sai da conversa e voa até a vaga na agenda.

Marca fictícia. Sem preço, telefone ou endereço inventados.

## Rodar

```bash
npm install
npm run build
npm start            # http://localhost:8080
```

Em desenvolvimento: `npm start` numa aba e `npm run dev` em outra (porta 5310, com proxy de `/api`).

## Variáveis

| nome | para quê |
|---|---|
| `ANTHROPIC_API_KEY` | liga a IA de verdade. Sem ela, a conversa usa o roteiro local (`src/roteiro.js`). |
| `CLAUDE_MODEL` | opcional; padrão `claude-opus-5-5`. |
| `PORT` | porta do servidor (Railway usa 8080). |

A chave fica só no servidor. Limites contra abuso em `server.js`: 24 mensagens por conversa e 80 por IP por hora; acima disso, ou se a API falhar, a conversa cai no roteiro.

## Endereços

- `/`: a demo.
- `/?video`: quadro 9:16 com conversa e painel juntos, para gravar. `/?video&auto` toca a demonstração sozinha (~20 s).

## Peças

- `src/dados.js`: serviços, horários e agenda inicial (usado pelo navegador e pelo servidor).
- `src/roteiro.js`: respostas de reserva e a conversa da demonstração.
- `src/main.js`: conversa, painel e o voo do card (GSAP).
- `server.js`: entrega o `dist/` e responde `/api/chat` com a Claude API (ferramentas `ver_horarios` e `marcar`).

Publicado no Railway (projeto `portfolio-demos`, serviço `atendente`), por upload da pasta.
