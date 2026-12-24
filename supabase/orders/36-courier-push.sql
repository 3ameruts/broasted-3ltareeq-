-- 36: إشعار الزبون لما الكابتن يستلم طلبه (لطلبات الموقع المربوطة بنظام التوصيل): «الكابتن استلم طلبك» بدل «السائق بالطريق».
-- بينفّذ من SQL Editor على broasted-orders بعد ملف 34. باقي الإشعارات نفسها، وإعادة تشغيله ما بتغيّر إشي.

create or replace function public.notify_order_push()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_url text; v_secret text; v_subs jsonb; v_title text; v_body text; v_branch text;
begin
  if new.status is not distinct from old.status or new.status not in ('accepted', 'ready', 'rejected') then return new; end if;
  select jsonb_agg(jsonb_build_object('endpoint', endpoint, 'keys', jsonb_build_object('p256dh', p256dh, 'auth', auth)))
    into v_subs from public.push_subscriptions where order_id = new.id;
  if v_subs is null then return new; end if;
  begin
    select function_url into v_url from public.push_config where id = 1;
    select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'push_hook_secret' limit 1;
    if v_url is null or v_secret is null then return new; end if;
    select name into v_branch from public.order_branches where id = new.branch_id;
    v_title := case new.status
      when 'accepted' then 'تم تأكيد طلبك #' || new.number || ' ✅'
      when 'ready' then case when new.courier_ref is not null then 'الكابتن استلم طلبك #' || new.number || ' 🛵' when new.type = 'delivery' then 'طلبك #' || new.number || ' طلع إلك 🛵' else 'طلبك #' || new.number || ' جاهز للاستلام 🍗' end
      else 'تم إلغاء طلبك #' || new.number end;
    v_body := case new.status
      when 'accepted' then 'طلبك عم يتحضّر بـ' || coalesce(v_branch, 'الفرع') || '.'
      when 'ready' then case when new.courier_ref is not null then 'رح يطلع قريب. افتح الصفحة وتابعه لحد ما يوصلك.' when new.type = 'delivery' then 'السائق بالطريق.' else 'تفضّل استلمه من ' || coalesce(v_branch, 'الفرع') || '.' end
      else coalesce(new.reject_reason, 'تواصل معنا لأي استفسار.') end;
    perform net.http_post(
      url := v_url,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', v_secret),
      body := jsonb_build_object('subscriptions', v_subs, 'title', v_title, 'body', v_body, 'url', '/order/?t=' || new.tracking_token, 'tag', new.id::text));
  exception when others then
    raise warning 'push not sent: %', sqlerrm;
  end;
  return new;
end $$;
revoke execute on function public.notify_order_push() from public, anon, authenticated;

select 'تم: إشعار استلام الكابتن' as "النتيجة";
