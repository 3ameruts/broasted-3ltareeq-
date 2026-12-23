-- 32: عنوان أقصر (بعد 31). بينفّذ مرة وحدة من SQL Editor، وإعادة تشغيله ما بتخرّب إشي.
-- إذا الزبون حدّد مكانه على الخريطة: المنطقة بس إجبارية، والشارع والبناية اختياري. بدون مكان بيضلوا إجباري.
do $$
declare d text := pg_get_functiondef('public.create_order_core(jsonb)'::regprocedure);
  v_old text := 'v_addr->>''area'' is null or v_addr->>''street'' is null or v_addr->>''building'' is null';
begin
  if position(v_old in d) > 0 then
    execute replace(d, v_old, 'v_addr->>''area'' is null or (public.place_ok(p->''location'') is not true and (v_addr->>''street'' is null or v_addr->>''building'' is null))');
  elsif position('public.place_ok(' in d) = 0 then
    raise exception 'create_order_core مختلفة عن المتوقع، ما تغيّر إشي';
  end if;
end $$;

create or replace function public.place_ok(l jsonb) returns boolean language plpgsql immutable set search_path = public as $$
begin
  return jsonb_typeof(l) = 'object' and (l->>'lat')::numeric between -90 and 90 and (l->>'lng')::numeric between -180 and 180;
exception when others then return false;
end $$;
revoke all on function public.place_ok(jsonb) from public, anon, authenticated;

-- صفحة الطلب بتخلّي الخانات اختيارية بس بعد ما ينفّذ هالملف
alter table public.order_settings add column if not exists short_address boolean not null default true;

select short_address as "العنوان القصير شغّال؟" from public.order_settings where id = 1;
