import { useState } from 'react';
import { api } from './api.js';
import { useAuth } from './useAuth.js';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';
import CommunityBadge from './CommunityBadge.jsx';
import Stars from './Stars.jsx';
import { avgText } from './rating.js';
import { whenShort } from './format.js';

export default function EventRow({ e, onOpen }) {
  const { getToken } = useAuth();
  const [change, setChange] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const on = change?.from === e ? change.going : e.isGoing;
  const host = e.origin === 'official' ? 'UniPVC' : e.community?.name || e.organizer?.displayName || 'Membro';

  async function toggle(ev) {
    ev.stopPropagation();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api(`/events/${e.id}/going`, { method: on ? 'DELETE' : 'POST', token: getToken() });
      setChange({ from: e, going: !on });
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <article
      onClick={() => onOpen(e.id)}
      onKeyDown={(ev) => {
        if (ev.key === 'Enter' && ev.target === ev.currentTarget) onOpen(e.id);
      }}
      tabIndex={0}
      className="lift flex cursor-pointer gap-3 rounded-3xl bg-paper p-2.5 pr-3 outline-none transition focus-visible:ring-2 focus-visible:ring-coral-deep"
    >
      {e.thumb ? (
        <img src={e.thumb} alt="" className="h-[104px] w-[104px] shrink-0 rounded-2xl bg-sand-deep object-cover shadow-[0_6px_14px_-4px_rgba(10,25,60,0.35),0_1px_3px_rgba(10,25,60,0.2)]" />
      ) : (
        <span className="grid h-[104px] w-[104px] shrink-0 place-items-center rounded-2xl bg-sand-deep text-navy-soft shadow-[0_6px_14px_-4px_rgba(10,25,60,0.35),0_1px_3px_rgba(10,25,60,0.2)]">
          <Icon name="cal" size={28} />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col items-start overflow-hidden py-1">
        <span className="flex max-w-full items-center gap-2 text-xs font-semibold">
          {e.community ? (
            <CommunityBadge name={e.community.name} thumb={e.community.thumb} size={22} />
          ) : (
            <Avatar user={{ displayName: host }} size={22} />
          )}
          <span className="truncate">{host}</span>
          {e.isPrivate && (
            <span className="shrink-0 rounded-full bg-sand px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-coral-deep">
              Só membros
            </span>
          )}
        </span>
        <h3 className="m-0 mt-1.5 break-words font-display text-[17px] font-bold leading-tight">{e.title}</h3>
        {e.ended && e.ratingCount > 0 && (
          <span className="mt-1 flex items-center gap-1 text-[11px] font-bold">
            <Stars value={e.ratingAvg} size={11} /> {avgText(e.ratingAvg)} ({e.ratingCount})
          </span>
        )}
        <p className="m-0 mt-auto pt-1 text-[11px] font-semibold uppercase tracking-wider text-ruby">
          {whenShort(e.startsAt)}
        </p>
        {e.location?.name && (
          <p className="m-0 flex max-w-full items-center gap-1 text-xs text-navy-soft">
            <Icon name="pin" size={12} /> <span className="truncate">{e.location.name}</span>
          </p>
        )}
        {error && (
          <p role="alert" className="m-0 text-xs font-semibold text-ruby">
            {error}
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-col items-end justify-end py-1">
        {!e.ended && (
          <button
            type="button"
            onClick={toggle}
            disabled={busy}
            aria-pressed={on}
            aria-label={on ? 'Remover «Eu vou»' : 'Eu vou'}
            className={`hit grid h-9 w-9 place-items-center rounded-full transition active:scale-90 ${
              on ? 'bg-coral-deep text-white' : 'bg-navy text-paper'
            }`}
          >
            <Icon name={on ? 'check' : 'plus'} size={18} />
          </button>
        )}
      </div>
    </article>
  );
}
