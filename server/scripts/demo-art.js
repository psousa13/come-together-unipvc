const W = 640;
const H = 480;

const SCHOOL = {
  ESTG: ['#1d3b8b', '#4f7cff'],
  ESE: ['#e8663d', '#f6b26b'],
  ESS: ['#0f766e', '#5eead4'],
  ESA: ['#2f7d32', '#a3d977'],
  ESCE: ['#b7791f', '#f6d365'],
  ESDL: ['#7c2d5b', '#f472b6'],
};
const PAIRS = Object.values(SCHOOL);
const FALLBACK = ['#1f2a44', '#6b7bb3'];

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const white = (o) => `fill="#fff" fill-opacity="${o}"`;

function checker() {
  let s = '';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2) s += `<rect x="${160 + c * 40}" y="${80 + r * 40}" width="40" height="40" ${white(0.3)}/>`;
    }
  }
  return `<rect x="160" y="80" width="320" height="320" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="6"/>${s}`;
}

function run() {
  return (
    `<circle cx="470" cy="150" r="70" ${white(0.85)}/>` +
    `<path d="M0 380 Q320 290 640 380 V480 H0Z" fill="#000" fill-opacity=".22"/>` +
    `<path d="M0 410 Q320 320 640 410" stroke="#fff" stroke-opacity=".7" stroke-width="6" fill="none"/>` +
    `<path d="M0 445 Q320 355 640 445" stroke="#fff" stroke-opacity=".5" stroke-width="6" fill="none"/>`
  );
}

function cinema() {
  return (
    `<rect x="110" y="80" width="420" height="240" rx="14" fill="#0b1020" fill-opacity=".85"/>` +
    `<path d="M290 150 L290 250 L370 200Z" ${white(0.95)}/>` +
    `<rect x="300" y="320" width="40" height="60" ${white(0.5)}/>` +
    `<rect x="230" y="380" width="180" height="14" rx="7" ${white(0.5)}/>`
  );
}

function trees(seed) {
  let s = `<path d="M0 400 Q320 350 640 400 V480 H0Z" fill="#000" fill-opacity=".25"/>`;
  for (let i = 0; i < 6; i++) {
    const x = 70 + i * 100;
    const h = 130 + ((seed >> (i * 3)) & 7) * 12;
    s += `<rect x="${x - 6}" y="380" width="12" height="40" fill="#fff" fill-opacity=".5"/>`;
    s += `<path d="M${x} ${400 - h} L${x - 50} 390 L${x + 50} 390Z" ${white(0.7)}/>`;
  }
  return s;
}

function karaoke() {
  return (
    `<path d="M120 0 L220 480 L20 480Z" ${white(0.12)}/>` +
    `<path d="M520 0 L620 480 L420 480Z" ${white(0.12)}/>` +
    `<circle cx="320" cy="210" r="90" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="5"/>` +
    `<circle cx="320" cy="210" r="56" ${white(0.9)}/>` +
    `<rect x="296" y="266" width="48" height="130" rx="24" ${white(0.9)}/>`
  );
}

function books() {
  let s = '';
  for (let i = 0; i < 4; i++) {
    const w = 260 - i * 30;
    s += `<rect x="${320 - w / 2 + (i % 2) * 10}" y="${330 - i * 60}" width="${w}" height="48" rx="6" ${white(0.45 + i * 0.15)}/>`;
  }
  return s;
}

function cross() {
  return (
    `<rect x="190" y="90" width="260" height="260" rx="40" ${white(0.92)}/>` +
    `<rect x="290" y="130" width="60" height="180" rx="10" fill="#d62839"/>` +
    `<rect x="230" y="190" width="180" height="60" rx="10" fill="#d62839"/>`
  );
}

function bars() {
  return (
    `<rect x="130" y="260" width="70" height="120" rx="8" ${white(0.5)}/>` +
    `<rect x="230" y="200" width="70" height="180" rx="8" ${white(0.65)}/>` +
    `<rect x="330" y="140" width="70" height="240" rx="8" ${white(0.8)}/>` +
    `<rect x="430" y="90" width="70" height="290" rx="8" ${white(0.95)}/>` +
    `<path d="M120 400 H520" stroke="#fff" stroke-opacity=".7" stroke-width="6"/>`
  );
}

function talk() {
  return (
    `<rect x="120" y="100" width="260" height="130" rx="30" ${white(0.9)}/>` +
    `<path d="M170 230 L160 280 L220 230Z" ${white(0.9)}/>` +
    `<rect x="260" y="250" width="260" height="120" rx="30" ${white(0.5)}/>` +
    `<path d="M470 370 L490 410 L430 370Z" ${white(0.5)}/>`
  );
}

function hills(seed) {
  const x = 150 + (seed % 340);
  return (
    `<circle cx="${x}" cy="140" r="64" ${white(0.85)}/>` +
    `<path d="M0 360 Q160 260 320 350 T640 340 V480 H0Z" fill="#000" fill-opacity=".2"/>` +
    `<path d="M0 420 Q200 340 400 420 T640 410 V480 H0Z" fill="#000" fill-opacity=".25"/>`
  );
}

const MOTIFS = [
  [/xadrez|catan|tabuleiro/i, checker],
  [/corrida|caminhada/i, run],
  [/cinema/i, cinema],
  [/planta|limpeza|volunt/i, trees],
  [/karaoke/i, karaoke],
  [/livros/i, books],
  [/socorros/i, cross],
  [/empreend/i, bars],
  [/palestra/i, talk],
];

function svg(title, pair, seed, viewBox) {
  const p = seed % 2 ? [pair[1], pair[0]] : pair;
  const motif = (MOTIFS.find(([re]) => re.test(title)) || [null, hills])[1];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p[0]}"/><stop offset="1" stop-color="${p[1]}"/></linearGradient></defs>` +
    `<rect width="${W}" height="${H}" fill="url(#g)"/>${motif(seed)}</svg>`
  );
}

const uri = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`;

function eventArt(title, school) {
  const seed = hash(title);
  return { data: uri(svg(title, SCHOOL[school] || FALLBACK, seed, `0 0 ${W} ${H}`)) };
}

function communityArt(name) {
  const seed = hash(name);
  const image = uri(svg(name, PAIRS[seed % PAIRS.length], seed, '80 0 480 480'));
  return { avatar: image, thumb: image };
}

module.exports = { eventArt, communityArt };