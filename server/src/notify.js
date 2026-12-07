const Notification = require('./models/Notification');
const User = require('./models/User');
const { emitToUser } = require('./realtime');

function toJson(n) {
  return {
    id: String(n._id),
    type: n.type,
    read: n.read,
    createdAt: n.createdAt,
    actorUsername: n.actorUsername,
    actorName: n.actorName,
    eventId: String(n.event),
    eventTitle: n.eventTitle,
    eventStartsAt: n.eventStartsAt || null,
    eventEndsAt: n.eventEndsAt || null,
    eventPlace: n.eventPlace || '',
    changes: n.changes || [],
  };
}

async function notifyGoing({ organizerId, actor, event }) {
  try {
    const organizer = await User.findById(organizerId).select('notificationPrefs');
    if (organizer?.notificationPrefs?.going === false) return;
    const seen = await Notification.exists({
      user: organizerId,
      type: 'going',
      actor: actor._id,
      event: event._id,
    });
    if (seen) return;
    const n = await Notification.create({
      user: organizerId,
      type: 'going',
      actor: actor._id,
      actorUsername: actor.username,
      actorName: actor.displayName || actor.username,
      event: event._id,
      eventTitle: event.title,
    });
    emitToUser(organizerId, 'notification', toJson(n));
  } catch (err) {
    console.error('[NOTIFY]', err);
  }
}

// Avisa quem marcou «Eu vou» quando um evento muda (data, hora ou local) ou é cancelado.
async function notifyAttendees({ type, event, actor, changes = [] }) {
  try {
    const targets = (event.attendees || []).filter((a) => String(a) !== String(actor._id));
    if (!targets.length) return;
    if (type === 'updated' && !changes.length) return;
    const created = await Notification.insertMany(
      targets.map((user) => ({
        user,
        type,
        actor: actor._id,
        actorUsername: actor.username || '',
        actorName: actor.role === 'admin' ? 'A UniPVC' : actor.displayName || actor.username,
        event: event._id,
        eventTitle: event.title,
        eventStartsAt: event.startsAt,
        eventEndsAt: event.endsAt,
        eventPlace: event.place || '',
        changes: type === 'updated' ? changes : undefined,
      }))
    );
    created.forEach((n) => emitToUser(n.user, 'notification', toJson(n)));
  } catch (err) {
    console.error('[NOTIFY]', err);
  }
}

module.exports = { notifyGoing, notifyAttendees, toJson };
