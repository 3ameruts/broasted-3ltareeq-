-- 34: ربط طلبات الموقع بنظام التوصيل. بينفّذ مرة من SQL Editor على broasted-orders، وإعادة تشغيله ما بتغيّر إشي.
-- مدير الفرع بيختار طلب الموقع من تطبيقه، وبعدها حالة الطلب عند الزبون بتتغيّر لحالها:
--   الكابتن استلم الطلب ← بالطريق إليك ← تم الاستلام (ومعها النقاط بتنحسب).
-- إذا ما انربط الطلب، كل إشي بيضل مثل قبل.

alter table public.order_branches add column if not exists delivery_code text;   -- كود الفرع بنظام التوصيل
update public.order_branches set delivery_code = case id when 'b1' then 'AYDON' when 'b2' then 'DURRA1' when 'b3' then 'AMMAN' end
where delivery_code is null and id in ('b1', 'b2', 'b3');

alter table public.orders add column if not exists courier_ref uuid;             -- رقم الطلب بنظام التوصيل
alter table public.orders add column if not exists courier_step text;            -- waiting / assigned / on_the_way / delivered
alter table public.orders add column if not exists courier_at timestamptz;       -- آخر تحديث أجا من نظام التوصيل

-- الطلبات اللي بتطلع عند مدير الفرع: توصيل، انقبلت، ولسا ما أخذها كابتن
create or replace function public.courier_open_orders(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', o.id, 'number', o.number, 'name', o.customer_name, 'area', o.address->>'area',
    'address', left(concat_ws('، ', nullif(btrim(o.address->>'area'), ''), nullif(btrim(o.address->>'street'), ''),
                 'بناية ' || nullif(btrim(o.address->>'building'), ''), nullif(btrim(o.address->>'floor'), ''), nullif(btrim(o.address->>'landmark'), '')), 300),
    'lat', o.location->'lat', 'lng', o.location->'lng', 'note', o.note, 'zone', o.delivery_zone,
    'total', o.subtotal + coalesce(o.delivery_fee, 0), 'fee_known', o.delivery_fee is not null, 'pay', o.pay_method, 'at', o.created_at) order by o.created_at), '[]')
  from public.orders o join public.order_branches b on b.id = o.branch_id
  where b.delivery_code = p_code and o.type = 'delivery' and o.status in ('accepted', 'ready') and o.courier_ref is null
    and coalesce(o.accepted_at, o.created_at) > now() - interval '6 hours';
$$;

-- الحالة من نظام التوصيل (الدالة courier-link بتقرأها من هناك، ما بتنأخذ من برّا)
create or replace function public.courier_sync(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare o public.orders; v_ref uuid := (p->>'order')::uuid; v_step text := p->>'step'; v_at timestamptz := (p->>'at')::timestamptz;
begin
  if v_step is null or v_step not in ('waiting', 'assigned', 'on_the_way', 'delivered', 'cancelled') then return jsonb_build_object('ok', false, 'error', 'bad_step'); end if;
  select * into o from public.orders where id = (p->>'online')::uuid for update;
  if not found or o.type <> 'delivery'
     or not exists (select 1 from public.order_branches where id = o.branch_id and delivery_code = p->>'branch') then
    return jsonb_build_object('ok', false, 'error', 'no_order');
  end if;
  if o.status in ('rejected', 'no_show') then return jsonb_build_object('ok', false, 'error', 'closed'); end if;
  -- رسالة قديمة وصلت متأخرة، أو عن توصيلة غير المربوطة هسا
  if o.courier_ref is not null and o.courier_ref <> v_ref then return jsonb_build_object('ok', true, 'skipped', true); end if;
  if o.courier_ref = v_ref and v_at < o.courier_at then return jsonb_build_object('ok', true, 'skipped', true); end if;
  if v_step = 'cancelled' then
    -- انلغت التوصيلة: الطلب بيرجع على القائمة عند مدير الفرع
    if o.courier_ref = v_ref and o.status <> 'delivered' then
      update public.orders set courier_ref = null, courier_step = null, courier_at = null where id = o.id;
    end if;
    return jsonb_build_object('ok', true);
  end if;
  update public.orders set courier_ref = v_ref, courier_step = v_step, courier_at = v_at,
    status = case when v_step = 'delivered' and status in ('accepted', 'ready') then 'delivered'
                  when v_step = 'on_the_way' and status = 'accepted' then 'ready' else status end,
    ready_at = case when v_step = 'on_the_way' then coalesce(ready_at, now()) else ready_at end,
    delivered_at = case when v_step = 'delivered' then coalesce(delivered_at, now()) else delivered_at end,
    delivered_by = case when v_step = 'delivered' and status in ('accepted', 'ready') then 'الكابتن' else delivered_by end
  where id = o.id;
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.courier_open_orders(text), public.courier_sync(jsonb) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.courier_open_orders(text), public.courier_sync(jsonb) to service_role;
  end if;
end $$;

-- صفحة متابعة الطلب: نفسها، ومعها خطوة الكابتن
do $$ begin
  if to_regprocedure('public.get_order_base(text)') is null then
    alter function public.get_order(text) rename to get_order_base;
  end if;
end $$;
revoke execute on function public.get_order_base(text) from public, anon, authenticated;
create or replace function public.get_order(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select public.get_order_base(p_token) || jsonb_build_object('courier_step', o.courier_step,
           'courier_ref', case when o.courier_step = 'on_the_way' then o.courier_ref end)
  from public.orders o where o.tracking_token = p_token and length(p_token) = 32;
$$;
revoke execute on function public.get_order(text) from public;
grant execute on function public.get_order(text) to anon, authenticated;

-- «تم التسليم» التلقائي: ما بيسكّر طلب الكابتن لسا طالع فيه (لحد 3 ساعات)
create or replace function public.auto_complete_orders()
returns integer language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.orders o set status = 'delivered', delivered_at = now(), delivered_by = 'تلقائي'
  from public.order_settings s
  where s.id = 1 and o.status in ('accepted', 'ready')
    and coalesce(o.accepted_at, o.created_at) < now() - make_interval(hours => s.auto_complete_hours)
    and (o.courier_step is null or coalesce(o.accepted_at, o.created_at) < now() - interval '3 hours');
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.auto_complete_orders() from public, anon, authenticated;

select name as "الفرع", delivery_code as "كوده بنظام التوصيل" from public.order_branches order by id;
