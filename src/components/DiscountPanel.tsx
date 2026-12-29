import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { businessDate, discountPct, type DiscountRules } from '../order/discount';

type Rules = Required<DiscountRules>;

// Online discount: on/off, the percentage and the first and last day; it starts and stops by itself
export function DiscountPanel({ flash }: { flash: (text: string, bad?: boolean) => void }) {
  const [f, setF] = useState<Rules | null>(null);
  const [saved, setSaved] = useState<Rules | null>(null);
  const [bad, setBad] = useState(false);
  useEffect(() => {
    supabase.from('order_settings').select('discount_enabled, discount_pct, discount_from, discount_to').eq('id', 1).single().then(({ data, error }) => {
      if (error || !data) return setBad(true);
      const r = { ...data, discount_pct: Number(data.discount_pct) } as Rules;
      setF(r); setSaved(r);
    });
  }, []);
  if (bad) return <section className="apanel"><h3>خصم الأونلاين</h3><div className="apanel__body"><p>هالقسم مش مفعّل لسا. شغّل ملف 37-discount.sql على Supabase.</p></div></section>;
  if (!f || !saved) return <section className="apanel"><h3>خصم الأونلاين</h3><div className="apanel__body"><p>…</p></div></section>;
  const save = async () => {
    if (f.discount_enabled && (!(f.discount_pct > 0 && f.discount_pct <= 50) || !f.discount_from || !f.discount_to || f.discount_to < f.discount_from))
      return flash('اكتب نسبة بين 1 و 50، وتاريخ بداية ونهاية صحيح', true);
    const { data, error } = await supabase.from('order_settings').update({ ...f, discount_from: f.discount_from || null, discount_to: f.discount_to || null }).eq('id', 1).select('id');
    if (error || !data?.length) return flash('ما زبط الحفظ', true);
    setSaved(f); flash('تم حفظ الخصم');
  };
  const live = discountPct(saved) > 0;
  const later = !live && saved.discount_enabled && !!saved.discount_from && saved.discount_from > businessDate();
  return (
    <section className="apanel">
      <h3>خصم الأونلاين</h3>
      <div className="apanel__body">
        <div className="arow"><span className={'astate' + (live ? ' astate--live' : ' astate--ended')}>{live ? `شغّال ${saved.discount_pct}%` : later ? 'لسا ما بدأ' : 'موقّف'}</span></div>
        <label className="acheck"><input type="checkbox" checked={f.discount_enabled} onChange={e => setF({ ...f, discount_enabled: e.target.checked })} /> الخصم شغّال بالأيام المحددة</label>
        <div className="agrid">
          <label className="afield"><span className="afield__label">النسبة %</span><input type="number" min={1} max={50} value={f.discount_pct} onChange={e => setF({ ...f, discount_pct: Number(e.target.value) })} /><span className="afield__hint">على الأكل بس، بدون أجرة التوصيل</span></label>
          <label className="afield"><span className="afield__label">أول يوم</span><input type="date" value={f.discount_from ?? ''} onChange={e => setF({ ...f, discount_from: e.target.value })} /></label>
          <label className="afield"><span className="afield__label">آخر يوم</span><input type="date" value={f.discount_to ?? ''} onChange={e => setF({ ...f, discount_to: e.target.value })} /><span className="afield__hint">لحد ما يسكّر الطلب بعد نص الليل</span></label>
        </div>
        <div className="arow"><button className="abtn abtn--primary" onClick={save}>احفظ الخصم</button></div>
      </div>
    </section>
  );
}
