import { lazy, Suspense, useEffect, useState } from 'react';
import PhotoPicker from './PhotoPicker.jsx';
import Icon from './Icon.jsx';
import { api } from './api.js';
import { useAuth } from './useAuth.js';
import Dropdown from './Dropdown.jsx';
import { SCHOOLS } from './schools.js';
import { isPast, toISO, toParts } from './format.js';
import { field, label, primary } from './ui.js';
import { emitEventChange } from './eventsBus.js';

const LocationPicker = lazy(() => import('./LocationPicker.jsx'));

const SCHOOL_OPTIONS = SCHOOLS.map((s) => ({ value: s, label: s }));

const AUDIENCE = [
  [false, 'Todos', 'Qualquer membro da UniPVC vê o evento.'],
  [true, 'Só membros', 'Só os membros da comunidade veem o evento.'],
];

function problem(f, original) {
  if (f.title.trim().length < 3) return 'O nome precisa de pelo menos 3 caracteres.';
  if (!f.school) return 'Escolhe a escola.';
  if (!f.location.trim()) return 'Indica o local.';
  if (!f.date || !f.start || !f.end) return 'Indica a data e as horas.';
  const startsAt = toISO(f.date, f.start);
  const endsAt = toISO(f.date, f.end);
  if (endsAt <= startsAt) return 'A hora de fim tem de ser depois da de início.';
  // Ao editar, só se exige data futura se o início mudou.
  const startChanged = !original || new Date(startsAt).getTime() !== new Date(original).getTime();
  if (startChanged && isPast(startsAt)) return 'Escolhe uma data e hora no futuro.';
  return '';
}

function initial(edit, user) {
  if (!edit) {
    return {
      title: '',
      description: '',
      school: user.school || '',
      location: '',
      date: '',
      start: '20:00',
      end: '22:00',
      ticketUrl: '',
    };
  }
  const a = toParts(edit.startsAt);
  const b = toParts(edit.endsAt);
  return {
    title: edit.title,
    description: edit.description || '',
    school: edit.school,
    location: edit.location?.name || '',
    date: a.date,
    start: a.time,
    end: b.time,
    ticketUrl: edit.ticketUrl || '',
  };
}

