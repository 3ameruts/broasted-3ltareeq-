-- 37: خصم على طلبات الأونلاين (نسبة على الأكل، بدون أجرة التوصيل)
-- شغّله مرة وحدة من SQL Editor. إذا تم تشغيله مرتين ما بيخرّب إشي، والعرض بيرجع لهالإعدادات.
-- اليوم هون يوم عمل: طلب الساعة 1 بعد نص الليل محسوب على اليوم اللي قبله.
alter table public.order_settings add column if not exists discount_enabled boolean not null default false;
alter table public.order_settings add column if not exists discount_pct numeric(5, 2) not null default 0 check (discount_pct between 0 and 50);
alter table public.order_settings add column if not exists discount_from date;
alter table public.order_settings add column if not exists discount_to date;
alter table public.orders add column if not exists discount_pct numeric(5, 2) not null default 0;
alter table public.orders add column if not exists discount numeric(8, 3) not null default 0;   -- قيمة الخصم بالدينار

-- ثلاث خانات بعد الفاصلة: 2.75 بعد خصم 10% هي 2.475 بالزبط
drop trigger if exists orders_discount on public.orders;
alter table public.orders alter column subtotal type numeric(9, 3);
alter table public.orders alter column discount type numeric(8, 3);

-- subtotal بيضل المبلغ اللي بيدفعه الزبون على الأكل (بعد الخصم)، فالكابتن والنقاط والمبيعات صح لحالهم.
-- تعديل الطلب من الكول سنتر بيحسب الخصم من جديد بنفس نسبة الطلب، حتى لو خلص العرض.
create or replace function public.apply_discount()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    select s.discount_pct into new.discount_pct from public.order_settings s
    where s.id = 1 and s.discount_enabled and s.discount_from is not null and s.discount_to is not null
      and new.business_date between s.discount_from and s.discount_to;
    new.discount_pct := coalesce(new.discount_pct, 0);
  end if;
  new.discount := round(new.subtotal * new.discount_pct / 100, 3);
  new.subtotal := new.subtotal - new.discount;
  return new;
end $$;
revoke execute on function public.apply_discount() from public, anon, authenticated;
create trigger orders_discount before insert or update of subtotal on public.orders
  for each row execute function public.apply_discount();

-- صفحة متابعة الطلب: نفسها، ومعها الخصم
create or replace function public.get_order(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select public.get_order_base(p_token) || jsonb_build_object('courier_step', o.courier_step,
           'courier_ref', case when o.courier_step = 'on_the_way' then o.courier_ref end,
           'discount', o.discount, 'discount_pct', o.discount_pct)
  from public.orders o where o.tracking_token = p_token and length(p_token) = 32;
$$;
revoke execute on function public.get_order(text) from public;
grant execute on function public.get_order(text) to anon, authenticated;

-- العرض: 10% الأربعاء والخميس والجمعة
update public.order_settings set discount_enabled = true, discount_pct = 10, discount_from = '2026-12-30', discount_to = '2027-01-01' where id = 1;

select discount_enabled as "شغّال؟", discount_pct as "النسبة", discount_from as "من", discount_to as "إلى" from public.order_settings where id = 1;
