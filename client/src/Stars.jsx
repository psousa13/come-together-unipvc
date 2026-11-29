import { avgText } from './rating.js';

const D = 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z';

function Star({ on, size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={D} fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export default function Stars({ value, size = 14 }) {
  const n = Math.round(value || 0);
  return (
    <span role="img" aria-label={`${avgText(value)} de 5 estrelas`} className="inline-flex shrink-0 gap-0.5 text-gold">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} on={i <= n} size={size} />
      ))}
    </span>
  );
}

export function StarInput({ value, onChange, disabled }) {
  return (
    <div role="radiogroup" aria-label="Estrelas" className="flex gap-1 text-gold">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={value === i}
          aria-label={i === 1 ? '1 estrela' : `${i} estrelas`}
          disabled={disabled}
          onClick={() => onChange(i)}
          className="hit grid h-11 w-11 place-items-center rounded-full transition active:scale-90"
        >
          <Star on={i <= value} size={30} />
        </button>
      ))}
    </div>
  );
}