export default function CreateEvent({ onDone, community = '', edit = null }) {
  const { user, getToken } = useAuth();
  const [token] = useState(getToken);
  const [f, setF] = useState(() => initial(edit, user));
  const [owner, setOwner] = useState(edit ? edit.community?.id || '' : community);
  const [isPrivate, setIsPrivate] = useState(edit ? !!edit.isPrivate : false);
  const [point, setPoint] = useState(() =>
    edit?.location?.lat != null ? { lat: edit.location.lat, lng: edit.location.lng } : null
  );
  const [picking, setPicking] = useState(() => edit?.location?.lat != null);
  const [mine, setMine] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [coverKey, setCoverKey] = useState(null);
  const [preparing, setPreparing] = useState(false);
  const [createdId, setCreatedId] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    api('/communities?mine=1', { token })
      .then((d) => live && setMine(d.communities.filter((c) => c.isAdmin)))
      .catch(() => live && setMine([]));
    return () => {
      live = false;
    };
  }, [token]);

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const ownerOptions = [
    { value: '', label: `Eu (${user.displayName})` },
    ...mine.map((c) => ({ value: c.id, label: c.name })),
  ];

  const cover = photos.some((p) => p.key === coverKey) ? coverKey : photos[0]?.key;

  async function uploadPhotos(id) {
    let coverId = null;
    for (const photo of photos) {
      const d = await api(`/events/${id}/photos`, {
        method: 'POST',
        body: { data: photo.data, thumb: photo.thumb },
        token,
      });
      if (photo.key === cover) coverId = d.photos[d.photos.length - 1].id;
    }
    if (coverId && cover !== photos[0].key) {
      await api(`/events/${id}/photos/${coverId}/cover`, { method: 'PUT', token });
    }
  }

  async function submit(ev) {
    ev.preventDefault();
    const p = problem(f, edit?.startsAt);
    if (p) {
      setError(p);
      return;
    }
    setError('');
    setBusy(true);
    const body = {
      title: f.title.trim(),
      startsAt: toISO(f.date, f.start),
      endsAt: toISO(f.date, f.end),
      school: f.school,
      location: point ? { name: f.location.trim(), lat: point.lat, lng: point.lng } : { name: f.location.trim() },
    };
    if (edit) {
      // Ao editar, os campos vazios apagam o valor anterior.
      body.description = f.description.trim();
      body.ticketUrl = f.ticketUrl.trim();
      if (owner) body.isPrivate = isPrivate;
      try {
        await api(`/events/${edit.id}`, { method: 'PATCH', body, token });
        emitEventChange({ type: 'created', id: edit.id });
        onDone(edit.id);
      } catch (err) {
        setError(err.message);
        setBusy(false);
      }
      return;
    }
    if (f.description.trim()) body.description = f.description.trim();
    if (f.ticketUrl.trim()) body.ticketUrl = f.ticketUrl.trim();
    if (owner) {
      body.community = owner;
      body.isPrivate = isPrivate;
    }
    let id;
    try {
      const d = await api('/events', { method: 'POST', body, token });
      id = d.event.id;
    } catch (err) {
      setError(err.message);
      setBusy(false);
      return;
    }
    try {
      await uploadPhotos(id);
      emitEventChange({ type: 'created', id });
      onDone(id);
    } catch (err) {
      setError(`O evento foi criado, mas houve um problema com as fotos: ${err.message}`);
      setCreatedId(id);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 pb-4">
      <p className="m-0 text-sm text-navy-soft">
        {edit
          ? 'Se mudares a data, a hora ou o local, quem marcou «Eu vou» recebe um aviso.'
          : 'Fica publicado de imediato, sem aprovação.'}
      </p>
      {edit ? (
        <div className="space-y-1.5">
          <p className={`${label} m-0`}>Publicado como</p>
          <p className={`${field} m-0 flex items-center font-semibold`}>
            {edit.origin === 'official' ? 'UniPVC' : edit.community?.name || `Eu (${user.displayName})`}
          </p>
        </div>
      ) : community ? (
        <div className="space-y-1.5">
          <p className={`${label} m-0`}>Publicar como</p>
          <p className={`${field} m-0 flex items-center font-semibold`}>
            {mine.find((c) => c.id === community)?.name || 'Comunidade'}
          </p>
        </div>
      ) : mine.length > 0 && (
        <div className="space-y-1.5">
          <label htmlFor="ce-owner" className={label}>Publicar como</label>
          <Dropdown
            id="ce-owner"
            label="Publicar como"
            value={owner}
            onChange={(v) => {
              setOwner(v);
              if (!v) setIsPrivate(false);
            }}
            options={ownerOptions}
            placeholder={`Eu (${user.displayName})`}
          />
        </div>
      )}
      {owner && (
        <div className="space-y-1.5">
          <p className={`${label} m-0`}>Quem vê o evento</p>
          <div className="grid grid-cols-2 gap-2">
            {AUDIENCE.map(([value, title, text]) => (
              <button
                key={title}
                type="button"
                aria-pressed={isPrivate === value}
                onClick={() => setIsPrivate(value)}
                className={`rounded-2xl border p-3 text-left ${
                  isPrivate === value ? 'border-coral-deep bg-white ring-2 ring-coral-deep' : 'border-line bg-sand/60'
                }`}
              >
                <span className="block text-sm font-bold">{title}</span>
                <span className="mt-1 block text-xs text-navy-soft">{text}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {!edit && (
      <div className="space-y-1.5">
        <p className={`${label} mb-1.5`}>Fotos (opcional)</p>
        <PhotoPicker
          items={photos.map((p) => ({ key: p.key, src: p.data }))}
          coverKey={cover}
          disabled={busy}
          onPreparing={setPreparing}
          onAdd={(photo) => setPhotos((list) => [...list, { ...photo, key: `${Date.now()}-${Math.random()}` }])}
          onRemove={(key) => setPhotos((list) => list.filter((p) => p.key !== key))}
          onCover={setCoverKey}
          onReplace={(key, photo) => setPhotos((list) => list.map((p) => (p.key === key ? { ...photo, key } : p)))}
        />
      </div>
      )}
      <div className="space-y-1.5">
        <label htmlFor="ce-title" className={label}>Nome</label>
        <input
          id="ce-title"
          value={f.title}
          maxLength={100}
          onChange={set('title')}
          placeholder="Ex.: Piquenique no Jardim do Campus"
          className={field}
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="ce-desc" className={label}>Descrição (opcional)</label>
        <textarea
          id="ce-desc"
          value={f.description}
          maxLength={2000}
          rows={4}
          onChange={set('description')}
          placeholder="O que vai acontecer? O que devem levar?"
          className="w-full resize-none rounded-2xl border border-line bg-sand/60 px-4 py-3 text-base text-navy outline-none placeholder:text-navy-soft focus:border-coral focus:bg-white"
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="ce-school" className={label}>Escola</label>
        <Dropdown
          id="ce-school"
          label="Escola"
          value={f.school}
          onChange={(v) => setF((x) => ({ ...x, school: v }))}
          options={SCHOOL_OPTIONS}
          placeholder="Escolhe a escola"
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="ce-place" className={label}>Local</label>
        <input
          id="ce-place"
          value={f.location}
          maxLength={120}
          onChange={set('location')}
          placeholder="Ex.: Auditório da ESTG"
          className={field}
        />
        {picking ? (
          <Suspense fallback={<div className="skeleton h-56 w-full rounded-2xl" aria-busy="true" />}>
            <LocationPicker school={f.school} value={point} onChange={setPoint} />
          </Suspense>
        ) : (
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="hit flex items-center gap-1.5 px-1 pt-1 text-xs font-bold text-coral-deep"
          >
            <Icon name="map" size={14} /> Marcar no mapa (opcional)
          </button>
        )}
        {!picking && !point && (
          <p className="m-0 px-1 text-xs text-navy-soft">Sem marcação, o evento aparece no mapa no campus da escola.</p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 [&>:first-child]:col-span-2">
        <div className="space-y-1.5">
          <label htmlFor="ce-date" className={label}>Data</label>
          <input id="ce-date" type="date" value={f.date} onChange={set('date')} className={`${field} block min-w-0 appearance-none`} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ce-start" className={label}>Início</label>
          <input id="ce-start" type="time" value={f.start} onChange={set('start')} className={`${field} block min-w-0 appearance-none`} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ce-end" className={label}>Fim</label>
          <input id="ce-end" type="time" value={f.end} onChange={set('end')} className={`${field} block min-w-0 appearance-none`} />
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="ce-link" className={label}>Ligação para bilhetes/inscrição (opcional)</label>
        <input
          id="ce-link"
          type="url"
          inputMode="url"
          autoCapitalize="none"
          value={f.ticketUrl}
          onChange={set('ticketUrl')}
          placeholder="https://"
          className={field}
        />
      </div>
      {error && (
        <p role="alert" className="m-0 text-sm font-semibold text-ruby">
          {error}
        </p>
      )}
      {createdId ? (
        <button type="button" onClick={() => {
          emitEventChange({ type: 'created', id: createdId });
          onDone(createdId);
        }} className={primary}>
          Abrir evento
        </button>
      ) : (
        <button type="submit" disabled={busy || preparing} className={primary}>
          {edit ? (busy ? 'A guardar…' : 'Guardar alterações') : busy ? 'A publicar…' : 'Publicar evento'}
        </button>
      )}
    </form>
  );
}
