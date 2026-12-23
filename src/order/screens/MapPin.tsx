import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { LocateFixed, MapPin as Pin, X } from 'lucide-react';
import { Button } from '../ui/button';
import { position } from '../../lib/geo';

// Full-screen map with a fixed pin in the middle: the customer moves the map under it and confirms.
// Same free tiles as the delivery system (OpenFreeMap, OpenStreetMap data). Loaded only when it is opened.
type Point = { lat: number; lng: number };
const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const MIN_ZOOM = 15;
let rtl = false;

export default function MapPin({ start, exact, onPick, onClose, contactPhone }: {
  start: Point; exact: boolean; onPick: (p: Point) => void; onClose: () => void; contactPhone: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const close = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [zoom, setZoom] = useState(exact ? 16.5 : 13);
  const [moved, setMoved] = useState(exact);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    let m: maplibregl.Map;
    let ok = false;
    if (!rtl) { rtl = true; maplibregl.setRTLTextPlugin(new URL('/vendor/mapbox-gl-rtl-text.js', location.origin).href, true).catch(() => { /* names still show */ }); }
    try {
      m = new maplibregl.Map({ container: box.current!, style: STYLE, center: [start.lng, start.lat], zoom: exact ? 16.5 : 13, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false });
    } catch { setFailed(true); return; }
    map.current = m;
    m.touchZoomRotate.disableRotation();
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-left');
    m.on('load', () => {
      ok = true; setReady(true);
      for (const l of m.getStyle().layers ?? []) {
        if (l.type === 'symbol' && m.getLayoutProperty(l.id, 'text-field')) m.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:ar'], ['get', 'name']]);
      }
    });
    m.on('move', () => setZoom(m.getZoom()));
    m.on('dragend', () => setMoved(true));
    const t = setTimeout(() => { if (!ok) setFailed(true); }, 15000);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    addEventListener('keydown', key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    close.current?.focus();
    return () => { clearTimeout(t); removeEventListener('keydown', key); document.body.style.overflow = overflow; m.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const mine = () => {
    setLocating(true); setNote('');
    position().then(p => { map.current?.jumpTo({ center: [p.lng, p.lat], zoom: p.accuracy > 200 ? 15 : 17 }); setMoved(p.accuracy <= 200); if (p.accuracy > 200) setNote('موقعك تقريبي، حرّك الخريطة لمكانك بالزبط.'); },
      () => setNote('ما قدرنا ناخذ موقعك. حرّك الخريطة لمكانك.')).finally(() => setLocating(false));
  };
  const near = zoom >= MIN_ZOOM;
  const confirm = () => {
    const m = map.current;
    if (!m) return;
    if (!near) return void m.easeTo({ zoom: 16 });
    const c = m.getCenter();
    onPick({ lat: Number(c.lat.toFixed(6)), lng: Number(c.lng.toFixed(6)) });
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-paper" role="dialog" aria-modal="true" aria-label="حدّد مكان التوصيل">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-lg font-bold">حدّد مكان التوصيل</h2>
        <button ref={close} onClick={onClose} aria-label="سكّر الخريطة" className="grid size-11 place-items-center rounded-full bg-white"><X size={20} /></button>
      </div>
      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-0" dir="ltr"><div ref={box} className="size-full" /></div>
        {!failed && <Pin size={44} aria-hidden className="pointer-events-none absolute start-1/2 top-1/2 translate-x-1/2 -translate-y-full fill-brand-deep text-white drop-shadow-md" />}
        {!ready && !failed && <p className="absolute inset-x-0 top-4 text-center font-bold" role="status">عم نفتح الخريطة…</p>}
        {failed && <div className="absolute inset-0 grid place-items-center bg-paper p-6 text-center"><p>الخريطة ما فتحت. ارجع واكبس «استعمل موقعي هسّا»، أو اتصل فينا <a className="num font-bold underline" href={`tel:${contactPhone}`}>{contactPhone}</a></p></div>}
      </div>
      <div className="pb-safe flex flex-col gap-2 border-t border-line px-4 pt-3">
        <p className="text-sm text-soft" role="status">{note || (near ? 'حرّك الخريطة لحد ما يصير الدبوس على باب بيتك.' : 'قرّب الخريطة على مكانك عشان يكون السعر مزبوط.')}</p>
        <div className="grid grid-cols-[auto_1fr] gap-2 pb-3">
          <Button variant="outline" onClick={mine} disabled={locating || failed}><LocateFixed size={18} />{locating ? 'بندوّر…' : 'موقعي'}</Button>
          <Button onClick={confirm} disabled={!ready || failed || (near && !moved)}>{near ? 'هون مكان التوصيل' : 'قرّب الخريطة'}</Button>
        </div>
      </div>
    </div>
  );
}
