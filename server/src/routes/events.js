const express = require('express');
const Event = require('../models/Event');
const User = require('../models/User');
const Community = require('../models/Community');
const Rating = require('../models/Rating');
const { requireAuth } = require('../middleware/auth');
const { SCHOOLS } = require('../constants');
const { notifyGoing, notifyAttendees } = require('../notify');
const { isAdmin, canManageEvent, isCommunityAdmin } = require('../permissions');
const { emitAll } = require('../realtime');

const router = express.Router();
router.use(requireAuth);

const ID_RE = /^[a-f\d]{24}$/i;
const URL_RE = /^https?:\/\/\S+$/i;
const IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/]+={0,2}$/i;
const PHOTO_MAX = 400000;
const THUMB_MAX = 60000;
const PHOTOS_LIMIT = 5;

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    if (err.name === 'ValidationError') {
      const first = Object.values(err.errors)[0];
      return res.status(400).json({ error: first ? first.message : 'Dados inválidos.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Erro interno.' });
  });

const bad = (res, error) => res.status(400).json({ error });

const isImage = (value, max) => typeof value === 'string' && value.length <= max && IMAGE_RE.test(value);

const photosJson = (e) => ({
  photos: (e.photos || []).map((p) => ({ id: String(p._id), src: p.data })),
  coverPhoto: e.coverPhoto ? String(e.coverPhoto) : null,
});

