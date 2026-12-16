-- بروستد عالطريق: كل دينار = 100 نقطة. بيعتمد على 26. آمن تشغّله أكثر من مرة (الرصيد بيتضرب مرة وحدة بس).
-- النقاط اللي انكسبت على نظام «نقطة لكل دينار» بتتضرب بـ 100 عشان ما حدا يخسر، وكذلك أي مكافأة موجودة.

-- الحدود صارت أكبر (هدية الترحيب، الإضافة بالإيد، نقاط المكافأة)
alter table public.order_settings drop constraint if exists order_settings_loyalty_welcome_check;
alter table public.order_settings add constraint order_settings_loyalty_welcome_check check (loyalty_welcome between 0 and 100000);
alter table public.loyalty_rewards drop constraint if exists loyalty_rewards_points_check;
alter table public.loyalty_rewards add constraint loyalty_rewards_points_check check (points between 1 and 1000000);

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

-- التحويل: مرة وحدة بس (إذا المعدل لسا تحت 100)
do $$
declare r numeric;
begin
  select loyalty_rate into r from public.order_settings where id = 1;
  if r > 0 and r < 100 then
    update public.loyalty_ledger set points = round(points * 100 / r);
    update public.loyalty_rewards set points = least(round(points * 100 / r), 1000000);
    update public.order_settings set loyalty_rate = 100, loyalty_welcome = least(round(loyalty_welcome * 100 / r), 100000) where id = 1;
  end if;
end $$;

select loyalty_rate as "نقاط لكل دينار", (select coalesce(sum(points), 0) from public.loyalty_ledger) as "مجموع النقاط عند الزباين"
from public.order_settings where id = 1;
