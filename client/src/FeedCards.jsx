import { useState } from 'react';
import { api } from './api.js';
import { useAuth } from './useAuth.js';
import Avatar from './Avatar.jsx';
import CommunityBadge from './CommunityBadge.jsx';
import Icon from './Icon.jsx';
import Stars from './Stars.jsx';
import { membersText } from './communities.js';
import { whenShort } from './format.js';

const f = (min, cq) => ({ fontSize: `max(${min}px, ${cq}cqw)` });
const cell = 'feed-pop flex min-w-0 [container-type:inline-size]';
const card =
  'lift flex min-w-0 flex-1 cursor-pointer flex-col rounded-[7cqw] bg-paper outline-none focus-visible:ring-2 focus-visible:ring-coral-deep';
const follow = 'hit mt-auto rounded-full bg-coral-deep font-bold text-white disabled:opacity-50';

function openOnEnter(open) {
  return (ev) => {
    if (ev.key === 'Enter' && ev.target === ev.currentTarget) open();
  };
}

export function Carousel({ title, children }) {
  return (
    <section className="space-y-2">
      <h2 className="m-0 px-1 font-display text-lg font-bold">{title}</h2>
      <ul className="feed-grid m-0 grid list-none grid-cols-2 gap-3 p-0 lg:grid-cols-4">{children}</ul>
    </section>
  );
}

export function MiniEvent({ e, onOpen }) {
  const { getToken } = useAuth();
  const [change, setChange] = useState(null);
  const [busy, setBusy] = useState(false);
  const on = change?.from === e ? change.going : e.isGoing;
  const host = e.origin === 'official' ? 'UniPVC' : e.community?.name || e.organizer?.displayName || 'Membro';

  async function toggle(ev) {
    ev.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      await api(`/events/${e.id}/going`, { method: on ? 'DELETE' : 'POST', token: getToken() });
      setChange({ from: e, going: !on });
    } catch {
      /* o botão fica como estava */
    }
    setBusy(false);
  }

  return (
    <li className={cell}>
      <article
        onClick={() => onOpen(e.id)}
        onKeyDown={openOnEnter(() => onOpen(e.id))}
        tabIndex={0}
        className={`${card} relative`}
        style={{ padding: '3cqw', gap: '3cqw' }}
      >
        <div className="relative">
          {e.thumb ? (
            <img src={e.thumb} alt="" className="aspect-[4/3] w-full rounded-[5cqw] bg-sand-deep object-cover" />
          ) : (
            <span className="grid aspect-[4/3] w-full place-items-center rounded-[5cqw] bg-sand-deep text-navy-soft">
              <Icon name="cal" size={26} />
            </span>
          )}
          <span
            className="absolute rounded-full bg-paper/95 font-bold uppercase tracking-wider text-navy"
            style={{ left: '3cqw', top: '3cqw', padding: '1cqw 3.5cqw', ...f(9, 5) }}
          >
            {whenShort(e.startsAt)}
          </span>
        </div>
        <div className="min-w-0" style={{ padding: '0 20cqw 1cqw 1cqw' }}>
          <h3 className="m-0 line-clamp-2 break-words font-display font-bold leading-tight" style={f(12, 8.5)}>
            {e.title}
          </h3>
          <p className="m-0 truncate text-navy-soft" style={{ marginTop: '1cqw', ...f(10, 6.5) }}>
            {host}
          </p>
        </div>
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-pressed={on}
          aria-label={on ? 'Remover «Eu vou»' : 'Eu vou'}
          className={`absolute grid place-items-center rounded-full transition active:scale-90 [&>svg]:h-[52%] [&>svg]:w-[52%] ${
            on ? 'bg-coral-deep text-white' : 'bg-navy text-paper'
          }`}
          style={{ right: '3cqw', bottom: '3cqw', width: 'max(32px, 16cqw)', height: 'max(32px, 16cqw)' }}
        >
          <Icon name={on ? 'check' : 'plus'} size={18} />
        </button>
      </article>
    </li>
  );
}

