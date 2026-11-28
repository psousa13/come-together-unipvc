export const CAMPUS = {
  ESTG: { name: 'Escola Superior de Tecnologia e Gestão', town: 'Viana do Castelo', lat: 41.694437, lng: -8.84695 },
  ESE: { name: 'Escola Superior de Educação', town: 'Viana do Castelo', lat: 41.703402, lng: -8.820383 },
  ESS: { name: 'Escola Superior de Saúde', town: 'Viana do Castelo', lat: 41.697688, lng: -8.835352 },
  ESA: { name: 'Escola Superior Agrária', town: 'Ponte de Lima', lat: 41.792922, lng: -8.541678 },
  ESCE: { name: 'Escola Superior de Ciências Empresariais', town: 'Valença', lat: 42.031976, lng: -8.632956 },
  ESDL: { name: 'Escola Superior de Desporto e Lazer', town: 'Melgaço', lat: 42.117374, lng: -8.271085 },
};

export const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILES_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export function campusOf(school) {
  return CAMPUS[school] || CAMPUS.ESTG;
}

export function placeOf(e) {
  if (e.location && e.location.lat != null && e.location.lng != null) return [e.location.lat, e.location.lng];
  const c = CAMPUS[e.school];
  return c ? [c.lat, c.lng] : null;
}

export function originOf(e) {
  if (e.origin === 'official') return 'official';
  return e.community ? 'community' : 'member';
}
