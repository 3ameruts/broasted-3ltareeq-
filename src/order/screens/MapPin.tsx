import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { LocateFixed, MapPin as Pin, Search, X } from 'lucide-react';
import { Button } from '../ui/button';
import { cn } from '../ui/cn';
import { position } from '../../lib/geo';
import { loadPlaces, searchPlaces, type Place } from '../places';

// Full-screen map with a fixed pin in the middle. The customer searches for a name, taps a spot, moves the map or uses the
// phone's position; the button is never dead, it says what is missing.
// Same free tiles as the delivery system (OpenFreeMap, OpenStreetMap data). Loaded only when it is opened.
type Point = { lat: number; lng: number };
const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const MIN_ZOOM = 15;
const HELP = 'ابحث عن منطقتك، أو اكبس على بيتك بالخريطة.';
const KIND = ['منطقة', 'معلم', 'شارع'];
let rtl = false;

export default function MapPin({ start, exact, why, known, onPick, onClose, contactPhone }: {
  start: Point; exact: boolean; why?: string; known: Place[]; onPick: (p: Point) => void; onClose: () => void; contactPhone: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const close = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const chosen = useRef(exact);                  // the pin was put somewhere on purpose
  const landed = useRef<string | null>(null);    // still on the searched name, not on the house yet
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState(why || (exact ? 'حرّك الخريطة لحد ما يصير الدبوس على بيتك.' : HELP));
  const [alert, setAlert] = useState(false);
  const [q, setQ] = useState('');
  const [places, setPlaces] = useState<Place[]>([]);
  const say = (text: string, loud = false) => { setNote(text); setAlert(loud); };
  useEffect(() => { loadPlaces().then(setPlaces, () => { /* the map still works without the search list */ }); }, []);
  const hits = useMemo(() => searchPlaces([...known, ...places], q), [known, places, q]);

  useEffect(() => {
    let m: maplibregl.Map;
    let ok = false;
    if (!rtl) { rtl = true; maplibregl.setRTLTextPlugin(new URL('/vendor/mapbox-gl-rtl-text.js', location.origin).href, true).catch(() => { /* names still show */ }); }
    try {
      m = new maplibregl.Map({ container: box.current!, style: STYLE, center: [start.lng, start.lat], zoom: exact ? 17 : 14, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false });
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
    // any move by hand counts (dragging, pinching, the wheel), not the ones we make
    const byHand = () => { chosen.current = true; landed.current = null; say('الدبوس على بيتك؟ اكبس الزر الأحمر.'); };
    m.on('dragend', byHand);
    const touched = { pinch: false };
    const el = box.current!;
    el.addEventListener('wheel', byHand, { passive: true, capture: true });
    el.addEventListener('touchmove', e => { if (e.touches.length > 1) touched.pinch = true; }, { passive: true, capture: true });
    el.addEventListener('touchend', () => { if (touched.pinch) { touched.pinch = false; byHand(); } }, { passive: true, capture: true });
    m.on('click', e => { byHand(); m.easeTo({ center: e.lngLat, zoom: Math.max(m.getZoom(), 16) }); });
    const t = setTimeout(() => { if (!ok) setFailed(true); }, 15000);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    addEventListener('keydown', key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    close.current?.focus();
    return () => { clearTimeout(t); removeEventListener('keydown', key); document.body.style.overflow = overflow; m.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const mine = () => {
    setLocating(true); say('بندوّر على موقعك…');
    position(10000).then(p => {
      const rough = p.accuracy > 200;
      map.current?.jumpTo({ center: [p.lng, p.lat], zoom: rough ? 15 : 17 });
      chosen.current = !rough; landed.current = null;
      say(rough ? 'هاد موقعك بالتقريب. حرّك الخريطة لبيتك بالزبط.' : 'هاد موقعك. إذا الدبوس على بيتك اكبس الزر الأحمر.');
    }, () => say(`ما قدرنا ناخذ موقعك، مش مشكلة. ${HELP}`)).finally(() => setLocating(false));
  };
  const goTo = (p: Place) => {
    setQ(''); (document.activeElement as HTMLElement | null)?.blur();
    chosen.current = true; landed.current = p.name;
    map.current?.jumpTo({ center: [p.lng, p.lat], zoom: p.kind === 0 ? 15.5 : 16.5 });
    say(`هاي «${p.name}». حرّك الخريطة لحد ما يصير الدبوس على بيتك.`);
  };
  const confirm = () => {
    const m = map.current;
    if (!m) return;
    if (!chosen.current) return say(`لسا ما حددت بيتك. ${HELP}`, true);
    if (landed.current) { landed.current = null; return say('الدبوس على بيتك بالزبط؟ حرّك الخريطة إذا لأ، أو اكبس كمان مرة.', true); }
    if (m.getZoom() < MIN_ZOOM) { m.easeTo({ zoom: 16.5 }); return say('قرّبنالك الخريطة. الدبوس على بيتك؟ اكبس كمان مرة.', true); }
    const c = m.getCenter();
    onPick({ lat: Number(c.lat.toFixed(6)), lng: Number(c.lng.toFixed(6)) });
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-paper" role="dialog" aria-modal="true" aria-label="وين بيتك؟">
      <div className="flex items-center justify-between gap-3 px-4 pt-3">
        <h2 className="text-lg font-bold">وين بيتك؟</h2>
        <button ref={close} onClick={onClose} aria-label="سكّر الخريطة" className="grid size-11 place-items-center rounded-full bg-white"><X size={20} /></button>
      </div>
      <form className="relative z-10 px-4 py-3" onSubmit={e => { e.preventDefault(); if (hits[0]) goTo(hits[0]); }}>
        <Search size={20} className="pointer-events-none absolute start-8 top-1/2 -translate-y-1/2 text-soft" />
        <input value={q} onChange={e => setQ(e.target.value)} disabled={failed} enterKeyHint="search" autoComplete="off" aria-label="ابحث عن منطقتك"
          placeholder="ابحث: منطقتك، مسجد، مدرسة، مول…" className="h-13 w-full rounded-2xl border-2 border-line bg-white pe-4 ps-12 text-base outline-none focus:border-brand-deep" />
        {q.trim().length > 1 && (
          <div className="absolute inset-x-4 top-full -mt-2 max-h-[50vh] overflow-y-auto rounded-2xl bg-white shadow-xl">
            {hits.map((p, i) => (
              <button key={i} type="button" onClick={() => goTo(p)} className="flex min-h-14 w-full items-center gap-3 border-b border-line px-4 py-2 text-start last:border-0">
                <Pin size={20} className="shrink-0 text-brand-deep" />
                <span className="min-w-0"><b className="block truncate">{p.name}</b><span className="text-xs text-soft">{KIND[p.kind]}{p.near ? ` · قريب من ${p.near}` : ''}</span></span>
              </button>
            ))}
            {!hits.length && <p className="px-4 py-3 text-sm">ما لقينا هالاسم. جرّب اسم مسجد أو مدرسة أو منطقة قريبة منك، أو اكبس على بيتك بالخريطة.</p>}
          </div>
        )}
      </form>
      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-0" dir="ltr"><div ref={box} className="size-full" /></div>
        {!failed && (
          <div aria-hidden className="pointer-events-none absolute start-1/2 top-1/2 flex translate-x-1/2 -translate-y-full flex-col items-center">
            <span className="rounded-full bg-ink px-3 py-1 text-sm font-bold text-white shadow-md">بيتك هون</span>
            <Pin size={52} className="fill-brand-deep text-white drop-shadow-md" />
          </div>
        )}
        {!failed && (
          <button onClick={mine} disabled={locating || !ready} className="absolute bottom-10 start-3 flex h-12 items-center gap-2 rounded-full bg-white px-4 font-bold shadow-lg disabled:opacity-60">
            <LocateFixed size={20} className="text-brand-deep" />{locating ? 'بندوّر…' : 'موقعي هسّا'}
          </button>
        )}
        {!ready && !failed && <p className="absolute inset-x-0 top-4 text-center font-bold" role="status">عم نفتح الخريطة…</p>}
        {failed && <div className="absolute inset-0 grid place-items-center bg-paper p-6 text-center"><p>الخريطة ما فتحت. ارجع واكبس «أنا بمكان التوصيل هسّا»، أو اتصل فينا <a className="num font-bold underline" href={`tel:${contactPhone}`}>{contactPhone}</a></p></div>}
      </div>
      <div className="pb-safe flex flex-col gap-2 border-t border-line px-4 pt-3">
        <p className={cn('rounded-2xl px-3 py-2 text-center font-semibold', alert ? 'bg-mustard/40' : 'bg-white')} role="status">{note}</p>
        <Button size="lg" className="mb-3 w-full" onClick={confirm} disabled={!ready || failed}>هون بيتي</Button>
      </div>
    </div>
  );
}
