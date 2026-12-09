const express = require('express');
const User = require('../models/User');
const Event = require('../models/Event');
const Rating = require('../models/Rating');
const { visibleTo, toJson, ratingSummaries, NO_RATINGS } = require('./events');

const router = express.Router({ mergeParams: true });

const PAGE = 20;
const MAX_OFFSET = 500;

router.get('/', async (req, res) => {
  const me = req.user;
  const tab = req.query.tab;
  if (!['went', 'organized'].includes(tab)) {
    return res.status(400).json({ error: 'Separador inválido.' });
  }
  let offset = 0;
  if (req.query.offset !== undefined) {
    offset = Number(req.query.offset);
    if (!Number.isInteger(offset) || offset < 0 || offset > MAX_OFFSET) {
      return res.status(400).json({ error: 'Posição inválida.' });
    }
  }

  const username = String(req.params.username ?? '').trim().toLowerCase();
  const target = await User.findOne({ username }).select('_id').lean();
  if (!target) return res.status(404).json({ error: 'Utilizador não encontrado.' });

  const and = [await visibleTo(me), { cancelled: false }];
  if (tab === 'went') and.push({ attendees: target._id }, { endsAt: { $lt: new Date() } });
  else and.push({ organizer: target._id, community: null });

  const rows = await Event.find({ $and: and })
    .sort(tab === 'went' ? { endsAt: -1, _id: -1 } : { startsAt: -1, _id: -1 })
    .skip(offset)
    .limit(PAGE + 1)
    .populate('organizer', 'username displayName avatar')
    .populate('community', 'name thumb')
    .lean();

  const more = rows.length > PAGE;
  const events = more ? rows.slice(0, PAGE) : rows;
  const ids = events.map((e) => e._id);
  const sums = await ratingSummaries(ids);
  const given =
    tab === 'went' && ids.length
      ? await Rating.find({ user: target._id, event: { $in: ids } })
          .select('event stars text')
          .lean()
      : [];
  const byEvent = {};
  given.forEach((r) => {
    byEvent[String(r.event)] = { stars: r.stars, text: r.text };
  });

  res.json({
    events: events.map((e) => ({
      ...toJson(e, me),
      ...(sums[String(e._id)] || NO_RATINGS),
      userRating: byEvent[String(e._id)] || null,
    })),
    nextOffset: more ? offset + PAGE : null,
  });
});

module.exports = router;