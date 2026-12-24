-- 35: رقم الزبون بيطلع للكابتن بسطر الملاحظات (لطلبات الموقع اللي بيختارها مدير الفرع).
-- بينفّذ من SQL Editor على broasted-orders بعد ملف 34. بدون تحديث تطبيق، وإعادة تشغيله ما بتغيّر إشي.

create or replace function public.courier_open_orders(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', o.id, 'number', o.number, 'name', o.customer_name, 'area', o.address->>'area',
    'address', left(concat_ws('، ', nullif(btrim(o.address->>'area'), ''), nullif(btrim(o.address->>'street'), ''),
                 'بناية ' || nullif(btrim(o.address->>'building'), ''), nullif(btrim(o.address->>'floor'), ''), nullif(btrim(o.address->>'landmark'), '')), 300),
    'lat', o.location->'lat', 'lng', o.location->'lng', 'note', concat_ws(' · ', 'هاتف ' || nullif(btrim(o.customer_phone), ''), nullif(btrim(o.note), '')), 'zone', o.delivery_zone,
    'total', o.subtotal + coalesce(o.delivery_fee, 0), 'fee_known', o.delivery_fee is not null, 'pay', o.pay_method, 'at', o.created_at) order by o.created_at), '[]')
  from public.orders o join public.order_branches b on b.id = o.branch_id
  where b.delivery_code = p_code and o.type = 'delivery' and o.status in ('accepted', 'ready') and o.courier_ref is null
    and coalesce(o.accepted_at, o.created_at) > now() - interval '6 hours';
$$;
revoke execute on function public.courier_open_orders(text) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.courier_open_orders(text) to service_role; end if;
end $$;

select 'تم: رقم الزبون بيطلع للكابتن' as "النتيجة";
