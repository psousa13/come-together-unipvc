const DAY = 24 * 3600 * 1000;
const HOUR = 3600 * 1000;

const CAMPUS = {
  ESTG: [41.694437, -8.84695],
  ESE: [41.703402, -8.820383],
  ESS: [41.697688, -8.835352],
  ESA: [41.792922, -8.541678],
  ESCE: [42.031976, -8.632956],
  ESDL: [42.117374, -8.271085],
};

const USERS = [
  ['marta', 'Marta', 'ESTG', 'Engenharia Informática'],
  ['rui', 'Rui', 'ESTG', 'Engenharia Civil'],
  ['ines', 'Inês', 'ESE', 'Educação Básica'],
  ['tomas', 'Tomás', 'ESE', 'Artes Plásticas'],
  ['clara', 'Clara', 'ESS', 'Enfermagem'],
  ['diogo', 'Diogo', 'ESS', 'Fisioterapia'],
  ['bia', 'Beatriz', 'ESA', 'Engenharia Agronómica'],
  ['hugo', 'Hugo', 'ESA', 'Ciências do Ambiente'],
  ['sofia', 'Sofia', 'ESCE', 'Gestão'],
  ['andre', 'André', 'ESCE', 'Contabilidade'],
  ['leo', 'Leonor', 'ESDL', 'Desporto'],
  ['nuno', 'Nuno', 'ESDL', 'Lazer e Turismo'],
];

const COMMUNITIES = [
  ['Clube de Xadrez (demo)', 'Partidas e torneios relâmpago para todos os níveis.', 'rui', ['marta', 'tomas', 'clara', 'hugo', 'sofia']],
  ['Corrida do Campus (demo)', 'Treinos de corrida abertos a quem quiser aparecer.', 'leo', ['nuno', 'diogo', 'bia', 'andre', 'ines']],
  ['Cinema ao Ar Livre (demo)', 'Sessões de cinema ao fim do dia, quando o tempo ajuda.', 'tomas', ['ines', 'marta', 'sofia', 'clara']],
  ['Jogos de Tabuleiro (demo)', 'Tardes de jogos de mesa e de cartas.', 'andre', ['sofia', 'rui', 'hugo', 'nuno', 'marta']],
  ['Voluntariado Verde (demo)', 'Limpezas, plantações e ações de sensibilização.', 'bia', ['hugo', 'clara', 'diogo', 'ines']],
];

