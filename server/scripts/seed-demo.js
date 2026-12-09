const path = require('path');
const readline = require('readline');
const mongoose = require('mongoose');

try {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
} catch {
  /* sem dotenv: usa as variáveis do ambiente */
}
if (process.env.DNS_SERVERS) {
  require('dns').setServers(process.env.DNS_SERVERS.split(',').map((s) => s.trim()));
}

const User = require('../src/models/User');
const Event = require('../src/models/Event');
const Community = require('../src/models/Community');
const Rating = require('../src/models/Rating');
const Notification = require('../src/models/Notification');
const { build, EMAIL_DOMAIN } = require('./demo-data');
const { eventArt, communityArt } = require('./demo-art');

const emailPattern = new RegExp(`@${EMAIL_DOMAIN.replace(/\./g, '\\.')}$`);

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (a) => {
    rl.close();
    resolve(a.trim());
  }));
}

async function remove() {
  const users = await User.find({ email: emailPattern }).select('_id').lean();
  const userIds = users.map((u) => u._id);
  const events = await Event.find({ organizer: { $in: userIds } }).select('_id').lean();
  const eventIds = events.map((e) => e._id);
  const communities = await Community.find({ createdBy: { $in: userIds } }).select('_id').lean();
  const communityIds = communities.map((c) => c._id);

  const ratings = await Rating.deleteMany({ $or: [{ user: { $in: userIds } }, { event: { $in: eventIds } }] });
  const notes = await Notification.deleteMany({
    $or: [{ user: { $in: userIds } }, { actor: { $in: userIds } }, { event: { $in: eventIds } }],
  });
  await Event.updateMany({ attendees: { $in: userIds } }, { $pull: { attendees: { $in: userIds } } }, { timestamps: false });
  const evs = await Event.deleteMany({ _id: { $in: eventIds } });
  await Community.updateMany(
    { _id: { $nin: communityIds } },
    { $pull: { members: { $in: userIds }, admins: { $in: userIds }, requests: { $in: userIds } } },
    { timestamps: false }
  );
  const coms = await Community.deleteMany({ _id: { $in: communityIds } });
  await User.updateMany(
    { $or: [{ following: { $in: userIds } }, { followedCommunities: { $in: communityIds } }] },
    { $pull: { following: { $in: userIds }, followedCommunities: { $in: communityIds } } },
    { timestamps: false }
  );
  const usrs = await User.deleteMany({ _id: { $in: userIds } });
  console.log(
    `Removido: ${usrs.deletedCount} utilizadores, ${coms.deletedCount} comunidades, ${evs.deletedCount} eventos, ${ratings.deletedCount} avaliações, ${notes.deletedCount} notificações.`
  );
}
async function create() {
  if (await User.exists({ email: emailPattern })) {
    console.log('Já existem dados de demonstração. Corre primeiro: node scripts/seed-demo.js --remove');
    return;
  }
  const data = build(Date.now());
  const docs = await User.insertMany(data.users.map(({ key, ...u }) => ({ ...u, role: 'member' })));
  const byKey = {};
  data.users.forEach((u, i) => {
    byKey[u.key] = docs[i]._id;
  });

  const communities = {};
  for (const [name, description, admin, members] of data.communities) {
    const c = await Community.create({
      name,
      nameKey: name.toLowerCase(),
      description,
      isPrivate: false,
      createdBy: byKey[admin],
      ...communityArt(name),
      admins: [byKey[admin]],
      members: [byKey[admin], ...members.map((m) => byKey[m])],
    });
    communities[name] = c._id;
  }

  for (const [key, list] of Object.entries(data.follows)) {
    const followedCommunities = data.communities
      .filter(([, , admin, members]) => admin !== key && !members.includes(key))
      .slice(0, 1)
      .map(([name]) => communities[name]);
    await User.updateOne(
      { _id: byKey[key] },
      { $set: { following: list.map((k) => byKey[k]), followedCommunities } },
      { timestamps: false }
    );
  }

  const eventIds = {};
  const now = Date.now();
  for (const e of data.events) {
    const art = eventArt(e.title, e.school);
    const pid = new mongoose.Types.ObjectId();
    const created = await Event.create({
      title: e.title,
      description: e.description,
      startsAt: e.startsAt,
      endsAt: e.endsAt,
      organizer: byKey[e.organizer],
      community: e.community ? communities[e.community] : null,
      attendees: e.going.filter((g) => g !== e.organizer).map((g) => byKey[g]),
      isPrivate: false,
      origin: 'member',
      school: e.school,
      location: e.location,
      photos: [{ _id: pid, data: art.data, thumb: art.data }],
      coverPhoto: pid,
      thumb: art.data,
      remindersSentAt: e.startsAt.getTime() < now ? new Date(now) : null,
      createdAt: e.createdAt,
    });
    eventIds[e.title] = created._id;
  }

  let rated = 0;
  for (const [title, key, stars, text] of data.ratings) {
    await Rating.create({ event: eventIds[title], user: byKey[key], stars, text });
    rated += 1;
  }
  console.log(
    `Criado: ${docs.length} utilizadores, ${Object.keys(communities).length} comunidades, ${data.events.length} eventos, ${rated} avaliações. Tudo com «(demo)» no nome.`
  );
}

async function main() {
  const removing = process.argv.includes('--remove');
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI não definido.');
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.name;
  const typed = await ask(`Base de dados: ${db}. Escreve o nome para ${removing ? 'REMOVER' : 'CRIAR'} os dados de demonstração: `);
  if (typed !== db) {
    console.log('Nome diferente. Nada foi alterado.');
  } else if (removing) {
    await remove();
  } else {
    await create();
  }
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});