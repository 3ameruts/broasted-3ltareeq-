import type { Branch } from './content';

export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLng - aLng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export function directionsUrl(b: Branch) {
  return `https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}`;
}

export type Located = { distances: Record<string, number>; nearestId: string };

// the device position, with our own deadline: in some in-app browsers (Messenger, Facebook) the permission prompt
// never shows and the browser never answers, so the timeout option alone would leave the page waiting forever
export function position(ms = 15000): Promise<{ lat: number; lng: number; accuracy: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return reject(new Error('unsupported'));
    let done = false;
    const t = setTimeout(() => { if (!done) { done = true; reject(new Error('timeout')); } }, ms);
    try {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => { if (done) return; done = true; clearTimeout(t); resolve({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }); },
        err => { if (done) return; done = true; clearTimeout(t); reject(err); },
        { enableHighAccuracy: true, timeout: ms - 1000, maximumAge: 60000 }
      );
    } catch (e) { done = true; clearTimeout(t); reject(e); }
  });
}

export async function locate(branches: Branch[]): Promise<Located> {
  const { lat, lng } = await position();
  const distances: Record<string, number> = {};
  for (const b of branches) distances[b.id] = distanceKm(lat, lng, b.lat, b.lng);
  const nearestId = branches.reduce((best, b) => (distances[b.id] < distances[best.id] ? b : best)).id;
  return { distances, nearestId };
}
