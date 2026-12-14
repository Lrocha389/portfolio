// Perguntas prontas: respondem sem a Claude API (as sugestões, o modo roteiro e a demo sem chave).
// Cada uma roda SQL de verdade na mesma base, então os números batem com as perguntas livres.
const DIA = `substr('domsegterquaquisexsáb', 1 + 3 * cast(strftime('%w', data) as integer), 3) || ' ' || strftime('%d/%m', data)`;
const MES = `substr('janfevmarabrmaijunjulagosetoutnovdez', 3 * cast(strftime('%m', data) as integer) - 2, 3) || '/' || substr(strftime('%Y', data), 3, 2)`;

export const PRONTAS = [
  {
    id: 'semana',
    pergunta: 'Quanto vendi na última semana?',
    gatilhos: [['vend', 'fatur', 'quanto'], ['semana', '7 dias', 'sete dias']],
    titulo: 'Vendas dos últimos 7 dias',
    grafico: 'barras', formato: 'reais', destaque: 'total',
    frase: 'Você vendeu {valor} nos últimos 7 dias. O melhor dia foi {maior_rotulo}.',
    sql: h => `SELECT ${DIA} AS rotulo, round(sum(valor_total), 2) AS valor
FROM pedidos
WHERE data BETWEEN date('${h}', '-7 days') AND date('${h}', '-1 day')
GROUP BY data ORDER BY data`,
  },
  {
    id: 'parado',
    pergunta: 'Qual produto está parado?',
    gatilhos: [['parado', 'encalhado', 'sem vender', 'nao vende', 'nao sai', 'sem venda']],
    titulo: 'Dias desde a última venda',
    grafico: 'ranking', formato: 'dias', destaque: 'maior',
    frase: '{rotulo} não vende há {valor}. Vale uma promoção ou tirar da prateleira.',
    sql: h => `SELECT p.nome AS rotulo, cast(julianday('${h}') - julianday(max(pe.data)) AS integer) AS valor
FROM produtos p
JOIN itens i ON i.produto_id = p.id
JOIN pedidos pe ON pe.id = i.pedido_id
GROUP BY p.id
ORDER BY valor DESC LIMIT 6`,
  },
  {
    id: 'canal',
    pergunta: 'Qual canal mais cresceu este mês?',
    gatilhos: [['canal', 'canais', 'whatsapp', 'ifood', 'balcao'], ['cresc', 'subiu', 'aument', 'mes']],
    titulo: 'Crescimento por canal, mês contra mês',
    grafico: 'ranking', formato: 'percentual', destaque: 'maior',
    frase: 'O {rotulo} foi o que mais cresceu: {valor} em relação ao mesmo período do mês passado.',
    sql: h => `WITH atual AS (
  SELECT canal, sum(valor_total) AS v FROM pedidos
  WHERE data BETWEEN date('${h}', 'start of month') AND '${h}' GROUP BY canal
), anterior AS (
  SELECT canal, sum(valor_total) AS v FROM pedidos
  WHERE data BETWEEN date('${h}', 'start of month', '-1 month') AND date('${h}', '-1 month') GROUP BY canal
)
SELECT a.canal AS rotulo, round((a.v / b.v - 1) * 100, 1) AS valor
FROM atual a JOIN anterior b USING (canal)
ORDER BY valor DESC`,
  },
  {
    id: 'meses',
    pergunta: 'Como foram as vendas nos últimos 12 meses?',
    gatilhos: [['12 meses', 'doze meses', 'ano', 'mes a mes', 'por mes', 'mensal']],
    titulo: 'Faturamento por mês (12 meses fechados)',
    grafico: 'linha', formato: 'reais', destaque: 'total',
    frase: 'Nos últimos 12 meses foram {valor}. O mês mais forte foi {maior_rotulo}.',
    sql: h => `SELECT ${MES} AS rotulo, round(sum(valor_total), 2) AS valor
FROM pedidos
WHERE data >= date('${h}', 'start of month', '-12 months') AND data < date('${h}', 'start of month')
GROUP BY strftime('%Y-%m', data) ORDER BY strftime('%Y-%m', data)`,
  },
  {
    id: 'mais-vendido',
    pergunta: 'Qual produto mais vendeu este mês?',
    gatilhos: [['mais vend', 'campeao', 'top', 'melhor produto', 'mais sai']],
    titulo: 'Produtos que mais faturaram no mês',
    grafico: 'ranking', formato: 'reais', destaque: 'maior',
    frase: '{rotulo} lidera o mês com {valor} em vendas.',
    sql: h => `SELECT p.nome AS rotulo, round(sum(i.valor), 2) AS valor
FROM itens i
JOIN produtos p ON p.id = i.produto_id
JOIN pedidos pe ON pe.id = i.pedido_id
WHERE pe.data >= date('${h}', 'start of month')
GROUP BY p.id ORDER BY valor DESC LIMIT 6`,
  },
  {
    id: 'dia-semana',
    pergunta: 'Qual o melhor dia da semana?',
    gatilhos: [['dia da semana', 'melhor dia', 'pior dia', 'dias da semana']],
    titulo: 'Média de vendas por dia da semana (90 dias)',
    grafico: 'barras', formato: 'reais', destaque: 'maior',
    frase: '{rotulo} é o dia mais forte, com média de {valor}.',
    sql: h => `SELECT substr('domsegterquaquisexsáb', 1 + 3 * dia_semana, 3) AS rotulo, round(sum(valor_total) / count(DISTINCT data), 2) AS valor
FROM pedidos
WHERE data BETWEEN date('${h}', '-90 days') AND date('${h}', '-1 day')
GROUP BY dia_semana ORDER BY dia_semana`,
  },
  {
    id: 'pico',
    pergunta: 'Qual o horário de pico?',
    gatilhos: [['horario', 'hora', 'pico', 'movimento']],
    titulo: 'Pedidos por hora (30 dias)',
    grafico: 'barras', formato: 'pedidos', destaque: 'maior',
    frase: 'O pico é às {rotulo}, com {valor} no último mês.',
    sql: h => `SELECT hora || 'h' AS rotulo, count(*) AS valor
FROM pedidos
WHERE data BETWEEN date('${h}', '-30 days') AND date('${h}', '-1 day')
GROUP BY hora ORDER BY hora`,
  },
  {
    id: 'ticket',
    pergunta: 'Qual o ticket médio por canal?',
    gatilhos: [['ticket', 'gasto medio', 'valor medio']],
    titulo: 'Ticket médio por canal (30 dias)',
    grafico: 'barras', formato: 'reais', destaque: 'maior',
    frase: 'No {rotulo} cada pedido vale em média {valor}, o maior ticket entre os canais.',
    sql: h => `SELECT canal AS rotulo, round(avg(valor_total), 2) AS valor
FROM pedidos
WHERE data BETWEEN date('${h}', '-30 days') AND '${h}'
GROUP BY canal ORDER BY valor DESC`,
  },
];

const limpa = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[?!.,]/g, ' ');

// acha a pergunta pronta que bate com o texto: todos os grupos de gatilho precisam aparecer
export function achaPronta(texto) {
  const t = limpa(texto);
  let melhor = null;
  for (const p of PRONTAS) {
    if (limpa(p.pergunta).trim() === t.trim()) return p;
    const ok = p.gatilhos.every(g => g.some(w => t.includes(w)));
    if (ok && (!melhor || p.gatilhos.length > melhor.gatilhos.length)) melhor = p;
  }
  return melhor;
}
