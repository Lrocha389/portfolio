// Lupa: servidor da demo. Serve a página, responde /api/resumo (os cartões do topo) e /api/perguntar.
// A pergunta livre vai para a Claude API, que devolve a consulta SQL e como mostrar a resposta; o servidor
// roda a consulta numa conexão só de leitura. Sem ANTHROPIC_API_KEY, só as perguntas prontas respondem.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import { criaBase, agora, ESQUEMA } from './dados.js';
import { PRONTAS, achaPronta } from './prontas.js';

const AQUI = fileURLToPath(new URL('.', import.meta.url));
const PUBLICO = join(AQUI, 'public');
const PORTA = Number(process.env.PORT) || 5310;
const MODELO = process.env.LUPA_MODELO || 'claude-haiku-5-5';
const temChave = Boolean(process.env.ANTHROPIC_API_KEY);
const claude = temChave ? new Anthropic() : null;

// a base é refeita na partida e a cada virada de dia, para as datas andarem com o calendário
let base = criaBase(join(tmpdir(), 'lupa.db'));
let diaDaBase = agora().iso;
function db() {
  const hoje = agora().iso;
  if (hoje !== diaDaBase) { base.close(); base = criaBase(join(tmpdir(), 'lupa.db')); diaDaBase = hoje; cache.clear(); }
  return base;
}

// ---------- SQL só de leitura ----------
function roda(sql) {
  const limpo = sql.trim().replace(/;\s*$/, '');
  if (!/^(select|with)\b/i.test(limpo) || limpo.includes(';')) throw new Error('Só consultas de leitura.');
  const linhas = db().prepare(`SELECT * FROM (${limpo}) LIMIT 40`).all();
  if (!linhas.length) return [];
  if (!('rotulo' in linhas[0]) || !('valor' in linhas[0])) throw new Error('A consulta precisa devolver as colunas rotulo e valor.');
  return linhas.map(l => ({ rotulo: String(l.rotulo ?? '—'), valor: Number(l.valor) || 0 }));
}

// ---------- Claude ----------
const Resposta = z.object({
  possivel: z.boolean().describe('false se a pergunta não tem a ver com as vendas da loja ou não dá para responder com a base'),
  titulo: z.string().describe('título curto do gráfico, em português'),
  sql: z.string().describe('uma única consulta SQLite SELECT (ou WITH) que devolve as colunas rotulo e valor'),
  grafico: z.enum(['linha', 'barras', 'ranking']),
  formato: z.enum(['reais', 'unidades', 'pedidos', 'dias', 'percentual']),
  destaque: z.enum(['total', 'maior', 'menor', 'ultimo', 'primeiro']),
  frase: z.string().describe('resposta em uma ou duas frases curtas, com os marcadores {valor}, {rotulo}, {maior_rotulo}, {menor_rotulo} ou {total} no lugar dos números'),
});

const SISTEMA = `Você é a Lupa, o painel de vendas do Empório Sereno, uma mercearia fina. O dono pergunta em português e você transforma a pergunta numa consulta SQL e diz como mostrar a resposta.

${ESQUEMA}

Regras da consulta:
- Uma única consulta SQLite de leitura (SELECT ou WITH), sem ponto e vírgula no meio.
- Devolva exatamente duas colunas: rotulo (texto curto, em português) e valor (número). No máximo 31 linhas.
- Use datas literais a partir de "hoje" (dado na mensagem), com date('AAAA-MM-DD', '-7 days') e afins. Hoje ainda está em andamento: "última semana" = os 7 dias antes de hoje (de -7 a -1 dia); "últimos 12 meses" = os 12 meses fechados antes do mês atual; "este mês" = do dia 1 até hoje; "hoje" = só a data de hoje.
- Faturamento sai de pedidos.valor_total; por produto ou categoria, some itens.valor.
- Rótulos de dia no formato 'sáb 12/12'; de mês, 'dez/26'; de produto, o nome.

Como mostrar:
- grafico: linha para série no tempo longa (meses, mais de 10 pontos); barras para dias, horas ou poucas categorias em ordem natural; ranking para listas ordenadas de produtos, categorias ou canais (ordene do maior para o menor).
- destaque: total quando a pergunta pede uma soma ("quanto vendi"); maior/menor quando pede o campeão ou o pior; ultimo quando pede o valor mais recente.
- formato: reais, unidades, pedidos, dias ou percentual (valor 23.5 = 23,5%).
- frase: tom direto de quem fala com o dono, sem jargão, com os marcadores {valor} (o número em destaque), {rotulo} (o rótulo da linha em destaque), {maior_rotulo}, {menor_rotulo}, {total}. Nunca escreva números na frase: use os marcadores.
- Se a pergunta não for sobre as vendas da loja, possivel = false, sql = "SELECT 'x' AS rotulo, 0 AS valor" e a frase explica com gentileza o que dá para perguntar.`;

async function perguntaClaude(pergunta, erroAnterior) {
  const h = agora();
  const dias = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  let conteudo = `Hoje é ${h.iso} (${dias[h.semana]}), ${h.hora}h.\nPergunta do dono: ${pergunta}`;
  if (erroAnterior) conteudo += `\n\nA consulta anterior deu erro: ${erroAnterior.erro}\nConsulta: ${erroAnterior.sql}\nCorrija.`;
  const msg = await claude.messages.parse({
    model: MODELO,
    max_tokens: 2000,
    system: SISTEMA,
    output_config: { effort: 'low', format: zodOutputFormat(Resposta) },
    messages: [{ role: 'user', content: conteudo }],
  });
  if (msg.stop_reason === 'refusal' || !msg.parsed_output) throw new Error('sem resposta');
  return msg.parsed_output;
}

