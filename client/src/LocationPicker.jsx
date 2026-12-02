import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Icon from './Icon.jsx';
import { TILES, TILES_ATTRIBUTION, campusOf } from './campus.js';

const dot = L.divIcon({
  className: '',
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  html: '<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#1c467a;border:2px solid #fff;box-shadow:0 6px 14px rgba(1,18,40,.35)"></div>',
});

const round = (n) => Math.round(n * 1e6) / 1e6;

export default function LocationPicker({ school, value, onChange }) {
  const el = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const change = useRef(onChange);
  const [initial] = useState(() => ({ school, value }));

  useEffect(() => {
    change.current = onChange;
  });

  useEffect(() => {
    const c = campusOf(initial.school);
    const m = L.map(el.current, { zoomControl: false, scrollWheelZoom: false, attributionControl: false });
    L.tileLayer(TILES, { maxZoom: 19, attribution: TILES_ATTRIBUTION }).addTo(m);
    L.control.attribution({ position: 'topleft', prefix: false }).addTo(m);
    m.setView(initial.value ? [initial.value.lat, initial.value.lng] : [c.lat, c.lng], 17, { animate: false });
    m.on('click', (ev) => change.current({ lat: round(ev.latlng.lat), lng: round(ev.latlng.lng) }));
    const stop = (ev) => ev.stopPropagation();
    ['touchstart', 'pointerdown'].forEach((t) =>
      el.current.addEventListener(t, stop, { passive: true })
    );
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(el.current);
    map.current = m;
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
      marker.current = null;
    };
  }, [initial]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (!value) {
      const c = campusOf(school);
      m.flyTo([c.lat, c.lng], 17, { duration: 0.6 });
    }
  }, [school, value]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (!value) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (marker.current) marker.current.setLatLng([value.lat, value.lng]);
    else marker.current = L.marker([value.lat, value.lng], { icon: dot, keyboard: false }).addTo(m);
  }, [value]);

  return (
    <div className="space-y-2">
      <div className="relative isolate h-56 overflow-hidden rounded-2xl border border-line bg-sand-deep">
        <div ref={el} className="absolute inset-0 z-0" role="application" aria-label="Toca no mapa para marcar o local do evento." />
        <div className="absolute right-2 top-2 z-[500] flex flex-col gap-1.5">
          <button type="button" aria-label="Aproximar" onClick={() => map.current?.zoomIn()} className="hit grid h-9 w-9 place-items-center rounded-full bg-paper text-navy shadow-md">
            <Icon name="plus" size={16} />
          </button>
          <button type="button" aria-label="Afastar" onClick={() => map.current?.zoomOut()} className="hit grid h-9 w-9 place-items-center rounded-full bg-paper text-navy shadow-md">
            <Icon name="minus" size={16} />
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 px-1 text-xs text-navy-soft">
        <span>{value ? 'Local marcado no mapa.' : 'Toca no mapa para marcar o local.'}</span>
        {value && (
          <button type="button" onClick={() => onChange(null)} className="hit font-bold text-ruby">
            Remover
          </button>
        )}
      </div>
    </div>
  );
}
