// Bigode Pet (marca fictícia): serviços e agenda do dia. Usado pelo navegador e pelo servidor.
// Sem preço, telefone ou endereço: a demo não inventa esses dados.

export const SERVICOS = {
  banho: { nome: 'Banho', icone: '🫧' },
  'banho-tosa': { nome: 'Banho e tosa', icone: '✂️' },
  tosa: { nome: 'Tosa higiênica', icone: '✂️' },
};

export const BANCADAS = ['Bancada 1', 'Bancada 2'];
export const HORAS = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];

// horários que já chegam ocupados (pets fictícios)
const INICIAL = [
  { hora: '09:00', bancada: 0, pet: 'Thor', especie: 'cão', porte: 'grande', servico: 'banho-tosa', origem: 'balcão' },
  { hora: '09:00', bancada: 1, pet: 'Mel', especie: 'cão', porte: 'pequeno', servico: 'banho', origem: 'balcão' },
  { hora: '10:00', bancada: 0, pet: 'Paçoca', especie: 'cão', porte: 'médio', servico: 'banho', origem: 'telefone' },
  { hora: '11:00', bancada: 1, pet: 'Luna', especie: 'gato', porte: 'pequeno', servico: 'banho', origem: 'balcão' },
  { hora: '13:00', bancada: 0, pet: 'Bob', especie: 'cão', porte: 'médio', servico: 'tosa', origem: 'telefone' },
  { hora: '15:00', bancada: 1, pet: 'Amora', especie: 'cão', porte: 'pequeno', servico: 'banho-tosa', origem: 'balcão' },
];

export function agendaInicial() {
  return INICIAL.map((a) => ({ ...a }));
}

export function livres(agenda) {
  return HORAS.filter((h) => agenda.filter((a) => a.hora === h).length < BANCADAS.length);
}

// marca no primeiro lugar livre do horário; devolve o agendamento ou um erro
export function marcar(agenda, dados) {
  const hora = String(dados.hora || '').trim().padStart(5, '0');
  if (!HORAS.includes(hora)) return { erro: `Horário ${dados.hora} não existe na agenda. Livres: ${livres(agenda).join(', ')}.` };
  const ocupadas = agenda.filter((a) => a.hora === hora).map((a) => a.bancada);
  const bancada = BANCADAS.findIndex((_, i) => !ocupadas.includes(i));
  if (bancada < 0) return { erro: `O horário ${hora} acabou de ser preenchido. Livres: ${livres(agenda).join(', ')}.` };
  const servico = SERVICOS[dados.servico] ? dados.servico : 'banho';
  const novo = {
    hora,
    bancada,
    pet: String(dados.pet || 'Pet').slice(0, 24),
    especie: dados.especie === 'gato' ? 'gato' : 'cão',
    porte: ['pequeno', 'médio', 'grande'].includes(dados.porte) ? dados.porte : 'médio',
    servico,
    tutor: String(dados.tutor || '').slice(0, 30),
    origem: 'ia',
  };
  agenda.push(novo);
  return { agendamento: novo };
}
