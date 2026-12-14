# Lupa · o painel que responde

Conceito de portfólio. O dono do Empório Sereno (mercearia fictícia) pergunta em português, a Claude API transforma a pergunta numa consulta SQL e o painel responde com número, frase e gráfico. A base de vendas é gerada por código (`dados.js`, semente fixa, 400 dias até hoje).

- `server.js`: servidor Node sem framework. `GET /api/resumo` (cartões do topo e sugestões) e `POST /api/perguntar` (`{ pergunta }` vai para a Claude API; `{ id }` usa uma pergunta pronta).
- `prontas.js`: oito perguntas com SQL escrito à mão. Respondem sem chave e alimentam o modo roteiro.
- `public/`: a tela (HTML, CSS e JS puros). A estrutura do painel segue a seção "painel" da template Prado (ProfitizeBuild), no escuro da marca LR. Os cartões do topo (`metric.js`) são o componente Progress Metric Card (ProfitizeBuild) levado de React para JS puro.

## Rodar

```bash
cd demos/lupa
npm install
npm run dev          # http://localhost:5310
```

Sem `ANTHROPIC_API_KEY`, só as perguntas sugeridas respondem. Com a chave, qualquer pergunta vai para o modelo `claude-haiku-5-5` (troque com `LUPA_MODELO`). A consulta roda numa conexão SQLite só de leitura, só aceita `SELECT`/`WITH` e cada IP tem até 40 perguntas por hora.

## Vídeo

`/?roteiro` esconde a capa e faz três perguntas sozinho (vendas da semana, produto parado, canal que mais cresceu), cerca de 24 s. Grave no celular, em pé.

## Deploy

Serviço `lupa` no projeto `portfolio-demos` do Railway (Railpack, `npm start`). Requer Node 22.13 ou mais novo (usa `node:sqlite`).
