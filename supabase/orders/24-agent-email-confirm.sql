-- 24: a call-center agent added by the admin is ready to sign in right away (no confirmation email needed).
-- شغّل هالملف من SQL Editor بـ Supabase مرة وحدة.
-- 1) admin_add_agent now also confirms the agent's email
-- 2) agents already added and still waiting for the email get confirmed now

create or replace function public.admin_add_agent(p_email text, p_name text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v uuid;
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 40 then return jsonb_build_object('ok', false, 'error', 'bad_name'); end if;
  select id into v from auth.users where lower(email) = lower(btrim(p_email));
  if v is null then return jsonb_build_object('ok', false, 'error', 'no_user'); end if;
  -- the admin vouches for this person: no confirmation email before the first sign-in
  update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where id = v;
  insert into public.call_center_agents (user_id, name) values (v, btrim(p_name))
  on conflict (user_id) do update set name = excluded.name, active = true;
  return jsonb_build_object('ok', true);
end $$;

update auth.users u set email_confirmed_at = now()
where u.email_confirmed_at is null and exists (select 1 from public.call_center_agents a where a.user_id = u.id);

select a.name as "الموظف", u.email as "الإيميل", u.email_confirmed_at is not null as "تم التأكيد"
from public.call_center_agents a join auth.users u on u.id = a.user_id order by a.name;
