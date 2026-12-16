-- بروستد عالطريق: الكود مع الطلب حسب الدخول. بيعتمد على 26. آمن تشغّله أكثر من مرة.
-- 1) داخل من زمان (مسجّل دخول من زيارة قبل): بدو كود واتساب وقت الطلب.
-- 2) لسا داخل بكود (خلال 30 دقيقة، وما طلب بعده): بيطلب بدون كود ثاني.
-- 3) مش مسجّل: الكود وقت الطلب بيسجّله دخول، والنقاط بتنحسب على رقمه.
-- الحساب والنقاط بيضلوا ظاهرين للمسجّل دخول طول الوقت؛ الكود بس لتأكيد الطلب.
-- ملاحظة: هالملف بيعيد تعريف create_order من 26. إذا رجعت شغّلت 26، أعد تشغيل هالملف بعده.

-- دخول جديد: انعمل بكود خلال آخر 30 دقيقة، وما انطلب بالرقم ولا طلب من وقتها
create or replace function public.session_fresh(p_token text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.customer_sessions cs
    where cs.token_hash = public.session_hash(p_token) and cs.created_at > now() - interval '30 minutes'
      and not exists (select 1 from public.orders o where o.customer_phone = cs.phone and o.created_at >= cs.created_at));
$$;
revoke execute on function public.session_fresh(text) from public, anon, authenticated;

create or replace function public.create_order(p jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare g jsonb; r jsonb; s public.order_settings; v_phone text := public.normalize_phone(p->>'phone');
  v_sess text; v_minted text; v_key uuid; rw public.loyalty_rewards; v_rid int; v_bal int; o public.orders; v_spice text;
begin
  select * into s from public.order_settings where id = 1;
  begin v_key := (p->>'idempotency_key')::uuid; exception when others then v_key := null; end;
  v_sess := public.session_phone(p->>'session');

  -- مسجّل دخول برقم الطلب: إذا لسا داخل بكود (أول طلب بعده) ما في كود ثاني. الدخول القديم بدو كود جديد،
  -- إلا إذا «الدخول بيغني عن الكود» شغّال بالإعدادات.
  if v_sess is not null and v_sess = v_phone and p->>'device' is null and (s.remember_login or public.session_fresh(p->>'session')) then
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

-- من هون ورايح: الدخول القديم بدو كود مع الطلب (بتقدر ترجّعها من صفحة الأدمن)
update public.order_settings set remember_login = false where id = 1;

select remember_login as "الدخول القديم بيغني عن الكود؟" from public.order_settings where id = 1;
