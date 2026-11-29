const express = require('express');
const Event = require('../models/Event');
const Rating = require('../models/Rating');
const Community = require('../models/Community');
const { requireAuth } = require('../middleware/auth');
const { visibleTo, toJson, parseDate } = require('./events');

const router = express.Router();
router.use(requireAuth);

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    console.error(err);
    res.status(500).json({ error: 'Erro interno.' });
  });

const LIMIT = 20;

router.get(
  '/',
  wrap(async (req, res) => {
    const me = req.user;
    let before = new Date();
    if (req.query.before !== undefined) {
      before = parseDate(req.query.before);
      if (!before) return res.status(400).json({ error: 'Data "before" inválida.' });
    }

    const people = me.following || [];
    const member = await Community.find({ members: me._id }).distinct('_id');
    const communities = [...member, ...(me.followedCommunities || [])];
    const visible = await visibleTo(me);

    const events = await Event.find({
      $and: [
        visible,
        { cancelled: false },
        { createdAt: { $lt: before } },
        { organizer: { $ne: me._id } },
        { $or: [{ organizer: { $in: people } }, { community: { $in: communities } }] },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(LIMIT)
      .populate('organizer', 'username displayName avatar')
      .populate('community', 'name')
      .lean();

    const ratings = await Rating.find({ user: { $in: people }, createdAt: { $lt: before } })
      .sort({ createdAt: -1 })
      .limit(LIMIT)
      .populate('user', 'username displayName avatar')
      .lean();

    const ids = ratings.map((r) => r.event);
    const rated = await Event.find({ $and: [{ _id: { $in: ids } }, visible, { cancelled: false }] })
      .select('title startsAt school thumb coverPhoto')
      .lean();
    const byId = {};
    rated.forEach((e) => {
      byId[String(e._id)] = e;
    });

    const items = [
      ...events.map((e) => ({ type: 'event', id: `e${e._id}`, at: e.createdAt, event: toJson(e, me) })),
      ...ratings
        .filter((r) => byId[String(r.event)] && r.user && r.user.username)
        .map((r) => {
          const e = byId[String(r.event)];
          return {
            type: 'rating',
            id: `r${r._id}`,
            at: r.createdAt,
            rating: {
              stars: r.stars,
              text: r.text,
              user: { username: r.user.username, displayName: r.user.displayName || '', avatar: r.user.avatar },
            },
            event: {
              id: String(e._id),
              title: e.title,
              startsAt: e.startsAt,
              school: e.school,
              thumb: (e.coverPhoto && e.thumb) || '',
            },
          };
        }),
    ]
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, LIMIT);

    const more = events.length === LIMIT || ratings.length === LIMIT || items.length === LIMIT;
    res.json({
      items,
      following: people.length,
      communities: communities.length,
      nextBefore: more && items.length ? items[items.length - 1].at : null,
    });
  })
);

module.exports = router;
