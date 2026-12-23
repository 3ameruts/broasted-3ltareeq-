// Search by name on the delivery map. The list (places.json, built by scripts/places.mjs from OpenStreetMap) sits on our
// own site, so what the customer types is not sent anywhere.
export type Place = { name: string; kind: number; lat: number; lng: number; near?: string };

const norm = (s: string) => s.replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
const bare = (w: string) => (w.length > 4 ? w.replace(/^ال/, '') : w);
const GENERIC = new Set(['دوار', 'اشاره', 'شارع', 'ش', 'ش.', 'حي', 'منطقه', 'قرب', 'جنب', 'اربد', 'عند']);
const km = (a: Place, b: Place) => Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 93.6);

let list: Promise<Place[]> | null = null;
export const loadPlaces = () => (list ??= import('./places.json').then(m => {
  const all = (m.default as [string, number, number, number][]).map(([name, kind, lat, lng]): Place => ({ name, kind, lat, lng }));
  const areas = all.filter(p => p.kind === 0);
  // «near» tells two shops with the same name apart
  for (const p of all) if (p.kind) { let d = 3; for (const a of areas) { const x = km(p, a); if (x < d) { d = x; p.near = a.name; } } }
  return all;
}).catch(e => { list = null; throw e; }));

// every word has to be in the name; if nothing fits, words like «دوار» and «شارع» are dropped
export function searchPlaces(all: Place[], text: string, max = 6): Place[] {
  const q = norm(text), words = q.split(' ').filter(Boolean).map(bare);
  if (q.length < 2) return [];
  const find = (ws: string[]) => {
    if (!ws.length) return [];
    const hits: [number, number, Place][] = [];
    all.forEach((p, i) => {
      const n = norm(p.name), parts = n.split(' ').map(bare);
      if (!ws.every(w => n.includes(w))) return;
      const score = n === q || parts.join(' ') === ws.join(' ') ? 0 : ws.every(w => parts.some(x => x.startsWith(w))) ? 1 : 2;
      hits.push([score * 10 + p.kind, i, p]);
    });
    return hits.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, max).map(h => h[2]);
  };
  const full = find(words);
  return full.length ? full : find(words.filter(w => !GENERIC.has(w)));
}