export function MiniRating({ it, onOpen }) {
  const { rating: r, event: e } = it;
  const u = r.user;
  return (
    <li className={cell}>
      <article
        onClick={() => onOpen(e.id)}
        onKeyDown={openOnEnter(() => onOpen(e.id))}
        tabIndex={0}
        className={card}
        style={{ padding: '5cqw', gap: '3cqw' }}
      >
        <div className="flex items-center" style={{ gap: '3cqw' }}>
          <Avatar user={u} size={32} />
          <span className="min-w-0">
            <span className="block truncate font-bold leading-tight" style={f(12, 7.5)}>
              {u.displayName || u.username}
            </span>
            <span className="block truncate text-navy-soft" style={f(10, 6)}>
              @{u.username}
            </span>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Stars value={r.stars} size={14} />
          <span className="font-bold" style={f(11, 6)}>
            {r.stars}/5
          </span>
        </div>
        <p className="m-0 line-clamp-3 flex-1 break-words leading-snug" style={f(11, 6.5)}>
          {r.text || 'Sem comentário.'}
        </p>
        <p className="m-0 flex items-center gap-1 font-semibold text-navy-soft" style={f(10, 6)}>
          <Icon name="cal" size={12} />
          <span className="truncate">{e.title}</span>
        </p>
      </article>
    </li>
  );
}
function useFollow(path, key, onFollowed) {
  const { getToken } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [leaving, setLeaving] = useState(false);

  async function go(ev) {
    ev.stopPropagation();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api(path, { method: 'POST', token: getToken() });
      setLeaving(true);
      setTimeout(() => onFollowed(key), 240);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return { busy, error, go, leaving };
}

function FollowButton({ busy, error, go }) {
  return (
    <>
      <button type="button" disabled={busy} onClick={go} className={follow} style={{ padding: '2cqw 9cqw', ...f(11, 6.5) }}>
        Seguir
      </button>
      {error && (
        <p role="alert" className="m-0 text-ruby" style={f(10, 6)}>
          {error}
        </p>
      )}
    </>
  );
}

export function CommunityCard({ c, onOpen, onFollowed }) {
  const fol = useFollow(`/communities/${c.id}/follow`, `c:${c.id}`, onFollowed);
  return (
    <li className={cell}>
      <article
        onClick={() => onOpen(c.id)}
        onKeyDown={openOnEnter(() => onOpen(c.id))}
        tabIndex={0}
        className={`${card} items-center text-center${fol.leaving ? ' feed-leave' : ''}`}
        style={{ padding: '5cqw', gap: '2.5cqw' }}
      >
        <CommunityBadge name={c.name} thumb={c.thumb} size={56} />
        <h3 className="m-0 line-clamp-2 break-words font-display font-bold leading-tight" style={f(12, 8.5)}>
          {c.name}
        </h3>
        <p className="m-0 text-navy-soft" style={f(10, 6)}>
          {membersText(c.membersCount)}
          {c.isPrivate ? ' · Privada' : ''}
        </p>
        {c.reason && (
          <p className="m-0 line-clamp-2 font-semibold text-coral-deep" style={f(10, 6)}>
            {c.reason}
          </p>
        )}
        <FollowButton {...fol} />
      </article>
    </li>
  );
}

export function PersonCard({ p, onOpen, onFollowed }) {
  const fol = useFollow(`/users/${p.username}/follow`, `u:${p.username}`, onFollowed);
  return (
    <li className={cell}>
      <article
        onClick={() => onOpen(p.username)}
        onKeyDown={openOnEnter(() => onOpen(p.username))}
        tabIndex={0}
        className={`${card} items-center text-center${fol.leaving ? ' feed-leave' : ''}`}
        style={{ padding: '5cqw', gap: '2.5cqw' }}
      >
        <Avatar user={p} size={56} />
        <h3 className="m-0 line-clamp-2 break-words font-display font-bold leading-tight" style={f(12, 8.5)}>
          {p.displayName || p.username}
        </h3>
        <p className="m-0 truncate text-navy-soft" style={f(10, 6)}>
          {p.school || `@${p.username}`}
        </p>
        {p.reason && (
          <p className="m-0 line-clamp-2 font-semibold text-coral-deep" style={f(10, 6)}>
            {p.reason}
          </p>
        )}
        <FollowButton {...fol} />
      </article>
    </li>
  );
}