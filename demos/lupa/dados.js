// Base de vendas fictícia do Empório Sereno (mercearia fina). Tudo é gerado por código com uma semente fixa:
// o desenho da base é sempre o mesmo e as datas andam com o dia de hoje (fuso de São Paulo), para
// "última semana" e "este mês" fazerem sentido em qualquer dia. Nada aqui é dado real.
import { DatabaseSync } from 'node:sqlite';
import { rmSync } from 'node:fs';

export const FUSO = 'America/Sao_Paulo';

// [nome, categoria, preço, peso de venda, dias parado (0 = vende normal), sazonal de dezembro]
const PRODUTOS = [
  ['Café especial Mantiqueira 250 g', 'Cafés', 48.9, 9, 0, 1.1],
  ['Café em cápsula Cerrado (10 un.)', 'Cafés', 32.5, 7, 0, 1],
  ['Café coado do dia (copo)', 'Cafés', 9.5, 16, 0, 1],
  ['Pão de fermentação natural', 'Padaria', 24, 14, 0, 1],
  ['Croissant de manteiga', 'Padaria', 12.9, 12, 0, 1],
  ['Focaccia de alecrim', 'Padaria', 19.9, 6, 0, 1],
  ['Panetone artesanal 750 g', 'Padaria', 89, 0.4, 0, 14],
  ['Queijo canastra meia-cura 500 g', 'Queijos', 69.9, 6, 0, 1.4],
  ['Queijo brie nacional 150 g', 'Queijos', 34.9, 5, 0, 1.3],
  ['Burrata 200 g', 'Queijos', 29.9, 7, 0, 1],
  ['Parmesão 12 meses 200 g', 'Queijos', 42, 4, 0, 1.3],
  ['Presunto cru fatiado 100 g', 'Frios', 27.9, 5, 0, 1.4],
  ['Salame italiano 150 g', 'Frios', 24.5, 4, 0, 1.2],
  ['Mortadela trufada 200 g', 'Frios', 31.9, 3, 0, 1.1],
  ['Azeite extravirgem português 500 ml', 'Azeites', 59.9, 4, 0, 1.3],
  ['Azeite trufado 250 ml', 'Azeites', 89.9, 1.2, 52, 1],
  ['Vinho tinto Malbec', 'Vinhos', 79, 3.5, 0, 2.4],
  ['Vinho branco Alvarinho', 'Vinhos', 94, 2.2, 0, 2.2],
  ['Espumante brut nacional', 'Vinhos', 72, 1.6, 0, 4.5],
  ['Vinho do Porto Tawny', 'Vinhos', 139, 0.8, 37, 1],
  ['Geleia de pimenta biquinho', 'Doces', 22.9, 1.5, 44, 1],
  ['Doce de leite artesanal 400 g', 'Doces', 26.9, 4, 0, 1.2],
  ['Chocolate 70% cacau 80 g', 'Doces', 18.9, 6, 0, 1.6],
  ['Brigadeiro gourmet (caixa 6)', 'Doces', 36, 4, 0, 1.3],
  ['Granola da casa 400 g', 'Mercearia', 28.5, 5, 0, 1],
  ['Massa grano duro 500 g', 'Mercearia', 21.9, 5, 0, 1],
  ['Molho de tomate pelati 500 g', 'Mercearia', 18.5, 4, 0, 1],
  ['Mel silvestre 300 g', 'Mercearia', 32, 3, 0, 1.1],
  ['Castanha de caju torrada 200 g', 'Mercearia', 29.9, 3, 26, 1.5],
  ['Suco de uva integral 1 l', 'Bebidas', 19.9, 6, 0, 1.2],
  ['Água com gás 500 ml', 'Bebidas', 6.5, 10, 0, 1],
  ['Kombucha de gengibre', 'Bebidas', 16.9, 5, 0, 1],
];

const CANAIS = ['Balcão', 'WhatsApp', 'iFood'];
const SEMANA = [0.72, 0.62, 0.8, 0.86, 0.96, 1.22, 1.5]; // domingo..sábado
const HORAS = { 7: 3, 8: 7, 9: 8, 10: 8, 11: 10, 12: 9, 13: 6, 14: 5, 15: 6, 16: 7, 17: 10, 18: 12, 19: 9, 20: 4 };

function rng(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sorteia(r, pesos) {
  let total = 0;
  for (const p of pesos) total += p;
  let x = r() * total;
  for (let i = 0; i < pesos.length; i++) { x -= pesos[i]; if (x <= 0) return i; }
  return pesos.length - 1;
}

// hoje em São Paulo: { iso: 'AAAA-MM-DD', hora, semana }
export function agora() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' })
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  const iso = `${p.year}-${p.month}-${p.day}`;
  return { iso, hora: Number(p.hour), semana: new Date(iso + 'T12:00:00Z').getUTCDay() };
}

