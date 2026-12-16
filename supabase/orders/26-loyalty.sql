-- بروستد عالطريق: حسابات الزباين برقم التلفون ونقاط الولاء. بيعتمد على 11 و 14 و 17 و 22. آمن تشغّله أكثر من مرة.
-- 1) الحساب = رقم التلفون. بعد كود الواتساب الزبون بيضل مسجّل دخول على تلفونه (بدون كلمة سر)، ومع الدخول ما بيحتاج كود لكل طلب.
-- 2) النقاط: نقطة (أو حسب الإعداد) على كل دينار من سعر الأكل، بتنضاف لما يصير الطلب «تم التسليم».
-- 3) المكافآت: أصناف من المنيو ببلاش مقابل نقاط. مكافأة وحدة بكل طلب، وبترجع النقاط إذا انرفض الطلب.
-- 4) النقاط بتنتهي إذا ما في أي حركة على الحساب عدد الأيام بالإعدادات (90 يوم بالبداية، 0 = ما بتنتهي).
-- النظام بيبدأ «موقّف»: بتشغّله من صفحة الأدمن بعد ما تضيف المكافآت.
-- ملاحظة: هالملف بيعيد تعريف otp_verify (من 11) و create_order و cc_edit_order (من 22).
--          إذا رجعت شغّلت 11 أو 22، أعد تشغيل هالملف بعدهم، وبعده 27.

-- ── الإعدادات ──
alter table public.order_settings add column if not exists loyalty_enabled boolean not null default false;
alter table public.order_settings add column if not exists loyalty_rate numeric(6, 2) not null default 1 check (loyalty_rate between 0 and 100);
alter table public.order_settings add column if not exists loyalty_expiry_days int not null default 90 check (loyalty_expiry_days between 0 and 3650);
alter table public.order_settings add column if not exists loyalty_welcome int not null default 0 check (loyalty_welcome between 0 and 100000);
-- الزبون المسجّل دخول ما بيحتاج كود لكل طلب (إذا طفّيتها: الكود بيرجع مع كل طلب، والحساب والنقاط بيضلوا شغالين)
alter table public.order_settings add column if not exists remember_login boolean not null default true;

