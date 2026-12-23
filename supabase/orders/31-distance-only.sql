-- 31: كل التوصيل حسب المسافة (بعد 30). بينفّذ مرة وحدة من SQL Editor، وإعادة تشغيله ما بتخرّب إشي.
-- لما «التوصيل حسب المسافة» شغّال: أسعار المناطق القديمة ما بتنحسب على أي طلب. لما ينطفي بترجع زي قبل.

-- 1. الشرائح لحد 8 دنانير (حوالي 21.6 كم) بنفس حسبة نظام التوصيل. إذا عدّلتها من الإدارة ما بتتغيّر
update public.order_settings set distance_tiers = (
  select jsonb_agg(jsonb_build_object('km', km, 'fee', fee) order by km) from (
    select 1.25 as km, 1::numeric as fee union all select 1.75, 1.25
    union all select ceil((1.25 + (f + 0.125 - 1) / 0.35) * 100) / 100, f from generate_series(1.5, 8, 0.25) f) t)
where id = 1 and distance_tiers = '[{"km":1.25,"fee":1},{"km":1.75,"fee":1.25},{"km":3.04,"fee":1.5},{"km":3.75,"fee":1.75},{"km":4.47,"fee":2},{"km":5.18,"fee":2.25},{"km":5.9,"fee":2.5},{"km":6.61,"fee":2.75},{"km":7.33,"fee":3},{"km":8.04,"fee":3.25},{"km":8.75,"fee":3.5},{"km":9.47,"fee":3.75},{"km":10.18,"fee":4}]'::jsonb;

-- 2. زباين نفس شركة الاتصالات بيطلعوا بنفس العنوان على الإنترنت: 30 حساب بالساعة قليل عليهم
do $$
declare d text := pg_get_functiondef('public.svc_quote_start(text,numeric,numeric,text,boolean)'::regprocedure);
begin
  if d like '%interval ''1 hour'') >= 30 then%' then execute replace(d, 'interval ''1 hour'') >= 30 then', 'interval ''1 hour'') >= 150 then'); end if;
end $$;

-- 3. السعر من المسافة بس لما تكون شغّالة
create or replace function public.apply_delivery_zone(p jsonb, r jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare z public.delivery_zones; v_zone bigint; v_quote uuid; q public.delivery_quotes; s public.order_settings;
begin
  if not (r->>'ok')::boolean or p->>'type' <> 'delivery' or coalesce((r->>'repeat')::boolean, false) then return r; end if;
  select * into s from public.order_settings where id = 1;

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

  if s.distance_enabled or not s.zones_enabled then return r; end if;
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

select jsonb_array_length(distance_tiers) as "عدد الشرائح", distance_tiers->-1 as "آخر شريحة", distance_enabled as "شغّال؟" from public.order_settings where id = 1;
