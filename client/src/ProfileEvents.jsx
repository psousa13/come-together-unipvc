import { useEffect, useState } from 'react';
import { api } from './api.js';
import { useAuth } from './useAuth.js';
import EventRow from './EventRow.jsx';
import Notice from './Notice.jsx';
import Stars from './Stars.jsx';
import { onEventChange } from './eventsBus.js';

const TABS = [
  ['went', 'Participações'],
  ['organized', 'Organizados'],
];

function emptyText(tab, isMe) {
  if (tab === 'went') {
    return isMe ? 'Ainda não foste a nenhum evento terminado.' : 'Ainda sem eventos terminados.';
  }
  return isMe ? 'Ainda não organizaste nenhum evento a título pessoal.' : 'Ainda sem eventos organizados a título pessoal.';
}

export default function ProfileEvents({ username, isMe, onEvent, reload = 0 }) {
  const { getToken } = useAuth();
  const [token] = useState(getToken);
  const [tab, setTab] = useState('went');
  const [retry, setRetry] = useState(0);
  const [ping, setPing] = useState(0);
  const [res, setRes] = useState({ key: null, items: [], next: null, error: '' });
  const [more, setMore] = useState({ busy: false, error: '' });

  const key = `${username}:${tab}`;
  const base = `/users/${encodeURIComponent(username)}/events?tab=${tab}`;

  useEffect(() => {
    let live = true;
    api(base, { token })
      .then((d) => live && setRes({ key, items: d.events, next: d.nextOffset, error: '' }))
      .catch((err) => live && setRes({ key, items: [], next: null, error: err.message }));
    return () => {
      live = false;
    };
  }, [base, key, token, retry, reload, ping]);

  useEffect(() => onEventChange(() => setPing((x) => x + 1)), []);

  async function loadMore() {
    if (!res.next || more.busy) return;
    setMore({ busy: true, error: '' });
    try {
      const d = await api(`${base}&offset=${res.next}`, { token });
      setRes((r) => {
        if (r.key !== key) return r;
        const seen = new Set(r.items.map((x) => x.id));
        return { ...r, items: [...r.items, ...d.events.filter((x) => !seen.has(x.id))], next: d.nextOffset };
      });
      setMore({ busy: false, error: '' });
    } catch (err) {
      setMore({ busy: false, error: err.message });
    }
  }

  function pick(k) {
    setTab(k);
    setMore({ busy: false, error: '' });
  }

  const loading = res.key !== key;

  return (
    <div className="space-y-3">
      <div className="flex justify-center gap-2 py-1">
        {TABS.map(([k, name]) => (
          <button
            key={k}
            type="button"
            aria-pressed={tab === k}
            onClick={() => pick(k)}
            className={`hit shrink-0 rounded-full px-5 py-2 text-sm font-semibold ${
              tab === k ? 'bg-navy text-paper' : 'border border-line text-navy'
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {loading && (
        <div className="space-y-2" aria-busy="true">
          <p className="sr-only" role="status">
            A carregar eventos…
          </p>
          <div className="skeleton h-28 w-full rounded-3xl" />
          <div className="skeleton h-28 w-full rounded-3xl" />
        </div>
      )}

      {!loading && res.error && (
        <Notice
          danger
          icon="bell"
          title="Não foi possível carregar"
          text={res.error}
          action="Tentar de novo"
          onAction={() => {
            setRes((r) => ({ ...r, key: null }));
            setRetry((x) => x + 1);
          }}
        />
      )}

      {!loading && !res.error && res.items.length === 0 && (
        <p className="m-0 rounded-2xl bg-sand/70 p-4 text-center text-sm text-navy-soft">{emptyText(tab, isMe)}</p>
      )}

      {!loading && !res.error && res.items.length > 0 && (
        <ul className="m-0 list-none space-y-2 p-0">
          {res.items.map((e) => (
            <li key={e.id} className="overflow-hidden rounded-3xl bg-paper">
              <EventRow e={e} onOpen={(id) => onEvent?.(id)} />
              {e.userRating && (
                <div className="space-y-1 px-4 pb-3">
                  <div className="flex items-center gap-2">
                    <Stars value={e.userRating.stars} size={14} />
                    <span className="text-xs font-bold">{e.userRating.stars}/5</span>
                  </div>
                  {e.userRating.text && (
                    <p className="m-0 whitespace-pre-line break-words text-sm leading-snug text-navy-soft">
                      {e.userRating.text}
                    </p>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {!loading && !res.error && res.next && (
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