-- ── الجداول ──
create table if not exists public.customers (
  phone text primary key,
  name text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create table if not exists public.customer_sessions (
  token_hash text primary key,
  phone text not null references public.customers (phone) on delete cascade,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists customer_sessions_phone on public.customer_sessions (phone);

create table if not exists public.loyalty_rewards (
  id int generated always as identity primary key,
  item_id text not null,
  title text not null check (char_length(title) between 2 and 60),
  points int not null check (points between 1 and 1000000),
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.loyalty_ledger (
  id bigint generated always as identity primary key,
  phone text not null,
  kind text not null check (kind in ('earn', 'redeem', 'refund', 'reverse', 'adjust', 'expire', 'welcome')),
  points int not null,
  order_id uuid references public.orders (id) on delete set null,
  order_number int,
  reward_id int,
  note text,
  by_name text,
  created_at timestamptz not null default now()
);
create index if not exists loyalty_ledger_phone on public.loyalty_ledger (phone, created_at desc);
-- كل طلب بياخد نقاطه مرة وحدة، وبيصرف مكافأة وحدة، وبيرجعها مرة وحدة
create unique index if not exists loyalty_ledger_once on public.loyalty_ledger (order_id, kind)
  where order_id is not null and kind in ('earn', 'redeem', 'refund', 'reverse');

alter table public.order_items add column if not exists reward_id int;

-- ما حدا بيقرأ هالجداول مباشرة: كل إشي من خلال الدوال تحت
alter table public.customers enable row level security;
alter table public.customer_sessions enable row level security;
alter table public.loyalty_rewards enable row level security;
alter table public.loyalty_ledger enable row level security;
revoke all on public.customers, public.customer_sessions, public.loyalty_rewards, public.loyalty_ledger from anon, authenticated;

-- ── الدخول ──
create or replace function public.session_hash(p_token text)
returns text language sql immutable as $$
  select encode(sha256(convert_to('session:' || coalesce(p_token, ''), 'UTF8')), 'hex');
$$;

-- رقم صاحب الدخول (أو null). الدخول بيضل صالح 180 يوم من آخر استعمال.
create or replace function public.session_phone(p_token text)
returns text language plpgsql volatile security definer set search_path = public as $$
declare v public.customer_sessions;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return null; end if;
  select * into v from public.customer_sessions where token_hash = public.session_hash(p_token);
  if not found then return null; end if;
  if v.last_seen_at < now() - interval '180 days' then
    delete from public.customer_sessions where token_hash = v.token_hash;
    return null;
  end if;
  if v.last_seen_at < now() - interval '1 hour' then
    update public.customer_sessions set last_seen_at = now() where token_hash = v.token_hash;
    update public.customers set last_seen_at = now() where phone = v.phone;
  end if;
  return v.phone;
end $$;

-- رصيد الرقم. إذا ما في حركة من فترة أطول من مدة الصلاحية، النقاط بتنتهي هون.
create or replace function public.loyalty_balance(p_phone text)
returns int language plpgsql volatile security definer set search_path = public as $$
declare v_bal int; v_last timestamptz; v_days int;
begin
  select coalesce(sum(points), 0), max(created_at) filter (where kind <> 'expire') into v_bal, v_last
  from public.loyalty_ledger where phone = p_phone;
  select loyalty_expiry_days into v_days from public.order_settings where id = 1;
  if v_days > 0 and v_bal > 0 and v_last < now() - make_interval(days => v_days) then
    insert into public.loyalty_ledger (phone, kind, points, note) values (p_phone, 'expire', -v_bal, 'انتهت صلاحية النقاط');
    v_bal := 0;
  end if;
  return greatest(v_bal, 0);
end $$;

-- نقاط طلب بمبلغ معيّن
create or replace function public.loyalty_points_for(p_subtotal numeric)
returns int language sql stable security definer set search_path = public as $$
  select greatest(floor(coalesce(p_subtotal, 0) * loyalty_rate), 0)::int from public.order_settings where id = 1;
$$;

-- كود الواتساب صح: تصريح للطلب (مثل قبل) + دخول بيضل على هالتلفون + حساب للرقم إذا جديد
create or replace function public.otp_verify(p_phone text, p_code text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_phone text := public.normalize_phone(p_phone); r public.otp_requests; v_device text; v_session text;
  v_new boolean; s public.order_settings; c public.customers;
begin
  if v_phone is null then return jsonb_build_object('ok', false, 'error', 'bad_phone'); end if;
  select * into r from public.otp_requests where phone = v_phone for update;
  if not found or r.expires_at < now() then return jsonb_build_object('ok', false, 'error', 'expired'); end if;
  if r.attempts >= 5 then return jsonb_build_object('ok', false, 'error', 'too_many'); end if;
  if r.code_hash <> public.otp_hash(v_phone, regexp_replace(coalesce(p_code, ''), '\D', '', 'g')) then
    update public.otp_requests set attempts = attempts + 1 where phone = v_phone;
    return jsonb_build_object('ok', false, 'error', 'wrong_code', 'left', 4 - r.attempts);
  end if;
  delete from public.otp_requests where phone = v_phone;
  v_device := replace(gen_random_uuid()::text, '-', '');
  insert into public.phone_devices (token_hash, phone) values (public.otp_hash(v_phone, v_device), v_phone);

  select * into s from public.order_settings where id = 1;
  v_new := not exists (select 1 from public.customers where phone = v_phone);
  insert into public.customers (phone) values (v_phone)
  on conflict (phone) do update set last_seen_at = now();
  -- هدية ترحيب لأول دخول (إذا محددة بالإعدادات)
  if v_new and s.loyalty_enabled and s.loyalty_welcome > 0 then
    insert into public.loyalty_ledger (phone, kind, points, note) values (v_phone, 'welcome', s.loyalty_welcome, 'هدية ترحيب');
  end if;
  v_session := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into public.customer_sessions (token_hash, phone) values (public.session_hash(v_session), v_phone);
  select * into c from public.customers where phone = v_phone;
  return jsonb_build_object('ok', true, 'device', v_device, 'session', v_session, 'phone', v_phone, 'name', c.name);
end $$;
revoke execute on function public.otp_verify(text, text) from public;
grant execute on function public.otp_verify(text, text) to anon, authenticated;

-- كود للدخول على «حسابي» بس (بدون طلب): نفس حدود الإرسال، بس بيقبل رقم عنده طلب مفتوح (عشان يشوف نقاطه)
create or replace function public.otp_send_login(p_phone text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_phone text := public.normalize_phone(p_phone);
  c public.whatsapp_config; r public.otp_requests; v_token text; v_code text;
begin
  if v_phone is null then return jsonb_build_object('ok', false, 'error', 'bad_phone'); end if;
  if exists (select 1 from public.blocked_phones where phone = v_phone) then return jsonb_build_object('ok', false, 'error', 'blocked'); end if;
  select * into c from public.whatsapp_config where id = 1;
  select decrypted_secret into v_token from vault.decrypted_secrets where name = 'whatsapp_token' limit 1;
  if c.phone_number_id is null or v_token is null then return jsonb_build_object('ok', false, 'error', 'not_configured'); end if;

  select * into r from public.otp_requests where phone = v_phone for update;
  if found then
    if r.sent_at > now() - interval '60 seconds' then
      return jsonb_build_object('ok', false, 'error', 'wait', 'seconds', 60 - floor(extract(epoch from now() - r.sent_at))::int);
    end if;
    if r.window_start > now() - interval '1 hour' and r.sends >= 5 then return jsonb_build_object('ok', false, 'error', 'too_many'); end if;
  end if;
  if (select count(*) from public.otp_log where sent_at > now() - interval '1 hour') >= c.hourly_cap then
    return jsonb_build_object('ok', false, 'error', 'busy');
  end if;

  v_code := lpad(((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 7))::bit(28)::int) % 1000000)::text, 6, '0');
  insert into public.otp_requests (phone, code_hash, expires_at, attempts, sent_at, sends, window_start)
  values (v_phone, public.otp_hash(v_phone, v_code), now() + interval '10 minutes', 0, now(), 1, now())
  on conflict (phone) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0, sent_at = now(),
    sends = case when otp_requests.window_start > now() - interval '1 hour' then otp_requests.sends + 1 else 1 end,
    window_start = case when otp_requests.window_start > now() - interval '1 hour' then otp_requests.window_start else now() end;
  insert into public.otp_log default values;

  perform net.http_post(
    url := 'https://graph.facebook.com/v21.0/' || c.phone_number_id || '/messages',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_token, 'Content-Type', 'application/json'),
    body := jsonb_build_object('messaging_product', 'whatsapp', 'to', '962' || substr(v_phone, 2), 'type', 'template',
      'template', jsonb_build_object('name', c.template, 'language', jsonb_build_object('code', c.template_lang),
        'components', jsonb_build_array(
          jsonb_build_object('type', 'body', 'parameters', jsonb_build_array(jsonb_build_object('type', 'text', 'text', v_code))),
          jsonb_build_object('type', 'button', 'sub_type', 'url', 'index', '0', 'parameters', jsonb_build_array(jsonb_build_object('type', 'text', 'text', v_code)))))));
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.otp_send_login(text) from public;
grant execute on function public.otp_send_login(text) to anon, authenticated;

-- ── صفحة «حسابي» ──
create or replace function public.account_me(p_session text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_phone text := public.session_phone(p_session); c public.customers; s public.order_settings;
  v_bal int; v_last timestamptz;
begin
  if v_phone is null then return jsonb_build_object('ok', false, 'error', 'signed_out'); end if;
  select * into c from public.customers where phone = v_phone;
  select * into s from public.order_settings where id = 1;
  v_bal := public.loyalty_balance(v_phone);
  select max(created_at) into v_last from public.loyalty_ledger where phone = v_phone and kind <> 'expire';
  return jsonb_build_object('ok', true,
    'phone', v_phone, 'name', c.name, 'since', c.created_at,
    'enabled', s.loyalty_enabled, 'rate', s.loyalty_rate, 'expiry_days', s.loyalty_expiry_days,
    'points', v_bal,
    'expires_at', case when s.loyalty_expiry_days > 0 and v_bal > 0 then v_last + make_interval(days => s.loyalty_expiry_days) end,
    -- نقاط الطلبات اللي لسا ما وصلت (بتنضاف لما توصل)
    'pending', (select coalesce(sum(public.loyalty_points_for(o.subtotal)), 0) from public.orders o
                where o.customer_phone = v_phone and o.status in ('new', 'accepted', 'ready') and o.created_at > now() - interval '1 day'),
    'orders', (select count(*) from public.orders o where o.customer_phone = v_phone and o.status = 'delivered'),
    'earned', (select coalesce(sum(points), 0) from public.loyalty_ledger where phone = v_phone and kind in ('earn', 'welcome', 'adjust') and points > 0),
    'rewards', (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'item_id', w.item_id, 'title', w.title, 'points', w.points) order by w.points, w.sort, w.id), '[]')
                from public.loyalty_rewards w where w.active),
    'history', (select coalesce(jsonb_agg(jsonb_build_object('kind', l.kind, 'points', l.points, 'note', l.note, 'number', l.order_number, 'at', l.created_at) order by l.created_at desc, l.id desc), '[]')
                from (select * from public.loyalty_ledger where phone = v_phone order by created_at desc, id desc limit 60) l),
    'devices', (select count(*) from public.customer_sessions where phone = v_phone));
