-- إلغاء الطلب بعد تأكيده على الـ POS: لأي موظف كول سنتر (مش بس اللي أكّده) وللمدير.
-- شغّله مرة وحدة على مشروع broasted-orders. إعادة تشغيله ما بتأثر على إشي.
-- الطلب الجديد بيضل على قاعدته: بس اللي ماسكه أو المدير. والطلب اللي تم تسليمه ما بيتم إلغاؤه.

alter table public.orders add column if not exists cancelled_by text;            -- اسم اللي لغى الطلب
alter table public.orders add column if not exists cancelled_at timestamptz;

create or replace function public.cc_cancel(p_order uuid, p_reason text, p_block boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare o public.orders;
begin
  o := public.agent_order(p_order);
  if o.status not in ('new', 'accepted', 'ready') then
    return jsonb_build_object('ok', false, 'error', 'bad_status', 'status', o.status);
  end if;
  if o.status = 'new' and o.claimed_by is not null and o.claimed_by <> auth.uid() and not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'taken', 'name', o.claimed_name);
  end if;
  -- اسم اللي أكّد الطلب بيضل محفوظ، واسم اللي لغاه لحاله
  update public.orders set status = 'rejected', reject_reason = left(nullif(btrim(p_reason), ''), 120),
    claimed_by = coalesce(claimed_by, auth.uid()), claimed_name = coalesce(claimed_name, public.agent_name()), claimed_at = coalesce(claimed_at, now()),
    confirmed_name = case when o.status = 'new' then public.agent_name() else confirmed_name end,
    confirmed_at = case when o.status = 'new' then now() else confirmed_at end,
    cancelled_by = public.agent_name(), cancelled_at = now()
  where id = o.id and status = o.status;
  if not found then return jsonb_build_object('ok', false, 'error', 'bad_status'); end if;
  if p_block then
    insert into public.blocked_phones (phone, reason, branch_id, blocked_by)
    values (o.customer_phone, left(p_reason, 120), o.branch_id, auth.uid()) on conflict (phone) do nothing;
  end if;
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.cc_cancel(uuid, text, boolean) from public, anon;
grant execute on function public.cc_cancel(uuid, text, boolean) to authenticated;

select 'تم' as "الإلغاء بعد التأكيد";
