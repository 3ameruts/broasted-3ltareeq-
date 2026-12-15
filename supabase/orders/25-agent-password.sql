-- 25: الأدمن بيقدر يغيّر كلمة سر موظف الكول سنتر من صفحة الأدمن
-- (لما ينضاف نفس الإيميل مرتين، Supabase بيضل ماسك أول كلمة سر — هيك بنصلّحها)
create extension if not exists pgcrypto with schema extensions;

create or replace function public.admin_set_agent_password(p_user uuid, p_password text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if char_length(coalesce(p_password, '')) < 8 then return jsonb_build_object('ok', false, 'error', 'short'); end if;
  if not exists (select 1 from public.call_center_agents where user_id = p_user) then
    return jsonb_build_object('ok', false, 'error', 'not_agent');
  end if;
  update auth.users
     set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
         email_confirmed_at = coalesce(email_confirmed_at, now()),
         updated_at = now()
   where id = p_user;
  return jsonb_build_object('ok', found);
end $$;

revoke execute on function public.admin_set_agent_password(uuid, text) from public, anon;
grant execute on function public.admin_set_agent_password(uuid, text) to authenticated;

select 'تم' as "النتيجة";
