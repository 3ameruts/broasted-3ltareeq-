// Supabase Edge Function «delivery-quote»: road distance from the branch to the customer, and the delivery fee for it.
// Called by the order page (and by the admin's test box) with { branch_id, lat, lng }. The fee comes from the database
// (supabase/orders/30-distance-fee.sql); OpenRouteService only gets two points, nothing about the customer.
// Secret (Edge Functions → Secrets): ORS_API_KEY. «Verify JWT» off.
import { createClient } from 'npm:@supabase/supabase-js@2.50.0';

const URL_ = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const ORS_KEY = Deno.env.get('ORS_API_KEY') ?? '';
const ORS_URL = 'https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: CORS });

async function roadMetres(from: [number, number], to: [number, number]): Promise<number | null> {
  try {
    const res = await fetch(ORS_URL, {
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: { Authorization: ORS_KEY, 'Content-Type': 'application/json', Accept: 'application/geo+json, application/json' },
      body: JSON.stringify({ coordinates: [from, to], radiuses: [500, 500], instructions: false }),
    });
    if (!res.ok) { console.error('ors', res.status); return null; }
    const f = (await res.json())?.features?.[0];
    // a zero distance comes without the field
    const m = f ? f.properties?.summary?.distance ?? 0 : null;
    return typeof m === 'number' && Number.isFinite(m) && m >= 0 ? m : null;
  } catch (e) { console.error('ors', e instanceof Error ? e.name : 'error'); return null; }
}

// the caller's address is only kept scrambled, to limit how many times one place can ask
async function callerId(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${SERVICE}:${ip}`));
  return Array.from(new Uint8Array(h).slice(0, 12), x => x.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'bad_request' }, 405);
  if (!ORS_KEY) return json({ ok: false, error: 'no_key' });
  const b = await req.json().catch(() => null) as { branch_id?: unknown; lat?: unknown; lng?: unknown; test?: unknown } | null;
  if (typeof b?.branch_id !== 'string' || typeof b.lat !== 'number' || typeof b.lng !== 'number') return json({ ok: false, error: 'bad_request' }, 400);

  // testing while the feature is off: signed-in admins only
  let test = false;
  if (b.test === true) {
    const user = createClient(URL_, Deno.env.get('SUPABASE_ANON_KEY') ?? '', { auth: { persistSession: false }, global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
    test = (await user.rpc('is_admin')).data === true;
    if (!test) return json({ ok: false, error: 'not_admin' }, 403);
  }

  const db = createClient(URL_, SERVICE, { auth: { persistSession: false } });
  const start = await db.rpc('svc_quote_start', { p_branch: b.branch_id, p_lat: b.lat, p_lng: b.lng, p_caller: await callerId(req), p_test: test });
  if (start.error) { console.error('start', start.error.message); return json({ ok: false, error: 'server' }, 500); }
  const s = start.data as { ok: boolean; ask?: string; from?: [number, number]; to?: [number, number] };
  if (!s.ok || !s.ask) return json(s);

  const metres = await roadMetres(s.from!, s.to!);
  if (metres === null) return json({ ok: false, error: 'no_road' });
  const done = await db.rpc('svc_quote_finish', { p_id: s.ask, p_metres: metres });
  if (done.error) { console.error('finish', done.error.message); return json({ ok: false, error: 'server' }, 500); }
  return json(done.data);
});
