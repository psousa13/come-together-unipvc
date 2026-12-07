const express = require('express');
const Event = require('../models/Event');
const Rating = require('../models/Rating');
const User = require('../models/User');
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
const SCOPES = ['all', 'following', 'official'];

router.get(
  '/',
  wrap(async (req, res) => {
    const me = req.user;
    const scope = req.query.scope === undefined ? 'all' : req.query.scope;
    if (!SCOPES.includes(scope)) return res.status(400).json({ error: 'Filtro inválido.' });
    let before = new Date();
    if (req.query.before !== undefined) {
      before = parseDate(req.query.before);
      if (!before) return res.status(400).json({ error: 'Data "before" inválida.' });
    }

    const people = me.following || [];
    const member = await Community.find({ members: me._id }).distinct('_id');
    const communities = [...member, ...(me.followedCommunities || [])];
    const visible = await visibleTo(me);

    // Anúncios: só eventos que ainda não terminaram, nunca os do próprio.
    const eventAnd = [
      visible,
      { cancelled: false },
      { endsAt: { $gte: new Date() } },
      { createdAt: { $lt: before } },
      { organizer: { $ne: me._id } },
    ];
    // Avaliações: de outras pessoas, sobre eventos que o utilizador pode ver.
    const ratingAnd = [{ createdAt: { $lt: before } }, { user: { $ne: me._id } }];

    if (scope === 'following') {
      eventAnd.push({ $or: [{ organizer: { $in: people } }, { community: { $in: communities } }] });
      ratingAnd.push({ user: { $in: people } });
    } else if (scope === 'official') {
      eventAnd.push({ origin: 'official' });
      const official = await Event.find({ origin: 'official' }).distinct('_id');
      ratingAnd.push({ event: { $in: official } });
    }

    const events = await Event.find({ $and: eventAnd })
      .sort({ createdAt: -1 })
      .limit(LIMIT)
      .populate('organizer', 'username displayName avatar')
      .populate('community', 'name')
      .lean();

    const ratings = await Rating.find({ $and: ratingAnd })
      .sort({ createdAt: -1 })
      .limit(LIMIT)
      .populate('user', 'username displayName avatar school')
      .lean();

    const ids = ratings.map((r) => r.event);
    const rated = await Event.find({ $and: [{ _id: { $in: ids } }, visible, { cancelled: false }] })
      .select('title startsAt school thumb coverPhoto location')
      .lean();
    const byId = {};
    rated.forEach((e) => {
      byId[String(e._id)] = e;
    });

    // Até 2 pessoas que o utilizador segue e que vão a cada evento («Ana, Rui e mais 3 vão»).
    const followSet = new Set(people.map(String));
    const friendIds = {};
    events.forEach((e) => {
      friendIds[String(e._id)] = e.attendees.map(String).filter((a) => followSet.has(a)).slice(0, 2);
    });
    const friendDocs = await User.find({ _id: { $in: [...new Set(Object.values(friendIds).flat())] } })
      .select('displayName username')
      .lean();
    const names = {};
    friendDocs.forEach((u) => {
      names[String(u._id)] = u.displayName || u.username;
    });

    const items = [
      ...events.map((e) => ({
        type: 'event',
        id: `e${e._id}`,
        at: e.createdAt,
        event: {
          ...toJson(e, me),
          goingFriends: friendIds[String(e._id)].map((id) => names[id]).filter(Boolean),
        },
      })),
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
              user: {
                username: r.user.username,
                displayName: r.user.displayName || '',
                avatar: r.user.avatar,
                school: r.user.school || '',
              },
            },
            event: {
              id: String(e._id),
              title: e.title,
              startsAt: e.startsAt,
              school: e.school,
              place: (e.location && e.location.name) || '',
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
      scope,
      following: people.length,
      communities: communities.length,
      nextBefore: more && items.length ? items[items.length - 1].at : null,
    });
  })
);

module.exports = router;
