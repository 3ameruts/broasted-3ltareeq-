import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { position } from '../lib/geo';

// Admin: delivery fee by road distance. The tiers («أقل من … كم» → fee), the on/off switch, and a test box that
// works while it is still off, so the prices can be checked before customers see them.
type Row = { km: string; fee: string };
type Quote = { ok: boolean; error?: string; km?: number; fee?: number };
type Flash = (text: string, bad?: boolean) => void;
const WHY: Record<string, string> = {
  no_key: 'مفتاح الخدمة لسا مش محطوط بـ Supabase', no_road: 'ما قدرنا نحسب الطريق لهالمكان', too_far: 'أبعد من آخر شريحة',
  too_many: 'محاولات كثيرة، جرّب بعد شوي', not_admin: 'لازم تكون داخل بحساب الإدارة', bad_request: 'الموقع مش صحيح',
};

export default function DistancePanel({ flash }: { flash: Flash }) {
  const [on, setOn] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [saved, setSaved] = useState('');
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [point, setPoint] = useState('');
  const [results, setResults] = useState<{ name: string; text: string }[]>([]);

  useEffect(() => {
    supabase.from('order_settings').select('distance_enabled, distance_tiers').eq('id', 1).single().then(({ data, error }) => {
      if (error || !data) return setMissing(true);
      const r = (data.distance_tiers as { km: number; fee: number }[]).map(t => ({ km: String(t.km), fee: String(t.fee) }));
      setOn(data.distance_enabled); setRows(r); setSaved(JSON.stringify(r));
    });
    supabase.from('order_branches').select('id, name').order('id').then(({ data }) => setBranches(data ?? []));
  }, []);

  if (missing) return <section className="apanel"><h3>التوصيل حسب المسافة</h3><div className="apanel__body"><p>هالقسم مش مفعّل لسا (شغّل الملف 30 على Supabase).</p></div></section>;
  if (!rows) return null;

  const nums = rows.map(r => ({ km: r.km.trim() ? Number(r.km) : NaN, fee: r.fee.trim() ? Number(r.fee) : NaN }));
  const valid = nums.length > 0 && nums.every((n, i) => n.km > (i ? nums[i - 1].km : 0) && n.km <= 50 && n.fee >= 0 && n.fee <= 20);
  const dirty = JSON.stringify(rows) !== saved;
  const edit = (i: number, patch: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from('order_settings').update({ distance_tiers: nums }).eq('id', 1);
    setBusy(false);
    if (error) return flash(`ما تم الحفظ (${error.message})`, true);
    setSaved(JSON.stringify(rows)); flash('تم حفظ أسعار المسافات');
  };
  const toggle = async (v: boolean) => {
    if (v && !confirm('تشغّل حساب التوصيل بالمسافة للزباين؟')) return;
    const { error } = await supabase.from('order_settings').update({ distance_enabled: v }).eq('id', 1);
    if (error) return flash(`ما تم الحفظ (${error.message})`, true);
    setOn(v); flash(v ? 'التوصيل حسب المسافة شغّال' : 'التوصيل حسب المسافة متوقف، والأسعار حسب المناطق');
  };
  const useMine = () => position().then(p => setPoint(`${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}`), () => flash('ما قدرنا ناخذ موقعك', true));
  const m = point.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,،\s]\s*(-?\d+(?:\.\d+)?)\s*$/);
  const test = async () => {
    if (!m) return;
    setBusy(true); setResults([]);
    const out = await Promise.all(branches.map(async b => {
      const { data, error } = await supabase.functions.invoke('delivery-quote', { body: { branch_id: b.id, lat: Number(m[1]), lng: Number(m[2]), test: true } });
      const q = data as Quote | null;
      const text = error || !q ? 'الدالة ما ردّت (تأكد إنها منشورة، وإنك داخل بحساب الإدارة)'
        : q.ok ? `${q.km} كم ← ${q.fee!.toFixed(2)} د.أ` : `${WHY[q.error ?? ''] ?? 'صار خطأ'}${q.km ? ` (${q.km} كم)` : ''}`;
      return { name: b.name, text };
    }));
    setResults(out); setBusy(false);
  };

  return (
    <section className="apanel">
      <h3>التوصيل حسب المسافة</h3>
      <div className="apanel__body">
        <label className="acheck"><input type="checkbox" checked={on} onChange={e => toggle(e.target.checked)} /> شغّل حساب التوصيل حسب المسافة</label>
        <p className="afield__hint">لما يكون شغّال، كل زبون توصيل لازم يحدد مكانه (بالـ GPS أو على الخريطة)، والسعر بيطلع حسب مسافة الطريق. أسعار المناطق ما بتدخل بالحساب، واللي أبعد من آخر شريحة ما بيقدر يطلب من هالفرع.</p>

        <details className="asubpanel">
          <summary className="asub" style={{ cursor: 'pointer' }}><strong>أسعار المسافات ({rows.length})</strong></summary>
          {rows.map((r, i) => (
            <div className="arow" key={i}>
              <label className="afield"><span>أقل من (كم)</span><input dir="ltr" inputMode="decimal" value={r.km} onChange={e => edit(i, { km: e.target.value })} /></label>
              <label className="afield"><span>السعر (د.أ)</span><input dir="ltr" inputMode="decimal" value={r.fee} onChange={e => edit(i, { fee: e.target.value })} /></label>
              <button className="abtn abtn--small" onClick={() => setRows(rows.filter((_, j) => j !== i))} disabled={rows.length < 2}>احذف</button>
            </div>
          ))}
          {!valid && <p className="afield__err">كل مسافة لازم تكون أكبر من اللي قبلها، والسعر من 0 لـ 20.</p>}
          <div className="arow">
            <button className="abtn" onClick={() => setRows([...rows, { km: '', fee: '' }])} disabled={rows.length >= 40}>أضف شريحة</button>
            <button className="abtn abtn--primary" onClick={save} disabled={!dirty || !valid || busy}>احفظ الأسعار</button>
          </div>
        </details>

        <div className="asubpanel">
          <strong>جرّب قبل ما تشغّله</strong>
          <label className="afield"><span>الموقع (من خرائط جوجل: اضغط مطوّل على المكان وانسخ الرقمين)</span>
            <input dir="ltr" value={point} onChange={e => setPoint(e.target.value)} placeholder="32.5400, 35.8600" /></label>
          <div className="arow">
            <button className="abtn" onClick={useMine}>موقعي هسّا</button>
            <button className="abtn abtn--primary" onClick={test} disabled={!m || busy}>{busy ? 'بنحسب…' : 'احسب من الفروع'}</button>
          </div>
          {dirty && <p className="afield__hint">التجربة على آخر أسعار محفوظة.</p>}
          {results.map(r => <p key={r.name}><strong>{r.name}:</strong> {r.text}</p>)}
        </div>
      </div>
    </section>
  );
}
