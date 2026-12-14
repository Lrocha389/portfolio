// Os imóveis da demo: uma fonte só para o mapa, a lista, a ficha e a visita. Tudo é fictício (marca, bairros,
// preços e o mapa da cidade). `lote` diz em que quadra e em que lote do mapa o imóvel fica (src/mapa/cidade.js).
// No site de um cliente, esta lista viria do sistema dele.

// [preencher] número do WhatsApp com DDI e DDD, só dígitos (ex.: 55 + DDD + número). Vazio: o WhatsApp abre e a
// pessoa escolhe o contato, com a mensagem já escrita.
export const WHATSAPP = '';

export const whats = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;

export const IMOVEIS = [
  {
    id: 'ardosia', nome: 'Casa Ardósia', tipo: 'casa', negocio: 'venda', bairro: 'Orla Norte', preco: 14800000,
    quartos: 5, vagas: 6, area: 812, lote: [9, 4, 1], destaque: true,
    texto: 'Concreto aparente e cumaru, com a sala aberta para a piscina e todas as suítes de frente para o mar.',
    itens: ['Piscina com raia de 18 m', 'Frente para o mar', 'Condomínio fechado', 'Energia solar'],
    fotos: [
      ['casa.webp', 'Fachada da Casa Ardósia na hora azul, com as janelas acesas sob a laje em balanço'],
      ['int-sala.webp', 'Sala de pé-direito duplo aberta para a piscina e o mar'],
      ['int-cozinha.webp', 'Cozinha com bancada de pedra e mesa longa de madeira'],
      ['int-suite.webp', 'Suíte com painéis de ripas de cumaru abertos para a varanda'],
      ['int-varanda.webp', 'Varanda sob a laje, com a piscina refletindo a luz da casa'],
    ],
  },
  {
    id: 'jatoba', nome: 'Casa Jatobá', tipo: 'casa', negocio: 'venda', bairro: 'Alto da Mata', preco: 6900000,
    quartos: 4, vagas: 4, area: 640, lote: [3, 1, 0],
    texto: 'Casa em balanço sobre a encosta, com fachada de ripas e a mata entrando pelas janelas da sala.',
    itens: ['Vista para a mata', 'Condomínio fechado', 'Escritório', 'Adega'],
    fotos: [
      ['res-jatoba.webp', 'Casa de concreto em balanço sobre a encosta da mata, com fachada de ripas de madeira'],
      ['cl-estar.webp', 'Estar com lareira solta de pedra escura e forro de madeira'],
      ['cl-trilha.webp', 'Passarela de madeira na mata ao pôr do sol, a poucos passos da casa'],
    ],
  },
  {
    id: 'seixo', nome: 'Casa Seixo', tipo: 'casa', negocio: 'venda', bairro: 'Vale do Rio', preco: 4350000,
    quartos: 3, vagas: 3, area: 480, lote: [1, 4, 2],
    texto: 'Térrea, de muros de pedra de rio e laje fina, com pátio interno e espelho d\'água no meio da casa.',
    itens: ['Pátio interno', 'Espelho d\'água', 'Térrea', 'Quintal de 900 m²'],
    fotos: [
      ['res-seixo.webp', 'Casa térrea de muros de pedra de rio e laje fina, com pátio interno e espelho d\'água'],
      ['cl-jardim.webp', 'Jardim interno sob a laje, entre a sala e a cozinha'],
      ['cl-piscina.webp', 'Espelho d\'água com pisantes de pedra até a porta, e uma árvore no meio'],
    ],
  },
  {
    id: 'restinga', nome: 'Cobertura Restinga', tipo: 'apartamento', negocio: 'venda', bairro: 'Orla Norte', preco: 9200000,
    quartos: 4, vagas: 4, area: 520, lote: [7, 4, 3],
    texto: 'Último andar com terraço inteiro, piscina estreita sob a pérgola e o mar de ponta a ponta.',
    itens: ['Terraço com piscina', 'Vista para o mar', 'Duas vagas cobertas extras', 'Portaria 24 h'],
    fotos: [
      ['res-cobertura.webp', 'Terraço de cobertura com piscina estreita, pérgola de ripas e vista para o mar'],
      ['cl-galeria.webp', 'Sala com vidro do piso ao forro e piano, de frente para o pôr do sol'],
    ],
  },
  {
    id: 'farol', nome: 'Duplex Farol', tipo: 'apartamento', negocio: 'venda', bairro: 'Porto Velho', preco: 7480000,
    quartos: 3, vagas: 2, area: 390, lote: [12, 3, 0],
    texto: 'Sala de pé-direito duplo com escada helicoidal de concreto e uma janela inteira virada para o porto.',
    itens: ['Pé-direito duplo', 'Vista para o porto', 'Lavabo', 'Depósito'],
    fotos: [
      ['res-duplex.webp', 'Sala de pé-direito duplo com escada helicoidal de concreto e janela inteira para o mar'],
      ['cl-cozinha.webp', 'Cozinha com ilha de mármore e banquetas de couro, aberta para a vista'],
    ],
  },
  {
    id: 'mirante', nome: 'Terreno Mirante', tipo: 'terreno', negocio: 'venda', bairro: 'Mirante', preco: 3100000,
    quartos: 0, vagas: 0, area: 2400, lote: [5, 0, 0],
    texto: 'No alto do morro, demarcado e com projeto aprovado para dois pavimentos. O mar inteiro lá embaixo.',
    itens: ['Projeto aprovado', 'Topografia feita', 'Vista para o mar'],
    fotos: [
      ['res-terreno.webp', 'Terreno no alto de um morro, demarcado com estacas, com o mar lá embaixo'],
    ],
  },
  {
    id: 'mare', nome: 'Apartamento Maré', tipo: 'apartamento', negocio: 'aluguel', bairro: 'Centro', preco: 9800,
    quartos: 2, vagas: 1, area: 160, lote: [6, 3, 2],
    texto: 'Apartamento mobiliado a duas quadras da praia, com sala integrada e varanda de canto.',
    itens: ['Mobiliado', 'Varanda de canto', 'Aceita pet', 'Academia no prédio'],
    fotos: [
      ['cl-jantar.webp', 'Sala de jantar e cozinha integradas, com a vista da varanda'],
      ['cl-living.webp', 'Living com vaso de oliveira junto ao vidro, ao pôr do sol'],
      ['cl-quarto.webp', 'Quarto com forro de madeira e piso claro'],
    ],
  },
  {
    id: 'cais', nome: 'Casa Cais', tipo: 'casa', negocio: 'aluguel', bairro: 'Porto Velho', preco: 14500,
    quartos: 3, vagas: 2, area: 280, lote: [11, 2, 1],
    texto: 'Casa de esquina no bairro do porto, com varanda coberta e piscina pequena no quintal.',
    itens: ['Piscina', 'Varanda coberta', 'Casa de esquina', 'Contrato de 30 meses'],
    fotos: [
      ['cl-casa-vale.webp', 'Casa térrea branca com a piscina na frente da sala envidraçada'],
      ['cl-casa-patio.webp', 'Pátio com árvore e espreguiçadeiras ao lado da piscina, ao pôr do sol'],
      ['cl-fundos.webp', 'Fundos da casa acesos, com o deck e a piscina'],
    ],
  },
];

const mi = (n) => (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
export const precoCurto = (im) => (im.negocio === 'aluguel'
  ? `R$ ${(im.preco / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil/mês`
  : `R$ ${mi(im.preco)} mi`);
export const precoLongo = (im) => `R$ ${im.preco.toLocaleString('pt-BR')}${im.negocio === 'aluguel' ? ' /mês' : ''}`;
export const resumo = (im) => (im.tipo === 'terreno'
  ? `${im.area.toLocaleString('pt-BR')} m² · terreno`
  : `${im.quartos} ${im.quartos === 1 ? 'quarto' : 'quartos'} · ${im.vagas} ${im.vagas === 1 ? 'vaga' : 'vagas'} · ${im.area} m²`);
export const TIPO = { casa: 'Casa', apartamento: 'Apartamento', terreno: 'Terreno' };
export const porId = (id) => IMOVEIS.find((i) => i.id === id);
export const foto = (arq) => `${import.meta.env.BASE_URL}img/${arq}`;
