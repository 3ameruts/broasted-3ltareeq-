-- 30: سعر التوصيل حسب المسافة (بعد 29). بينفّذ مرة وحدة من SQL Editor، وإعادة تشغيله ما بتخرّب إشي.
-- الزبون بيبعث موقعه، الدالة delivery-quote بتجيب مسافة الطريق من الفرع، وقاعدة البيانات بتحسب السعر من الشرائح.
-- بيبدأ مطفي. اللي ما ببعث موقعه، أو بعيد كثير، بيضل على سعر المنطقة زي قبل.

-- 1. مواقع الفروع (نفس المواقع بنظام التوصيل)
alter table public.order_branches add column if not exists lat numeric(9,6), add column if not exists lng numeric(9,6);
update public.order_branches b set lat = v.lat, lng = v.lng
from (values ('b1', 32.523227, 35.853586), ('b2', 32.558074, 35.873366), ('b3', 32.537124, 35.870386)) v(id, lat, lng)
where b.id = v.id and b.lat is null;

-- 2. الشرائح: «أقل من كم كيلو» والسعر، بالترتيب. بعد آخر شريحة ما في حساب بالمسافة
create or replace function public.distance_tiers_ok(t jsonb) returns boolean
language plpgsql immutable set search_path = public as $$
declare x jsonb; km numeric; fee numeric; last numeric := 0;
begin
  if t is null or jsonb_typeof(t) <> 'array' or jsonb_array_length(t) not between 1 and 40 then return false; end if;
  for x in select e from jsonb_array_elements(t) with ordinality a(e, i) order by i loop
    km := (x->>'km')::numeric; fee := (x->>'fee')::numeric;
    if km is null or fee is null or km <= last or km > 50 or fee < 0 or fee > 20 then return false; end if;
    last := km;
  end loop;
  return true;
exception when others then return false;
end $$;

alter table public.order_settings
  add column if not exists distance_enabled boolean not null default false,
  add column if not exists distance_tiers jsonb not null default
    '[{"km":1.25,"fee":1},{"km":1.75,"fee":1.25},{"km":3.04,"fee":1.5},{"km":3.75,"fee":1.75},{"km":4.47,"fee":2},{"km":5.18,"fee":2.25},{"km":5.9,"fee":2.5},{"km":6.61,"fee":2.75},{"km":7.33,"fee":3},{"km":8.04,"fee":3.25},{"km":8.75,"fee":3.5},{"km":9.47,"fee":3.75},{"km":10.18,"fee":4}]';
alter table public.order_settings drop constraint if exists distance_tiers_valid;
alter table public.order_settings add constraint distance_tiers_valid check (public.distance_tiers_ok(distance_tiers));