// ---------- respostas ----------
const cache = new Map();
const pacote = (r, linhas, origem) => ({
  titulo: r.titulo, sql: r.sql, grafico: r.grafico, formato: r.formato, destaque: r.destaque, frase: r.frase,
  linhas, origem, possivel: r.possivel !== false,
});

function pronta(p) {
  const sql = p.sql(agora().iso);
  return pacote({ ...p, sql }, roda(sql), 'pronta');
}

async function responde({ pergunta, id }) {
  if (id) {
    const p = PRONTAS.find(x => x.id === id);
    if (!p) return { erro: 'Pergunta não encontrada.' };
    return pronta(p);
  }
  pergunta = String(pergunta || '').trim().slice(0, 200);
  if (pergunta.length < 3) return { erro: 'Escreva uma pergunta.' };
  const chave = pergunta.toLowerCase();
  if (cache.has(chave)) return cache.get(chave);

  if (!temChave) {
    const p = achaPronta(pergunta);
    if (p) return pronta(p);
    return { erro: 'Nesta demonstração a Lupa responde às perguntas sugeridas. Toque numa delas.', semChave: true };
  }

  let r = await perguntaClaude(pergunta);
  let linhas;
  try {
    linhas = r.possivel ? roda(r.sql) : [];
  } catch (e) {
    r = await perguntaClaude(pergunta, { erro: e.message, sql: r.sql });
    linhas = r.possivel ? roda(r.sql) : [];
  }
  const saida = pacote(r, linhas, 'claude');
  if (cache.size > 300) cache.clear();
  cache.set(chave, saida);
  return saida;
}

function resumo() {
  const h = agora().iso;
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const rot = iso => `${iso.slice(8, 10)} ${MESES[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
  // 30 dias fechados (até ontem), um ponto por dia, para os cartões do topo
  const dias = db().prepare(`SELECT data, round(sum(valor_total), 2) AS v, count(*) AS n FROM pedidos
    WHERE data BETWEEN date('${h}', '-30 days') AND date('${h}', '-1 day') GROUP BY data ORDER BY data`).all();
  const ultimas = db().prepare('SELECT i.produto_id AS p, pe.data AS d FROM itens i JOIN pedidos pe ON pe.id = i.pedido_id GROUP BY i.produto_id, pe.data').all();
  const porProduto = new Map();
  for (const { p, d } of ultimas) (porProduto.get(p) || porProduto.set(p, []).get(p)).push(d);
  // produtos parados num dia: sem venda nos 21 dias até ele
  const parados = iso => {
    const corte = new Date(Date.parse(iso + 'T12:00:00Z') - 21 * 86400000).toISOString().slice(0, 10);
    let n = 0;
    for (const ds of porProduto.values()) if (!ds.some(d => d > corte && d <= iso)) n++;
    return n;
  };
  return {
    hoje: h, temChave,
    vendas: dias.map(d => ({ value: d.v, date: rot(d.data) })),
    ticket: dias.map(d => ({ value: Math.round((d.v / d.n) * 100) / 100, date: rot(d.data) })),
    parados: dias.map(d => ({ value: parados(d.data), date: rot(d.data) })),
    sugestoes: PRONTAS.map(p => ({ id: p.id, pergunta: p.pergunta })),
  };
}

// ---------- limite simples por IP (a chave é paga) ----------
const usos = new Map();
function passou(ip) {
  const agoraMs = Date.now();
  const lista = (usos.get(ip) || []).filter(t => agoraMs - t < 3600000);
  lista.push(agoraMs);
  usos.set(ip, lista);
  return lista.length > 40;
}

// ---------- HTTP ----------
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json' };

function json(res, status, corpo) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(corpo));
}

const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/resumo' && req.method === 'GET') return json(res, 200, resumo());
    if (url.pathname === '/api/perguntar' && req.method === 'POST') {
      let corpo = '';
      for await (const pedaco of req) { corpo += pedaco; if (corpo.length > 4000) break; }
      const dados = JSON.parse(corpo || '{}');
      const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
      if (!dados.id && temChave && passou(ip)) return json(res, 429, { erro: 'Muitas perguntas seguidas. Tente de novo daqui a pouco.' });
      return json(res, 200, await responde(dados));
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { erro: 'Método não aceito.' });
    let caminho = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '');
    if (!caminho || caminho.endsWith('/')) caminho += 'index.html';
    const arquivo = join(PUBLICO, caminho);
    if (!arquivo.startsWith(PUBLICO)) return json(res, 403, { erro: 'Não.' });
    const conteudo = await readFile(arquivo).catch(() => null);
    if (!conteudo) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Não encontrado'); }
    res.writeHead(200, { 'Content-Type': TIPOS[extname(arquivo)] || 'application/octet-stream', 'Cache-Control': extname(arquivo) === '.html' ? 'no-cache' : 'public, max-age=3600' });
    res.end(req.method === 'HEAD' ? undefined : conteudo);
  } catch (e) {
    const status = e instanceof Anthropic.RateLimitError ? 429 : 500;
    console.error('[lupa]', e?.message || e);
    json(res, status, { erro: 'Não consegui responder essa. Tente perguntar de outro jeito.' });
  }
});

servidor.listen(PORTA, () => console.log(`Lupa em http://localhost:${PORTA} (${temChave ? 'Claude API ligada, ' + MODELO : 'só perguntas prontas'})`));
