import { useEffect, useRef, useState } from 'react';
import Modal from './Modal.jsx';
import { clampView, loadImage, paintCrop } from './image.js';
import { primary } from './ui.js';

const PREVIEW = 720;

const secondary =
  'flex h-13 w-full items-center justify-center rounded-full border border-navy/20 bg-paper text-[15px] font-bold text-navy transition active:scale-[0.97] disabled:opacity-50';

export default function ImageCropper({ source, ratio, round, title, step, onCancel, onConfirm }) {
  const [img, setImg] = useState(null);
  const [view, setView] = useState({ rot: 0, zoom: 1, x: 0, y: 0 });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    let alive = true;
    loadImage(source)
      .then((i) => alive && setImg(i))
      .catch((err) => alive && setError(err.message));
    return () => {
      alive = false;
    };
  }, [source]);

  useEffect(() => {
    if (!img) return;
    const canvas = canvasRef.current;
    canvas.width = PREVIEW;
    canvas.height = Math.round(PREVIEW / ratio);
    paintCrop(canvas.getContext('2d'), img, view, PREVIEW, ratio);
  }, [img, view, ratio]);

  function down(e) {
    if (!img) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, x: view.x, y: view.y };
  }

  function move(e) {
    const d = drag.current;
    if (!d) return;
    const w = e.currentTarget.getBoundingClientRect().width;
    setView((v) => clampView(img, { ...v, x: d.x + (e.clientX - d.px) / w, y: d.y + (e.clientY - d.py) / w }, ratio));
  }

  function up() {
    drag.current = null;
  }

  function zoom(e) {
    const value = Number(e.target.value);
    setView((v) => clampView(img, { ...v, zoom: value }, ratio));
  }

  function rotate() {
    setView((v) => clampView(img, { rot: (v.rot + 90) % 360, zoom: v.zoom, x: 0, y: 0 }, ratio));
  }

  async function confirm() {
    setBusy(true);
    setError('');
    try {
      await onConfirm(img, view);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal
      label={title}
      onClose={() => !busy && onCancel()}
      className="mx-auto mb-0 mt-auto max-h-[92dvh] w-full max-w-[480px] overflow-y-auto overscroll-contain rounded-t-3xl border-0 bg-paper p-0 text-navy backdrop:bg-navy/70 sm:my-auto sm:max-w-[520px] sm:rounded-3xl"
    >
      <div className="flex flex-col gap-4 p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <div>
          <h2 className="m-0 font-display text-2xl font-bold">{title}</h2>
          {step && <p className="m-0 mt-1 text-xs font-bold text-navy-soft">{step}</p>}
        </div>

        <div className="relative mx-auto w-full max-w-[420px] overflow-hidden rounded-2xl bg-sand-deep">
          <canvas
            ref={canvasRef}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            aria-label="Arrasta para posicionar a imagem"
            className={`block h-auto w-full cursor-grab touch-none select-none active:cursor-grabbing ${
              img ? '' : 'opacity-0'
            }`}
            style={{ aspectRatio: ratio }}
          />
          {img && (
            <div
              className={`pointer-events-none absolute inset-0 shadow-[inset_0_0_0_2px_rgba(255,255,255,0.8)] ${
                round ? 'rounded-full shadow-[0_0_0_999px_rgba(10,25,60,0.55),inset_0_0_0_2px_rgba(255,255,255,0.9)]' : ''
              }`}
            />
          )}
          {!img && !error && (
            <p className="absolute inset-0 m-0 grid place-items-center text-sm font-bold text-navy-soft">A carregar…</p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="crop-zoom" className="text-xs font-bold uppercase tracking-wider text-navy-soft">
            Zoom
          </label>
          <input
            id="crop-zoom"
            type="range"
            min="1"
            max="4"
            step="0.01"
            value={view.zoom}
            disabled={!img || busy}
            onChange={zoom}
            className="h-11 min-w-0 flex-1 accent-navy"
          />
          <button
            type="button"
            disabled={!img || busy}
            onClick={rotate}
            aria-label="Rodar 90 graus"
            className="h-11 shrink-0 rounded-full border border-navy/20 bg-paper px-4 text-sm font-bold text-navy disabled:opacity-50"
          >
            Rodar
          </button>
        </div>

        <p className="m-0 text-xs text-navy-soft">Arrasta a imagem para a posicionar.</p>

        {error && (
          <p role="alert" className="m-0 text-sm font-semibold text-ruby">
            {error}
          </p>
        )}

        <div className="space-y-2">
          <button type="button" disabled={!img || busy} onClick={confirm} className={primary}>
            {busy ? 'A preparar…' : 'Confirmar'}
          </button>
          <button type="button" disabled={busy} onClick={onCancel} className={secondary}>
            Cancelar
          </button>
        </div>
      </div>
    </Modal>
  );
}