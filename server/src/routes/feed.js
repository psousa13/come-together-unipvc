const express = require('express');
const { Types } = require('mongoose');
const Event = require('../models/Event');
const Rating = require('../models/Rating');
const User = require('../models/User');
const Community = require('../models/Community');
const { requireAuth } = require('../middleware/auth');
const { visibleTo, toJson } = require('./events');
const { buildAffinity, scoreEvent, scoreRating, rerank } = require('../ranking');
const { suggest } = require('../suggestions');

const router = express.Router();
router.use(requireAuth);

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    console.error(err);
    res.status(500).json({ error: 'Erro interno.' });
  });

const PAGE = 20;
const MAX_OFFSET = 200;
const EVENT_POOL = 200;
const RATING_POOL = 100;
const RATING_DAYS = 45;
const HISTORY = 60;
const DEFAULT_MEAN = 3.8;

const ids = (list) => list.map(String);

async function loadContext(me, now) {
  const following = new Set(ids(me.following || []));
  const member = ids(await Community.find({ members: me._id }).distinct('_id'));
  const followed = ids(me.followedCommunities || []);
  const communities = new Set([...member, ...followed]);
  const followedOnly = new Set(followed.filter((c) => !member.includes(c)));

  const attended = await Event.find({ attendees: me._id, endsAt: { $lt: new Date(now) } })
    .sort({ endsAt: -1 })
    .limit(HISTORY)
    .select('school community organizer origin')
    .lean();
  const mine = await Rating.find({ user: me._id }).sort({ createdAt: -1 }).limit(HISTORY).lean();
  const stars = {};
  mine.forEach((r) => {
    stars[String(r.event)] = r.stars;
  });
  const missing = ids(mine.map((r) => r.event)).filter((id) => !attended.some((a) => String(a._id) === id));
  const extra = missing.length
    ? await Event.find({ _id: { $in: missing } })
        .select('school community organizer origin')
        .lean()
    : [];
  const history = [...attended, ...extra].map((e) => ({
    school: e.school,
    community: e.community ? String(e.community) : '',
    organizer: String(e.organizer),
    origin: e.origin,
    stars: stars[String(e._id)] || 0,
  }));

  const overall = await Rating.aggregate([{ $group: { _id: null, avg: { $avg: '$stars' } } }]);
  const globalMean = overall.length ? overall[0].avg : DEFAULT_MEAN;

  return {
    now,
    seed: `${me._id}:${new Date(now).toISOString().slice(0, 10)}`,
    school: me.school || '',
    following,
    communities,
    followedOnly,
    affinity: buildAffinity(history),
    globalMean,
    reputation: {},
  };
}
async function loadReputation(organizers) {
  const list = [...new Set(organizers.map(String))];
  const out = {};
  list.forEach((id) => {
    out[id] = { followers: 0, ratingSum: 0, ratingCount: 0 };
  });
  if (!list.length) return out;

  const objectIds = list.map((id) => new Types.ObjectId(id));
  const followers = await User.aggregate([
    { $match: { following: { $in: objectIds } } },
    { $unwind: '$following' },
    { $match: { following: { $in: objectIds } } },
    { $group: { _id: '$following', n: { $sum: 1 } } },
  ]);
  followers.forEach((f) => {
    out[String(f._id)].followers = f.n;
  });

  const owned = await Event.find({ organizer: { $in: list } })
    .select('organizer')
    .lean();
  const owner = {};
  owned.forEach((e) => {
    owner[String(e._id)] = String(e.organizer);
  });
  const sums = await Rating.aggregate([
    { $match: { event: { $in: owned.map((e) => e._id) } } },
    { $group: { _id: '$event', sum: { $sum: '$stars' }, n: { $sum: 1 } } },
  ]);
  sums.forEach((s) => {
    const org = owner[String(s._id)];
    if (org && out[org]) {
      out[org].ratingSum += s.sum;
      out[org].ratingCount += s.n;
    }
  });
  return out;
}
router.get(
  '/',
  wrap(async (req, res) => {
    const me = req.user;
    const now = Date.now();
    let offset = 0;
    if (req.query.offset !== undefined) {
      offset = Number(req.query.offset);
      if (!Number.isInteger(offset) || offset < 0 || offset > MAX_OFFSET) {
        return res.status(400).json({ error: 'Posição inválida.' });
      }
    }

    const ctx = await loadContext(me, now);
    const visible = await visibleTo(me);

    const events = await Event.find({
      $and: [visible, { cancelled: false }, { endsAt: { $gte: new Date(now) } }, { organizer: { $ne: me._id } }],
    })
      .sort({ startsAt: 1 })
      .limit(EVENT_POOL)
      .populate('organizer', 'username displayName avatar')
      .populate('community', 'name thumb')
      .lean();

    const since = new Date(now - RATING_DAYS * 24 * 3600 * 1000);
    const ratings = await Rating.find({ createdAt: { $gte: since }, user: { $ne: me._id } })
      .sort({ createdAt: -1 })
      .limit(RATING_POOL)
      .populate('user', 'username displayName avatar school')
      .lean();

    const rated = await Event.find({
      $and: [{ _id: { $in: ratings.map((r) => r.event) } }, visible, { cancelled: false }],
    })
      .select('title startsAt school thumb coverPhoto location organizer community')
      .lean();
    const byId = {};
    rated.forEach((e) => {
      byId[String(e._id)] = e;
    });

    ctx.reputation = await loadReputation(
      [...events.map((e) => e.organizer && e.organizer._id), ...rated.map((e) => e.organizer)].filter(Boolean)
    );

    const candidates = [];
    events.forEach((e) => {
      const going = ids(e.attendees || []);
      const friendsGoing = going.filter((a) => ctx.following.has(a)).length;
      const flat = {
        id: String(e._id),
        organizerId: e.organizer && e.organizer._id,
        communityId: e.community && e.community._id,
        school: e.school,
        origin: e.origin,
        startsAt: e.startsAt,
        attendeesCount: going.length,
        friendsGoing,
        isGoing: going.includes(String(me._id)),
      };
      if (!flat.organizerId) return;
      const s = scoreEvent(flat, ctx);
      candidates.push({ ...s, kind: 'event', doc: e, going });
    });
    ratings.forEach((r) => {
      const e = byId[String(r.event)];
      if (!e || !r.user || !r.user.username) return;
      const s = scoreRating(
        {
          id: String(r._id),
          authorId: r.user._id,
          authorSchool: r.user.school,
          organizerId: e.organizer,
          communityId: e.community,
          eventSchool: e.school,
          stars: r.stars,
          text: r.text,
          createdAt: r.createdAt,
        },
        ctx
      );
      candidates.push({ ...s, kind: 'rating', doc: r, event: e });
    });

    const ranked = rerank(candidates);
    const slice = ranked.slice(offset, offset + PAGE);

    const friendIds = {};
    slice.forEach((c) => {
      if (c.kind === 'event') {
        friendIds[String(c.doc._id)] = c.going.filter((a) => ctx.following.has(a)).slice(0, 2);
      }
    });
    const friendDocs = await User.find({ _id: { $in: [...new Set(Object.values(friendIds).flat())] } })
      .select('displayName username')
      .lean();
    const names = {};
    friendDocs.forEach((u) => {
      names[String(u._id)] = u.displayName || u.username;
    });

    const items = slice.map((c) => {
      if (c.kind === 'event') {
        const e = c.doc;
        return {
          type: 'event',
          id: `e${e._id}`,
          at: e.createdAt,
          reasons: c.reasons,
          tags: c.tags,
          event: {
            ...toJson(e, me),
            goingFriends: friendIds[String(e._id)].map((id) => names[id]).filter(Boolean),
          },
        };
      }
      const r = c.doc;
      const e = c.event;
      return {
        type: 'rating',
        id: `r${r._id}`,
        at: r.createdAt,
        reasons: c.reasons,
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
    });

    const suggestions = offset === 0 ? await suggest(me, ctx) : null;
    const end = offset + PAGE;
    res.json({
      items,
      suggestions,
      following: ctx.following.size,
      communities: ctx.communities.size,
      nextOffset: end < ranked.length && end <= MAX_OFFSET ? end : null,
    });
  })
);

module.exports = router;