import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Icon from './Icon.jsx';
import { whenShort } from './format.js';
import { CAMPUS, TILES, TILES_ATTRIBUTION, campusOf, originOf, placeOf } from './campus.js';

const PIN = {
  official: { bg: '#011228', fg: '#e2a923', label: 'Oficial' },
  member: { bg: '#5f80ba', fg: '#ffffff', label: 'Membro' },
  community: { bg: '#e2a923', fg: '#011228', label: 'Comunidade' },
};

const SVG = 'width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const GLYPH = {
  lock: `<svg ${SVG}><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
  official: `<svg ${SVG}><path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/></svg>`,
  member: `<svg ${SVG}><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>`,
  community: `<svg ${SVG}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
};

const ALL = 'Todas';
const ZOOM_CAMPUS = 16;
const ZOOM_EVENT = 17;
const CARD_LIFT = 70;

const meIcon = L.divIcon({
  className: '',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
  html: '<div style="width:20px;height:20px;border-radius:50%;background:#2f7bf6;border:3px solid #fff;box-shadow:0 0 0 6px rgba(47,123,246,.25),0 2px 6px rgba(0,0,0,.3)"></div>',
});

function pinIcon(e, active) {
  const o = originOf(e);
  const { bg, fg } = PIN[o];
  const inner = e.isPrivate ? GLYPH.lock : GLYPH[o];
  return L.divIcon({
    className: '',
    iconSize: [38, 38],
    iconAnchor: [19, 38],
    html: `<div style="width:38px;height:38px;border-radius:50% 50% 50% 0;transform:rotate(-45deg) scale(${active ? 1.2 : 1});background:${bg};border:2px solid #fff;box-shadow:0 6px 14px rgba(1,18,40,.35);display:flex;align-items:center;justify-content:center;${active ? 'outline:4px solid rgba(95,128,186,.4);' : ''}"><span style="transform:rotate(45deg);color:${fg};display:flex">${inner}</span></div>`,
  });
}

function spread(events) {
  const seen = {};
  const out = {};
  events.forEach((e) => {
    const p = placeOf(e);
    if (!p) return;
    const k = `${p[0].toFixed(5)},${p[1].toFixed(5)}`;
    const n = (seen[k] = (seen[k] ?? -1) + 1);
    const a = n * 2.4;
    const r = n ? 0.00012 * Math.sqrt(n) : 0;
    out[e.id] = [p[0] + Math.sin(a) * r, p[1] + Math.cos(a) * r * 1.35];
  });
  return out;
}

function stopTouch(el) {
  const stop = (ev) => ev.stopPropagation();
  ['touchstart', 'pointerdown'].forEach((t) => el.addEventListener(t, stop, { passive: true }));
}

function centreAbove(m, latlng, zoom) {
  const z = zoom ?? m.getZoom();
  const p = m.project(latlng, z).add([0, CARD_LIFT]);
  m.flyTo(m.unproject(p, z), z, { duration: 0.6 });
}

