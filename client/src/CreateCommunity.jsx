import { useRef, useState } from 'react';
import { api } from './api.js';
import { useAuth } from './useAuth.js';
import Icon from './Icon.jsx';
import CommunityBadge from './CommunityBadge.jsx';
import ImageCropper from './ImageCropper.jsx';
import { communityFromCrop } from './image.js';
import { cleanName } from './communities.js';
import { field, label, primary } from './ui.js';

const PRIVACY = [
  [false, 'Pública', 'Qualquer pessoa pode entrar.'],
  [true, 'Privada', 'Os pedidos para entrar têm de ser aprovados.'],
];

const chip = 'hit rounded-full border border-line px-3.5 py-2 text-xs font-bold text-navy disabled:opacity-40';

export function CommunityForm({ initial, submitText, busyText, onSubmit }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [isPrivate, setIsPrivate] = useState(initial?.isPrivate ?? false);
  const [photo, setPhoto] = useState(initial?.avatar ? { avatar: initial.avatar, thumb: initial.thumb || '' } : null);
  const [dirty, setDirty] = useState(false);
  const [source, setSource] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  function pick(ev) {
    const file = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (file) setSource(file);
  }

  async function crop(img, view) {
    setPhoto(communityFromCrop(img, view));
    setDirty(true);
    setSource(null);
  }

  function removePhoto() {
    setPhoto(null);
    setDirty(true);
  }

  async function submit(ev) {
    ev.preventDefault();
    const n = cleanName(name);
    if (n.length < 3) {
      setError('O nome precisa de pelo menos 3 caracteres.');
      return;
    }
    setError('');
    setBusy(true);
    const extra = !dirty ? {} : photo ? { avatar: photo.avatar, thumb: photo.thumb } : { avatar: null };
    try {
      await onSubmit({ name: n, description: description.trim(), isPrivate, ...extra });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <>
      <form onSubmit={submit} className="space-y-5 pb-4">
        <div className="flex items-center gap-4">
          <CommunityBadge name={name || '?'} thumb={photo?.avatar} size={72} />
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => fileRef.current.click()} className={chip}>
              {photo ? 'Mudar foto' : 'Escolher foto'}
            </button>
            {photo && (
              <button type="button" disabled={busy} onClick={() => setSource(photo.avatar)} className={chip}>
                Ajustar
              </button>
            )}
            {photo && (
              <button type="button" disabled={busy} onClick={removePhoto} className={chip}>
                Remover
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={pick} className="hidden" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <label htmlFor="cc-name" className={label}>Nome</label>
            <span className="px-1 text-[11px] text-navy-soft">{name.length}/40</span>
          </div>
          <input
            id="cc-name"
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Clube de Fotografia"
            className={field}
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <label htmlFor="cc-desc" className={label}>Descrição (opcional)</label>
            <span className="px-1 text-[11px] text-navy-soft">{description.length}/80</span>
          </div>
          <input
            id="cc-desc"
            value={description}
            maxLength={80}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Em poucas palavras, sobre o que é?"
            className={field}
          />
        </div>
        <div className="space-y-1.5">
          <p className={`${label} m-0`}>Quem pode entrar</p>
          <div className="grid grid-cols-2 gap-2">
            {PRIVACY.map(([value, title, text]) => (
              <button
                key={title}
                type="button"
                aria-pressed={isPrivate === value}
                onClick={() => setIsPrivate(value)}
                className={`rounded-2xl border p-3 text-left ${
                  isPrivate === value ? 'border-coral-deep bg-white ring-2 ring-coral-deep' : 'border-line bg-sand/60'
                }`}
              >
                <span className="flex items-center gap-1.5 text-sm font-bold">
                  {isPrivate === value && <Icon name="check" size={14} />}
                  {title}
                </span>
                <span className="mt-1 block text-xs text-navy-soft">{text}</span>
              </button>
            ))}
          </div>
          {initial?.isPrivate && !isPrivate && (
            <p className="m-0 px-1 text-xs text-navy-soft">Ao tornar a comunidade pública, os pedidos pendentes são aceites.</p>
          )}
        </div>
        {error && (
          <p role="alert" className="m-0 text-sm font-semibold text-ruby">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={primary}>
          {busy ? busyText : submitText}
        </button>
      </form>
      {source && (
        <ImageCropper
          source={source}
          ratio={1}
          round
          title="Foto da comunidade"
          onCancel={() => setSource(null)}
          onConfirm={crop}
        />
      )}
    </>
  );
}

export default function CreateCommunity({ onDone }) {
  const { getToken } = useAuth();
  const [token] = useState(getToken);

  async function create(body) {
    const d = await api('/communities', { method: 'POST', body, token });
    onDone(d.community.id);
  }

  return (
    <div className="space-y-5">
      <p className="m-0 text-sm text-navy-soft">Ficas como administrador da comunidade.</p>
      <CommunityForm submitText="Criar comunidade" busyText="A criar…" onSubmit={create} />
    </div>
  );
}
