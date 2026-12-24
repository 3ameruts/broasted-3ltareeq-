import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Check, ChevronLeft, Gift, LogOut, Pencil, Star, Trash2, UserRound } from 'lucide-react';
import { KIND, dateAr, deleteAccount, fmt, logout, nextReward, orderPoints, pickReward, pickedReward, progress, pts, refreshMe, updateName, useAccount,
  type LedgerRow, type Me, type OrderPoints, type Reward } from '../account';
import { normPhone } from '../data';
import { PhoneCheck } from './PhoneCheck';
import { Sheet } from '../ui/drawer';
import { Button } from '../ui/button';
import { Field, Input } from '../ui/field';
import { cn } from '../ui/cn';

type ImageFor = (itemId: string) => string | undefined;

// header: the points (signed in) or «دخول» (loyalty on, signed out)
export function AccountPill({ loyalty, onOpen }: { loyalty: boolean; onOpen: () => void }) {
  const { account, me } = useAccount();
  if (!account && !loyalty) return null;
  const showPoints = !!account && (me?.enabled ?? loyalty);
  return (
    <button onClick={onOpen} aria-label={account ? (showPoints && me ? `حسابي، عندك ${fmt(me.points)} ${pts(me.points)}` : 'حسابي') : 'تسجيل الدخول'}
      className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-3 text-sm font-bold text-white transition-colors hover:bg-white/25 active:scale-[0.98]">
      {showPoints ? <><Star size={18} className="fill-mustard text-mustard" /><span className="num">{me ? fmt(me.points) : '…'}</span></>
        : account ? <UserRound size={20} /> : <><UserRound size={18} />دخول</>}
    </button>
  );
}

// the road-shaped progress bar: asphalt with the mustard line filling up to the next reward
function Road({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn('relative h-3.5 overflow-hidden rounded-full bg-white/15', className)} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      <div className="absolute inset-y-0 start-0 rounded-full bg-mustard transition-[width] duration-700 ease-out" style={{ width: `${value * 100}%` }} />
      <div className="absolute inset-x-2 top-1/2 h-0.5 -translate-y-1/2 bg-[repeating-linear-gradient(to_left,rgb(54_51_54/0.35)_0_10px,transparent_10px_18px)]" aria-hidden />
    </div>
  );
}

const goal = (m: Me) => {
  const next = nextReward(m);
  const ready = m.rewards.filter(r => r.points <= m.points);
  if (!m.rewards.length) return 'المكافآت جاية قريباً';
  if (!next) return `صار فيك تاخد أي مكافأة 🎉`;
  const left = next.points - m.points;
  return ready.length ? `معك مكافأة جاهزة · ضايلك ${fmt(left)} ${pts(left)} لـ${next.title}` : `ضايلك ${fmt(left)} ${pts(left)} لـ${next.title}`;
};

// menu: the points card (signed in) or a short invite (signed out)
export function PointsCard({ loyalty, rate, onOpen }: { loyalty: boolean; rate: number; onOpen: () => void }) {
  const { account, me } = useAccount();
  if (!loyalty) return null;
  if (!account) return (
    <button onClick={onOpen} className="mb-4 flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-start shadow-[0_0_0_2px_var(--color-line)] transition-transform active:scale-[0.99]">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-mustard/25"><Star size={22} className="fill-mustard text-mustard" /></span>
      <span className="min-w-0 flex-1">
        <b className="block">اجمع نقاط على كل طلب</b>
        <span className="text-sm text-soft">كل دينار = {rate === 1 ? 'نقطة' : `${fmt(rate)} ${pts(rate)}`}، وبدّلها بأكل ببلاش. سجّل دخول برقمك.</span>
      </span>
      <ChevronLeft size={20} className="shrink-0 text-soft" />
    </button>
  );
  if (!me?.enabled) return null;
  return (
    <button onClick={onOpen} className="mb-4 block w-full overflow-hidden rounded-3xl bg-asphalt p-4 text-start text-white transition-transform active:scale-[0.99]">
      <span className="flex items-center justify-between gap-3">
        <span>
          <span className="block text-sm text-white/70">{me.name ? `أهلين ${me.name.split(' ')[0]}، رصيدك` : 'رصيدك'}</span>
          <span className="flex items-baseline gap-1.5"><b className="num font-display text-4xl leading-tight text-mustard">{fmt(me.points)}</b><span className="font-bold">{pts(me.points)}</span></span>
        </span>
        <span className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-sm font-bold">المكافآت <ChevronLeft size={16} /></span>
      </span>
      <Road value={progress(me)} className="mt-3" />
      <span className="mt-2 block text-sm font-semibold text-white/85">{goal(me)}{me.pending > 0 && <> · <span className="num">+{fmt(me.pending)}</span> بالطريق</>}</span>
    </button>
  );
}

