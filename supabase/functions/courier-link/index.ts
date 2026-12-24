// Supabase Edge Function «courier-link»: ties website orders to the delivery system (another Supabase project).
//   { order }          the delivery system says «this delivery moved». Nothing in the message is trusted: the status is read
//                      back from the delivery system, and only a delivery linked to one of our orders has one.
//   { list: branch }   the branch manager's app asks for the open website orders. It sends the manager's own sign-in to the
//                      delivery system, which says which branches are his. No shared secret on either side.
// «Verify JWT» off: the sign-in belongs to the other project, and is checked there.
import { createClient } from 'npm:@supabase/supabase-js@2.50.0';

const DELIVERY = { url: 'https://iqdfssggdxrujaadkjyl.supabase.co', key: 'sb_publishable_KthRuaYbY1RKYeMjf4yXPg_2JUZuWRf' }; // the public (publishable) key
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: CORS });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const delivery = async (fn: string, args: unknown, auth = '') => {
  const r = await fetch(`${DELIVERY.url}/rest/v1/rpc/${fn}`, { method: 'POST', signal: AbortSignal.timeout(8000), body: JSON.stringify(args),
    headers: { apikey: DELIVERY.key, 'Content-Type': 'application/json', ...(auth ? { Authorization: auth } : {}) } });
  if (!r.ok) throw new Error(`${fn} ${r.status}`);
  return r.json();
};

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'bad_request' }, 400);
  const b = await req.json().catch(() => null) as { order?: unknown; list?: unknown } | null;
  const db = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', { auth: { persistSession: false } });
  try {
    if (typeof b?.order === 'string' && UUID.test(b.order)) {
      const s = await delivery('online_delivery_status', { p_order: b.order });
      if (!s) return json({ ok: false, error: 'not_linked' });
      const { data, error } = await db.rpc('courier_sync', { p: s });
      if (error) throw new Error(`sync ${error.code}`);
      return json({ ok: !!data?.ok });
    }
    if (typeof b?.list === 'string' && UUID.test(b.list)) {
      const auth = req.headers.get('Authorization') ?? '';
      if (!/^Bearer .+\..+\..+/.test(auth)) return json({ ok: false, error: 'sign_in' }, 401);
      const mine = await delivery('online_branches', {}, auth) as { id: string; code: string }[];
      const branch = mine.find(x => x.id === b.list);
      if (!branch) return json({ ok: false, error: 'not_yours' }, 403);
      const { data, error } = await db.rpc('courier_open_orders', { p_code: branch.code });
      if (error) throw new Error(`list ${error.code}`);
      return json({ ok: true, orders: data });
    }
    return json({ ok: false, error: 'bad_request' }, 400);
  } catch (e) {
    console.error('courier-link', (e as Error).message);
    return json({ ok: false, error: 'server' }, 502);
  }
});
