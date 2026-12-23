// Builds src/order/places.json: names around Irbid (areas, roundabouts, mosques, shops, streets) for the search on the
// delivery map. Source: OpenStreetMap data in the OpenFreeMap tiles the map already uses. Run by hand: node scripts/places.mjs
import fs from 'node:fs';
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';

const Z = 14, BOX = { w: 35.70, e: 36.02, s: 32.40, n: 32.67 }, HOME = { lat: 32.5375, lng: 35.8655 };
const tpl = (await (await fetch('https://tiles.openfreemap.org/planet')).json()).tiles[0];
const X = lng => Math.floor((lng + 180) / 360 * 2 ** Z);
const Y = lat => Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** Z);
const jobs = [];
for (let x = X(BOX.w); x <= X(BOX.e); x++) for (let y = Y(BOX.n); y <= Y(BOX.s); y++) jobs.push([x, y]);
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 93.6);
const RANK = { place: 0, poi: 1, road: 2 }, found = [];
let failed = 0;
const one = async ([x, y]) => {
  const r = await fetch(tpl.replace('{z}', Z).replace('{x}', x).replace('{y}', y));
  if (!r.ok) { failed++; return; }
  const buf = new Uint8Array(await r.arrayBuffer());
  if (!buf.length) return;
  const vt = new VectorTile(new Pbf(buf));
  for (const [layer, kind] of [['place', 'place'], ['poi', 'poi'], ['transportation_name', 'road']]) {
    const l = vt.layers[layer];
    for (let i = 0; l && i < l.length; i++) {
      const f = l.feature(i), p = f.properties, name = String(p['name:ar'] || p.name || '').replace(/\s+/g, ' ').trim();
      if (!/[\u0600-\u06ff]/.test(name) || name.length < 3 || name.length > 50 || ['country', 'state', 'province'].includes(p.class)) continue;
      const g = f.toGeoJSON(x, y, Z).geometry;
      const line = g.type === 'MultiLineString' ? g.coordinates.reduce((a, b) => (b.length > a.length ? b : a)) : g.type === 'LineString' ? g.coordinates : null;
      const [lng, lat] = line ? line[Math.floor(line.length / 2)] : g.type === 'MultiPoint' ? g.coordinates[0] : g.coordinates;
      if (typeof lng === 'number') found.push({ name, kind, lat, lng, d: km({ lat, lng }, HOME) });
    }
  }
};
await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) await one(jobs.pop()); }));
if (failed) throw new Error(`${failed} tiles failed`);
// the same name close by is one place (a road is cut in many pieces); areas first, then nearest to the city
found.sort((a, b) => RANK[a.kind] - RANK[b.kind] || a.d - b.d);
const out = [];
for (const f of found) if (!out.some(o => o.name === f.name && km(o, f) < (f.kind === 'road' ? 3 : 0.5))) out.push(f);
fs.writeFileSync(new URL('../src/order/places.json', import.meta.url), '[\n' + out.map(o => JSON.stringify([o.name, o.kind[0] === 'r' ? 2 : o.kind === 'poi' ? 1 : 0, +o.lat.toFixed(5), +o.lng.toFixed(5)])).join(',\n') + '\n]\n');
console.log(out.length, 'places');