const isoDe = d => d.toISOString().slice(0, 10);

export function criaBase(arquivo) {
  rmSync(arquivo, { force: true });
  const db = new DatabaseSync(arquivo);
  db.exec(`
    PRAGMA journal_mode = OFF;
    CREATE TABLE produtos (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, categoria TEXT NOT NULL, preco REAL NOT NULL);
    CREATE TABLE pedidos (id INTEGER PRIMARY KEY, data TEXT NOT NULL, hora INTEGER NOT NULL, dia_semana INTEGER NOT NULL, canal TEXT NOT NULL, valor_total REAL NOT NULL);
    CREATE TABLE itens (pedido_id INTEGER NOT NULL, produto_id INTEGER NOT NULL, quantidade INTEGER NOT NULL, valor REAL NOT NULL);
  `);
  const insProd = db.prepare('INSERT INTO produtos VALUES (?, ?, ?, ?)');
  PRODUTOS.forEach(([nome, cat, preco], i) => insProd.run(i + 1, nome, cat, preco));

  const r = rng(20261214);
  const hoje = agora();
  const fim = new Date(hoje.iso + 'T12:00:00Z');
  const DIAS = 400;
  const insPed = db.prepare('INSERT INTO pedidos VALUES (?, ?, ?, ?, ?, ?)');
  const insItem = db.prepare('INSERT INTO itens VALUES (?, ?, ?, ?)');
  let id = 0;
  db.exec('BEGIN');
  for (let k = DIAS; k >= 0; k--) {
    const d = new Date(fim.getTime() - k * 86400000);
    const iso = isoDe(d);
    const sem = d.getUTCDay();
    const progresso = 1 - k / DIAS; // 0 no começo da base, 1 hoje
    const dezembro = d.getUTCMonth() === 11 ? 1 + Math.min(1, d.getUTCDate() / 24) * 0.45 : 1;
    const pedidosDia = Math.round(46 * SEMANA[sem] * (0.86 + 0.3 * progresso) * dezembro * (0.88 + r() * 0.24));
    // WhatsApp ganha espaço ao longo do ano (e acelera no último mês); iFood fica estável
    const zap = 0.08 + 0.17 * progresso + (k < 30 ? 0.08 : 0);
    const pesosCanal = [1 - zap - 0.2, zap, 0.2];
    const pesosProd = PRODUTOS.map(([, , , peso, parado, natal]) => (parado && k < parado ? 0 : peso * (d.getUTCMonth() === 11 ? natal : 1)));
    const horas = Object.keys(HORAS).map(Number);
    for (let n = 0; n < pedidosDia; n++) {
      const hora = horas[sorteia(r, horas.map(h => HORAS[h]))];
      if (k === 0 && hora >= hoje.hora) continue; // hoje só até a hora atual
      const canal = CANAIS[sorteia(r, pesosCanal)];
      const nItens = 1 + sorteia(r, canal === 'WhatsApp' ? [2, 3, 3, 2] : canal === 'iFood' ? [6, 3, 1, 0.3] : [5, 4, 2, 1]);
      const itens = new Map();
      for (let j = 0; j < nItens; j++) {
        const p = sorteia(r, pesosProd);
        itens.set(p, (itens.get(p) || 0) + 1 + (r() < 0.18 ? 1 : 0));
      }
      id++;
      let total = 0;
      for (const [p, q] of itens) {
        const v = Math.round(PRODUTOS[p][2] * q * 100) / 100;
        total += v;
        insItem.run(id, p + 1, q, v);
      }
      insPed.run(id, iso, hora, sem, canal, Math.round(total * 100) / 100);
    }
  }
  db.exec('COMMIT');
  db.exec('CREATE INDEX ix_ped_data ON pedidos(data); CREATE INDEX ix_itens_ped ON itens(pedido_id); CREATE INDEX ix_itens_prod ON itens(produto_id);');
  db.close();
  return new DatabaseSync(arquivo, { readOnly: true });
}

export const ESQUEMA = `Tabelas (SQLite):
produtos(id INTEGER, nome TEXT, categoria TEXT, preco REAL)
  categorias: Cafés, Padaria, Queijos, Frios, Azeites, Vinhos, Doces, Mercearia, Bebidas
pedidos(id INTEGER, data TEXT 'AAAA-MM-DD', hora INTEGER 7-20, dia_semana INTEGER 0=domingo..6=sábado, canal TEXT 'Balcão'|'WhatsApp'|'iFood', valor_total REAL em reais)
itens(pedido_id INTEGER -> pedidos.id, produto_id INTEGER -> produtos.id, quantidade INTEGER, valor REAL em reais)
A base cobre os últimos 400 dias até hoje (hoje só até a hora atual).`;
