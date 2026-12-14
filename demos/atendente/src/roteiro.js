// Roteiro local: responde quando a Claude API não está disponível e toca a demonstração do vídeo.
// Entende as perguntas mais comuns por palavras-chave e guarda o que o cliente já disse.
import { SERVICOS, HORAS, livres, marcar } from './dados.js';

// a demonstração (~25 s): cliente pergunta, IA mostra horários, cliente escolhe, card voa para o painel
export const DEMO = [
  { quem: 'cliente', texto: 'Oi! Tem horário hoje pra dar banho no meu cachorro? 🐶' },
  { quem: 'ia' },
  { quem: 'cliente', texto: 'É o Biscoito, porte médio. Pode ser banho e tosa às 14h' },
  { quem: 'ia' },
];

const sem = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function novoRoteiro() {
  return { pet: null, especie: null, porte: null, servico: null, hora: null, saudou: false };
}

function lerDados(estado, bruto) {
  const t = sem(bruto);
  if (/\bgat[oa]s?\b|\bfelin/.test(t)) estado.especie = 'gato';
  else if (/\bcachorr|\bcao\b|\bcaes\b|\bcadel|\bdog\b|\bpet\b/.test(t) && !estado.especie) estado.especie = 'cão';

  if (/\bpequen|\bmini\b|\bpinscher|\bshih|\byork|\bspitz/.test(t)) estado.porte = 'pequeno';
  else if (/\bmedi[oa]\b/.test(t)) estado.porte = 'médio';
  else if (/\bgrande|\bgrandao|\bgolden|\blabrador|\bpastor/.test(t)) estado.porte = 'grande';

  if (/banho\s*(e|\+|com)\s*tosa/.test(t)) estado.servico = 'banho-tosa';
  else if (/higienic/.test(t)) estado.servico = 'tosa';
  else if (/\btosa\b/.test(t)) estado.servico = estado.servico === 'banho' || /banho/.test(t) ? 'banho-tosa' : 'tosa';
  else if (/\bbanho\b/.test(t) && !estado.servico) estado.servico = 'banho';

  const h = t.match(/\b(?:as|às|pras?|para as)?\s*(\d{1,2})\s*(?:h|:|horas?)\s*(\d{2})?\b/) || t.match(/^\s*(\d{1,2})(?::(\d{2}))?\s*$/);
  if (h) {
    const hh = String(Math.min(23, Number(h[1]))).padStart(2, '0');
    estado.hora = `${hh}:${h[2] || '00'}`;
  }

  // nome: "é o Biscoito", "se chama Mel", "nome dele é Thor", "a Luna"
  const n = bruto.match(/(?:chama|nome (?:dele|dela|é|e)?\s*(?:é)?|[ÉéEe] (?:o|a)|sou (?:o|a) tutora? d[oa]|(?:gat[ao]|cachorr[ao]|cadel[ao]|filhot[ea]|dog)(?:\s+chamad[ao])?)\s+([A-ZÀ-Ú][\wÀ-ú]{1,20})/u);
  if (n) estado.pet = n[1];
}

function faltando(e) {
  const f = [];
  if (!e.pet) f.push('o nome do pet');
  if (!e.especie) f.push('se é cão ou gato');
  if (!e.porte) f.push('o porte (pequeno, médio ou grande)');
  if (!e.servico) f.push('o serviço (banho, banho e tosa ou tosa higiênica)');
  return f;
}

const lista = (itens) => (itens.length > 1 ? `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}` : itens[0]);

// devolve { respostas: [texto], eventos: [{tipo, ...}] }; muda a agenda quando marca
export function responder(estado, agenda, bruto) {
  const t = sem(bruto);
  const respostas = [];
  const eventos = [];
  const antes = { ...estado };
  lerDados(estado, bruto);

  if (/vacina|consulta|veterin|remedio|doente|vermifug/.test(t)) {
    respostas.push('Aqui na Bigode Pet a gente cuida só de *banho e tosa* 🛁 Para consulta ou vacina, o ideal é procurar um veterinário.');
    return { respostas, eventos };
  }
  if (/preco|valor|quanto (custa|fica|e)|\bcaro\b|\br\$/.test(t)) {
    respostas.push('O valor depende do porte e da pelagem, então a equipe confirma na chegada, sem surpresa. Quer que eu veja um horário para hoje?');
    return { respostas, eventos };
  }
  if (/endereco|onde fica|localiza|telefone|whats ?de/.test(t)) {
    respostas.push('Essa conversa é uma demonstração, então endereço e telefone ficam de fora 😉 Mas a agenda é de verdade: quer marcar um horário?');
    return { respostas, eventos };
  }

  const pediuHorario = /horario|vaga|hoje|agend|marca|disponi|tem como|consegue|amanha/.test(t);
  const livresAgora = livres(agenda);

  if (estado.hora && estado.hora !== antes.hora) {
    if (!HORAS.includes(estado.hora) || !livresAgora.includes(estado.hora)) {
      const pedida = estado.hora;
      estado.hora = null;
      respostas.push(`Às ${pedida} não tenho vaga. Ainda tenho estes horários hoje:`);
      eventos.push({ tipo: 'horarios', lista: livresAgora });
      return { respostas, eventos };
    }
  }

  if (estado.hora) {
    const f = faltando(estado);
    if (f.length) {
      respostas.push(`Seguro as *${estado.hora}* para você. Só me diz ${lista(f)}?`);
      return { respostas, eventos };
    }
    const r = marcar(agenda, estado);
    if (r.erro) {
      estado.hora = null;
      respostas.push('Esse horário acabou de ser preenchido. Olha o que ainda tenho:');
      eventos.push({ tipo: 'horarios', lista: livres(agenda) });
      return { respostas, eventos };
    }
    const a = r.agendamento;
    eventos.push({ tipo: 'agendado', agendamento: a });
    respostas.push(`Fechado! Marquei *${a.pet}* para *${SERVICOS[a.servico].nome.toLowerCase()}* hoje às *${a.hora}* ${a.servico === 'banho' ? '🛁' : '✂️'}`);
    respostas.push('Chega uns 10 minutinhos antes. Qualquer coisa é só chamar aqui.');
    Object.assign(estado, novoRoteiro(), { saudou: true });
    return { respostas, eventos };
  }

  if (pediuHorario || estado.servico || estado.pet) {
    if (!livresAgora.length) {
      respostas.push('Poxa, hoje a agenda lotou. Quer que eu te avise se abrir uma vaga?');
      return { respostas, eventos };
    }
    respostas.push(`${estado.saudou ? 'Tenho' : 'Oi! Tenho'} sim. Hoje ainda tem vaga nesses horários:`);
    eventos.push({ tipo: 'horarios', lista: livresAgora });
    const f = faltando(estado);
    if (f.length) respostas.push(`Me conta ${lista(f)} e escolhe o horário que eu já marco.`);
    else respostas.push('É só escolher o horário que eu já marco.');
    estado.saudou = true;
    return { respostas, eventos };
  }

  if (/^(oi|ola|bom dia|boa tarde|boa noite|e ai|opa)\b/.test(t.trim())) {
    estado.saudou = true;
    respostas.push('Oi! Aqui é a atendente da Bigode Pet 🐾 Posso ver um horário de banho ou tosa para hoje?');
    return { respostas, eventos };
  }
  if (/obrigad|valeu|brigad/.test(t)) {
    respostas.push('Imagina! Até mais 🐾');
    return { respostas, eventos };
  }

  respostas.push('Posso te ajudar com *banho*, *banho e tosa* ou *tosa higiênica*. Quer ver os horários de hoje?');
  return { respostas, eventos };
}