function MapCard({ e, onOpen, onClose }) {
  const host = e.origin === 'official' ? 'UniPVC' : e.community?.name || e.organizer?.displayName || 'Membro';
  return (
    <div className="absolute inset-x-2 bottom-2 z-[600] flex items-center gap-3 rounded-3xl bg-paper p-2 shadow-[0_10px_30px_-8px_rgba(1,18,40,0.55)]">
      <button type="button" onClick={() => onOpen(e.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        {e.thumb ? (
          <img src={e.thumb} alt="" className="h-14 w-14 shrink-0 rounded-2xl bg-sand-deep object-cover" />
        ) : (
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-sand-deep text-navy-soft">
            <Icon name="cal" size={20} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[11px] font-semibold text-navy-soft">{host}</span>
          <span className="block truncate font-display text-[16px] font-bold leading-tight">{e.title}</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ruby">
            <span className="truncate">{whenShort(e.startsAt)}</span>
            {e.isPrivate && (
              <span className="shrink-0 rounded-full bg-sand px-1.5 py-0.5 text-[9px] font-bold text-coral-deep">Só membros</span>
            )}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label="Fechar"
        className="hit grid h-8 w-8 shrink-0 place-items-center self-start rounded-full bg-sand text-navy"
      >
        <Icon name="close" size={14} />
      </button>
    </div>
  );
}

export default function EventMap({ events, home, focus, onOpen, busy = false, height = 'clamp(300px, calc(100svh - 440px), 560px)' }) {
  const el = useRef(null);
  const map = useRef(null);
  const markers = useRef({});
  const meMarker = useRef(null);
  const pos = useRef({});
  const [sel, setSel] = useState(focus ? focus.id : null);
  const [seenFocus, setSeenFocus] = useState(focus ? focus.k : null);
  const [focusSchool, setFocusSchool] = useState(CAMPUS[home] ? home : 'ESTG');
  const [geo, setGeo] = useState({ busy: false, error: '' });
  const [start] = useState(() => {
    const p = focus ? placeOf(focus.event) : null;
    if (p) return { lat: p[0], lng: p[1], zoom: ZOOM_EVENT };
    const c = campusOf(home);
    return { lat: c.lat, lng: c.lng, zoom: ZOOM_CAMPUS };
  });
  const cur = events.find((e) => e.id === sel) || (focus && focus.id === sel ? focus.event : null);

  if (focus && focus.k !== seenFocus) {
    setSeenFocus(focus.k);
    setSel(focus.id);
  }

  useEffect(() => {
    const m = L.map(el.current, { zoomControl: false, scrollWheelZoom: false, attributionControl: false });
    L.tileLayer(TILES, { maxZoom: 19, attribution: TILES_ATTRIBUTION }).addTo(m);
    L.control.attribution({ position: 'topleft', prefix: false }).addTo(m);
    m.setView([start.lat, start.lng], start.zoom, { animate: false });
    m.on('click', () => setSel(null));
    stopTouch(el.current);
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(el.current);
    map.current = m;
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
      markers.current = {};
      meMarker.current = null;
    };
  }, [start]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    Object.values(markers.current).forEach((x) => x.remove());
    markers.current = {};
    const list = focus && !events.some((e) => e.id === focus.id) ? [...events, focus.event] : events;
    pos.current = spread(list);
    list.forEach((e) => {
      if (!pos.current[e.id]) return;
      markers.current[e.id] = L.marker(pos.current[e.id], { icon: pinIcon(e, false), keyboard: true, title: e.title })
        .on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          setSel(e.id);
          centreAbove(m, ev.latlng);
        })
        .addTo(m);
    });
  }, [events, focus]);

  useEffect(() => {
    Object.entries(markers.current).forEach(([id, mk]) => {
      const e = events.find((x) => x.id === id) || (focus && focus.id === id ? focus.event : null);
      if (!e) return;
      const on = id === sel;
      mk.setIcon(pinIcon(e, on));
      mk.setZIndexOffset(on ? 1000 : 0);
    });
  }, [sel, events, focus]);

  useEffect(() => {
    const m = map.current;
    if (!m || !focus) return;
    const p = pos.current[focus.id] || placeOf(focus.event);
    if (p) centreAbove(m, L.latLng(p[0], p[1]), ZOOM_EVENT);
  }, [focus]);

  function centre(k) {
    setFocusSchool(k);
    const m = map.current;
    if (!m) return;
    if (k === ALL) {
      const b = L.latLngBounds(Object.values(CAMPUS).map((c) => [c.lat, c.lng]));
      m.flyToBounds(b, { padding: [30, 30], duration: 0.8 });
    } else {
      const c = CAMPUS[k];
      m.flyTo([c.lat, c.lng], ZOOM_CAMPUS, { duration: 0.8 });
    }
  }

  function locate() {
    if (!navigator.geolocation) {
      setGeo({ busy: false, error: 'Este dispositivo não permite saber a localização.' });
      return;
    }
    setGeo({ busy: true, error: '' });
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setGeo({ busy: false, error: '' });
        const m = map.current;
        if (!m) return;
        const ll = [p.coords.latitude, p.coords.longitude];
        if (meMarker.current) meMarker.current.setLatLng(ll);
        else meMarker.current = L.marker(ll, { icon: meIcon, keyboard: false, interactive: false, zIndexOffset: -100 }).addTo(m);
        m.flyTo(ll, Math.max(m.getZoom(), 15), { duration: 0.8 });
      },
      (err) =>
        setGeo({
          busy: false,
          error: err.code === 1 ? 'Sem autorização para usar a localização.' : 'Não foi possível obter a localização.',
        }),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  const roundBtn = 'hit grid h-10 w-10 place-items-center rounded-full bg-paper text-navy shadow-md disabled:opacity-50';
  const info = focusSchool !== ALL ? CAMPUS[focusSchool] : null;

  return (
    <div className="space-y-2.5">
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0" role="group" aria-label="Centrar o mapa numa escola">
        {[ALL, ...Object.keys(CAMPUS)].map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={focusSchool === k}
            onClick={() => centre(k)}
            className={`hit flex shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              focusSchool === k ? 'bg-navy text-paper' : 'border border-line text-navy'
            }`}
          >
            <Icon name="pin" size={12} /> {k}
          </button>
        ))}
      </div>
      {info && (
        <p className="m-0 px-1 text-xs text-navy-soft" aria-live="polite">
          <b className="text-navy">{info.name}</b> · {info.town}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 px-1 text-[10px] font-bold uppercase tracking-wider text-navy-soft" aria-label="Legenda">
        {Object.entries(PIN).map(([k, p]) => (
          <span key={k} className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full" style={{ background: p.bg }} /> {p.label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <Icon name="lock" size={11} /> Só membros
        </span>
      </div>
      <div
        className="event-map relative isolate overflow-hidden rounded-3xl border-2 border-navy bg-sand-deep shadow-[0_8px_24px_-12px_rgba(1,18,40,0.5)]"
        style={{ height }}
      >
        <div ref={el} className="absolute inset-0 z-0" role="application" aria-label="Mapa dos eventos. Arrasta para explorar." />
        <div className="absolute right-3 top-3 z-[500] flex flex-col gap-2">
          <button type="button" aria-label="Aproximar" onClick={() => map.current?.zoomIn()} className={roundBtn}>
            <Icon name="plus" size={18} />
          </button>
          <button type="button" aria-label="Afastar" onClick={() => map.current?.zoomOut()} className={roundBtn}>
            <Icon name="minus" size={18} />
          </button>
          <button type="button" aria-label="Onde estou" title="Onde estou" disabled={geo.busy} onClick={locate} className={roundBtn}>
            <Icon name="locate" size={18} />
          </button>
        </div>
        {geo.error && (
          <p role="alert" className="absolute inset-x-14 top-12 z-[500] m-0 rounded-2xl bg-paper/95 px-3 py-2 text-center text-xs font-semibold text-ruby shadow-md">
            {geo.error}
          </p>
        )}
        {cur ? (
          <MapCard e={cur} onOpen={onOpen} onClose={() => setSel(null)} />
        ) : (
          events.length > 0 &&
          !busy && (
            <p className="pointer-events-none absolute inset-x-0 bottom-3 z-[500] m-0 text-center">
              <span className="rounded-full bg-paper/95 px-3 py-1.5 text-xs font-semibold shadow-md">Toca num pin para veres o evento</span>
            </p>
          )
        )}
        {events.length === 0 && !cur && !busy && (
          <p className="pointer-events-none absolute inset-x-6 top-1/2 z-[500] m-0 -translate-y-1/2 rounded-2xl bg-paper/95 p-3 text-center text-sm font-semibold">
            Nenhum evento com estes filtros.
          </p>
        )}
      </div>
    </div>
  );
}
