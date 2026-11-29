import { useEffect, useState } from 'react';
import { api } from './api.js';
import Avatar from './Avatar.jsx';
import Stars, { StarInput } from './Stars.jsx';
import { avgText } from './rating.js';

const small = 'hit rounded-full px-3.5 py-2 text-xs font-bold disabled:opacity-40';

const dateText = (d) => new Date(d).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric' });

export default function Ratings({ eventId, token, onUser, reload = 0 }) {
  const [res, setRes] = useState({ id: null, data: null, error: '' });
  const [tick, setTick] = useState(0);
  const [editing, setEditing] = useState(false);
  const [stars, setStars] = useState(0);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let live = true;
    api(`/events/${eventId}/ratings`, { token })
      .then((d) => live && setRes({ id: eventId, data: d, error: '' }))
      .catch((err) => live && setRes({ id: eventId, data: null, error: err.message }));
    return () => {
      live = false;
    };
  }, [eventId, token, reload, tick]);

  if (res.id !== eventId) return <div className="skeleton h-28 w-full rounded-3xl" aria-busy="true" />;
  if (res.error || !res.data) {
    return <p className="m-0 text-sm text-ruby">{res.error || 'Não foi possível carregar as avaliações.'}</p>;
  }

  const d = res.data;

  function startEdit() {
    setStars(d.mine?.stars || 0);
    setText(d.mine?.text || '');
    setMsg('');
    setEditing(true);
  }

  async function save(ev) {
    ev.preventDefault();
    if (!stars) {
      setMsg('Escolhe de 1 a 5 estrelas.');
      return;
    }
    setBusy(true);
    setMsg('');
    try {
      await api(`/events/${eventId}/rating`, { method: 'PUT', body: { stars, text: text.trim() }, token });
      setEditing(false);
      setTick((t) => t + 1);
    } catch (err) {
      setMsg(err.message);
    }
    setBusy(false);
  }

  async function remove() {
    setBusy(true);
    setMsg('');
    try {
      await api(`/events/${eventId}/rating`, { method: 'DELETE', token });
      setTick((t) => t + 1);
    } catch (err) {
      setMsg(err.message);
    }
    setBusy(false);
  }

  return (
    <section className="space-y-3">
      <h2 className="m-0 font-display text-xl font-bold">Avaliações</h2>
      <div className="flex items-center gap-3 rounded-2xl bg-navy p-4 text-paper">
        {d.ratingCount > 0 ? (
          <>
            <span className="font-display text-4xl font-bold leading-none">{avgText(d.ratingAvg)}</span>
            <span className="space-y-1">
              <Stars value={d.ratingAvg} size={16} />
              <span className="block text-xs">
                {d.ratingCount === 1 ? '1 avaliação' : `${d.ratingCount} avaliações`}
              </span>
            </span>
          </>
        ) : (
          <span className="text-sm font-semibold">Ainda sem avaliações.</span>
        )}
      </div>

      {d.canRate &&
        (editing ? (
          <form onSubmit={save} className="space-y-3 rounded-3xl bg-sand/70 p-4">
            <p className="m-0 text-sm font-semibold">{d.mine ? 'Editar a tua avaliação' : 'Como correu o evento?'}</p>
            <StarInput value={stars} onChange={setStars} disabled={busy} />
            <div className="space-y-1">
              <textarea
                value={text}
                maxLength={500}
                rows={3}
                onChange={(e) => setText(e.target.value)}
                placeholder="Comentário (opcional)"
                aria-label="Comentário (opcional)"
                className="w-full resize-none rounded-2xl border border-line bg-white px-4 py-3 text-base text-navy outline-none placeholder:text-navy-soft focus:border-coral"
              />
              <p className="m-0 px-1 text-right text-[11px] text-navy-soft">{text.length}/500</p>
            </div>
            <div className="flex gap-2">
              <button type="button" disabled={busy} onClick={() => setEditing(false)} className={`${small} border border-line text-navy`}>
                Cancelar
              </button>
              <button type="submit" disabled={busy} className={`${small} bg-coral-deep text-white`}>
                {busy ? 'A guardar…' : 'Guardar'}
              </button>
            </div>
          </form>
        ) : d.mine ? (
          <div className="flex flex-wrap items-center gap-2 rounded-3xl bg-sand/70 p-4">
            <span className="mr-auto flex items-center gap-2 text-sm font-semibold">
              A tua avaliação <Stars value={d.mine.stars} size={14} />
            </span>
            <button type="button" disabled={busy} onClick={startEdit} className={`${small} border border-line text-navy`}>
              Editar
            </button>
            <button type="button" disabled={busy} onClick={remove} className={`${small} border border-ruby text-ruby`}>
              Apagar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={startEdit}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-coral-deep text-[15px] font-bold text-white"
          >
            Avaliar este evento
          </button>
        ))}
      {!d.canRate && d.reason && <p className="m-0 text-center text-xs text-navy-soft">{d.reason}</p>}
      {msg && (
        <p role="alert" className="m-0 text-center text-sm text-ruby">
          {msg}
        </p>
      )}

      {d.ratings.length > 0 && (
        <ul className="m-0 list-none space-y-2 p-0">
          {d.ratings.map((r) => (
            <li key={r.id} className="space-y-2 rounded-2xl bg-sand/70 p-3">
              <div className="flex items-center gap-3">
                {r.user ? (
                  <button
                    type="button"
                    disabled={!r.user.username}
                    onClick={() => onUser(r.user.username)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <Avatar user={r.user} size={36} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{r.user.displayName || r.user.username}</span>
                      <span className="block text-[11px] text-navy-soft">{dateText(r.createdAt)}</span>
                    </span>
                  </button>
                ) : (
                  <span className="flex-1 text-sm text-navy-soft">Conta removida</span>
                )}
                <Stars value={r.stars} size={13} />
              </div>
              {r.text && <p className="m-0 whitespace-pre-line break-words text-sm leading-relaxed">{r.text}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
