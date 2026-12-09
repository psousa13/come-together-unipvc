const TONES = ['bg-navy', 'bg-coral-deep', 'bg-navy-soft', 'bg-ruby'];

export default function CommunityBadge({ name, thumb, size = 56 }) {
  if (thumb) {
    return (
      <img
        src={thumb}
        alt=""
        className="shrink-0 rounded-2xl bg-sand-deep object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  const sum = [...name].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const letters = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-2xl font-display font-bold text-paper ${TONES[sum % TONES.length]}`}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {letters}
    </span>
  );
}