// «حسابي»: sign in, points, rewards, how it works, history, and the account itself
export function AccountSheet({ open, onClose, imageFor, contactPhone, canUse }: { open: boolean; onClose: () => void; imageFor?: ImageFor; contactPhone?: string; canUse?: boolean }) {
  const { account, me } = useAccount();
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [checking, setChecking] = useState(false);
  useEffect(() => { if (open && account) refreshMe(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => {
    const p = normPhone(phone);
    if (!p) return setPhoneError('رقم أردني، مثل 0791234567.');
    setPhoneError(''); setPhone(p); setChecking(true);
  };
  if (!account) return (
    <>
      <Sheet open={open && !checking} onOpenChange={x => !x && onClose()} title="حسابك برقم تلفونك"
        footer={<Button size="lg" className="w-full" onClick={start}>ابعتلي كود الدخول</Button>}>
        <div className="flex flex-col gap-4 pb-2">
          <ul className="flex flex-col gap-2 rounded-3xl bg-white p-4 text-sm shadow-[0_0_0_2px_var(--color-line)]">
            <li className="flex gap-2"><Star size={18} className="shrink-0 fill-mustard text-mustard" /> نقاط على كل طلب، وبتبدّلها بأكل ببلاش</li>
            <li className="flex gap-2"><Gift size={18} className="shrink-0 text-brand-deep" /> مكافآتك ورصيدك بمكان واحد</li>
            <li className="flex gap-2"><Check size={18} className="shrink-0 text-emerald-600" /> بدون كلمة سر: بنبعتلك كود، وبتضل مسجّل على هالتلفون</li>
          </ul>
          <Field id="acc-phone" label="رقم الجوال" error={phoneError}>
            <Input id="acc-phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className="text-right" placeholder="07XXXXXXXX"
              value={phone} onChange={e => setPhone(e.target.value)} onKeyDown={e => e.key === 'Enter' && start()} invalid={!!phoneError} maxLength={16} />
          </Field>
          <p className="text-xs text-soft">طلبت قبل هيك؟ حسابك جاهز على رقمك، ونقاطك بتطلعلك أول ما تدخل.</p>
        </div>
      </Sheet>
      <PhoneCheck open={open && checking} phone={phone} contactPhone={contactPhone} login onClose={() => setChecking(false)}
        onVerified={() => { setChecking(false); refreshMe().then(m => toast.success(m?.name ? `أهلين ${m.name.split(' ')[0]}! تم تسجيل الدخول` : 'تم تسجيل الدخول')); }} />
    </>
  );

  return (
    <Sheet open={open} onOpenChange={x => !x && onClose()} title="حسابي">
      {!me ? <div className="flex flex-col gap-3 pb-4">{[0, 1, 2].map(i => <div key={i} className="h-24 animate-pulse rounded-3xl bg-white" />)}</div>
        : <AccountBody me={me} imageFor={imageFor} canUse={canUse} onUsed={onClose} />}
    </Sheet>
  );
}

function AccountBody({ me, imageFor, canUse, onUsed }: { me: Me; imageFor?: ImageFor; canUse?: boolean; onUsed: () => void }) {
  const [tab, setTab] = useState<'rewards' | 'history'>('rewards');
  const picked = pickedReward();
  return (
    <div className="flex flex-col gap-5 pb-4">
      <div className="overflow-hidden rounded-3xl bg-asphalt text-white">
        <div className="p-5">
          <p className="text-sm text-white/70">{me.enabled ? 'رصيد نقاطك' : 'حسابك'}</p>
          {me.enabled ? (
            <>
              <p className="flex items-baseline gap-2"><b className="num font-display text-6xl leading-none text-mustard">{fmt(me.points)}</b><span className="text-lg font-bold">{pts(me.points)}</span></p>
              <Road value={progress(me)} className="mt-4" />
              <p className="mt-2 text-sm font-semibold text-white/85">{goal(me)}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
                {me.pending > 0 && <span className="rounded-full bg-mustard px-2.5 py-1 text-ink"><span className="num">+{fmt(me.pending)}</span> بالطريق لما يوصلك طلبك</span>}
                {me.expires_at && <span className="rounded-full bg-white/10 px-2.5 py-1">صالحة لحد {dateAr(me.expires_at)}</span>}
                <span className="rounded-full bg-white/10 px-2.5 py-1">كسبت <span className="num">{fmt(me.earned)}</span> {pts(me.earned)} لهلأ</span>
              </div>
            </>
          ) : <p className="mt-1 font-bold">برنامج النقاط رح يبلّش قريباً، وحسابك جاهز.</p>}
        </div>
        <div className="relative h-4 bg-asphalt" aria-hidden>
          <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 bg-[repeating-linear-gradient(to_left,var(--color-mustard)_0_28px,transparent_28px_48px)]" />
        </div>
      </div>

      {me.enabled && (
        <>
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-white p-1 shadow-[0_0_0_2px_var(--color-line)]" role="tablist">
            {([['rewards', 'المكافآت'], ['history', 'حركات النقاط']] as const).map(([v, l]) => (
              <button key={v} role="tab" aria-selected={tab === v} onClick={() => setTab(v)}
                className={cn('h-10 rounded-xl text-sm font-bold transition-colors', tab === v ? 'bg-asphalt text-white' : 'text-ink')}>{l}</button>
            ))}
          </div>
          {tab === 'rewards' ? (
            <section className="flex flex-col gap-3">
              {!me.rewards.length && <p className="rounded-2xl bg-white px-4 py-3 text-sm text-soft shadow-[0_0_0_2px_var(--color-line)]">المكافآت جاية قريباً. نقاطك محفوظة لحد ما تنزل.</p>}
              {[...me.rewards].sort((a, b) => a.points - b.points).map(r => (
                <RewardRow key={r.id} r={r} points={me.points} image={imageFor?.(r.item_id)} picked={picked === r.id} canUse={canUse}
                  onUse={() => { pickReward(r.id); toast.success(`تم اختيار ${r.title}. بتوصلك ببلاش مع طلبك الجاي`, { duration: 3000 }); onUsed(); }}
                  onCancel={() => pickReward(null)} />
              ))}
              <HowItWorks me={me} />
            </section>
          ) : <History rows={me.history} />}
        </>
      )}

      <AccountSettings me={me} />
    </div>
  );
}

function RewardRow({ r, points, image, picked, canUse, onUse, onCancel }: { r: Reward; points: number; image?: string; picked: boolean; canUse?: boolean; onUse: () => void; onCancel: () => void }) {
  const ready = points >= r.points;
  const left = r.points - points;
  return (
    <div className={cn('flex items-center gap-3 rounded-3xl bg-white p-3 shadow-[0_0_0_2px_var(--color-line)]', picked && 'shadow-[0_0_0_2px_var(--color-brand-deep)]', !ready && 'opacity-90')}>
      <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-paper">
        {image ? <img src={image} alt="" className="size-full object-cover" loading="lazy" /> : <Gift size={28} className="m-auto mt-4 text-brand-deep" />}
        {!ready && <div className="absolute inset-0 bg-white/40" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-bold leading-snug">{r.title}</p>
        <p className="mt-0.5 flex items-center gap-1 text-sm font-bold text-brand-deep"><Star size={14} className="fill-mustard text-mustard" /><span className="num">{fmt(r.points)}</span> {pts(r.points)}</p>
        {!ready && (
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper"><div className="h-full rounded-full bg-mustard" style={{ width: `${Math.max(4, (points / r.points) * 100)}%` }} /></div>
            <span className="shrink-0 text-xs text-soft">ضايلك <span className="num">{fmt(left)}</span></span>
          </div>
        )}
      </div>
      {ready && (picked
        ? <button onClick={onCancel} className="flex h-10 shrink-0 items-center gap-1 rounded-xl bg-brand-deep/10 px-3 text-sm font-bold text-brand-deep"><Check size={16} />مختارة</button>
        : canUse !== false && <Button size="sm" onClick={onUse}>استعملها</Button>)}
    </div>
  );
}

function HowItWorks({ me }: { me: Me }) {
  const steps = [
    ['اطلب', `كل دينار من سعر الأكل = ${me.rate === 1 ? 'نقطة' : `${fmt(me.rate)} ${pts(me.rate)}`}`],
    ['اجمع', 'النقاط بتوصل لرصيدك لما تستلم طلبك'],
    ['كُل ببلاش', 'اختار مكافأتك وبتوصلك مع طلبك الجاي'],
  ];
  return (
    <details className="group rounded-3xl bg-white p-4 shadow-[0_0_0_2px_var(--color-line)]">
      <summary className="flex cursor-pointer list-none items-center justify-between font-bold">كيف بتشتغل النقاط؟<ChevronLeft size={18} className="transition-transform group-open:-rotate-90" /></summary>
      <ol className="mt-3 flex flex-col gap-3">
        {steps.map(([t, d], i) => (
          <li key={t} className="flex gap-3">
            <span className="num grid size-8 shrink-0 place-items-center rounded-full bg-mustard font-bold text-ink">{i + 1}</span>
            <span><b>{t}</b><span className="block text-sm text-soft">{d}</span></span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-soft">مكافأة وحدة بكل طلب، ومعها أكل بالطلب.{me.expiry_days ? ` النقاط بتضل صالحة ${me.expiry_days} يوم من آخر طلب.` : ''} إذا تم إلغاء طلب فيه مكافأة، نقاطها بترجعلك.</p>
    </details>
  );
}

function History({ rows }: { rows: LedgerRow[] }) {
  if (!rows.length) return <p className="rounded-2xl bg-white px-4 py-6 text-center text-sm text-soft shadow-[0_0_0_2px_var(--color-line)]">لسا ما في حركات. أول طلب بيوصلك بيبلّش رصيدك.</p>;
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-white shadow-[0_0_0_2px_var(--color-line)]">
      {rows.map((h, i) => {
        const plus = h.points > 0;
        const title = h.kind === 'redeem' || h.kind === 'refund' ? `${KIND[h.kind]}${h.note ? `: ${h.note}` : ''}` : h.kind === 'adjust' && h.note ? h.note : KIND[h.kind];
        return (
          <li key={i} className="flex items-center gap-3 px-4 py-3">
            <span className={cn('grid size-9 shrink-0 place-items-center rounded-full', plus ? 'bg-emerald-50 text-emerald-700' : 'bg-brand/10 text-brand-deep')}>
              {h.kind === 'redeem' ? <Gift size={18} /> : <Star size={18} className={plus ? 'fill-current' : ''} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{title}</span>
              <span className="block text-xs text-soft">{h.number ? <>طلب <span className="num">#{h.number}</span> · </> : null}{dateAr(h.at, true)}</span>
            </span>
            <b className={cn('num shrink-0', plus ? 'text-emerald-700' : 'text-brand-deep')}>{plus ? '+' : '−'}{fmt(Math.abs(h.points))}</b>
          </li>
        );
      })}
    </ul>
  );
}

function AccountSettings({ me }: { me: Me }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(me.name ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (name.trim().length < 2) return toast.error('اكتب اسمك.');
    setBusy(true); const ok = await updateName(name.trim()); setBusy(false);
    if (ok) { setEditing(false); toast.success('تم حفظ الاسم'); } else toast.error('ما زبط، جرّب مرة ثانية.');
  };
  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-white p-4 shadow-[0_0_0_2px_var(--color-line)]">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-paper"><UserRound size={22} /></span>
        <div className="min-w-0 flex-1">
          {editing ? (
            <div className="flex gap-2">
              <Input value={name} onChange={e => setName(e.target.value)} maxLength={60} aria-label="الاسم" autoFocus className="h-11" />
              <Button size="sm" className="h-11" onClick={save} disabled={busy}>حفظ</Button>
            </div>
          ) : (
            <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 font-bold">{me.name || 'ضيف اسمك'}<Pencil size={14} className="text-soft" /></button>
          )}
          <p className="text-sm text-soft"><span className="num" dir="ltr">{me.phone}</span> · معنا من {dateAr(me.since)}{me.orders ? <> · <span className="num">{me.orders}</span> طلب</> : null}</p>
        </div>
      </div>
      <div className="flex flex-col gap-2 border-t border-line pt-3">
        <Button variant="outline" onClick={() => logout().then(() => toast('تم تسجيل الخروج'))}><LogOut size={18} /> تسجيل خروج</Button>
        {me.devices > 1 && (
          <button className="text-sm font-bold text-soft underline" onClick={() => logout(true).then(() => toast('تم تسجيل الخروج من كل الأجهزة'))}>
            اطلع من كل الأجهزة (<span className="num">{me.devices}</span>)
          </button>
        )}
        {!confirmDelete ? (
          <button className="flex items-center justify-center gap-1 text-sm font-bold text-soft" onClick={() => setConfirmDelete(true)}><Trash2 size={14} /> احذف حسابي</button>
        ) : (
          <div className="flex flex-col gap-2 rounded-2xl bg-brand/5 p-3" role="alert">
            <p className="text-sm font-bold text-brand-deep">متأكد؟ رح يتم مسح نقاطك ({fmt(me.points)}) واسمك، وما بترجع.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button size="sm" onClick={async () => { setBusy(true); const ok = await deleteAccount(); setBusy(false); toast(ok ? 'تم حذف حسابك' : 'ما زبط، جرّب مرة ثانية.'); }} disabled={busy}>آه، احذفه</Button>
              <Button size="sm" variant="outline" onClick={() => setConfirmDelete(false)}>لا، رجوع</Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// tracking page: points on this order (on the way / added), the reward used, a refund if it was cancelled
export function OrderPointsCard({ token, status, onOpen }: { token: string; status: string; onOpen: () => void }) {
  const [p, setP] = useState<OrderPoints | null>(null);
  const { account } = useAccount();
  useEffect(() => {
    let stop = false;
    orderPoints(token).then(r => { if (!stop) { setP(r); if (r?.state === 'added' && account) refreshMe(); } });
    return () => { stop = true; };
  }, [token, status]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p?.enabled || (p.points <= 0 && !p.reward)) return null;
  return (
    <div className="flex flex-col gap-2 rounded-3xl bg-asphalt p-4 text-white">
      {p.points > 0 && p.state !== 'none' && (
        <p className="flex items-center gap-3">
          <span className={cn('grid size-10 shrink-0 place-items-center rounded-full', p.state === 'added' ? 'bg-mustard text-ink' : 'bg-white/10 text-mustard')}><Star size={20} className="fill-current" /></span>
          <span>{p.state === 'added'
            ? <><b>تم إضافة <span className="num">{fmt(p.points)}</span> {pts(p.points)} لرصيدك</b> 🎉</>
            : <><b>رح تكسب <span className="num">{fmt(p.points)}</span> {pts(p.points)}</b><span className="block text-sm text-white/75">بتوصل لرصيدك لما تستلم طلبك</span></>}</span>
        </p>
      )}
      {p.reward && (
        <p className="flex items-center gap-3 text-sm">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 text-mustard"><Gift size={20} /></span>
          <span>{p.refunded ? <>تم إلغاء الطلب، ورجعتلك نقاط مكافأة <b>{p.reward}</b></> : <>استعملت مكافأة: <b>{p.reward}</b></>}</span>
        </p>
      )}
      <button onClick={onOpen} className="mt-1 flex h-10 items-center justify-center gap-1 rounded-xl bg-white/10 text-sm font-bold">
        {account ? 'شوف رصيدك والمكافآت' : 'سجّل دخول وشوف نقاطك'} <ChevronLeft size={16} />
      </button>
    </div>
  );
}

