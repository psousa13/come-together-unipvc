import { useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import { useAuth } from './useAuth.js';
import Avatar from './Avatar.jsx';
import CommunityBadge from './CommunityBadge.jsx';
import Icon from './Icon.jsx';
import Notice from './Notice.jsx';
import Stars from './Stars.jsx';
import { onEventChange } from './eventsBus.js';
import { whenShort } from './format.js';
import { Carousel, CommunityCard, MiniEvent, MiniRating, PersonCard } from './FeedCards.jsx';

function ago(at) {
  const s = Math.max(0, (Date.now() - new Date(at).getTime()) / 1000);
  if (s < 60) return 'agora';
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  if (d < 7) return d === 1 ? 'há 1 dia' : `há ${d} dias`;
  return new Date(at).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' });
}

const people = (n) => `${n.toLocaleString('pt-PT')} ${n === 1 ? 'pessoa' : 'pessoas'}`;

function firstSentence(text) {
  const t = (text || '').trim();
  if (!t) return '';
  const s = t.split(/(?<=[.!?])\s/)[0].replace(/[.!?]$/, '');
  return s.length > 140 ? `${s.slice(0, 137)}…` : s;
}

function Skeleton() {
  return (
    <div className="space-y-3 rounded-3xl bg-paper p-4 shadow-sm">
      <div className="flex items-center gap-2.5">
        <div className="skeleton h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3 w-1/3 rounded-full" />
          <div className="skeleton h-3 w-1/4 rounded-full" />
        </div>
      </div>
      <div className="skeleton h-4 w-4/5 rounded-full" />
      <div className="skeleton h-44 w-full rounded-2xl" />
    </div>
  );
}

function Why({ reasons }) {
  if (!reasons || !reasons.length) return null;
  return (
    <p className="m-0 flex flex-wrap items-center gap-x-1.5 text-[11px] font-bold uppercase tracking-wider text-coral-deep">
      <span aria-hidden="true">●</span>
      <span>{reasons.join(' · ')}</span>
    </p>
  );
}

function ShareButton({ title }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: `${title} no Come Together: UNIPVC`, url });
      } else {
        await navigator.clipboard.writeText(`${title} no Come Together: UNIPVC ${url}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      /* cancelado ou indisponível: não há nada a fazer */
    }
  }
  return (
    <button
      type="button"
      onClick={share}
      aria-label="Partilhar"
      className="hit flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-navy"
    >
      <Icon name="ext" size={19} />
      {copied && <span role="status">Copiado</span>}
    </button>
  );
}

function Host({ e }) {
  if (e.origin === 'official') return <Avatar user={{ displayName: 'UniPVC' }} size={40} />;
  if (e.community) return <CommunityBadge name={e.community.name} thumb={e.community.thumb} size={40} />;
  return <Avatar user={e.organizer || { displayName: '?' }} size={40} />;
}
function EventPost({ it, onOpen, onUser, onCommunity }) {
  const { getToken } = useAuth();
  const e = it.event;
  const [change, setChange] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const on = change?.from === e ? change.going : e.isGoing;
  const total = e.attendeesCount + (on === e.isGoing ? 0 : on ? 1 : -1);

  const official = e.origin === 'official';
  const name = official ? 'UniPVC' : e.community?.name || e.organizer?.displayName || 'Membro';
  const who = official ? 'A UniPVC' : name;
  const sub = official ? 'Instituição' : e.community ? 'Comunidade' : e.organizer?.username ? `@${e.organizer.username}` : 'Membro';
  const openHost = official
    ? null
    : e.community
      ? () => onCommunity(e.community.id)
      : e.organizer?.username
        ? () => onUser(e.organizer.username)
        : null;
  const lead = firstSentence(e.description);

  const friends = e.goingFriends || [];
  const others = Math.max(total - friends.length, 0);

  async function toggle() {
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

  const head = (
    <>
      <Host e={e} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold leading-tight">{name}</span>
        <span className="block truncate text-xs text-navy-soft">
          {sub} · {ago(it.at)}
        </span>
      </span>
    </>
  );

  return (
    <article className="lift space-y-3 rounded-3xl bg-paper p-4">
      <Why reasons={it.reasons} />
      {openHost ? (
        <button type="button" onClick={openHost} className="flex min-h-11 w-full min-w-0 items-center gap-2.5 text-left">
          {head}
        </button>
      ) : (
        <div className="flex min-h-11 min-w-0 items-center gap-2.5">{head}</div>
      )}

      <p className="m-0 text-[15px] leading-snug">
        <b>{who}</b> está a organizar <b>«{e.title}»</b>
        {lead && <span className="text-navy-soft"> · {lead}.</span>}
      </p>

      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(e.id)}
        onKeyDown={(ev) => {
          if (ev.key === 'Enter' && ev.target === ev.currentTarget) onOpen(e.id);
        }}
        aria-label={`Abrir ${e.title}`}
        className="cursor-pointer overflow-hidden rounded-2xl bg-sand outline-none focus-visible:ring-2 focus-visible:ring-coral-deep"
      >
        <div className="relative">
          {e.thumb ? (
            <img src={e.thumb} alt="" className="aspect-[16/9] max-h-80 w-full bg-sand-deep object-cover" />
          ) : (
            <span className="grid aspect-[16/9] max-h-80 w-full place-items-center bg-sand-deep text-navy-soft">
              <Icon name="cal" size={36} />
            </span>
          )}
          <span className="absolute left-2 top-2 rounded-full bg-paper/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-navy">
            {whenShort(e.startsAt)}
          </span>
          {e.isPrivate && (
            <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-navy px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-gold">
              <Icon name="lock" size={10} /> Privado
            </span>
          )}
        </div>
        <div className="px-4 py-3">
          <p className="m-0 truncate text-sm font-semibold">{e.location?.name || e.school}</p>
          <p className="m-0 truncate text-xs text-navy-soft">{e.school}</p>
        </div>
      </div>

      <p className="m-0 text-xs leading-snug text-navy-soft">
        {friends.length ? (
          <>
            <b className="font-bold text-navy">{friends.join(', ')}</b>
            {others > 0 && ` e mais ${people(others)}`} {friends.length + others === 1 ? 'vai' : 'vão'}
          </>
        ) : total > 0 ? (
          <>
            <b className="font-bold text-navy">{people(total)}</b> {total === 1 ? 'vai' : 'vão'}
          </>
        ) : (
          'Ainda ninguém marcou «Eu vou»'
        )}
      </p>

      {error && (
        <p role="alert" className="m-0 text-xs font-semibold text-ruby">
          {error}
        </p>
      )}

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-pressed={on}
          className={`mr-auto flex h-11 items-center gap-1.5 rounded-full px-5 text-sm font-bold transition active:scale-95 disabled:opacity-60 ${
            on ? 'bg-navy text-paper' : 'bg-coral-deep text-white'
          }`}
        >
          {on && <Icon name="check" size={16} />} Eu vou
        </button>
        <ShareButton title={e.title} />
      </div>
    </article>
  );
}
function RatingPost({ it, onOpen, onUser }) {
  const { rating: r, event: e } = it;
  const u = r.user;
  const sub = [`@${u.username}`, u.school, ago(it.at)].filter(Boolean).join(' · ');
  return (
    <article className="lift space-y-3 rounded-3xl bg-paper p-4">
      <Why reasons={it.reasons} />
      <button type="button" onClick={() => onUser(u.username)} className="flex min-h-11 w-full min-w-0 items-center gap-2.5 text-left">
        <Avatar user={u} size={40} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold leading-tight">{u.displayName || u.username}</span>
          <span className="block truncate text-xs text-navy-soft">{sub}</span>
        </span>
      </button>

      <button
        type="button"
        onClick={() => onOpen(e.id)}
        className="flex w-full items-center gap-2.5 rounded-2xl bg-sand p-2 text-left transition active:scale-[.98]"
      >
        {e.thumb ? (
          <img src={e.thumb} alt="" className="h-10 w-10 shrink-0 rounded-lg bg-sand-deep object-cover" />
        ) : (
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-sand-deep text-navy-soft">
            <Icon name="cal" size={16} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-sm font-bold leading-tight">{e.title}</span>
          <span className="block truncate text-xs text-navy-soft">{[e.place, e.school].filter(Boolean).join(' · ')}</span>
        </span>
        <Icon name="chev" size={14} />
      </button>

      <div className="flex items-center gap-2">
        <Stars value={r.stars} size={16} />
        <span className="text-xs font-bold">{r.stars}/5</span>
      </div>
      {r.text && <p className="m-0 whitespace-pre-line break-words text-[15px] leading-snug">{r.text}</p>}
    </article>
  );
}

function emptyText(res) {
  return res.following === 0 && res.communities === 0
    ? { title: 'O teu feed está vazio', text: 'Segue pessoas e comunidades, marca «Eu vou» e avalia eventos para o feed aprender o que gostas.' }
    : { title: 'Sem novidades', text: 'Não há eventos nem avaliações novos para ti neste momento.' };
}

const TABS = [
  ['all', 'Para ti'],
  ['events', 'Eventos'],
  ['ratings', 'Avaliações'],
  ['communities', 'Comunidades'],
  ['people', 'Pessoas'],
];
const TAB_EMPTY = {
  all: 'Sem novidades por agora.',
  events: 'Sem eventos para mostrar por agora.',
  ratings: 'Ainda sem avaliações para mostrar.',
  communities: 'Sem comunidades para sugerir por agora.',
  people: 'Sem pessoas para sugerir por agora.',
};
const MIN = 2;
const CAP = 4;
const KEEP_FULL = 3;
const GROUPS = [
  ['friends', 'Quem segues vai'],
  ['community', 'Das tuas comunidades'],
  ['week', 'Esta semana'],
  ['school', 'Na tua escola'],
];

function buildBlocks(page, gone, index) {
  const events = page.items.filter((i) => i.type === 'event');
  const ratings = page.items.filter((i) => i.type === 'rating');
  const reserved = new Set(events.slice(0, KEEP_FULL).map((i) => i.id));
  const used = new Set(ratings.map((i) => i.id));
  const content = [];

  if (ratings.length) content.push({ kind: 'ratings', title: 'Avaliações', items: ratings.slice(0, CAP) });
  GROUPS.forEach(([tag, title]) => {
    const list = events.filter((e) => !reserved.has(e.id) && e.tags && e.tags.includes(tag));
    if (list.length < MIN) return;
    const picked = list.slice(0, CAP);
    picked.forEach((i) => used.add(i.id));
    content.push({ kind: 'events', title, items: picked });
  });

  const sugg = [];
  const s = page.suggestions;
  if (s) {
    const coms = s.communities.filter((c) => !gone.has(`c:${c.id}`));
    const people = s.people.filter((p) => !gone.has(`u:${p.username}`));
    if (coms.length >= MIN) sugg.push({ kind: 'communities', title: 'Comunidades para ti', items: coms.slice(0, CAP) });
    if (people.length >= MIN) sugg.push({ kind: 'people', title: 'Pessoas que podes conhecer', items: people.slice(0, CAP) });
  }

  const carousels = [];
  while (content.length || sugg.length) {
    if (content.length) carousels.push(content.shift());
    if (sugg.length) carousels.push(sugg.shift());
  }

  const fulls = events.filter((i) => !used.has(i.id));
  const blocks = [];
  let f = 0;
  let c = 0;
  let first = true;
  while (f < fulls.length || c < carousels.length) {
    const n = first ? 1 : 2;
    first = false;
    for (let k = 0; k < n && f < fulls.length; k++) {
      const it = fulls[f++];
      blocks.push({ key: it.id, kind: 'full', it });
    }
    if (c < carousels.length) {
      const car = carousels[c++];
      blocks.push({ ...car, key: `${index}:${car.kind}:${car.title}` });
    }
  }
  return blocks;
}
export default function Feed({ onOpen, onUser, onCommunity, onCommunities, reload }) {
  const { getToken } = useAuth();
  const [token] = useState(getToken);
  const [ping, setPing] = useState(0);
  const [retry, setRetry] = useState(0);
  const [res, setRes] = useState({ ready: false, pages: [], next: null, error: '', following: 0, communities: 0 });
  const [more, setMore] = useState({ busy: false, error: '' });
  const [gone, setGone] = useState(() => new Set());

  useEffect(() => {
    let live = true;
    api('/feed', { token })
      .then((d) =>
        live &&
        setRes({
          ready: true,
          pages: [{ items: d.items, suggestions: d.suggestions }],
          next: d.nextOffset,
          error: '',
          following: d.following,
          communities: d.communities,
        })
      )
      .catch((err) => live && setRes((r) => ({ ...r, ready: true, error: r.pages.length ? '' : err.message })));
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

  const [tab, setTab] = useState('all');
  const sugg = res.pages[0]?.suggestions;
  const blocks = useMemo(() => {
    if (tab === 'all') return res.pages.flatMap((p, i) => buildBlocks({ ...p, suggestions: null }, gone, i));
    if (tab === 'events') {
      return res.pages.flatMap((p) =>
        p.items.filter((i) => i.type === 'event').map((it) => ({ key: it.id, kind: 'full', it }))
      );
    }
    if (tab === 'ratings') {
      const items = res.pages.flatMap((p) => p.items.filter((i) => i.type === 'rating'));
      return items.length ? [{ key: 'ratings', kind: 'ratings', title: 'Avaliações', items }] : [];
    }
    if (tab === 'communities') {
      const items = (sugg?.communities || []).filter((c) => !gone.has(`c:${c.id}`));
      return items.length ? [{ key: 'communities', kind: 'communities', title: 'Comunidades que podes querer juntar-te', items }] : [];
    }
    const items = (sugg?.people || []).filter((p) => !gone.has(`u:${p.username}`));
    return items.length ? [{ key: 'people', kind: 'people', title: 'Pessoas que podes conhecer', items }] : [];
  }, [tab, res.pages, gone, sugg]);

  function hide(key) {
    setGone((g) => new Set(g).add(key));
  }

  async function loadMore() {
    if (!res.next || more.busy) return;
    setMore({ busy: true, error: '' });
    try {
      const d = await api(`/feed?offset=${res.next}`, { token });
      setRes((r) => {
        const seen = new Set(r.pages.flatMap((p) => p.items.map((x) => x.id)));
        const items = d.items.filter((x) => !seen.has(x.id));
        return { ...r, pages: [...r.pages, { items, suggestions: null }], next: d.nextOffset };
      });
      setMore({ busy: false, error: '' });
    } catch (err) {
      setMore({ busy: false, error: err.message });
    }
  }

  function carousel(b) {
    if (b.kind === 'events') return b.items.map((it) => <MiniEvent key={it.id} e={it.event} onOpen={onOpen} />);
    if (b.kind === 'ratings') return b.items.map((it) => <MiniRating key={it.id} it={it} onOpen={onOpen} />);
    if (b.kind === 'communities') {
      return b.items.map((c) => <CommunityCard key={c.id} c={c} onOpen={onCommunity} onFollowed={hide} />);
    }
    return b.items.map((p) => <PersonCard key={p.username} p={p} onOpen={onUser} onFollowed={hide} />);
  }

  const total = res.pages.reduce((n, p) => n + p.items.length, 0);

  let body;
  if (!res.ready) {
    body = (
      <div className="space-y-3" aria-busy="true">
        <p className="sr-only" role="status">
          A carregar o feed…
        </p>
        <Skeleton />
        <Skeleton />
      </div>
    );
  } else if (res.error) {
    body = (
      <Notice
        danger
        icon="bell"
        title="Não foi possível carregar"
        text={res.error}
        action="Tentar de novo"
        onAction={() => setRetry((x) => x + 1)}
      />
    );
  } else {
    const t = emptyText(res);
    body = (
      <>
        {total === 0 && <Notice icon="home" title={t.title} text={t.text} action="Ver comunidades" onAction={onCommunities} />}
        {total > 0 && blocks.length === 0 && (
          <p className="m-0 rounded-2xl bg-sand/70 p-4 text-center text-sm text-navy-soft">{TAB_EMPTY[tab]}</p>
        )}
        <ul key={tab} className="m-0 list-none space-y-4 p-0">
          {blocks.map((b, n) => (
            <li key={b.key} className="feed-in" style={{ animationDelay: (Math.min(n, 6) * 60) + 'ms' }}>
              {b.kind === 'full' ? (
                b.it.type === 'event' ? (
                  <EventPost it={b.it} onOpen={onOpen} onUser={onUser} onCommunity={onCommunity} />
                ) : (
                  <RatingPost it={b.it} onOpen={onOpen} onUser={onUser} />
                )
              ) : (
                <Carousel title={b.title}>{carousel(b)}</Carousel>
              )}
            </li>
          ))}
        </ul>
        {res.next && !["communities", "people"].includes(tab) && (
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
      </>
    );
  }

  return (
    <div className="space-y-4">
      <div className="px-5 [container-type:inline-size] lg:px-8">
        <div
          role="group"
          aria-label="Secções do feed"
          className="grid grid-cols-5 gap-[1.2cqw] py-1"
        >
          {TABS.map(([k, name]) => (
            <button
              key={k}
              type="button"
              aria-pressed={tab === k}
              onClick={() => setTab(k)}
              style={{ fontSize: 'max(10px, min(15px, 3.3cqw))' }} className={`hit min-w-0 truncate rounded-full px-1 py-2 text-center font-semibold transition active:scale-95 ${
                tab === k ? 'bg-navy text-paper' : 'border border-line text-navy'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-4 px-5 lg:px-8">{body}</div>
    </div>
  );
}