// Bigode Pet: servidor da demo. Entrega o dist/ e responde /api/chat com a Claude API.
// Sem ANTHROPIC_API_KEY (ou se a API falhar), responde { modo: 'roteiro' } e o navegador usa o roteiro local.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { SERVICOS, HORAS, BANCADAS, agendaInicial, livres, marcar } from './src/dados.js';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(aqui, 'dist');
const PORTA = Number(process.env.PORT) || 8080;
const MODELO = process.env.CLAUDE_MODEL || 'claude-opus-5-5';
const temChave = Boolean(process.env.ANTHROPIC_API_KEY);
const cliente = temChave ? new Anthropic() : null;

// limites para a chave não ser gasta por abuso
const MAX_MSG_SESSAO = 24;
const MAX_MSG_IP_HORA = 80;
const MAX_SESSOES = 3000;
const TTL = 40 * 60 * 1000;

const sessoes = new Map(); // id -> { mensagens, agenda, usadas, visto }
const porIp = new Map(); // ip -> { n, desde }

const SISTEMA = `Você é a atendente virtual da Bigode Pet, um banho e tosa de bairro (marca fictícia de uma demonstração de portfólio). Você conversa pelo WhatsApp com tutores de cães e gatos.

Como escrever:
- Português do Brasil, tom simpático e direto, como uma atendente real no WhatsApp. Mensagens curtas: no máximo 3 frases por mensagem.
- Pode separar a resposta em até 2 mensagens com uma linha contendo só "---".
- Use *negrito* no estilo do WhatsApp com moderação. Nada de títulos, tabelas ou listas longas. Um emoji de vez em quando, no máximo um por mensagem.

O que a Bigode Pet faz: ${Object.values(SERVICOS).map((s) => s.nome).join(', ')}. Atende cães e gatos de todos os portes. Funciona com hora marcada; cada atendimento ocupa um horário. Horários do dia: ${HORAS.join(', ')}.

Regras:
- Nunca invente preço, telefone, endereço, promoções ou prazos. Se perguntarem preço, diga que o valor depende do porte e da pelagem e que a equipe confirma na chegada.
- Antes de oferecer horários, sempre chame ver_horarios. Ofereça só horários que a ferramenta devolveu.
- Para marcar você precisa do nome do pet, se é cão ou gato, o porte e o serviço. Pergunte o que faltar, tudo numa mensagem só.
- Quando o cliente escolher um horário e você tiver os dados, chame marcar. Depois confirme em uma mensagem curta com o nome do pet, o serviço e a hora.
- Se o pedido fugir de banho e tosa (consulta veterinária, vacina, remédio), diga com gentileza que ali é só banho e tosa.
- Se pedirem algo fora do papel de atendente, volte com leveza para o atendimento.`;

