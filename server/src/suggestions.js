const User = require('./models/User');
const Community = require('./models/Community');

const TOP = 8;
const ids = (list) => (list || []).map(String);

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

const top = (list) =>
  list
    .sort((a, b) => b.score - a.score)
    .slice(0, TOP)
    .map((x) => x.item);

async function suggest(me, ctx) {
  const meId = String(me._id);
  const following = [...ctx.following];
  const circle = following.length
    ? await User.find({ _id: { $in: following } })
        .select('following followedCommunities')
        .lean()
    : [];

  const comFans = {};
  const followedBy = {};
  circle.forEach((u) => {
    ids(u.followedCommunities).forEach((c) => {
      comFans[c] = (comFans[c] || 0) + 1;
    });
    ids(u.following).forEach((p) => {
      followedBy[p] = (followedBy[p] || 0) + 1;
    });
  });

  const mine = new Set(ids(me.followedCommunities));
  const communities = await Community.find({}).select('name thumb members isPrivate').limit(200).lean();
  const comScored = communities
    .filter((c) => !c.members.some((m) => String(m) === meId) && !mine.has(String(c._id)))
    .map((c) => {
      const id = String(c._id);
      const friends = c.members.filter((m) => ctx.following.has(String(m))).length;
      const near = Math.max(friends, comFans[id] || 0);
      const score = friends * 3 + (comFans[id] || 0) * 2 + Math.log1p(c.members.length) * 0.6 + (hash(`${ctx.seed}:${id}`) - 0.5) * 0.6;
      return {
        score,
        item: {
          id,
          name: c.name,
          thumb: c.thumb || '',
          membersCount: c.members.length,
          isPrivate: c.isPrivate,
          reason: near ? (near === 1 ? 'Uma pessoa que segues' : `${near} pessoas que segues`) : '',
        },
      };
    });

  const users = await User.find({
    username: { $exists: true },
    role: { $ne: 'admin' },
    _id: { $nin: [me._id, ...following] },
  })
    .select('username displayName avatar school course')
    .limit(200)
    .lean();
  const peopleScored = users.map((u) => {
    const id = String(u._id);
    const mutual = followedBy[id] || 0;
    const sameSchool = Boolean(ctx.school) && u.school === ctx.school;
    const sameCourse = Boolean(me.course) && u.course === me.course;
    const score = mutual * 3 + (sameSchool ? 1.5 : 0) + (sameCourse ? 1 : 0) + (hash(`${ctx.seed}:${id}`) - 0.5) * 0.6;
    const reason = mutual
      ? mutual === 1
        ? 'Seguido por uma pessoa que segues'
        : `Seguido por ${mutual} que segues`
      : sameCourse
        ? 'Do teu curso'
        : sameSchool
          ? 'Da tua escola'
          : '';
    return {
      score,
      item: { username: u.username, displayName: u.displayName || '', avatar: u.avatar, school: u.school || '', reason },
    };
  });

  return { communities: top(comScored), people: top(peopleScored) };
}

module.exports = { suggest };