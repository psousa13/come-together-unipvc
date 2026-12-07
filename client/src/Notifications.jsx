import Icon from './Icon.jsx';
import Notice from './Notice.jsx';

const FMT = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };

export default function Notifications({ list, fresh, onOpen }) {
  if (list.length === 0) {
    return (
      <Notice
        icon="bell"
        title="Sem notificações"
        text="Aqui aparecem os avisos de quem vai aos teus eventos e os lembretes e as alterações ou cancelamentos dos eventos a que vais."
      />
    );
  }
  return (
    <ul className="m-0 list-none space-y-2 p-0">
      {list.map((n) => {
        const isNew = fresh.includes(n.id);
        const reminder = n.type === 'reminder';
        const updated = n.type === 'updated';
        const cancelled = n.type === 'cancelled';
        const changes = n.changes || [];
        const when = n.eventStartsAt ? new Date(n.eventStartsAt).toLocaleString('pt-PT', FMT) : '';
        const ends = n.eventEndsAt
          ? new Date(n.eventEndsAt).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
          : '';
        const now = [
          changes.includes('date') && when && `Agora começa a ${when}`,
          changes.includes('end') && ends && `Agora termina às ${ends}`,
          changes.includes('place') && n.eventPlace && `Agora é em: ${n.eventPlace}`,
        ]
          .filter(Boolean)
          .join(' · ');
        const NAMES = { date: 'a data', end: 'a hora de fim', place: 'o local' };
        const what = changes.map((c) => NAMES[c]).filter(Boolean).join(' e ');
        return (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => onOpen(n.eventId)}
              className={`lift flex w-full items-start gap-3 rounded-3xl p-4 text-left ${
                cancelled
                  ? `bg-ruby/10 ${isNew ? 'ring-1 ring-ruby' : ''}`
                  : isNew
                    ? 'bg-paper ring-1 ring-ruby/40'
                    : 'bg-paper/60'
              }`}
            >
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-paper ${
                  cancelled ? 'bg-ruby' : 'bg-navy'
                }`}
              >
                <Icon name={cancelled ? 'close' : reminder ? 'bell' : updated ? 'edit' : 'user'} size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm">
                  {reminder ? (
                    <>
                      O evento «{n.eventTitle}» começa em breve
                    </>
                  ) : cancelled ? (
                    <span className="text-ruby">
                      <strong>{n.actorName}</strong> cancelou «{n.eventTitle}»
                    </span>
                  ) : updated ? (
                    <>
                      <strong>{n.actorName}</strong> alterou {what || 'o evento'} de «{n.eventTitle}»
                    </>
                  ) : (
                    <>
                      <strong>{n.actorName}</strong> vai ao teu evento «{n.eventTitle}»
                    </>
                  )}
                </span>
                <span className="mt-1 block text-xs text-navy-soft">
                  {updated && now
                    ? now
                    : cancelled && when
                    ? `Estava marcado para ${when}`
                    : reminder && when
                    ? `Começa a ${when}`
                    : new Date(n.createdAt).toLocaleString('pt-PT', FMT)}
                </span>
              </span>
              {isNew && <span role="img" aria-label="Nova" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-ruby" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