function parseDate(value) {
  if (value === undefined || value === null || value === '') return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function visibleTo(me) {
  if (isAdmin(me)) return {};
  const mine = await Community.find({ members: me._id }).distinct('_id');
  return {
    $or: [{ isPrivate: false }, { organizer: me._id }, { attendees: me._id }, { community: { $in: mine } }],
  };
}

async function ratingSummaries(ids) {
  const rows = await Rating.aggregate([
    { $match: { event: { $in: ids } } },
    { $group: { _id: '$event', avg: { $avg: '$stars' }, count: { $sum: 1 } } },
  ]);
  const map = {};
  rows.forEach((x) => {
    map[String(x._id)] = { ratingAvg: Math.round(x.avg * 10) / 10, ratingCount: x.count };
  });
  return map;
}

const NO_RATINGS = { ratingAvg: null, ratingCount: 0 };

function toJson(e, me) {
  const org = e.organizer && e.organizer._id ? e.organizer : null;
  const meId = String(me._id);
  return {
    id: String(e._id),
    title: e.title,
    description: e.description,
    startsAt: e.startsAt,
    endsAt: e.endsAt,
    school: e.school,
    location: {
      name: (e.location && e.location.name) || '',
      lat: e.location && e.location.lat != null ? e.location.lat : null,
      lng: e.location && e.location.lng != null ? e.location.lng : null,
    },
    ticketUrl: e.ticketUrl,
    thumb: (e.coverPhoto && e.thumb) || '',
    origin: e.origin,
    isPrivate: e.isPrivate,
    cancelled: e.cancelled,
    ended: e.endsAt < new Date(),
    organizer: org
      ? { username: org.username || null, displayName: org.displayName || '', avatar: org.avatar }
      : null,
    community:
      e.community && e.community._id
        ? { id: String(e.community._id), name: e.community.name, thumb: e.community.thumb || '' }
        : null,
    isMine: org ? String(org._id) === meId : false,
    attendeesCount: e.attendees.length,
    isGoing: e.attendees.some((a) => String(a) === meId),
    createdAt: e.createdAt,
  };
}

// Valida os campos comuns de criar e editar. Devolve { error } ou { fields }.
function readFields(b, fallbackSchool) {
  const fail = (error) => ({ error });
  const title = typeof b.title === 'string' ? b.title.trim() : '';
  if (title.length < 3 || title.length > 100) {
    return fail('O título deve ter entre 3 e 100 caracteres.');
  }
  const description = typeof b.description === 'string' ? b.description.trim() : '';
  if (description.length > 2000) return fail('A descrição pode ter no máximo 2000 caracteres.');

  const startsAt = parseDate(b.startsAt);
  const endsAt = parseDate(b.endsAt);
  if (!startsAt || !endsAt) return fail('Datas inválidas.');
  if (endsAt <= startsAt) return fail('O fim do evento tem de ser depois do início.');

  const school = b.school || fallbackSchool;
  if (!SCHOOLS.includes(school)) return fail('Escola inválida.');

  const loc = b.location || {};
  const name = typeof loc.name === 'string' ? loc.name.trim() : '';
  if (name.length > 120) return fail('O nome do local pode ter no máximo 120 caracteres.');
  const location = { name };
  const hasLat = loc.lat !== undefined && loc.lat !== null;
  const hasLng = loc.lng !== undefined && loc.lng !== null;
  if (hasLat !== hasLng) return fail('Indica latitude e longitude em conjunto.');
  if (hasLat) {
    if (
      typeof loc.lat !== 'number' ||
      typeof loc.lng !== 'number' ||
      !Number.isFinite(loc.lat) ||
      !Number.isFinite(loc.lng) ||
      Math.abs(loc.lat) > 90 ||
      Math.abs(loc.lng) > 180
    ) {
      return fail('Coordenadas inválidas.');
    }
    location.lat = loc.lat;
    location.lng = loc.lng;
  }

  const ticketUrl = typeof b.ticketUrl === 'string' ? b.ticketUrl.trim() : '';
  if (ticketUrl && (ticketUrl.length > 300 || !URL_RE.test(ticketUrl))) {
    return fail('Ligação de bilhetes inválida.');
  }

  return { fields: { title, description, startsAt, endsAt, school, location, ticketUrl } };
}

router.get(
  '/',
  wrap(async (req, res) => {
    const me = req.user;
    const { school, from, to, q, origin } = req.query;
    const past = req.query.past === '1';
    const now = new Date();
    const and = [await visibleTo(me), { cancelled: false }];

    if (school !== undefined) {
      if (!SCHOOLS.includes(school)) return bad(res, 'Escola inválida.');
      and.push({ school });
    }
    if (origin !== undefined) {
      if (!['official', 'member'].includes(origin)) return bad(res, 'Origem inválida.');
      and.push({ origin });
    }
    if (from !== undefined) {
      const d = parseDate(from);
      if (!d) return bad(res, 'Data "from" inválida.');
      and.push({ startsAt: { $gte: d } });
    }
    if (to !== undefined) {
      const d = parseDate(to);
      if (!d) return bad(res, 'Data "to" inválida.');
      and.push({ startsAt: { $lte: d } });
    }
    if (past) and.push({ endsAt: { $lt: now } });
    else if (from === undefined) and.push({ endsAt: { $gte: now } });

    if (q !== undefined) {
      const text = typeof q === 'string' ? q.trim() : '';
      if (text.length < 2) return bad(res, 'A pesquisa precisa de pelo menos 2 caracteres.');
      and.push({ title: new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') });
    }
    if (req.query.going === '1') and.push({ attendees: me._id });
    if (req.query.mine === '1') and.push({ organizer: me._id });
    if (req.query.community !== undefined) {
      if (!ID_RE.test(req.query.community)) return bad(res, 'Comunidade inválida.');
      and.push({ community: req.query.community });
    }

    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

    const events = await Event.find({ $and: and })
      .sort({ startsAt: past ? -1 : 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('organizer', 'username displayName')
      .populate('community', 'name thumb')
      .lean();

    const sums = await ratingSummaries(events.map((e) => e._id));
    res.json({ events: events.map((e) => ({ ...toJson(e, me), ...(sums[String(e._id)] || NO_RATINGS) })) });
  })
);

router.post(
  '/',
  wrap(async (req, res) => {
    const me = req.user;
    const isAdmin = me.role === 'admin';
    if (!isAdmin && !me.username) {
      return res.status(403).json({ error: 'Conclui o registo antes de criar eventos.' });
    }
    const b = req.body || {};
    const read = readFields(b, me.school);
    if (read.error) return bad(res, read.error);
    const { title, description, startsAt, endsAt, school, location, ticketUrl } = read.fields;

    if (b.origin !== undefined && !['official', 'member'].includes(b.origin)) {
      return bad(res, 'Origem inválida.');
    }
    if (b.origin === 'official' && !isAdmin) {
      return res.status(403).json({ error: 'Só a UniPVC pode criar eventos oficiais.' });
    }
    let community = null;
    if (b.community !== undefined && b.community !== null && b.community !== '') {
      if (typeof b.community !== 'string' || !ID_RE.test(b.community)) return bad(res, 'Comunidade inválida.');
      community = await Community.findById(b.community).select('admins').lean();
      if (!community) return res.status(404).json({ error: 'Comunidade não encontrada.' });
      if (!isCommunityAdmin(me, community)) {
        return res.status(403).json({ error: 'Só os administradores da comunidade podem criar eventos em nome dela.' });
      }
    }
    if (b.isPrivate !== undefined && typeof b.isPrivate !== 'boolean') return bad(res, 'Privacidade inválida.');
    const isPrivate = b.isPrivate === true;
    if (isPrivate && !community) return bad(res, 'Só os eventos de uma comunidade podem ser privados.');

    const created = await Event.create({
      title,
      description,
      startsAt,
      endsAt,
      organizer: me._id,
      community: community ? community._id : null,
      isPrivate,
      school,
      origin: b.origin === 'official' ? 'official' : 'member',
      location,
      ticketUrl,
    });
    const event = await Event.findById(created._id)
      .populate('organizer', 'username displayName avatar')
      .populate('community', 'name thumb')
      .lean();
    emitAll('event:changed', { type: 'created', id: String(created._id) });
    res.status(201).json({ event: { ...toJson(event, me), photos: [], coverPhoto: null } });
  })
);

router.get(
  '/:id',
  wrap(async (req, res) => {
    const me = req.user;
    if (!ID_RE.test(req.params.id)) return res.status(404).json({ error: 'Evento não encontrado.' });
    const e = await Event.findOne({ $and: [{ _id: req.params.id }, await visibleTo(me)] })
      .select('+photos')
      .populate('organizer', 'username displayName avatar')
      .populate('community', 'name thumb')
      .lean();
    if (!e) return res.status(404).json({ error: 'Evento não encontrado.' });

    const people = await User.find({ _id: { $in: e.attendees.slice(0, 20) } })
      .select('username displayName')
      .lean();
    const attendeesPreview = people
      .filter((p) => p.username)
      .map((p) => ({ username: p.username, displayName: p.displayName || '' }));

    const sums = await ratingSummaries([e._id]);
    res.json({ event: { ...toJson(e, me), ...photosJson(e), attendeesPreview, ...(sums[String(e._id)] || NO_RATINGS) } });
  })
);

async function setGoing(req, res, add) {
  const me = req.user;
  if (!me.username) {
    return res.status(403).json({ error: 'Conclui o registo antes de marcar «Eu vou».' });
  }
  if (!ID_RE.test(req.params.id)) return res.status(404).json({ error: 'Evento não encontrado.' });
  const e = await Event.findOne({ $and: [{ _id: req.params.id }, await visibleTo(me)] })
    .select('cancelled endsAt title organizer')
    .lean();
  if (!e) return res.status(404).json({ error: 'Evento não encontrado.' });
  if (add && e.cancelled) return bad(res, 'Este evento foi cancelado.');
  if (add && e.endsAt < new Date()) return bad(res, 'Este evento já terminou.');

  const update = add ? { $addToSet: { attendees: me._id } } : { $pull: { attendees: me._id } };
  const result = await Event.updateOne({ _id: e._id }, update, { timestamps: false });
  const updated = await Event.findById(e._id).select('attendees').lean();
  if (add && result.modifiedCount === 1 && String(e.organizer) !== String(me._id)) {
    await notifyGoing({ organizerId: e.organizer, actor: me, event: e });
  }
  res.json({ going: add, attendeesCount: updated.attendees.length });
}

router.post('/:id/going', wrap((req, res) => setGoing(req, res, true)));
router.delete('/:id/going', wrap((req, res) => setGoing(req, res, false)));

router.post(
  '/:id/cancel',
  wrap(async (req, res) => {
    const me = req.user;
    if (!ID_RE.test(req.params.id)) return res.status(404).json({ error: 'Evento não encontrado.' });
    const e = await Event.findOne({ $and: [{ _id: req.params.id }, await visibleTo(me)] })
      .select('organizer title startsAt attendees cancelled')
      .lean();
    if (!e) return res.status(404).json({ error: 'Evento não encontrado.' });
    const allowed = canManageEvent(me, e);
    if (!allowed) {
      return res.status(403).json({ error: 'Só o organizador pode cancelar o evento.' });
    }
    await Event.updateOne({ _id: e._id }, { cancelled: true });
    if (!e.cancelled) await notifyAttendees({ type: 'cancelled', event: e, actor: me });
    emitAll('event:changed', { type: 'cancelled', id: String(e._id) });
    res.json({ cancelled: true });
  })
);

const sameTime = (a, b) => new Date(a).getTime() === new Date(b).getTime();
const samePlace = (a, b, schoolA, schoolB) =>
  schoolA === schoolB &&
  ((a && a.name) || '') === ((b && b.name) || '') &&
  ((a && a.lat) ?? null) === ((b && b.lat) ?? null) &&
  ((a && a.lng) ?? null) === ((b && b.lng) ?? null);

router.patch(
  '/:id',
  wrap(async (req, res) => {
    const me = req.user;
    if (!ID_RE.test(req.params.id)) return res.status(404).json({ error: 'Evento não encontrado.' });
    const e = await Event.findOne({ $and: [{ _id: req.params.id }, await visibleTo(me)] })
      .select('organizer community title startsAt endsAt school location cancelled attendees')
      .lean();
    if (!e) return res.status(404).json({ error: 'Evento não encontrado.' });
    if (!canManageEvent(me, e)) return res.status(403).json({ error: 'Só o organizador pode editar o evento.' });
    if (e.cancelled) return bad(res, 'Este evento foi cancelado.');
    if (e.endsAt < new Date()) return bad(res, 'Este evento já terminou.');

    const b = req.body || {};
    const read = readFields(b, e.school);
    if (read.error) return bad(res, read.error);
    const f = read.fields;

    // 'date' = mudou o início (dia ou hora); 'end' = só mudou a hora de fim.
    const startChanged = !sameTime(f.startsAt, e.startsAt);
    const endChanged = !sameTime(f.endsAt, e.endsAt);
    if (startChanged && f.startsAt <= new Date()) {
      return bad(res, 'Escolhe uma data e hora no futuro.');
    }
    const placeChanged = !samePlace(f.location, e.location, f.school, e.school);
    const sameName = f.school === e.school && f.location.name === ((e.location && e.location.name) || '');
    const placeLabel = `${f.location.name || f.school}${sameName ? ' (novo ponto no mapa)' : ''}`;

    const update = { ...f };
    if (b.isPrivate !== undefined) {
      if (typeof b.isPrivate !== 'boolean') return bad(res, 'Privacidade inválida.');
      if (b.isPrivate && !e.community) return bad(res, 'Só os eventos de uma comunidade podem ser privados.');
      update.isPrivate = b.isPrivate;
    }
    // Se a hora mudou, os lembretes voltam a poder ser enviados.
    if (startChanged) update.remindersSentAt = null;

    await Event.updateOne({ _id: e._id }, { $set: update });

    const changes = [
      ...(startChanged ? ['date'] : endChanged ? ['end'] : []),
      ...(placeChanged ? ['place'] : []),
    ];
    if (changes.length) {
      await notifyAttendees({
        type: 'updated',
        event: {
          _id: e._id,
          title: f.title,
          startsAt: f.startsAt,
          endsAt: f.endsAt,
          place: placeLabel,
          attendees: e.attendees,
        },
        actor: me,
        changes,
      });
    }
    emitAll('event:changed', { type: 'refresh', id: String(e._id) });

    const event = await Event.findById(e._id)
      .populate('organizer', 'username displayName avatar')
      .populate('community', 'name thumb')
      .lean();
    res.json({ event: toJson(event, me), changes });
  })
);

async function findManaged(req, res) {
  const me = req.user;
  if (!ID_RE.test(req.params.id)) {
    res.status(404).json({ error: 'Evento não encontrado.' });
    return null;
  }
  const e = await Event.findOne({ $and: [{ _id: req.params.id }, await visibleTo(me)] })
    .select('organizer')
    .lean();
  if (!e) {
    res.status(404).json({ error: 'Evento não encontrado.' });
    return null;
  }
  if (!canManageEvent(me, e)) {
    res.status(403).json({ error: 'Só o organizador pode gerir as fotos.' });
    return null;
  }
  return e;
}

const loadPhotos = (id) => Event.findById(id).select('+photos').lean();

async function findPhoto(req, res) {
  const managed = await findManaged(req, res);
  if (!managed) return null;
  const event = await loadPhotos(managed._id);
  const photo = (event.photos || []).find((p) => String(p._id) === req.params.photoId);
  if (!photo) {
    res.status(404).json({ error: 'Foto não encontrada.' });
    return null;
  }
  return { event, photo };
}

router.post(
  '/:id/photos',
  wrap(async (req, res) => {
    const e = await findManaged(req, res);
    if (!e) return;
    const { data, thumb } = req.body || {};
    if (!isImage(data, PHOTO_MAX) || !isImage(thumb, THUMB_MAX)) {
      return bad(res, 'Foto inválida ou demasiado grande.');
    }
    const added = await Event.findOneAndUpdate(
      { _id: e._id, [`photos.${PHOTOS_LIMIT - 1}`]: { $exists: false } },
      { $push: { photos: { data, thumb } } },
      { returnDocument: 'after', projection: { photos: 1 } }
    ).lean();
    if (!added) return bad(res, `Cada evento pode ter no máximo ${PHOTOS_LIMIT} fotos.`);
    const last = added.photos[added.photos.length - 1];
    await Event.updateOne({ _id: e._id, coverPhoto: null }, { coverPhoto: last._id, thumb });
    emitAll('event:changed', { type: 'refresh', id: String(e._id) });
    res.status(201).json(photosJson(await loadPhotos(e._id)));
  })
);

router.put(
  '/:id/photos/:photoId/cover',
  wrap(async (req, res) => {
    const found = await findPhoto(req, res);
    if (!found) return;
    const { event, photo } = found;
    await Event.updateOne(
      { _id: event._id, 'photos._id': photo._id },
      { coverPhoto: photo._id, thumb: photo.thumb }
    );
    res.json(photosJson(await loadPhotos(event._id)));
  })
);

router.delete(
  '/:id/photos/:photoId',
  wrap(async (req, res) => {
    const found = await findPhoto(req, res);
    if (!found) return;
    const { event, photo } = found;
    await Event.updateOne({ _id: event._id }, { $pull: { photos: { _id: photo._id } } });
    const next = event.photos.find((p) => String(p._id) !== String(photo._id));
    await Event.updateOne(
      { _id: event._id, coverPhoto: photo._id },
      { coverPhoto: next ? next._id : null, thumb: next ? next.thumb : '' }
    );
    res.json(photosJson(await loadPhotos(event._id)));
  })
);

async function findRateable(req, res) {
  const me = req.user;
  if (!ID_RE.test(req.params.id)) {
    res.status(404).json({ error: 'Evento não encontrado.' });
    return null;
  }
  const e = await Event.findOne({ $and: [{ _id: req.params.id }, await visibleTo(me)] })
    .select('organizer attendees endsAt cancelled')
    .lean();
  if (!e) {
    res.status(404).json({ error: 'Evento não encontrado.' });
    return null;
  }
  return e;
}

function rateProblem(me, e) {
  if (!me.username) return 'Conclui o registo antes de avaliar.';
  if (e.cancelled) return 'Este evento foi cancelado.';
  if (e.endsAt > new Date()) return 'Só podes avaliar depois de o evento terminar.';
  if (String(e.organizer) === String(me._id)) return 'Não podes avaliar o teu próprio evento.';
  if (!e.attendees.some((a) => String(a) === String(me._id))) return 'Só quem marcou «Eu vou» pode avaliar.';
  return '';
}

function ratingJson(r) {
  const u = r.user && r.user._id ? r.user : null;
  return {
    id: String(r._id),
    stars: r.stars,
    text: r.text,
    user: u ? { username: u.username || null, displayName: u.displayName || '', avatar: u.avatar } : null,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

router.get(
  '/:id/ratings',
  wrap(async (req, res) => {
    const me = req.user;
    const e = await findRateable(req, res);
    if (!e) return;
    const list = await Rating.find({ event: e._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('user', 'username displayName avatar')
      .lean();
    const mine = await Rating.findOne({ event: e._id, user: me._id }).lean();
    const sums = await ratingSummaries([e._id]);
    res.json({
      ratings: list.map(ratingJson),
      mine: mine ? { stars: mine.stars, text: mine.text } : null,
      canRate: rateProblem(me, e) === '',
      reason: rateProblem(me, e),
      ...(sums[String(e._id)] || NO_RATINGS),
    });
  })
);

router.put(
  '/:id/rating',
  wrap(async (req, res) => {
    const me = req.user;
    const e = await findRateable(req, res);
    if (!e) return;
    const problem = rateProblem(me, e);
    if (problem) return res.status(403).json({ error: problem });
    const b = req.body || {};
    if (!Number.isInteger(b.stars) || b.stars < 1 || b.stars > 5) {
      return bad(res, 'A avaliação tem de ser um número inteiro de 1 a 5.');
    }
    if (b.text !== undefined && typeof b.text !== 'string') return bad(res, 'Comentário inválido.');
    const text = (b.text || '').trim();
    if (text.length > 500) return bad(res, 'O comentário pode ter no máximo 500 caracteres.');
    await Rating.updateOne(
      { event: e._id, user: me._id },
      { $set: { stars: b.stars, text } },
      { upsert: true, runValidators: true }
    );
    const sums = await ratingSummaries([e._id]);
    res.json({ mine: { stars: b.stars, text }, ...(sums[String(e._id)] || NO_RATINGS) });
  })
);

router.delete(
  '/:id/rating',
  wrap(async (req, res) => {
    const me = req.user;
    const e = await findRateable(req, res);
    if (!e) return;
    await Rating.deleteOne({ event: e._id, user: me._id });
    const sums = await ratingSummaries([e._id]);
    res.json({ mine: null, ...(sums[String(e._id)] || NO_RATINGS) });
  })
);

module.exports = router;
module.exports.visibleTo = visibleTo;
module.exports.toJson = toJson;
module.exports.parseDate = parseDate;
module.exports.ratingSummaries = ratingSummaries;
module.exports.NO_RATINGS = NO_RATINGS;