-- 3. كل حساب بينحفظ يومين بس (فيه موقع الزبون)، وما حدا بيقراه من المتصفح
create table if not exists public.delivery_quotes (
  id uuid primary key default gen_random_uuid(),
  branch_id text not null references public.order_branches(id) on delete cascade,
  lat numeric(9,6) not null, lng numeric(9,6) not null,
  metres numeric, fee numeric,
  caller text, asked boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists delivery_quotes_at on public.delivery_quotes (created_at);
alter table public.delivery_quotes enable row level security;
revoke all on public.delivery_quotes from public, anon, authenticated;

create or replace function public.distance_fee(p_metres numeric) returns numeric
language sql stable security definer set search_path = public as $$
  select (x->>'fee')::numeric from public.order_settings s, jsonb_array_elements(s.distance_tiers) x
  where s.id = 1 and p_metres / 1000 < (x->>'km')::numeric order by (x->>'km')::numeric limit 1
$$;

create or replace function public.quote_result(q public.delivery_quotes) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when q.metres is null then jsonb_build_object('ok', false, 'error', 'no_road')
              when q.fee is null then jsonb_build_object('ok', false, 'error', 'too_far', 'km', round(q.metres / 1000, 1))
              else jsonb_build_object('ok', true, 'id', q.id, 'km', round(q.metres / 1000, 1), 'fee', q.fee) end
$$;

-- بداية الحساب: بترجّع النتيجة إذا معروفة، أو النقطتين اللي بدها مسافة بينهم
create or replace function public.svc_quote_start(p_branch text, p_lat numeric, p_lng numeric, p_caller text, p_test boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b public.order_branches; q public.delivery_quotes; old public.delivery_quotes; v_max numeric; v_line numeric;
begin
  if not p_test and not (select distance_enabled and enabled from public.order_settings where id = 1) then
    return jsonb_build_object('ok', false, 'error', 'off');
  end if;
  select * into b from public.order_branches where id = p_branch;
  if not found or b.lat is null or b.lng is null or p_lat is null or p_lng is null
     or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    return jsonb_build_object('ok', false, 'error', 'bad_request');
  end if;
  delete from public.delivery_quotes where created_at < now() - interval '2 days';
  if (select count(*) from public.delivery_quotes where caller = p_caller and created_at > now() - interval '1 hour') >= 30 then
    return jsonb_build_object('ok', false, 'error', 'too_many');
  end if;

  insert into public.delivery_quotes (branch_id, lat, lng, caller) values (b.id, p_lat, p_lng, p_caller) returning * into q;

  -- أبعد من آخر شريحة حتى بالخط المستقيم؟ ما في داعي نسأل الخدمة
  select max((x->>'km')::numeric) into v_max from public.order_settings s, jsonb_array_elements(s.distance_tiers) x where s.id = 1;
  v_line := 12742 * asin(least(1, sqrt(power(sin(radians((q.lat - b.lat)::float8) / 2), 2)
            + cos(radians(b.lat::float8)) * cos(radians(q.lat::float8)) * power(sin(radians((q.lng - b.lng)::float8) / 2), 2))));
  if v_line >= v_max then return jsonb_build_object('ok', false, 'error', 'too_far', 'km', round(v_line, 1)); end if;

  -- نفس المكان (حوالي 10 متر) انسأل عنه قبل شوي
  select * into old from public.delivery_quotes
  where branch_id = b.id and metres is not null and id <> q.id and round(lat, 4) = round(q.lat, 4) and round(lng, 4) = round(q.lng, 4)
  order by created_at desc limit 1;
  if found then return public.svc_quote_finish(q.id, old.metres); end if;

  -- الخدمة المجانية إلها حد يومي
  if (select count(*) from public.delivery_quotes where asked and created_at > now() - interval '1 day') >= 1500 then
    return jsonb_build_object('ok', false, 'error', 'too_many');
  end if;
  update public.delivery_quotes set asked = true where id = q.id;
  return jsonb_build_object('ok', true, 'ask', q.id, 'from', jsonb_build_array(b.lng, b.lat), 'to', jsonb_build_array(q.lng, q.lat));
end $$;

create or replace function public.svc_quote_finish(p_id uuid, p_metres numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare q public.delivery_quotes;
begin
  update public.delivery_quotes set metres = p_metres, fee = public.distance_fee(p_metres)
  where id = p_id and metres is null returning * into q;
  if not found then return jsonb_build_object('ok', false, 'error', 'bad_request'); end if;
  return public.quote_result(q);
end $$;

-- الدالة delivery-quote بس بتستعملهم (بمفتاحها جوا Supabase)
revoke all on function public.svc_quote_start(text, numeric, numeric, text, boolean), public.svc_quote_finish(uuid, numeric),
  public.quote_result(public.delivery_quotes), public.distance_fee(numeric) from public, anon, authenticated;
grant execute on function public.svc_quote_start(text, numeric, numeric, text, boolean), public.svc_quote_finish(uuid, numeric) to service_role;

-- 4. تثبيت السعر على الطلب: من الحساب المحفوظ عنا (نفس الفرع ونفس موقع الطلب)، مش من المتصفح
create or replace function public.apply_delivery_zone(p jsonb, r jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare z public.delivery_zones; v_zone bigint; v_quote uuid; q public.delivery_quotes;
begin
  if not (r->>'ok')::boolean or p->>'type' <> 'delivery' or coalesce((r->>'repeat')::boolean, false) then return r; end if;

  begin v_quote := (p->>'quote_id')::uuid; exception when others then v_quote := null; end;
  if v_quote is not null then
    select dq.* into q from public.delivery_quotes dq
    join public.orders o on o.tracking_token = r->>'token' and o.branch_id = dq.branch_id
      and (o.location->>'lat')::numeric = dq.lat and (o.location->>'lng')::numeric = dq.lng
    where dq.id = v_quote and dq.fee is not null and dq.created_at > now() - interval '1 day';
    if found then
      update public.orders set delivery_zone = trim(to_char(q.metres / 1000, 'FM990.0')) || ' كم', delivery_fee = q.fee
      where tracking_token = r->>'token';
      return r || jsonb_build_object('delivery_fee', q.fee);
    end if;
  end if;

  if not (select zones_enabled from public.order_settings where id = 1) then return r; end if;
  begin v_zone := (p->>'zone_id')::bigint; exception when others then v_zone := null; end;
  select * into z from public.delivery_zones where id = v_zone and branch_id = p->>'branch_id' and active;
  if found and z.fee_max is null then
    update public.orders set delivery_zone = z.name, delivery_fee = z.fee where tracking_token = r->>'token';
    return r || jsonb_build_object('delivery_fee', z.fee);
  elsif found then
    update public.orders set delivery_zone = z.name, delivery_range = trim(to_char(z.fee, 'FM990.00')) || ' – ' || trim(to_char(z.fee_max, 'FM990.00'))
    where tracking_token = r->>'token';
  end if;
  return r;
end $$;
revoke all on function public.apply_delivery_zone(jsonb, jsonb) from public, anon, authenticated;

select 'تم. حساب المسافة جاهز ومطفي' as النتيجة;
