import { useEffect, useState } from 'react';
import { useNavyChrome } from './useNavyChrome.js';

const HEALTH = `${import.meta.env.VITE_API_URL}/api/health`;

const isUp = () =>
  fetch(HEALTH, { cache: 'no-store', signal: AbortSignal.timeout(10000) })
    .then((res) => res.json())
    .then((data) => data.ok === true)
    .catch(() => false);

export default function WakeUp({ onReady, failed }) {
  const [stage, setStage] = useState('hidden');
  const [attempt, setAttempt] = useState(0);
  useNavyChrome();
  const view = failed ? 'failed' : stage;

  useEffect(() => {
    let alive = true;
    let retry;
    const show = setTimeout(() => setStage((s) => (s === 'hidden' ? 'connecting' : s)), 400);
    const slow = setTimeout(() => setStage('slow'), 5000);
    const giveUp = setTimeout(() => {
      alive = false;
      clearTimeout(retry);
      setStage('failed');
    }, 90000);

    async function ping() {
      const up = await isUp();
      if (!alive) return;
      if (up) {
        clearTimeout(giveUp);
        onReady();
      } else {
        retry = setTimeout(ping, 3000);
      }
    }
    ping();

    return () => {
      alive = false;
      [show, slow, giveUp, retry].forEach(clearTimeout);
    };
  }, [attempt, onReady]);

  function again() {
    if (failed) {
      window.location.reload();
      return;
    }
    setStage('connecting');
    setAttempt((n) => n + 1);
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-navy px-8 text-center text-paper">
      {view !== 'hidden' && (
        <div className="rise flex flex-col items-center">
          <div className="relative grid h-32 w-32 place-items-center">
            <span className="absolute inset-0 rounded-full border border-paper/15" />
            {view !== 'failed' && (
              <span className="absolute inset-0 animate-spin [animation-duration:1.4s] [animation-timing-function:cubic-bezier(0.45,0.15,0.55,0.85)]">
                <span className="absolute left-1/2 top-0 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold shadow-[0_0_16px_2px_rgba(226,169,35,0.6)]" />
              </span>
            )}
            <svg width="64" height="64" viewBox="0 0 48 48" aria-hidden="true">
              <circle cx="18" cy="24" r="13" fill="none" stroke="#e2a923" strokeWidth="3" />
              <circle cx="30" cy="24" r="13" fill="none" stroke="#7f9fdb" strokeWidth="3" />
            </svg>
          </div>
          <h1 className="mb-0 mt-8 font-display text-[40px] font-bold leading-none">
            Come <em className="font-medium text-gold">Together</em>
          </h1>
          <div className="mt-4 min-h-16" role="status">
            {view === 'failed' ? (
              <p className="m-0 text-base text-sand-deep">Não foi possível ligar ao servidor.</p>
            ) : (
              <>
                <p className="m-0 text-base text-sand-deep">A ligar ao servidor…</p>
                {view === 'slow' && <p className="mt-1 text-sm text-sky">Pode demorar até um minuto.</p>}
              </>
            )}
          </div>
          {view === 'failed' && (
            <button
              type="button"
              onClick={again}
              className="mt-2 h-12 rounded-full border-0 bg-paper px-6 text-sm font-bold text-navy"
            >
              Tentar de novo
            </button>
          )}
        </div>
      )}
    </div>
  );
}