import { useEffect, useState } from 'react';
import { api } from './api.js';
import { useAuth } from './useAuth.js';
import Avatar from './Avatar.jsx';
import EventRow from './EventRow.jsx';
import Icon from './Icon.jsx';
import Notice from './Notice.jsx';
import Stars from './Stars.jsx';
import { onEventChange } from './eventsBus.js';

function ago(at) {
  const s = Math.max(0, (Date.now() - new Date(at).getTime()) / 1000);
  if (s < 60) return 'agora';
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  if (d < 7) return d === 1 ? 'há 1 dia' : `há ${d} dias`;
  return new Date(at).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' });
}

function Skeleton() {
  return (
    <div className="space-y-2 rounded-3xl bg-paper p-3 shadow-sm">
      <div className="skeleton h-3 w-32 rounded-full" />
      <div className="flex gap-3">
        <div className="skeleton h-20 w-20 shrink-0 rounded-2xl" />
        <div className="flex flex-1 flex-col gap-2.5 py-1">
          <div className="skeleton h-5 w-4/5 rounded-full" />
          <div className="skeleton h-3 w-1/2 rounded-full" />
        </div>
      </div>
    </div>
  );
}

function EventItem({ it, onOpen }) {
  return (
    <article className="space-y-1.5">
      <p className="m-0 flex items-center gap-1.5 px-2 text-[11px] font-bold uppercase tracking-wider text-navy-soft">
        <Icon name="cal" size={12} /> Novo evento · {ago(it.at)}
      </p>
      <EventRow e={it.event} onOpen={onOpen} />
    </article>
  );
}

function RatingItem({ it, onOpen, onUser }) {
  const { rating: r, event: e } = it;
  return (
    <article className="space-y-3 rounded-3xl bg-paper p-3">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => onUser(r.user.username)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <Avatar user={r.user} size={40} />
          <span className="min-w-0">
            <span className="block truncate text-sm">
              <b>{r.user.displayName || r.user.username}</b> avaliou um evento
            </span>
            <span className="block text-[11px] text-navy-soft">{ago(it.at)}</span>
          </span>
        </button>
        <Stars value={r.stars} size={14} />
      </div>
      {r.text && <p className="m-0 whitespace-pre-line break-words px-1 text-sm leading-relaxed">{r.text}</p>}
      <button
        type="button"
        onClick={() => onOpen(e.id)}
        className="flex w-full items-center gap-3 rounded-2xl bg-sand/70 p-2 text-left"
      >
        {e.thumb ? (
          <img src={e.thumb} alt="" className="h-12 w-12 shrink-0 rounded-xl bg-sand-deep object-cover" />
        ) : (
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sand-deep text-navy-soft">
            <Icon name="cal" size={18} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-[15px] font-bold">{e.title}</span>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-navy-soft">{e.school}</span>
        </span>
        <Icon name="chev" size={16} />
      </button>
    </article>
  );
}

export default function Feed({ onOpen, onUser, onCommunities, reload }) {
  const { getToken } = useAuth();
  const [token] = useState(getToken);
  const [ping, setPing] = useState(0);
  const [retry, setRetry] = useState(0);
  const [res, setRes] = useState({ ready: false, items: [], next: null, error: '', following: 0, communities: 0 });
  const [more, setMore] = useState({ busy: false, error: '' });

  useEffect(() => {
    let live = true;
    api('/feed', { token })
      .then((d) =>
        live &&
        setRes({
          ready: true,
          items: d.items,
          next: d.nextBefore,
          error: '',
          following: d.following,
          communities: d.communities,
        })
      )
      .catch((err) => live && setRes((r) => ({ ...r, ready: true, error: r.items.length ? '' : err.message })));
    return () => {
      live = false;
    };
  }, [token, reload, ping, retry]);

  useEffect(
    () =>
      onEventChange((m) => {
        if (m.type === 'created' || m.type === 'cancelled') setPing((x) => x + 1);
      }),
    []
  );

  async function loadMore() {
    if (!res.next || more.busy) return;
    setMore({ busy: true, error: '' });
    try {
      const d = await api(`/feed?before=${encodeURIComponent(res.next)}`, { token });
      setRes((r) => {
        const seen = new Set(r.items.map((x) => x.id));
        return { ...r, items: [...r.items, ...d.items.filter((x) => !seen.has(x.id))], next: d.nextBefore };
      });
      setMore({ busy: false, error: '' });
    } catch (err) {
      setMore({ busy: false, error: err.message });
    }
  }

  if (!res.ready) {
    return (
      <div className="space-y-3 px-5 lg:px-8" aria-busy="true">
        <p className="sr-only" role="status">
          A carregar o feed…
        </p>
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (res.error) {
    return (
      <div className="px-5 lg:px-8">
        <Notice
          danger
          icon="bell"
          title="Não foi possível carregar"
          text={res.error}
          action="Tentar de novo"
          onAction={() => setRetry((x) => x + 1)}
        />
      </div>
    );
  }

  if (res.items.length === 0) {
    const alone = res.following === 0 && res.communities === 0;
    return (
      <div className="px-5 lg:px-8">
        <Notice
          icon="home"
          title={alone ? 'O teu feed está vazio' : 'Sem novidades'}
          text={
            alone
              ? 'Segue pessoas e comunidades para veres aqui os eventos novos e as avaliações delas.'
              : 'Quem segues ainda não publicou eventos nem avaliações.'
          }
          action="Ver comunidades"
          onAction={onCommunities}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 px-5 lg:px-8">
      <ul className="m-0 list-none space-y-4 p-0">
        {res.items.map((it) => (
          <li key={it.id}>
            {it.type === 'event' ? (
              <EventItem it={it} onOpen={onOpen} />
            ) : (
              <RatingItem it={it} onOpen={onOpen} onUser={onUser} />
            )}
          </li>
        ))}
      </ul>
      {res.next && (
        <button
          type="button"
          disabled={more.busy}
          onClick={loadMore}
          className="hit mx-auto block rounded-full border border-line px-5 py-2.5 text-sm font-semibold disabled:opacity-40"
        >
          {more.busy ? 'A carregar…' : 'Ver mais'}
        </button>
      )}
      {more.error && (
        <p role="alert" className="m-0 text-center text-sm text-ruby">
          {more.error}
        </p>
      )}
    </div>
  );
}