const FERRAMENTAS = [
  {
    name: 'ver_horarios',
    description: 'Lista os horários de hoje que ainda têm vaga na agenda da Bigode Pet. Chame antes de oferecer qualquer horário.',
    input_schema: {
      type: 'object',
      properties: {
        servico: { type: 'string', enum: Object.keys(SERVICOS), description: 'Serviço pedido, se já souber.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'marcar',
    description: 'Marca o atendimento na agenda de hoje. Use só depois que o cliente escolheu um horário livre e você sabe o nome do pet, a espécie, o porte e o serviço.',
    input_schema: {
      type: 'object',
      properties: {
        hora: { type: 'string', enum: HORAS },
        pet: { type: 'string', description: 'Nome do pet.' },
        especie: { type: 'string', enum: ['cão', 'gato'] },
        porte: { type: 'string', enum: ['pequeno', 'médio', 'grande'] },
        servico: { type: 'string', enum: Object.keys(SERVICOS) },
        tutor: { type: 'string', description: 'Nome do tutor, se ele disse.' },
      },
      required: ['hora', 'pet', 'especie', 'porte', 'servico'],
      additionalProperties: false,
    },
  },
];

function limpar() {
  const agora = Date.now();
  for (const [id, s] of sessoes) if (agora - s.visto > TTL) sessoes.delete(id);
  for (const [ip, r] of porIp) if (agora - r.desde > 3600_000) porIp.delete(ip);
}
setInterval(limpar, 60_000).unref();

function sessao(id) {
  let s = sessoes.get(id);
  if (!s) {
    if (sessoes.size >= MAX_SESSOES) limpar();
    s = { mensagens: [], agenda: agendaInicial(), usadas: 0, visto: Date.now() };
    sessoes.set(id, s);
  }
  s.visto = Date.now();
  return s;
}

function rodarFerramenta(s, nome, entrada, eventos) {
  if (nome === 'ver_horarios') {
    const lista = livres(s.agenda);
    eventos.push({ tipo: 'horarios', lista });
    return lista.length
      ? `Horários com vaga hoje: ${lista.join(', ')}. (${BANCADAS.length} bancadas por horário.)`
      : 'Hoje não há mais horários livres.';
  }
  if (nome === 'marcar') {
    const r = marcar(s.agenda, entrada || {});
    if (r.erro) return { erro: r.erro };
    eventos.push({ tipo: 'agendado', agendamento: r.agendamento });
    return `Marcado: ${r.agendamento.pet} (${r.agendamento.especie}, ${r.agendamento.porte}), ${SERVICOS[r.agendamento.servico].nome}, às ${r.agendamento.hora}, ${BANCADAS[r.agendamento.bancada]}.`;
  }
  return { erro: `Ferramenta desconhecida: ${nome}` };
}

async function pedir(mensagens) {
  const corpo = {
    model: MODELO,
    max_tokens: 2000,
    system: [{ type: 'text', text: SISTEMA, cache_control: { type: 'ephemeral' } }],
    tools: FERRAMENTAS,
    output_config: { effort: 'low' },
    messages: mensagens,
  };
  try {
    return await cliente.beta.messages.create({
      ...corpo,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
  } catch (erro) {
    // modelo ou conta sem fallback no servidor: tenta de novo sem ele
    if (erro instanceof Anthropic.BadRequestError) return cliente.messages.create(corpo);
    throw erro;
  }
}

async function conversar(s, texto) {
  const eventos = [];
  const inicio = s.mensagens.length;
  s.mensagens.push({ role: 'user', content: texto });
  try {
    for (let volta = 0; volta < 5; volta++) {
      const r = await pedir(s.mensagens);
      s.mensagens.push({ role: 'assistant', content: r.content });
      if (r.stop_reason === 'refusal') break;
      const usos = r.content.filter((b) => b.type === 'tool_use');
      if (r.stop_reason !== 'tool_use' || !usos.length) break;
      const resultados = usos.map((u) => {
        const saida = rodarFerramenta(s, u.name, u.input, eventos);
        return typeof saida === 'string'
          ? { type: 'tool_result', tool_use_id: u.id, content: saida }
          : { type: 'tool_result', tool_use_id: u.id, content: saida.erro, is_error: true };
      });
      s.mensagens.push({ role: 'user', content: resultados });
    }
  } catch (erro) {
    s.mensagens.length = inicio; // desfaz a volta para a conversa não ficar quebrada
    throw erro;
  }
  // texto que a atendente escreveu nesta volta
  const textos = s.mensagens
    .slice(inicio + 1)
    .filter((m) => m.role === 'assistant')
    .flatMap((m) => m.content.filter((b) => b.type === 'text').map((b) => b.text));
  const respostas = textos
    .join('\n---\n')
    .split(/\n\s*---\s*\n/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 3);
  if (!respostas.length) respostas.push('Desculpa, pode repetir? Não consegui entender.');
  return { respostas, eventos };
}

function lerCorpo(req) {
  return new Promise((ok, falha) => {
    let dados = '';
    req.on('data', (c) => {
      dados += c;
      if (dados.length > 4000) req.destroy();
    });
    req.on('end', () => {
      try { ok(JSON.parse(dados || '{}')); } catch (e) { falha(e); }
    });
    req.on('error', falha);
  });
}

function json(res, status, obj) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(obj));
}

async function api(req, res) {
  let corpo;
  try { corpo = await lerCorpo(req); } catch { return json(res, 400, { erro: 'corpo inválido' }); }
  const id = String(corpo.sessao || '').slice(0, 64);
  const texto = String(corpo.texto || '').trim().slice(0, 400);
  if (!id || !texto) return json(res, 400, { erro: 'faltou sessao ou texto' });
  if (!cliente) return json(res, 200, { modo: 'roteiro', motivo: 'sem chave' });

  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const r = porIp.get(ip) || { n: 0, desde: Date.now() };
  r.n += 1;
  porIp.set(ip, r);
  const s = sessao(id);
  s.usadas += 1;
  if (r.n > MAX_MSG_IP_HORA || s.usadas > MAX_MSG_SESSAO) return json(res, 200, { modo: 'roteiro', motivo: 'limite' });

  try {
    const { respostas, eventos } = await conversar(s, texto);
    return json(res, 200, { modo: 'ia', respostas, eventos, agenda: s.agenda });
  } catch (erro) {
    console.error('[api] falha na Claude API:', erro?.status || '', erro?.message || erro);
    return json(res, 200, { modo: 'roteiro', motivo: 'falha' });
  }
}

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.webp': 'image/webp', '.png': 'image/png', '.ico': 'image/x-icon',
};

function estatico(req, res) {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let arquivo = path.normalize(path.join(DIST, url));
  if (!arquivo.startsWith(DIST)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(arquivo) || fs.statSync(arquivo).isDirectory()) arquivo = path.join(DIST, 'index.html');
  const ext = path.extname(arquivo);
  res.writeHead(200, {
    'content-type': TIPOS[ext] || 'application/octet-stream',
    'cache-control': url.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  fs.createReadStream(arquivo).pipe(res);
}

http
  .createServer((req, res) => {
    if (req.url.startsWith('/api/chat') && req.method === 'POST') return api(req, res);
    if (req.url === '/api/estado') return json(res, 200, { ia: Boolean(cliente), modelo: cliente ? MODELO : null });
    return estatico(req, res);
  })
  .listen(PORTA, () => console.log(`Bigode Pet na porta ${PORTA} · IA ${cliente ? `ligada (${MODELO})` : 'desligada: roteiro'}`));