end $$;

create or replace function public.account_update(p_session text, p_name text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_phone text := public.session_phone(p_session);
begin
  if v_phone is null then return jsonb_build_object('ok', false, 'error', 'signed_out'); end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 2 and 60 then return jsonb_build_object('ok', false, 'error', 'bad_name'); end if;
  update public.customers set name = btrim(p_name) where phone = v_phone;
  return jsonb_build_object('ok', true);
end $$;

-- تسجيل خروج من هالتلفون، أو من كل الأجهزة
create or replace function public.account_logout(p_session text, p_everywhere boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_phone text := public.session_phone(p_session);
begin
  if v_phone is null then return jsonb_build_object('ok', true); end if;
  if p_everywhere then delete from public.customer_sessions where phone = v_phone;
  else delete from public.customer_sessions where token_hash = public.session_hash(p_session); end if;
  return jsonb_build_object('ok', true);
end $$;

-- حذف الحساب: الاسم والنقاط وكل الدخولات. الطلبات نفسها بتنمسح لحالها بعد المدة المحددة بالإعدادات.
create or replace function public.account_delete(p_session text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_phone text := public.session_phone(p_session);
begin
  if v_phone is null then return jsonb_build_object('ok', false, 'error', 'signed_out'); end if;
  delete from public.loyalty_ledger where phone = v_phone;
  delete from public.customers where phone = v_phone;   -- الدخولات بتنمسح معه
  delete from public.phone_devices where phone = v_phone;
  return jsonb_build_object('ok', true);
end $$;

-- صفحة التتبّع: كم نقطة على هالطلب، وهل انضافت
create or replace function public.order_points(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('enabled', s.loyalty_enabled,
    'points', coalesce((select l.points from public.loyalty_ledger l where l.order_id = o.id and l.kind = 'earn'), public.loyalty_points_for(o.subtotal)),
    'state', case when exists (select 1 from public.loyalty_ledger l where l.order_id = o.id and l.kind = 'earn') then 'added'
                  when o.status in ('rejected', 'no_show') then 'none' else 'pending' end,
    'reward', (select l.note from public.loyalty_ledger l where l.order_id = o.id and l.kind = 'redeem'),
    'refunded', exists (select 1 from public.loyalty_ledger l where l.order_id = o.id and l.kind = 'refund'))
  from public.orders o cross join public.order_settings s
  where o.tracking_token = p_token and s.id = 1 and length(p_token) = 32;
$$;

revoke execute on function public.session_phone(text), public.loyalty_balance(text) from public, anon, authenticated;
revoke execute on function public.account_me(text), public.account_update(text, text), public.account_logout(text, boolean),
  public.account_delete(text), public.order_points(text), public.loyalty_points_for(numeric) from public;
grant execute on function public.account_me(text), public.account_update(text, text), public.account_logout(text, boolean),
  public.account_delete(text), public.order_points(text) to anon, authenticated;

-- ── الطلب: الدخول بدل الكود، والمكافأة ──
create or replace function public.create_order(p jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare g jsonb; r jsonb; s public.order_settings; v_phone text := public.normalize_phone(p->>'phone');
  v_sess text; v_minted text; v_key uuid; rw public.loyalty_rewards; v_rid int; v_bal int; o public.orders; v_spice text;
begin
  select * into s from public.order_settings where id = 1;
  begin v_key := (p->>'idempotency_key')::uuid; exception when others then v_key := null; end;
  v_sess := public.session_phone(p->>'session');

  -- مسجّل دخول برقم الطلب: الدخول بيغني عن كود الواتساب
  if v_sess is not null and v_sess = v_phone and s.remember_login and p->>'device' is null then
    v_minted := replace(gen_random_uuid()::text, '-', '');
    insert into public.phone_devices (token_hash, phone) values (public.otp_hash(v_phone, v_minted), v_phone);
    p := p || jsonb_build_object('device', v_minted);
  end if;

  -- المكافأة: بنفحصها قبل ما ينسجّل أي إشي
  if jsonb_typeof(p->'reward') = 'object' and not exists (select 1 from public.orders where idempotency_key = v_key) then
    g := null;
    begin v_rid := (p->'reward'->>'id')::int; exception when others then v_rid := null; end;
    if not s.loyalty_enabled then g := jsonb_build_object('ok', false, 'error', 'reward_off');
    elsif v_sess is null or v_sess is distinct from v_phone then g := jsonb_build_object('ok', false, 'error', 'reward_login');
    else
      select * into rw from public.loyalty_rewards where id = v_rid and active;
      if not found then g := jsonb_build_object('ok', false, 'error', 'reward_gone');
      elsif public.item_unavailable(p->>'branch_id', rw.item_id) then g := jsonb_build_object('ok', false, 'error', 'reward_unavailable', 'items', jsonb_build_array(rw.title));
      else
        perform 1 from public.customers where phone = v_phone for update;   -- طلبين مع بعض ما بيصرفوا نفس النقاط
        v_bal := public.loyalty_balance(v_phone);
        if v_bal < rw.points then g := jsonb_build_object('ok', false, 'error', 'reward_points', 'points', v_bal); end if;
      end if;
    end if;
    if g is not null then
      if v_minted is not null then delete from public.phone_devices where token_hash = public.otp_hash(v_phone, v_minted); end if;
      return g;
    end if;
  end if;

  g := public.order_guard(p);
  if g is not null then
    if v_minted is not null then delete from public.phone_devices where token_hash = public.otp_hash(v_phone, v_minted); end if;
    return g;
  end if;
  r := public.apply_delivery_zone(p, public.create_order_core(p));
  if (r->>'ok')::boolean and not coalesce((r->>'repeat')::boolean, false) then
    select * into o from public.orders where tracking_token = r->>'token';
    perform public.apply_spice(o.id, p->'items');
    if rw.id is not null then
      -- سطر المكافأة بعد الأصناف (بسعر صفر)، والنقاط بتنخصم
      v_spice := case when exists (select 1 from public.menu_items() m where m.item_id = rw.item_id and m.category_id = any (s.spice_categories))
                      then case when p->'reward'->>'spice' = 'hot' then 'hot' else 'regular' end end;
      insert into public.order_items (order_id, item_id, name, unit_price, qty, options, note, line_total, reward_id, spice)
      values (o.id, rw.item_id, 'مكافأة نقاط: ' || rw.title, 0, 1, '[]', null, 0, rw.id, v_spice);
      insert into public.loyalty_ledger (phone, kind, points, order_id, order_number, reward_id, note)
      values (v_phone, 'redeem', -rw.points, o.id, o.number, rw.id, rw.title);
      r := r || jsonb_build_object('reward', rw.title);
    end if;
    -- كل رقم بيطلب بيصير إله حساب (الاسم من أول طلب)
    insert into public.customers (phone, name) values (v_phone, left(btrim(p->>'name'), 60))
    on conflict (phone) do update set name = coalesce(public.customers.name, excluded.name), last_seen_at = now();
    -- التصريح بينحرق: الطلب الجاي بدو كود جديد أو دخول
    if p->>'device' is not null and v_phone is not null then
      delete from public.phone_devices where token_hash = public.otp_hash(v_phone, p->>'device');
    end if;
  elsif v_minted is not null then
    delete from public.phone_devices where token_hash = public.otp_hash(v_phone, v_minted);
  end if;
  return r;
end $$;
revoke execute on function public.create_order(jsonb) from public;
grant execute on function public.create_order(jsonb) to anon, authenticated;

-- تعديل الطلب من الكول سنتر: سطر المكافأة بيضل زي ما هو (بعد الأصناف)
create or replace function public.cc_edit_order(p_order uuid, p_items jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare o public.orders; r jsonb; v_rewards jsonb;
begin
  o := public.agent_order(p_order);
  if o.status not in ('new', 'accepted') then return jsonb_build_object('ok', false, 'error', 'bad_status', 'status', o.status); end if;
  if o.claimed_by is distinct from auth.uid() and not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'taken', 'name', o.claimed_name);
  end if;
  if not public.spice_ok(p_items) then return jsonb_build_object('ok', false, 'error', 'bad_spice'); end if;
  r := public.price_items(p_items, o.branch_id);
  if not (r->>'ok')::boolean then return r; end if;
  select jsonb_agg(to_jsonb(i) order by i.id) into v_rewards from public.order_items i where i.order_id = o.id and i.reward_id is not null;
  delete from public.order_items where order_id = o.id;
  insert into public.order_items (order_id, item_id, name, unit_price, qty, options, note, line_total)
  select o.id, l->>'item_id', l->>'name', (l->>'unit_price')::numeric, (l->>'qty')::int, l->'options', l->>'note', (l->>'line_total')::numeric
  from jsonb_array_elements(r->'lines') with ordinality t(l, n) order by n;
  perform public.apply_spice(o.id, p_items);
  insert into public.order_items (order_id, item_id, name, unit_price, qty, options, note, line_total, reward_id, spice)
  select o.id, x.item_id, x.name, 0, 1, '[]', null, 0, x.reward_id, x.spice
  from jsonb_populate_recordset(null::public.order_items, coalesce(v_rewards, '[]')) x;
  update public.orders set subtotal = (r->>'total')::numeric, edited_by = public.agent_name(), edited_at = now() where id = o.id;
  return jsonb_build_object('ok', true, 'subtotal', (r->>'total')::numeric);
end $$;
revoke execute on function public.cc_edit_order(uuid, jsonb) from public, anon;
grant execute on function public.cc_edit_order(uuid, jsonb) to authenticated;

-- ── لما تتغيّر حالة الطلب ──
create or replace function public.loyalty_on_status()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_earn int; v_redeem public.loyalty_ledger;
begin
  if new.status is not distinct from old.status then return new; end if;
  -- تم التسليم: النقاط بتنضاف
  if new.status = 'delivered' and (select loyalty_enabled from public.order_settings where id = 1) then
    v_earn := public.loyalty_points_for(new.subtotal);
    if v_earn > 0 then
      insert into public.customers (phone, name) values (new.customer_phone, left(new.customer_name, 60)) on conflict (phone) do nothing;
      insert into public.loyalty_ledger (phone, kind, points, order_id, order_number)
      values (new.customer_phone, 'earn', v_earn, new.id, new.number) on conflict do nothing;
    end if;
  end if;
  -- رجع عن «تم التسليم»: النقاط بترجع
  if old.status = 'delivered' then
    insert into public.loyalty_ledger (phone, kind, points, order_id, order_number, note)
    select phone, 'reverse', -points, order_id, order_number, 'تعديل حالة الطلب' from public.loyalty_ledger
    where order_id = new.id and kind = 'earn' on conflict do nothing;
  end if;
  -- انرفض أو انلغى: نقاط المكافأة بترجع للزبون
  if new.status = 'rejected' then
    select * into v_redeem from public.loyalty_ledger where order_id = new.id and kind = 'redeem';
    if found then
      insert into public.loyalty_ledger (phone, kind, points, order_id, order_number, reward_id, note)
      values (v_redeem.phone, 'refund', -v_redeem.points, new.id, new.number, v_redeem.reward_id, v_redeem.note) on conflict do nothing;
    end if;
  end if;
  -- ما استلم أو طلب وهمي: بيطلع من حسابه على كل الأجهزة (الطلب الجاي بدو كود)
  if new.status = 'no_show' or (new.status = 'rejected' and new.reject_reason in ('ما ردّ على الاتصال', 'طلب وهمي')) then
    delete from public.customer_sessions where phone = new.customer_phone;
  end if;
  return new;
end $$;
revoke execute on function public.loyalty_on_status() from public, anon, authenticated;
drop trigger if exists orders_loyalty on public.orders;
create trigger orders_loyalty after update of status on public.orders
  for each row execute function public.loyalty_on_status();

-- ── الكول سنتر: رصيد الزبون ──
create or replace function public.cc_customer_points(p_phone text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_phone text := public.normalize_phone(p_phone);
begin
  if not (public.is_agent() or public.is_admin()) then raise exception 'not_allowed' using errcode = '42501'; end if;
  if v_phone is null or not (select loyalty_enabled from public.order_settings where id = 1) then return null; end if;
  return jsonb_build_object('points', public.loyalty_balance(v_phone),
    'member', exists (select 1 from public.customers where phone = v_phone));
end $$;
revoke execute on function public.cc_customer_points(text) from public, anon;
grant execute on function public.cc_customer_points(text) to authenticated;

-- ── صفحة الأدمن ──
create or replace function public.admin_loyalty()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s public.order_settings;
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into s from public.order_settings where id = 1;
  return jsonb_build_object(
    'settings', jsonb_build_object('enabled', s.loyalty_enabled, 'rate', s.loyalty_rate, 'expiry_days', s.loyalty_expiry_days,
                                   'welcome', s.loyalty_welcome, 'remember_login', s.remember_login),
    'rewards', (select coalesce(jsonb_agg(to_jsonb(w) order by w.points, w.sort, w.id), '[]') from public.loyalty_rewards w),
    'stats', jsonb_build_object(
      'members', (select count(*) from public.customers),
      'logged_in', (select count(distinct phone) from public.customer_sessions),
      'balance', (select coalesce(sum(points), 0) from public.loyalty_ledger),
      'earned_30', (select coalesce(sum(points), 0) from public.loyalty_ledger where kind = 'earn' and created_at > now() - interval '30 days'),
      'redeemed_30', (select count(*) from public.loyalty_ledger where kind = 'redeem' and created_at > now() - interval '30 days')
                     - (select count(*) from public.loyalty_ledger where kind = 'refund' and created_at > now() - interval '30 days')),
    'top', (select coalesce(jsonb_agg(t order by t.points desc), '[]') from (
              select l.phone, c.name, sum(l.points)::int as points from public.loyalty_ledger l
              left join public.customers c on c.phone = l.phone
              group by l.phone, c.name having sum(l.points) > 0 order by sum(l.points) desc limit 10) t));
end $$;

create or replace function public.admin_loyalty_settings(p_enabled boolean, p_rate numeric, p_expiry int, p_welcome int, p_remember boolean)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_rate is null or p_rate not between 0 and 100 or p_expiry is null or p_expiry not between 0 and 3650
     or p_welcome is null or p_welcome not between 0 and 100000 then
    return jsonb_build_object('ok', false, 'error', 'bad_value');
  end if;
  update public.order_settings set loyalty_enabled = coalesce(p_enabled, false), loyalty_rate = p_rate, loyalty_expiry_days = p_expiry,
    loyalty_welcome = p_welcome, remember_login = coalesce(p_remember, true) where id = 1;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_reward_save(p_id int, p_item text, p_title text, p_points int, p_active boolean, p_sort int default 0)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if not exists (select 1 from public.menu_items() m where m.item_id = p_item) then return jsonb_build_object('ok', false, 'error', 'bad_item'); end if;
  if char_length(btrim(coalesce(p_title, ''))) not between 2 and 60 then return jsonb_build_object('ok', false, 'error', 'bad_title'); end if;
  if p_points is null or p_points not between 1 and 100000 then return jsonb_build_object('ok', false, 'error', 'bad_points'); end if;
  if p_id is null then
    insert into public.loyalty_rewards (item_id, title, points, active, sort) values (p_item, btrim(p_title), p_points, coalesce(p_active, true), coalesce(p_sort, 0));
  else
    update public.loyalty_rewards set item_id = p_item, title = btrim(p_title), points = p_points, active = coalesce(p_active, true), sort = coalesce(p_sort, 0)
    where id = p_id;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_reward_delete(p_id int)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  delete from public.loyalty_rewards where id = p_id;
  return jsonb_build_object('ok', found);
end $$;

-- زبون معيّن: رصيده وحركاته
create or replace function public.admin_customer(p_phone text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_phone text := public.normalize_phone(p_phone); c public.customers;
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if v_phone is null then return jsonb_build_object('ok', false, 'error', 'bad_phone'); end if;
  select * into c from public.customers where phone = v_phone;
  return jsonb_build_object('ok', true, 'phone', v_phone, 'name', c.name, 'since', c.created_at, 'member', c.phone is not null,
    'points', public.loyalty_balance(v_phone),
    'devices', (select count(*) from public.customer_sessions where phone = v_phone),
    'orders', (select count(*) from public.orders where customer_phone = v_phone and status = 'delivered'),
    'history', (select coalesce(jsonb_agg(jsonb_build_object('kind', l.kind, 'points', l.points, 'note', l.note, 'number', l.order_number,
                                                            'by', l.by_name, 'at', l.created_at) order by l.created_at desc, l.id desc), '[]')
                from (select * from public.loyalty_ledger where phone = v_phone order by created_at desc, id desc limit 40) l));
end $$;

-- إضافة أو خصم نقاط بالإيد (تعويض، هدية، تصحيح)
create or replace function public.admin_points_adjust(p_phone text, p_points int, p_note text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_phone text := public.normalize_phone(p_phone); v_bal int;
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if v_phone is null then return jsonb_build_object('ok', false, 'error', 'bad_phone'); end if;
  if p_points is null or p_points = 0 or abs(p_points) > 1000000 then return jsonb_build_object('ok', false, 'error', 'bad_points'); end if;
  if char_length(btrim(coalesce(p_note, ''))) not between 2 and 120 then return jsonb_build_object('ok', false, 'error', 'bad_note'); end if;
  insert into public.customers (phone) values (v_phone) on conflict (phone) do nothing;
  v_bal := public.loyalty_balance(v_phone);
  if v_bal + p_points < 0 then return jsonb_build_object('ok', false, 'error', 'too_low', 'points', v_bal); end if;
  insert into public.loyalty_ledger (phone, kind, points, note, by_name) values (v_phone, 'adjust', p_points, btrim(p_note), public.agent_name());
  return jsonb_build_object('ok', true, 'points', v_bal + p_points);
end $$;

-- الزبون غيّر رقمه: النقاط بتنتقل للرقم الجديد
create or replace function public.admin_points_move(p_from text, p_to text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_from text := public.normalize_phone(p_from); v_to text := public.normalize_phone(p_to); v_bal int;
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if v_from is null or v_to is null or v_from = v_to then return jsonb_build_object('ok', false, 'error', 'bad_phone'); end if;
  v_bal := public.loyalty_balance(v_from);
  if v_bal <= 0 then return jsonb_build_object('ok', false, 'error', 'no_points'); end if;
  insert into public.customers (phone, name) select v_to, name from public.customers where phone = v_from on conflict (phone) do nothing;
  insert into public.loyalty_ledger (phone, kind, points, note, by_name) values
    (v_from, 'adjust', -v_bal, 'انتقلت لرقم جديد', public.agent_name()),
    (v_to, 'adjust', v_bal, 'منقولة من الرقم القديم', public.agent_name());
  return jsonb_build_object('ok', true, 'points', v_bal);
end $$;

-- هدية البداية: نقاط على الطلبات اللي تم تسليمها آخر كم يوم (كل طلب مرة وحدة بس)
create or replace function public.admin_loyalty_backfill(p_days int)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare n int; v_pts int;
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_days is null or p_days not between 1 and 365 then return jsonb_build_object('ok', false, 'error', 'bad_days'); end if;
  insert into public.customers (phone, name)
  select distinct on (customer_phone) customer_phone, left(customer_name, 60) from public.orders
  where status = 'delivered' and created_at > now() - make_interval(days => p_days)
  order by customer_phone, created_at desc
  on conflict (phone) do nothing;
  with ins as (
    insert into public.loyalty_ledger (phone, kind, points, order_id, order_number, note, created_at)
    select o.customer_phone, 'earn', public.loyalty_points_for(o.subtotal), o.id, o.number, 'نقاط على طلب سابق', now()
    from public.orders o
    where o.status = 'delivered' and o.created_at > now() - make_interval(days => p_days) and public.loyalty_points_for(o.subtotal) > 0
    on conflict do nothing
    returning points)
  select count(*), coalesce(sum(points), 0) into n, v_pts from ins;
  return jsonb_build_object('ok', true, 'orders', n, 'points', v_pts);
end $$;

revoke execute on function public.admin_loyalty(), public.admin_loyalty_settings(boolean, numeric, int, int, boolean),
  public.admin_reward_save(int, text, text, int, boolean, int), public.admin_reward_delete(int), public.admin_customer(text),
  public.admin_points_adjust(text, int, text), public.admin_points_move(text, text), public.admin_loyalty_backfill(int) from public, anon;
grant execute on function public.admin_loyalty(), public.admin_loyalty_settings(boolean, numeric, int, int, boolean),
  public.admin_reward_save(int, text, text, int, boolean, int), public.admin_reward_delete(int), public.admin_customer(text),
  public.admin_points_adjust(text, int, text), public.admin_points_move(text, text), public.admin_loyalty_backfill(int) to authenticated;

select loyalty_enabled as "النقاط شغالة؟", loyalty_rate as "نقاط لكل دينار", loyalty_expiry_days as "صلاحية النقاط (يوم)",
  remember_login as "الدخول بيضل محفوظ",
  (select count(*) from public.loyalty_rewards) as "المكافآت"
from public.order_settings where id = 1;
