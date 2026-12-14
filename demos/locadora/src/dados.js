// Dados de exemplo da demo (máquinas, valores e clientes fictícios). Uma fonte só: o catálogo, o orçamento
// e o painel leem daqui. Hoje = segunda, 14 de dezembro de 2026.

export const HOJE = { dia: 14, mes: 'dez', ano: 2026 };

export const LINHAS = {
  leve: 'Linha leve',
  pesada: 'Linha pesada',
  agricola: 'Linha agrícola',
};

// diaria em reais (exemplo); uso = a frase que aparece no hover do catálogo
export const FROTA = [
  { id: 'mini', nome: 'Miniescavadeira 1,8 t', linha: 'leve', diaria: 690, foto: 'frota-mini', uso: 'Valas, sapatas e quintal apertado.' },
  { id: 'plataforma', nome: 'Plataforma tesoura 8 m', linha: 'leve', diaria: 420, foto: 'frota-plataforma', uso: 'Forro, fachada e galpão sem andaime.' },
  { id: 'betoneira', nome: 'Betoneira 400 L', linha: 'leve', diaria: 95, foto: 'frota-betoneira', uso: 'Laje e contrapiso no ritmo da obra.' },
  { id: 'gerador', nome: 'Gerador 8 kVA', linha: 'leve', diaria: 160, foto: 'frota-gerador', uso: 'Energia onde a rede ainda não chegou.' },
  { id: 'retro', nome: 'Retroescavadeira 4x4', linha: 'pesada', diaria: 1150, foto: 'frota-retro', uso: 'Cava, carrega e nivela no mesmo dia.' },
  { id: 'escavadeira', nome: 'Escavadeira 14 t', linha: 'pesada', diaria: 1900, foto: 'frota-escavadeira', uso: 'Terraplenagem e fundação de galpão.' },
  { id: 'minicarregadeira', nome: 'Minicarregadeira de esteira', linha: 'pesada', diaria: 780, foto: 'frota-minicarregadeira', uso: 'Entulho e terra em espaço curto.' },
  { id: 'rolo', nome: 'Rolo compactador 3 t', linha: 'pesada', diaria: 850, foto: 'frota-rolo', uso: 'Base de rua, pátio e estacionamento.' },
  { id: 'trator', nome: 'Trator 75 cv com roçadeira', linha: 'agricola', diaria: 890, foto: 'frota-trator', uso: 'Pasto roçado antes da chuva.' },
  { id: 'pulverizador', nome: 'Pulverizador de arrasto 2.000 L', linha: 'agricola', diaria: 520, foto: 'frota-pulverizador', uso: 'A aplicação na janela certa.' },
  { id: 'plantadeira', nome: 'Trator com plantadeira', linha: 'agricola', diaria: 1250, foto: 'frota-plantadeira', uso: 'Plantio sem comprar máquina parada.' },
  { id: 'forrageira', nome: 'Colhedora de forragem', linha: 'agricola', diaria: 1600, foto: 'frota-forrageira', uso: 'Silagem feita no ponto.' },
];

export const maquina = id => FROTA.find(m => m.id === id) || FROTA[0];

// orçamento: a cada 7 dias seguidos, paga 5 (a "semana" de exemplo)
export function orcamento(diaria, dias) {
  const semanas = Math.floor(dias / 7);
  const cobradas = semanas * 5 + (dias % 7);
  return { dias, cobradas, desconto: (dias - cobradas) * diaria, total: cobradas * diaria };
}

// a reserva que atravessa a página: cai no painel do topo, aparece no card "Reservar" e sai na vistoria
export const RESERVA = {
  numero: '0318',
  cliente: 'Construtora Leme',
  maquina: 'mini',
  dias: 3,
  inicio: 15,
  fim: 17,
  hora: '09:42',
};