const EVENTS = [
  ['Torneio relâmpago de xadrez', 'ESTG', 'rui', 'Clube de Xadrez (demo)', 3, 18, 3, 'Sala de convívio da ESTG', ['marta', 'tomas', 'sofia', 'hugo']],
  ['Treino de corrida ao pôr do sol', 'ESDL', 'leo', 'Corrida do Campus (demo)', 2, 18, 2, 'Pista junto ao pavilhão', ['nuno', 'diogo', 'bia', 'andre', 'ines', 'marta']],
  ['Cinema ao ar livre: sessão de verão', 'ESE', 'tomas', 'Cinema ao Ar Livre (demo)', 6, 21, 2, 'Pátio da ESE', ['ines', 'marta', 'sofia', 'clara', 'rui']],
  ['Tarde de jogos de tabuleiro', 'ESCE', 'andre', 'Jogos de Tabuleiro (demo)', 4, 15, 4, 'Bar da ESCE', ['sofia', 'rui', 'hugo', 'nuno']],
  ['Plantação de árvores no campus', 'ESA', 'bia', 'Voluntariado Verde (demo)', 9, 10, 4, 'Jardim da ESA', ['hugo', 'clara', 'diogo', 'ines', 'marta', 'leo']],
  ['Workshop de primeiros socorros', 'ESS', 'clara', '', 7, 14, 3, 'Auditório da ESS', ['diogo', 'ines', 'leo', 'bia', 'rui']],
  ['Noite de karaoke', 'ESTG', 'marta', '', 11, 21, 3, 'Cantina da ESTG', ['rui', 'tomas', 'nuno', 'sofia', 'andre', 'clara', 'bia']],
  ['Feira de troca de livros', 'ESE', 'ines', '', 5, 11, 4, 'Biblioteca da ESE', ['tomas', 'marta', 'hugo']],
  ['Caminhada pela ecovia', 'ESDL', 'nuno', 'Corrida do Campus (demo)', 13, 9, 3, 'Entrada do campus', ['leo', 'diogo', 'bia']],
  ['Introdução ao empreendedorismo', 'ESCE', 'sofia', '', 8, 16, 2, 'Sala 2.04', ['andre', 'rui', 'marta', 'clara']],
  ['Xadrez para iniciantes', 'ESE', 'tomas', 'Clube de Xadrez (demo)', 15, 17, 2, 'Sala de estudo da ESE', ['ines', 'sofia']],
  ['Limpeza das margens do rio', 'ESTG', 'hugo', 'Voluntariado Verde (demo)', 18, 10, 4, 'Parque da cidade', ['bia', 'marta', 'rui', 'leo', 'nuno', 'diogo']],
  ['Torneio de Catan', 'ESCE', 'andre', 'Jogos de Tabuleiro (demo)', -4, 15, 3, 'Bar da ESCE', ['sofia', 'rui', 'nuno', 'hugo']],
  ['Cinema ao ar livre: sessão de outono', 'ESE', 'tomas', 'Cinema ao Ar Livre (demo)', -9, 20, 2, 'Pátio da ESE', ['ines', 'marta', 'clara', 'sofia']],
  ['Corrida solidária de 5 km', 'ESDL', 'leo', 'Corrida do Campus (demo)', -13, 10, 3, 'Pista junto ao pavilhão', ['nuno', 'diogo', 'bia', 'andre', 'marta']],
  ['Palestra sobre saúde mental', 'ESS', 'diogo', '', -6, 14, 2, 'Auditório da ESS', ['clara', 'ines', 'leo', 'hugo']],
];
const RATINGS = [
  ['Torneio de Catan', 'sofia', 5, 'Muito bem organizado, adorei.'],
  ['Torneio de Catan', 'rui', 4, 'Boa tarde, faltou mais tempo.'],
  ['Torneio de Catan', 'nuno', 5, ''],
  ['Cinema ao ar livre: sessão de outono', 'ines', 5, 'Ambiente fantástico e boa escolha de filme.'],
  ['Cinema ao ar livre: sessão de outono', 'marta', 4, ''],
  ['Cinema ao ar livre: sessão de outono', 'clara', 3, 'Estava frio, levem manta.'],
  ['Corrida solidária de 5 km', 'nuno', 5, 'Percurso lindo e boa causa.'],
  ['Corrida solidária de 5 km', 'diogo', 4, ''],
  ['Corrida solidária de 5 km', 'marta', 5, 'Repetia já amanhã.'],
  ['Palestra sobre saúde mental', 'clara', 5, 'Conversa muito útil.'],
  ['Palestra sobre saúde mental', 'hugo', 4, ''],
];

const FOLLOWS = {
  marta: ['rui', 'ines', 'tomas', 'sofia'],
  rui: ['marta', 'andre', 'hugo'],
  ines: ['tomas', 'marta', 'clara', 'bia'],
  tomas: ['ines', 'marta', 'sofia'],
  clara: ['diogo', 'ines', 'bia', 'leo'],
  diogo: ['clara', 'leo', 'nuno'],
  bia: ['hugo', 'clara', 'ines', 'leo'],
  hugo: ['bia', 'rui', 'diogo'],
  sofia: ['andre', 'tomas', 'marta', 'rui'],
  andre: ['sofia', 'rui', 'nuno'],
  leo: ['nuno', 'diogo', 'bia', 'andre'],
  nuno: ['leo', 'diogo', 'andre', 'hugo'],
};

const EMAIL_DOMAIN = 'demo.ipvc.pt';

function build(now) {
  const users = USERS.map(([key, name, school, course]) => ({
    key,
    email: `demo.${key}@${EMAIL_DOMAIN}`,
    username: `demo_${key}`,
    displayName: `${name} (demo)`,
    school,
    memberType: 'Estudante',
    course,
    bio: 'Conta de demonstração.',
  }));
  const events = EVENTS.map(([title, school, organizer, community, dayOffset, hour, hours, place, going], i) => {
    const day = new Date(now + dayOffset * DAY);
    day.setHours(hour, 0, 0, 0);
    const [lat, lng] = CAMPUS[school];
    return {
      title,
      description: `${title}. Evento de demonstração, criado para mostrar a aplicação.`,
      school,
      organizer,
      community,
      startsAt: day,
      endsAt: new Date(day.getTime() + hours * HOUR),
      location: { name: place, lat: lat + (i % 5) * 0.0004, lng: lng + (i % 3) * 0.0004 },
      going,
      createdAt: new Date(now - (EVENTS.length - i) * 5 * HOUR),
    };
  });
  return { users, communities: COMMUNITIES, events, ratings: RATINGS, follows: FOLLOWS };
}

module.exports = { build, EMAIL_DOMAIN };