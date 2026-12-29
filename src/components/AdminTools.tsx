import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Content } from '../lib/types';
import { DiscountPanel } from './DiscountPanel';

// Admin tab: ratings, loyalty points, site content versions (back up and restore), call center agents, and blocked phone numbers.
type Version = { id: number; saved_at: string; saved_by: string | null };
type Agent = { user_id: string; email: string; name: string; active: boolean; today: number };
type Blocked = { phone: string; reason: string | null; branch: string | null; blocked_by: string; blocked_at: string };
type Flash = (text: string, bad?: boolean) => void;

const when = (iso: string) => new Intl.DateTimeFormat('ar-JO-u-nu-latn', { timeZone: 'Asia/Amman', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
const missing = <section className="apanel"><div className="apanel__body"><p>هالقسم مش مفعّل لسا.</p></div></section>;

function download(name: string, data: unknown) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const stamp = () => new Date().toISOString().slice(0, 10);

export default function AdminTools({ flash, onRestore }: { flash: Flash; onRestore: (c: Content) => void }) {
  return (
    <>
      <Ratings />
      <DiscountPanel flash={flash} />
      <Loyalty flash={flash} />
      <Versions flash={flash} onRestore={onRestore} />
      <Agents flash={flash} />
      <BlockedPhones flash={flash} />
    </>
  );
}

type Summary = { branch_id: string; branch: string; ratings: number; average: number | null; five: number; low: number };
type RatingRow = { order_id: string; branch_id: string; order_number: number; order_type: string; stars: number; comment: string | null; created_at: string };

// customer ratings: each branch's average, then the latest ratings (the low ones first if you pick «الضعيفة»)
function Ratings() {
  const [days, setDays] = useState(30);
  const [sum, setSum] = useState<Summary[] | null>(null);
  const [rows, setRows] = useState<RatingRow[]>([]);
  const [filter, setFilter] = useState<'all' | 'low' | 'comments'>('all');
  const [bad, setBad] = useState(false);
  useEffect(() => {
    supabase.rpc('admin_rating_summary', { p_days: days }).then(({ data, error }) => (error ? setBad(true) : setSum((data ?? []) as Summary[])));
    const since = new Date(Date.now() - days * 86400000).toISOString();
    supabase.from('order_ratings').select('*').gte('created_at', since).order('created_at', { ascending: false }).limit(200)
      .then(({ data }) => setRows((data ?? []) as RatingRow[]));
  }, [days]);
  if (bad) return <section className="apanel"><h3>تقييمات الزباين</h3><div className="apanel__body"><p>هالقسم مش مفعّل لسا.</p></div></section>;
  const name = (id: string) => sum?.find(s => s.branch_id === id)?.branch ?? id;
  const shown = rows.filter(r => filter === 'all' || (filter === 'low' ? r.stars <= 2 : !!r.comment));
  const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);
  return (
    <section className="apanel">
      <h3>تقييمات الزباين</h3>
      <div className="apanel__body">
        <div className="arow">
          {[7, 30, 90].map(d => <button key={d} className={'abtn abtn--small' + (days === d ? ' abtn--primary' : '')} onClick={() => setDays(d)}>آخر {d} يوم</button>)}
        </div>
        {!sum ? <p>…</p> : (
          <ul className="aitems">
            {sum.map(s => (
              <li key={s.branch_id} className="aitem">
                <div className="aitem__head">
                  <strong>{s.branch}</strong>
                  {s.ratings ? <>
                    <span style={{ color: '#d99a00', fontSize: '1.1rem' }}>{stars(Math.round(Number(s.average)))}</span>
                    <b className="num">{Number(s.average).toFixed(1)}</b>
                    <span className="afield__hint">من {s.ratings} تقييم · 5 نجوم: {s.five}{s.low ? ` · ضعيفة: ${s.low}` : ''}</span>
                  </> : <span className="afield__hint">لسا ما في تقييمات</span>}
                </div>
              </li>
            ))}
          </ul>
        )}
        {rows.length > 0 && <>
          <div className="arow">
            {([['all', 'الكل'], ['low', 'الضعيفة (1–2)'], ['comments', 'اللي فيها تعليق']] as const).map(([k, l]) => (
              <button key={k} className={'abtn abtn--small' + (filter === k ? ' abtn--primary' : '')} onClick={() => setFilter(k)}>{l}</button>
            ))}
          </div>
          <details className="asubpanel" open={filter !== 'all'}>
            <summary className="asub" style={{ cursor: 'pointer' }}><strong>آخر التقييمات ({shown.length})</strong></summary>
            <ul className="aitems">
              {shown.map(r => (
                <li key={r.order_id} className="aitem">
                  <div className="aitem__head">
                    <span style={{ color: r.stars <= 2 ? '#b21017' : '#d99a00', fontSize: '1.1rem' }}>{stars(r.stars)}</span>
                    <strong>{name(r.branch_id)}</strong>
                    <span className="afield__hint">طلب #{r.order_number} · {r.order_type === 'delivery' ? 'توصيل' : 'استلام'} · {when(r.created_at)}</span>
                  </div>
                  {r.comment && <p>«{r.comment}»</p>}
                </li>
              ))}
            </ul>
          </details>
        </>}
      </div>
    </section>
  );
}

function Versions({ flash, onRestore }: { flash: Flash; onRestore: (c: Content) => void }) {
  const [list, setList] = useState<Version[] | null>(null);
  const [bad, setBad] = useState(false);
  useEffect(() => {
    supabase.from('site_content_history').select('id, saved_at, saved_by').order('id', { ascending: false }).limit(60)
      .then(({ data, error }) => (error ? setBad(true) : setList((data ?? []) as Version[])));
  }, []);
  const load = async (id: number) => {
    const { data, error } = await supabase.from('site_content_history').select('content').eq('id', id).single();
    if (error || !data) { flash('ما قدرنا نجيب النسخة', true); return null; }
    return data.content as Content;
  };
  const backupNow = async () => {
    const [c, s, b] = await Promise.all([
      supabase.from('site_content').select('content, updated_at').eq('id', 1).single(),
      supabase.from('order_settings').select('*').eq('id', 1).single(),
      supabase.from('order_branches').select('*').order('id'),
    ]);
    if (c.error) return flash('ما قدرنا ناخذ نسخة', true);
    download(`broasted-backup-${stamp()}.json`, { saved_at: new Date().toISOString(), site_content: c.data, order_settings: s.data, order_branches: b.data });
    flash('نزلت النسخة على جهازك. خزّنها بمكان آمن (Google Drive مثلاً).');
  };
  if (bad) return missing;
  return (
    <section className="apanel">
      <h3>النسخ الاحتياطي</h3>
      <div className="apanel__body">
        <div className="arow"><button className="abtn abtn--primary" onClick={backupNow}>نزّل نسخة كاملة على جهازي</button></div>
        {!list ? <p>…</p> : !list.length ? <p>لسا ما في نسخ.</p> : (
          <ul className="aitems">
            {list.map((v, i) => (
              <li key={v.id} className="aitem">
                <div className="aitem__head">
                  <strong>{when(v.saved_at)}</strong>
                  <span className="afield__hint">{v.saved_by ?? ''}{i === 0 ? ' · النسخة الحالية' : ''}</span>
                  <div className="aitem__move">
                    <button className="abtn abtn--small" onClick={async () => { const c = await load(v.id); if (c) download(`broasted-menu-${v.saved_at.slice(0, 10)}.json`, c); }}>نزّل</button>
                    {i > 0 && <button className="abtn abtn--small" onClick={async () => { const c = await load(v.id); if (c) { onRestore(c); flash('رجّعنا هالنسخة للوحة التحكم. راجعها واكبس «احفظ وانشر» لتطلع على الموقع.'); } }}>رجّع لهالنسخة</button>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Agents({ flash }: { flash: Flash }) {
  const [list, setList] = useState<Agent[] | null>(null);
  const [bad, setBad] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(() => {
    supabase.rpc('admin_agents').then(({ data, error }) => (error ? setBad(true) : setList((data ?? []) as Agent[])));
  }, []);
  useEffect(refresh, [refresh]);

  const add = async () => {
    const email = form.email.trim(), name = form.name.trim();
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) return flash('اكتب اسم وإيميل صحيح', true);
    setBusy(true);
    let note = '';
    // a new account is made by the Edge Function «admin-agent» (no confirmation email); an existing one is left as it is
    if (form.password) {
      if (form.password.length < 8) { setBusy(false); return flash('كلمة السر لازم تكون 8 أحرف أو أكثر', true); }
      const { data: made, error: bad } = await supabase.functions.invoke('admin-agent', { body: { email, password: form.password } });
      const m = made as { ok: boolean; created?: boolean; error?: string } | null;
      if (bad || !m?.ok) {
        setBusy(false);
        return flash(({ bad_email: 'الإيميل مش صحيح', weak_password: 'كلمة السر ضعيفة، اختار وحدة أصعب', bad_password: 'كلمة السر لازم تكون من 8 لـ 72 حرف', not_admin: 'لازم تكون داخل بحساب الإدارة' } as Record<string, string>)[m?.error ?? ''] ?? 'ما قدرنا نعمل الحساب، جرّب بعد شوي', true);
      }
      if (!m.created) note = ' (الحساب موجود من قبل، وكلمة السر ما تغيّرت)';
    }
    const { data, error } = await supabase.rpc('admin_add_agent', { p_email: email, p_name: name });
    setBusy(false);
    const r = data as { ok: boolean; error?: string } | null;
    if (error || !r?.ok) return flash(r?.error === 'no_user' ? `ما في حساب بهالإيميل. حط كلمة سر لنعمله${note}` : 'ما تمت الإضافة', true);
    setForm({ name: '', email: '', password: '' });
    flash(`تمت إضافة ${name} عالكول سنتر${note}`);
    refresh();
  };
  const update = async (a: Agent, patch: Partial<Agent>) => {
    const next = { ...a, ...patch };
    const { data, error } = await supabase.rpc('admin_update_agent', { p_user: a.user_id, p_name: next.name, p_active: next.active });
    if (error || !(data as { ok: boolean }).ok) return flash('ما تم الحفظ', true);
    flash(patch.active === false ? `تم إيقاف ${a.name}، وما بيقدر يدخل الكول سنتر` : patch.active ? `${a.name} رجع شغّال` : 'تم الحفظ');
    refresh();
  };

  if (bad) return missing;
  return (
    <section className="apanel">
      <h3>الكول سنتر (Agents)</h3>
      <div className="apanel__body">
        {!list ? <p>…</p> : (
          <ul className="aitems">
            {list.map(a => <AgentRow key={a.user_id} a={a} flash={flash} onSave={patch => update(a, patch)} />)}
          </ul>
        )}
        <div className="asubpanel">
          <p className="asub"><strong>ضيف Agent</strong></p>
          <div className="agrid">
            <label className="afield"><span className="afield__label">الاسم</span><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} maxLength={40} /></label>
            <label className="afield"><span className="afield__label">الإيميل</span><input dir="ltr" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
            <label className="afield"><span className="afield__label">كلمة سر (لحساب جديد)</span><input dir="ltr" type="password" autoComplete="new-password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label>
          </div>
          <div className="arow"><button className="abtn abtn--primary" onClick={add} disabled={busy}>{busy ? 'لحظة…' : 'ضيف'}</button></div>
        </div>
      </div>
    </section>
  );
}

function AgentRow({ a, flash, onSave }: { a: Agent; flash: Flash; onSave: (patch: Partial<Agent>) => void }) {
  const [name, setName] = useState(a.name);
  const [pw, setPw] = useState('');
  const setPassword = async () => {
    if (pw.length < 8) return flash('كلمة السر لازم تكون 8 أحرف أو أكثر', true);
    const { data, error } = await supabase.rpc('admin_set_agent_password', { p_user: a.user_id, p_password: pw });
    const r = data as { ok: boolean } | null;
    if (error || !r?.ok) return flash(error && /function|schema cache/i.test(error.message) ? 'شغّل ملف 25-agent-password.sql أول' : 'ما زبطت', true);
    setPw('');
    flash(`تم تغيير كلمة سر ${a.name}`);
  };
  return (
    <li className="aitem">
      <div className="aitem__head">
        <strong>{a.name}</strong>
        <span className={'astate' + (a.active ? ' astate--live' : ' astate--ended')}>{a.active ? 'شغّال' : 'موقوف'}</span>
        <span className="afield__hint" dir="ltr">{a.email}</span>
        <span className="afield__hint">أكّد اليوم: <b className="num">{a.today}</b></span>
      </div>
      <div className="arow">
        <label className="afield" style={{ flex: 1 }}><input value={name} onChange={e => setName(e.target.value)} maxLength={40} aria-label="الاسم" /></label>
        {name.trim() !== a.name && <button className="abtn abtn--small" onClick={() => onSave({ name: name.trim() })}>احفظ الاسم</button>}
        <button className={'abtn abtn--small' + (a.active ? ' abtn--danger' : '')} onClick={() => onSave({ active: !a.active })}>{a.active ? 'أوقفه' : 'رجّعه'}</button>
      </div>
      <div className="arow">
        <label className="afield" style={{ flex: 1 }}><input type="password" value={pw} onChange={e => setPw(e.target.value)} placeholder="كلمة سر جديدة (8 أحرف أو أكثر)" autoComplete="new-password" aria-label="كلمة سر جديدة" /></label>
        <button className="abtn abtn--small" disabled={!pw} onClick={setPassword}>غيّر كلمة السر</button>
      </div>
    </li>
  );
}

function BlockedPhones({ flash }: { flash: Flash }) {
  const [list, setList] = useState<Blocked[] | null>(null);
  const [bad, setBad] = useState(false);
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');
  const refresh = useCallback(() => {
    supabase.rpc('admin_blocked').then(({ data, error }) => (error ? setBad(true) : setList((data ?? []) as Blocked[])));
  }, []);
  useEffect(refresh, [refresh]);
  const setBlocked = async (p: string, blocked: boolean, why?: string) => {
    const { data, error } = await supabase.rpc('set_phone_blocked', { p_phone: p, p_blocked: blocked, p_reason: why || null });
    const r = data as { ok: boolean; error?: string } | null;
    if (error || !r?.ok) return flash(r?.error === 'bad_phone' ? 'الرقم مش صحيح' : 'ما زبطت', true);
    flash(blocked ? `تم حظر ${p}` : `تم فك الحظر عن ${p}`);
    if (blocked) { setPhone(''); setReason(''); }
    refresh();
  };
  if (bad) return missing;
  return (
    <section className="apanel">
      <h3>الأرقام المحظورة</h3>
      <div className="apanel__body">
        {!list ? <p>…</p> : !list.length ? <p>ما في أرقام محظورة.</p> : (
          <ul className="aitems">
            {list.map(b => (
              <li key={b.phone} className="aitem">
                <div className="aitem__head">
                  <strong className="num" dir="ltr">{b.phone}</strong>
                  <span>{b.reason ?? 'بدون سبب'}</span>
                  <div className="aitem__move"><button className="abtn abtn--small" onClick={() => setBlocked(b.phone, false)}>فك الحظر</button></div>
                </div>
                <p className="afield__hint">حظره {b.blocked_by}{b.branch ? ` · ${b.branch}` : ''} · {when(b.blocked_at)}</p>
              </li>
            ))}
          </ul>
        )}
        <div className="asubpanel">
          <p className="asub"><strong>احظر رقم</strong></p>
          <div className="agrid">
            <label className="afield"><span className="afield__label">الرقم</span><input dir="ltr" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="0791234567" /></label>
            <label className="afield"><span className="afield__label">السبب</span><input value={reason} onChange={e => setReason(e.target.value)} maxLength={120} /></label>
          </div>
          <div className="arow"><button className="abtn abtn--danger" onClick={() => setBlocked(phone, true, reason)} disabled={!phone.trim()}>احظر</button></div>
        </div>
      </div>
    </section>
  );
}

type LSettings = { enabled: boolean; rate: number; expiry_days: number; welcome: number; remember_login: boolean };
type LReward = { id: number; item_id: string; title: string; points: number; active: boolean; sort: number };
type LData = { settings: LSettings; rewards: LReward[]; stats: { members: number; logged_in: number; balance: number; earned_30: number; redeemed_30: number };
  top: { phone: string; name: string | null; points: number }[] };
type LRow = { kind: string; points: number; note: string | null; number: number | null; by: string | null; at: string };
type LCustomer = { ok: true; phone: string; name: string | null; since: string | null; member: boolean; points: number; devices: number; orders: number; history: LRow[] };
const KINDS: Record<string, string> = { earn: 'نقاط طلب', redeem: 'مكافأة', refund: 'رجعت المكافأة', reverse: 'تعديل طلب', adjust: 'بالإيد', expire: 'انتهت', welcome: 'ترحيب' };
const LERR: Record<string, string> = { bad_phone: 'الرقم مش صحيح', bad_points: 'عدد النقاط مش صحيح', bad_note: 'اكتب السبب', too_low: 'الرصيد ما بيكفي للخصم', no_points: 'ما في نقاط على الرقم القديم',
  bad_item: 'اختار صنف من المنيو', bad_title: 'اكتب اسم المكافأة', bad_value: 'في رقم مش صحيح', bad_days: 'عدد الأيام بين 1 و 365' };

// loyalty points: switch on/off, how many points per dinar, the rewards, and one customer's points
function Loyalty({ flash }: { flash: Flash }) {
  const [d, setD] = useState<LData | null>(null);
  const [bad, setBad] = useState(false);
  const [menu, setMenu] = useState<{ id: string; name: string; cat: string }[]>([]);
  const [form, setForm] = useState<LSettings | null>(null);
  const refresh = useCallback(() => {
    supabase.rpc('admin_loyalty').then(({ data, error }) => {
      if (error) return setBad(true);
      const x = data as LData; setD(x); setForm(f => f ?? { ...x.settings, rate: Number(x.settings.rate) });
    });
  }, []);
  useEffect(refresh, [refresh]);
  useEffect(() => {
    supabase.from('site_content').select('content').eq('id', 1).single().then(({ data }) => {
      const c = data?.content as Content | undefined;
      setMenu(c?.categories.flatMap(cat => cat.items.map(i => ({ id: i.id, name: i.name, cat: cat.name }))) ?? []);
    });
  }, []);
  const res = (data: unknown, error: unknown, ok: string) => {
    const r = data as { ok: boolean; error?: string } | null;
    if (error || !r?.ok) { flash(LERR[r?.error ?? ''] ?? 'ما زبطت', true); return false; }
    flash(ok); refresh(); return true;
  };
  if (bad) return <section className="apanel"><h3>نقاط الولاء</h3><div className="apanel__body"><p>هالقسم مش مفعّل لسا. شغّل ملف 26-loyalty.sql على Supabase.</p></div></section>;
  if (!d || !form) return <section className="apanel"><h3>نقاط الولاء</h3><div className="apanel__body"><p>…</p></div></section>;
  const saveSettings = async () => {
    const { data, error } = await supabase.rpc('admin_loyalty_settings', { p_enabled: form.enabled, p_rate: form.rate, p_expiry: form.expiry_days, p_welcome: form.welcome, p_remember: form.remember_login });
    res(data, error, form.enabled ? 'تم حفظ الإعدادات، والنقاط شغالة' : 'تم حفظ الإعدادات');
  };
  const num = (k: keyof LSettings) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: Number(e.target.value) });
  return (
    <section className="apanel">
      <h3>نقاط الولاء</h3>
      <div className="apanel__body">
        <div className="arow">
          <span className={'astate' + (d.settings.enabled ? ' astate--live' : ' astate--ended')}>{d.settings.enabled ? 'شغّالة' : 'موقّفة'}</span>
          <span className="afield__hint">حسابات: <b className="num">{d.stats.members}</b> · مسجّلين دخول: <b className="num">{d.stats.logged_in}</b> · نقاط عند الزباين: <b className="num">{d.stats.balance}</b> · آخر 30 يوم: النقاط الجديدة <b className="num">{d.stats.earned_30}</b>، والمكافآت المستعملة <b className="num">{d.stats.redeemed_30}</b></span>
        </div>

        <div className="asubpanel">
          <p className="asub"><strong>الإعدادات</strong></p>
          <label className="acheck"><input type="checkbox" checked={form.enabled} onChange={e => setForm({ ...form, enabled: e.target.checked })} /> النقاط شغّالة للزباين</label>
          <div className="agrid">
            <label className="afield"><span className="afield__label">نقاط لكل دينار</span><input type="number" min={0} max={100} step={1} value={form.rate} onChange={num('rate')} /><span className="afield__hint">على سعر الأكل بدون التوصيل</span></label>
            <label className="afield"><span className="afield__label">صلاحية النقاط (يوم)</span><input type="number" min={0} max={3650} value={form.expiry_days} onChange={num('expiry_days')} /><span className="afield__hint">من آخر حركة على الحساب. 0 = ما بتنتهي</span></label>
            <label className="afield"><span className="afield__label">هدية ترحيب (نقاط)</span><input type="number" min={0} max={100000} value={form.welcome} onChange={num('welcome')} /><span className="afield__hint">لأول دخول برقم جديد. 0 = بدون</span></label>
          </div>
          <label className="acheck"><input type="checkbox" checked={form.remember_login} onChange={e => setForm({ ...form, remember_login: e.target.checked })} /> الزبون المسجّل دخول من زمان ما بيحتاج كود مع الطلب</label>
          <span className="afield__hint">إذا مطفية: اللي لسا داخل بكود بيطلب بدون كود ثاني (أول طلب)، واللي داخل من زيارة قبل بدو كود وقت الطلب.</span>
          <div className="arow"><button className="abtn abtn--primary" onClick={saveSettings}>احفظ الإعدادات</button></div>
        </div>

        <Rewards rewards={d.rewards} menu={menu} onDone={res} />
        <CustomerPoints flash={flash} />
        <Backfill onDone={res} />

        {d.top.length > 0 && (
          <div className="asubpanel">
            <p className="asub"><strong>أعلى الأرصدة</strong></p>
            <ul className="aitems">
              {d.top.map(t => <li key={t.phone} className="aitem__head"><strong className="num" dir="ltr">{t.phone}</strong><span>{t.name ?? ''}</span><span className="aitem__move num">{t.points} نقطة</span></li>)}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

function Rewards({ rewards, menu, onDone }: { rewards: LReward[]; menu: { id: string; name: string; cat: string }[]; onDone: (data: unknown, error: unknown, ok: string) => boolean }) {
  const [item, setItem] = useState('');
  const [title, setTitle] = useState('');
  const [points, setPoints] = useState(25);
  const add = async () => {
    const { data, error } = await supabase.rpc('admin_reward_save', { p_id: null, p_item: item, p_title: title.trim(), p_points: points, p_active: true, p_sort: 0 });
    if (onDone(data, error, `تمت إضافة «${title.trim()}»`)) { setItem(''); setTitle(''); }
  };
  return (
    <div className="asubpanel">
      <p className="asub"><strong>المكافآت</strong> <span className="afield__hint">أصناف ببلاش مقابل نقاط. مكافأة وحدة بكل طلب.</span></p>
      {!rewards.length ? <p className="afield__hint">ما في مكافآت لسا. ضيف وحدة على الأقل قبل ما تشغّل النقاط.</p> : (
        <ul className="aitems">{rewards.map(r => <RewardEdit key={r.id} r={r} menu={menu} onDone={onDone} />)}</ul>
      )}
      <div className="agrid">
        <label className="afield"><span className="afield__label">الصنف</span>
          <select value={item} onChange={e => { setItem(e.target.value); const m = menu.find(x => x.id === e.target.value); if (m) setTitle(`${m.name.replace(/\s+/g, ' ').trim()} ببلاش`); }}>
            <option value="">اختار من المنيو…</option>
            {menu.map(m => <option key={m.id} value={m.id}>{m.cat} · {m.name}</option>)}
          </select>
        </label>
        <label className="afield"><span className="afield__label">اسم المكافأة للزبون</span><input value={title} onChange={e => setTitle(e.target.value)} maxLength={60} /></label>
        <label className="afield"><span className="afield__label">كم نقطة</span><input type="number" min={1} value={points} onChange={e => setPoints(Number(e.target.value))} /></label>
      </div>
      <div className="arow"><button className="abtn" onClick={add} disabled={!item || title.trim().length < 2 || points < 1}>+ ضيف المكافأة</button></div>
    </div>
  );
}

function RewardEdit({ r, menu, onDone }: { r: LReward; menu: { id: string; name: string }[]; onDone: (data: unknown, error: unknown, ok: string) => boolean }) {
  const [title, setTitle] = useState(r.title);
  const [points, setPoints] = useState(r.points);
  const changed = title.trim() !== r.title || points !== r.points;
  const save = async (active = r.active) => {
    const { data, error } = await supabase.rpc('admin_reward_save', { p_id: r.id, p_item: r.item_id, p_title: title.trim(), p_points: points, p_active: active, p_sort: r.sort });
    onDone(data, error, active === r.active ? 'تم حفظ المكافأة' : active ? 'تم تشغيل المكافأة' : 'تم إيقاف المكافأة');
  };
  const remove = async () => {
    if (!confirm(`تمسح «${r.title}»؟`)) return;
    const { data, error } = await supabase.rpc('admin_reward_delete', { p_id: r.id });
    onDone(data, error, 'تم مسح المكافأة');
  };
  return (
    <li className="aitem">
      <div className="aitem__head">
        <strong>{r.title}</strong>
        <span className={'astate' + (r.active ? ' astate--live' : ' astate--ended')}>{r.active ? 'ظاهرة' : 'موقّفة'}</span>
        <span className="afield__hint">{menu.find(m => m.id === r.item_id)?.name ?? 'صنف مش موجود بالمنيو'}</span>
      </div>
      <div className="arow">
        <label className="afield" style={{ flex: 2 }}><input value={title} onChange={e => setTitle(e.target.value)} maxLength={60} aria-label="اسم المكافأة" /></label>
        <label className="afield" style={{ flex: 1 }}><input type="number" min={1} value={points} onChange={e => setPoints(Number(e.target.value))} aria-label="النقاط" /></label>
        {changed && <button className="abtn abtn--small abtn--primary" onClick={() => save()}>احفظ</button>}
        <button className="abtn abtn--small" onClick={() => save(!r.active)}>{r.active ? 'أوقفها' : 'رجّعها'}</button>
        <button className="abtn abtn--small abtn--danger" onClick={remove}>امسح</button>
      </div>
    </li>
  );
}

// one customer: balance and history, add/take points with a reason, move points to a new number
function CustomerPoints({ flash }: { flash: Flash }) {
  const [phone, setPhone] = useState('');
  const [c, setC] = useState<LCustomer | null>(null);
  const [delta, setDelta] = useState(0);
  const [note, setNote] = useState('');
  const [to, setTo] = useState('');
  const look = async (p = phone) => {
    const { data, error } = await supabase.rpc('admin_customer', { p_phone: p });
    const r = data as LCustomer | { ok: false; error: string } | null;
    if (error || !r?.ok) { setC(null); return flash('الرقم مش صحيح', true); }
    setC(r);
  };
  const adjust = async () => {
    if (!c) return;
    const { data, error } = await supabase.rpc('admin_points_adjust', { p_phone: c.phone, p_points: delta, p_note: note.trim() });
    const r = data as { ok: boolean; error?: string; points?: number } | null;
    if (error || !r?.ok) return flash(LERR[r?.error ?? ''] ?? 'ما زبطت', true);
    flash(`تم. رصيده هلأ ${r.points} نقطة`); setDelta(0); setNote(''); look(c.phone);
  };
  const move = async () => {
    if (!c || !confirm(`تنقل كل نقاط ${c.phone} لـ ${to}؟`)) return;
    const { data, error } = await supabase.rpc('admin_points_move', { p_from: c.phone, p_to: to });
    const r = data as { ok: boolean; error?: string; points?: number } | null;
    if (error || !r?.ok) return flash(LERR[r?.error ?? ''] ?? 'ما زبطت', true);
    flash(`تم نقل ${r.points} نقطة`); setTo(''); look(c.phone);
  };
  return (
    <div className="asubpanel">
      <p className="asub"><strong>نقاط زبون</strong></p>
      <div className="arow">
        <label className="afield" style={{ flex: 1 }}><input dir="ltr" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} onKeyDown={e => e.key === 'Enter' && look()} placeholder="0791234567" aria-label="رقم الزبون" /></label>
        <button className="abtn" onClick={() => look()} disabled={!phone.trim()}>اعرض</button>
      </div>
      {c && (
        <>
          <p><strong className="num" dir="ltr">{c.phone}</strong> {c.name ? `· ${c.name}` : ''} · رصيده <strong className="num">{c.points}</strong> نقطة · <span className="num">{c.orders}</span> طلب مستلم{c.devices ? ` · مسجّل دخول على ${c.devices} جهاز` : ''}{!c.member ? ' · ما عنده حساب لسا' : ''}</p>
          {c.history.length > 0 && (
            <ul className="aitems">
              {c.history.map((h, i) => (
                <li key={i} className="aitem__head">
                  <span className="num" style={{ color: h.points > 0 ? '#17693a' : 'var(--red-deep)', fontWeight: 700 }}>{h.points > 0 ? '+' : ''}{h.points}</span>
                  <span>{KINDS[h.kind] ?? h.kind}{h.note ? `: ${h.note}` : ''}{h.number ? ` · طلب #${h.number}` : ''}{h.by ? ` · ${h.by}` : ''}</span>
                  <span className="afield__hint aitem__move">{when(h.at)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="agrid">
            <label className="afield"><span className="afield__label">زيد أو خصم نقاط</span><input type="number" value={delta} onChange={e => setDelta(Number(e.target.value))} /><span className="afield__hint">رقم بالسالب للخصم، مثلاً -10</span></label>
            <label className="afield"><span className="afield__label">السبب</span><input value={note} onChange={e => setNote(e.target.value)} maxLength={120} placeholder="تعويض عن تأخير…" /></label>
          </div>
          <div className="arow"><button className="abtn abtn--primary" onClick={adjust} disabled={!delta || note.trim().length < 2}>{delta < 0 ? 'اخصم' : 'زيد'} النقاط</button></div>
          {c.points > 0 && (
            <div className="arow">
              <label className="afield" style={{ flex: 1 }}><input dir="ltr" inputMode="tel" value={to} onChange={e => setTo(e.target.value)} placeholder="الرقم الجديد" aria-label="الرقم الجديد" /></label>
              <button className="abtn" onClick={move} disabled={!to.trim()}>انقل النقاط لرقم جديد</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// starting gift: points for orders already delivered in the last days (each order once only)
function Backfill({ onDone }: { onDone: (data: unknown, error: unknown, ok: string) => boolean }) {
  const [days, setDays] = useState(30);
  const run = async () => {
    if (!confirm(`نعطي نقاط على كل الطلبات اللي تم تسليمها آخر ${days} يوم؟ (كل طلب مرة وحدة بس)`)) return;
    const { data, error } = await supabase.rpc('admin_loyalty_backfill', { p_days: days });
    const r = data as { ok: boolean; orders?: number; points?: number } | null;
    onDone(data, error, `تم: ${r?.orders ?? 0} طلب، ${r?.points ?? 0} نقطة`);
  };
  return (
    <div className="asubpanel">
      <p className="asub"><strong>هدية البداية</strong> <span className="afield__hint">نقاط على الطلبات القديمة، عشان الزباين يلاقوا رصيد أول ما يدخلوا.</span></p>
      <div className="arow">
        <label className="afield"><span className="afield__label">آخر كم يوم</span><input type="number" min={1} max={365} value={days} onChange={e => setDays(Number(e.target.value))} /></label>
        <button className="abtn" style={{ alignSelf: 'end' }} onClick={run}>اعطي النقاط</button>
      </div>
    </div>
  );
}
