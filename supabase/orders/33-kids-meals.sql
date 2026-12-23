-- 33: وجبة الأطفال بتصير وجبتين منفصلات (نجت / سكالوب)، فالزبون لازم يحدد شو بدو. السعر والمحتويات نفسهم.
-- بينفّذ مرة وحدة من SQL Editor، وإعادة تشغيله ما بتغيّر إشي. النسخة القديمة من المنيو بتنحفظ لحالها بـ «النسخ المحفوظة».
-- أرقام جديدة (kids-2 و kids-3) عشان سلة قديمة فيها «نجت أو سكالوب» ما تتحوّل لنوع ما اختاره الزبون.
update public.site_content s set content = jsonb_set(s.content, '{categories}', (
  select jsonb_agg(case when c->>'id' <> 'kids' then c else jsonb_set(c, '{items}', (
    select jsonb_agg(n.item order by i.ord, n.ord)
    from jsonb_array_elements(c->'items') with ordinality i(item, ord)
    cross join lateral (
      select i.item, 1 where i.item->>'id' <> 'kids-1'
      union all select i.item || '{"id":"kids-2","name":"وجبة نجت أطفال"}', 1 where i.item->>'id' = 'kids-1'
      union all select i.item || '{"id":"kids-3","name":"وجبة سكالوب أطفال"}', 2 where i.item->>'id' = 'kids-1'
    ) n(item, ord))) end order by k)
  from jsonb_array_elements(s.content->'categories') with ordinality x(c, k)))
where s.id = 1 and exists (select 1 from jsonb_array_elements(s.content->'categories') c, jsonb_array_elements(c->'items') i where c->>'id' = 'kids' and i->>'id' = 'kids-1');

select i->>'name' as "الوجبة", i->>'price' as "السعر", i->>'contents' as "المحتويات"
from public.site_content s, jsonb_array_elements(s.content->'categories') c, jsonb_array_elements(c->'items') i where s.id = 1 and c->>'id' = 'kids';
