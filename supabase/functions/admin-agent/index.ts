// Supabase Edge Function «admin-agent»: the admin makes a sign-in account for a call-center agent, without a confirmation
// email (the sign-up emails have a small hourly limit, and stop new agents from being added).
// Only a signed-in admin can use it. An account that already exists is left as it is. «Verify JWT» off (checked below).
import { createClient } from 'npm:@supabase/supabase-js@2.50.0';

const URL_ = Deno.env.get('SUPABASE_URL') ?? '';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown) => Response.json(b, { headers: CORS });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ ok: false, error: 'bad_request' });
  const user = createClient(URL_, Deno.env.get('SUPABASE_ANON_KEY') ?? '', { auth: { persistSession: false }, global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
  if ((await user.rpc('is_admin')).data !== true) return json({ ok: false, error: 'not_admin' });

  const b = await req.json().catch(() => null) as { email?: unknown; password?: unknown } | null;
  const email = typeof b?.email === 'string' ? b.email.trim().toLowerCase() : '';
  const password = typeof b?.password === 'string' ? b.password : '';
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 200) return json({ ok: false, error: 'bad_email' });
  if (password.length < 8 || password.length > 72) return json({ ok: false, error: 'bad_password' });

  const db = createClient(URL_, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', { auth: { persistSession: false } });
  const { error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (!error) return json({ ok: true, created: true });
  if (error.code === 'email_exists' || error.code === 'user_already_exists') return json({ ok: true, created: false });
  console.error('create', error.code);
  return json({ ok: false, error: error.code === 'weak_password' ? 'weak_password' : error.code === 'validation_failed' || error.code === 'email_address_invalid' ? 'bad_email' : 'server' });
});
