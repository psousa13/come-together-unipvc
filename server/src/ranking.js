const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function buildAffinity(history) {
  const out = { school: {}, community: {}, organizer: {}, origin: {} };
  const add = (map, key, w) => {
    if (key) map[key] = (map[key] || 0) + w;
  };
  for (const h of history) {
    const w = h.stars ? (h.stars - 3) / 2 + 0.3 : 0.5;
    add(out.school, h.school, w);
    add(out.community, h.community, w);
    add(out.organizer, h.organizer, w);
    add(out.origin, h.origin, w);
  }
  return out;
}

const bounded = (map, key) => clamp(map[key] || 0, -2, 3);

function smoothedAvg(sum, n, globalMean, weight = 5) {
  return (sum + weight * globalMean) / (n + weight);
}

function scoreEvent(e, ctx) {
  const now = ctx.now;
  const org = String(e.organizerId);
  const com = e.communityId ? String(e.communityId) : '';
  const rep = ctx.reputation[org] || { followers: 0, ratingSum: 0, ratingCount: 0 };
  const avg = smoothedAvg(rep.ratingSum, rep.ratingCount, ctx.globalMean);
  const hoursLeft = Math.max(0, (new Date(e.startsAt).getTime() - now) / HOUR);
  const friends = e.friendsGoing;
  const hist = {
    community: com ? bounded(ctx.affinity.community, com) : 0,
    organizer: bounded(ctx.affinity.organizer, org),
    school: bounded(ctx.affinity.school, e.school),
    origin: bounded(ctx.affinity.origin, e.origin),
  };

  const parts = {
    followsOrganizer: ctx.following.has(org) ? 3 : 0,
    community: com && ctx.communities.has(com) ? 2.5 : 0,
    ownSchool: e.school === ctx.school ? 1.5 : 0,
    friends: Math.min(friends, 3) * 1.5,
    popularity: Math.log1p(e.attendeesCount) * 0.6,
    soon: Math.exp(-hoursLeft / 72) * 2,
    history: hist.community * 1.0 + hist.organizer * 1.0 + hist.school * 0.6 + hist.origin * 0.4,
    followers: Math.log10(1 + rep.followers) * 0.8,
    quality: (avg - ctx.globalMean) * 0.8,
    official: e.origin === 'official' ? 0.8 : 0,
    going: e.isGoing ? -2.5 : 0,
    jitter: (hash(`${ctx.seed}:${e.id}`) - 0.5) * 0.6,
  };

  const reasons = [];
  if (friends > 0) reasons.push(friends === 1 ? 'Uma pessoa que segues vai' : `${friends} pessoas que segues vão`);
  if (parts.followsOrganizer) reasons.push('Organizado por quem segues');
  if (parts.community) reasons.push(ctx.followedOnly.has(com) ? 'De uma comunidade que segues' : 'Da tua comunidade');
  if (hist.community >= 0.8) reasons.push('Gostaste de eventos desta comunidade');
  else if (hist.organizer >= 0.8) reasons.push('Gostaste de eventos deste organizador');
  if (parts.ownSchool) reasons.push('Da tua escola');
  if (rep.ratingCount >= 3 && avg >= 4.3) reasons.push('Organizador bem avaliado');
  if (e.origin === 'official') reasons.push('Evento oficial da UniPVC');
  if (hoursLeft <= 48) reasons.push('Começa em breve');
  if (e.attendeesCount >= 10) reasons.push(`${e.attendeesCount} pessoas vão`);
  if (!reasons.length) reasons.push('Sugestão para ti');

  const score = Object.values(parts).reduce((a, b) => a + b, 0);
  const tags = [];
  if (friends > 0) tags.push('friends');
  if (parts.community) tags.push('community');
  if (hoursLeft <= 168) tags.push('week');
  if (parts.ownSchool) tags.push('school');
  return { score, reasons: reasons.slice(0, 2), key: com ? `c:${com}` : `o:${org}`, tags };
}

function scoreRating(r, ctx) {
  const ageDays = Math.max(0, (ctx.now - new Date(r.createdAt).getTime()) / DAY);
  const author = String(r.authorId);
  const org = String(r.organizerId);
  const com = r.communityId ? String(r.communityId) : '';
  const parts = {
    follows: ctx.following.has(author) ? 3 : 0,
    sameSchool: r.authorSchool && r.authorSchool === ctx.school ? 0.6 : 0,
    eventSchool: r.eventSchool === ctx.school ? 0.8 : 0,
    organizer: ctx.following.has(org) ? 1.2 : 0,
    community: com && ctx.communities.has(com) ? 1.2 : 0,
    fresh: Math.exp(-ageDays / 10) * 2,
    positive: r.stars >= 4 ? 0.5 : r.stars <= 2 ? -0.5 : 0,
    text: r.text ? 0.4 : 0,
    jitter: (hash(`${ctx.seed}:${r.id}`) - 0.5) * 0.6,
  };
  const reasons = [];
  if (parts.follows) reasons.push('Avaliação de quem segues');
  if (parts.community) reasons.push('De uma comunidade que segues');
  else if (parts.organizer) reasons.push('Sobre um evento de quem segues');
  if (parts.eventSchool) reasons.push('Da tua escola');
  if (!reasons.length) reasons.push('Avaliação recente');
  const score = Object.values(parts).reduce((a, b) => a + b, 0) - 0.8;
  return { score, reasons: reasons.slice(0, 2), key: `u:${author}` };
}

function rerank(scored, limit = Infinity) {
  const pool = scored.slice().sort((a, b) => b.score - a.score);
  const used = {};
  const out = [];
  while (pool.length && out.length < limit) {
    let best = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const adj = pool[i].score - (used[pool[i].key] || 0) * 1.5;
      if (adj > bestScore) {
        bestScore = adj;
        best = i;
      }
    }
    const [pick] = pool.splice(best, 1);
    used[pick.key] = (used[pick.key] || 0) + 1;
    out.push(pick);
  }
  return out;
}

module.exports = { buildAffinity, smoothedAvg, scoreEvent, scoreRating, rerank };
