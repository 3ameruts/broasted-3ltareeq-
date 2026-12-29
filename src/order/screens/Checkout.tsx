import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Banknote, Gift, History, LocateFixed, MapPin, Smartphone, Star } from 'lucide-react';
import { spiceLabel, usePersisted, type Cart } from '../cart';
import { createOrder, deliveryQuote, ERRORS, imgUrl, latestOrder, money, normPhone, rememberOrder, zoneFee, type OrderPayload, type Quote, type Settings, type Zone } from '../data';
import { afterDiscount, discountOf, pctText, useDiscount } from '../discount';
import { fmt, openAccount, pickReward, pickedReward, pts, refreshMe, useAccount } from '../account';
import { fixedSpice } from '../spice';
import type { Content } from '../../lib/types';
import { PhoneCheck } from './PhoneCheck';
import { ZonePicker } from './ZonePicker';
import type { Mode } from './BranchPicker';
import { Button } from '../ui/button';
import { Field, Input, Textarea } from '../ui/field';
import { cn } from '../ui/cn';
import { position } from '../../lib/geo';
import { session, uid } from '../ui/browser';

type Customer = { name: string; phone: string; area: string; street: string; building: string; floor: string; landmark: string };
const LAST_PLACE = 'broasted-order-place-v1';
const MapPicker = lazy(() => import('./MapPin'));
const IRBID = { lat: 32.5400, lng: 35.8600 };
const EMPTY: Customer = { name: '', phone: '', area: '', street: '', building: '', floor: '', landmark: '' };
const ATTEMPT = 'broasted-order-attempt-v1';
const phoneOk = (p: string) => /^07[789]\d{7}$/.test(p.replace(/\D/g, '').replace(/^(00962|962)/, '0').replace(/^7/, '07'));

// Checkout: details, address (manual, location optional), pay at receipt. One idempotency key per attempt,
// kept until the order is confirmed, so a double tap or a retry after a dropped connection never makes two orders.
export function Checkout({ cart, branchId, branchName, mode, onModeChange, onBack, onPlaced, onTrack, onUnavailable, contactPhone, requireOtp, zones = [], content, settings, unavailable, branchPoint = IRBID }: {
  cart: Cart; branchId: string; branchName: string; mode: Mode; onModeChange: (m: Mode) => void; onBack: () => void;
  onPlaced: (token: string) => void; onTrack: (token: string) => void; onUnavailable: (names: string[]) => void; contactPhone: string; requireOtp?: boolean;
  zones?: Zone[]; content: Content; settings: Settings; unavailable: (itemId: string) => boolean; branchPoint?: { lat: number; lng: number };
}) {
  const [c, setC] = usePersisted<Customer>('broasted-order-customer-v1', EMPTY);
  // signed in: the number and name come from the account, the login stands in for the WhatsApp code, and the points can be used
  const { account, me } = useAccount();
  useEffect(() => { if (account) setC(p => ({ ...p, phone: p.phone || account.phone, name: p.name || account.name || '' })); }, [account?.phone]); // eslint-disable-line react-hooks/exhaustive-deps
  const samePhone = !!account && normPhone(c.phone) === account.phone;
  const loyalty = !!settings.loyalty_enabled && me?.enabled !== false;
  const pct = useDiscount();
  const off = discountOf(cart.total, pct);
  const food = afterDiscount(cart.total, pct);
  const earn = loyalty ? Math.floor(Math.round(food * Number(settings.loyalty_rate ?? 1) * 100) / 100) : 0;
  const [rewardId, setRewardId] = useState<number | null>(pickedReward);
  const [rewardSpice, setRewardSpice] = useState<'regular' | 'hot'>('regular');
  const itemOf = (id: string) => { for (const cat of content.categories) { const i = cat.items.find(x => x.id === id); if (i) return { item: i, cat }; } return null; };
  const rewards = loyalty && samePhone && me ? [...me.rewards].sort((a, b) => a.points - b.points) : [];
  const reward = rewards.find(r => r.id === rewardId && me!.points >= r.points && !unavailable(r.item_id)) ?? null;
  const rewardItem = reward ? itemOf(reward.item_id) : null;
  const rewardFixed = rewardItem ? fixedSpice(rewardItem.item.name) : null;
  const rewardAsks = !!rewardItem && (settings.spice_categories ?? []).includes(rewardItem.cat.id);
  const choose = (id: number | null) => { setRewardId(id); pickReward(id); };
  const [note, setNote] = useState('');
  const [pay, setPay] = useState<'cash' | 'cliq'>('cash');
  const [change, setChange] = useState<number | null>(null);
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [locState, setLocState] = useState<'idle' | 'busy' | 'error'>('idle');
  const [errors, setErrors] = useState<Partial<Record<keyof Customer, string>>>({});
  const [state, setState] = useState<'idle' | 'sending' | 'checking' | 'failed'>('idle');
  const [message, setMessage] = useState('');
  const [checking, setChecking] = useState(false);
  // the WhatsApp code gives a pass for ONE order (15 minutes); nothing is remembered between orders
  const pass = useRef<{ phone: string; device: string } | null>(null);
  const [openToken, setOpenToken] = useState<string | null>(null);
  // delivery area from the branch's list (fee shown now), or «منطقتي مش بالقائمة» (fee by phone)
  // by distance (switched on by the admin): the place is needed, and the old area prices are not used at all
  const byDistance = mode === 'delivery' && !!settings.distance_enabled;
  const hasZones = mode === 'delivery' && zones.length > 0 && !byDistance;
  const [zone, setZone] = useState<Zone | null>(() => zones.find(z => z.name === c.area) ?? null);
  const [notListed, setNotListed] = useState(false);
  // with the place on the map, only the area has to be written
  const shortAddress = byDistance && !!settings.short_address;
  const [quote, setQuote] = useState<Quote | 'too_far' | 'failed' | null>(null);
  const [mapAt, setMapAt] = useState<{ lat: number; lng: number; exact: boolean; why?: string } | null>(null);
  // the place of the last order from this device: one tap for a customer who orders home again
  const [lastPlace] = usePersisted<{ lat: number; lng: number; area: string } | null>(LAST_PLACE, null);
  const known = useMemo(() => content.branches.map(b => ({ name: b.name.replace('فرع ', ''), kind: 1, lat: b.lat, lng: b.lng })), [content.branches]);
  const [placeError, setPlaceError] = useState('');
  const quoted = byDistance && quote && typeof quote === 'object' ? quote : null;
  const askArea = hasZones && !notListed;
  const picked = askArea ? zone : null;
  const fee = quoted ? quoted.fee : picked && picked.fee_max == null ? picked.fee : null;  // a from–to area is confirmed by phone
  const total = food + (fee ?? 0);
  const topRef = useRef<HTMLDivElement>(null);
  useEffect(() => { topRef.current?.scrollIntoView(); }, []);
  const set = (k: keyof Customer) => (e: React.ChangeEvent<HTMLInputElement>) => setC(p => ({ ...p, [k]: e.target.value }));

  // price the place; the order can still go through when the service does not answer (the branch gets the place with it)
  const place = async (p: { lat: number; lng: number }) => {
    setMapAt(null); setPlaceError(''); setLocState('busy');
    const q = await deliveryQuote(branchId, p);
    setQuote(q); setLoc(p); setLocState('idle');
  };
  const openMap = (why?: string, p?: { lat: number; lng: number }) => setMapAt({ ...(p ?? branchPoint), exact: false, why });
  const shareLocation = () => {
    setLocState('busy');
    position(byDistance ? 10000 : 15000).then(({ lat, lng, accuracy }) => {
      const p = { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
      if (!byDistance) { setLoc(p); setLocState('idle'); return; }
      // a computer or a weak signal can be far off: the customer puts the pin on the right place
      if (accuracy > 200) { setLocState('idle'); openMap('هاد موقعك بالتقريب. حرّك الخريطة لبيتك بالزبط.', p); return; }
      void place(p);
    }, () => { if (byDistance) { setLocState('idle'); openMap('تلفونك ما أعطانا موقعك، مش مشكلة. ابحث عن منطقتك، أو اكبس على بيتك بالخريطة.'); } else setLocState('error'); });
  };

  const validate = () => {
    const e: typeof errors = {};
    if (c.name.trim().length < 2) e.name = 'اكتب اسمك.';
    if (!phoneOk(c.phone)) e.phone = 'رقم أردني، مثل 0791234567.';
    if (mode === 'delivery') {
      if (askArea) { if (!zone) e.area = 'اختار منطقتك من القائمة، أو اكبس «منطقتي مش بالقائمة».'; }
      else if (!c.area.trim()) e.area = 'اكتب المنطقة أو الحي.';
      if (!shortAddress && !c.street.trim()) e.street = 'اكتب الشارع.';
      if (!shortAddress && !c.building.trim()) e.building = 'اكتب رقم أو اسم البناية.';
    }
    setErrors(e);
    const noPlace = byDistance && (!loc || quote === 'too_far');
    setPlaceError(byDistance && !loc ? 'حدّد مكان التوصيل عشان نحسب السعر.' : '');
    const first = e.name || e.phone ? Object.keys(e)[0] : noPlace ? 'place' : Object.keys(e)[0];
    if (first) document.getElementById('f-' + first)?.focus();
    return !first;
  };

  // the phone still has an order that wasn't received: say which one, and link to it
  const openOrderText = (r: { number?: number; branch?: string; status?: string }) =>
    `عندك طلب #${r.number} من ${r.branch ?? 'الفرع'} لسا ${r.status === 'new' ? 'قيد المراجعة' : 'ما تم استلامه'}. ما بتقدر تطلب طلب ثاني لحد ما يخلص، ولأي تعديل تواصل معنا على الرقم`;
  const showOpenOrder = (r: { number?: number; branch?: string; status?: string }) => {
    setChecking(false); setState('idle');
    setOpenToken(latestOrder(c.phone)?.token ?? null);
    setMessage(r.number ? openOrderText(r) : ERRORS.open_order);
  };
  const submit = async () => {
    if (state === 'sending' || state === 'checking' || !validate()) return;
    // every order is confirmed with a WhatsApp code to the number on it
    const myPass = pass.current && pass.current.phone === normPhone(c.phone) ? pass.current.device : undefined;
    // signed in with this number: try without a code; the database asks for one if the login is from an earlier visit
    if (requireOtp && !myPass && !samePhone) { setChecking(true); return; }
    let key = session.get(ATTEMPT);
    if (!key) { key = uid(); session.set(ATTEMPT, key); }
    const payload: OrderPayload = {
      idempotency_key: key, branch_id: branchId, type: mode, name: c.name.trim(), phone: c.phone, pay_method: pay,
      change_for: pay === 'cash' ? change : null, note: note.trim() || undefined,
      address: mode === 'delivery' ? { area: c.area, street: c.street, building: c.building, floor: c.floor, landmark: c.landmark } : undefined,
      location: mode === 'delivery' ? loc : null,
      device: myPass,
      session: samePhone ? account!.session : undefined,
      reward: reward ? { id: reward.id, spice: rewardAsks ? (rewardFixed ?? rewardSpice) : undefined } : undefined,
      zone_id: picked ? picked.id : undefined,
      quote_id: quoted?.id,
      items: cart.lines.map(l => ({ item_id: l.item_id, qty: l.qty, note: l.note || undefined, spice: l.spice, hot: l.spice === 'mixed' ? l.hot : undefined, options: l.options.map(o => ({ id: o.id, qty: o.qty })) })),
    };
    setMessage('');
    // retry the same key a few times if the connection drops; the database returns the same order if it already got it
    for (let attempt = 0; attempt < 3; attempt++) {
      setState(attempt ? 'checking' : 'sending');
      try {
        const r = await createOrder(payload);
        if (r.ok) {
          session.remove(ATTEMPT); pass.current = null;
          if (reward) pickReward(null);
          refreshMe();
          rememberOrder({ token: r.token, number: r.number, phone: normPhone(c.phone) ?? c.phone, at: Date.now(),
            lines: cart.lines.map(l => ({ item_id: l.item_id, qty: l.qty, note: l.note, spice: l.spice, hot: l.hot, options: l.options.map(o => ({ id: o.id, qty: o.qty })) })) });
          if (byDistance && loc && quoted) try { localStorage.setItem(LAST_PLACE, JSON.stringify({ ...loc, area: c.area.trim() })); } catch { /* storage is optional */ }
          onPlaced(r.token); return;
        }
        session.remove(ATTEMPT);
        setState('idle');
        setOpenToken(r.error === 'open_order' ? latestOrder(c.phone)?.token ?? null : null);
        if (r.error === 'verify_phone') { pass.current = null; refreshMe(); setChecking(true); }
        else if (r.error.startsWith('reward_')) { refreshMe(); if (r.error !== 'reward_login') choose(null); setMessage(ERRORS[r.error] ?? ERRORS.reward_gone); }
        else if (r.error === 'unavailable') { onUnavailable(r.items ?? []); setMessage(`${ERRORS.unavailable} ${(r.items ?? []).join('، ')}`); }
        else if (r.error === 'bad_phone' || r.error === 'bad_name' || r.error === 'bad_address') { setMessage(ERRORS[r.error]); validate(); }
        else if (r.error === 'open_order' && r.number) setMessage(openOrderText(r));
        else setMessage(ERRORS[r.error] ?? 'صار خطأ، جرّب مرة ثانية.');
        return;
      } catch {
        await new Promise(res => setTimeout(res, 1200 * (attempt + 1)));
      }
    }
    setState('failed');
    setMessage('ما قدرنا نتأكد إذا طلبك وصل بسبب الإنترنت. اكبس «جرّب مرة ثانية»، الطلب ما رح يتكرر.');
  };

  const busy = state === 'sending' || state === 'checking';
  const alert = message && <div className="text-sm font-semibold text-brand-deep" role="alert">{message}{(message === ERRORS.blocked || message === ERRORS.open_order || message.startsWith('عندك طلب #')) && <> <a className="num underline" href={`tel:${contactPhone}`}>{contactPhone}</a></>}
    {(message === ERRORS.open_order || message.startsWith('عندك طلب #')) && openToken && <Button variant="outline" className="mt-2 w-full" onClick={() => onTrack(openToken)}>شوف طلبك</Button>}</div>;
  const submitButton = (
    <Button size="lg" className="w-full" onClick={submit} disabled={busy || cart.count === 0} aria-busy={busy}>
      {state === 'sending' ? 'عم نبعت طلبك…' : state === 'checking' ? 'عم نتأكد من طلبك…' : state === 'failed' ? 'جرّب مرة ثانية'
        : <>تأكيد الطلب · <span className="num">{money(total)}</span> د.أ</>}
    </Button>
  );
  return (
    <div ref={topRef} className="mx-auto max-w-lg px-4 pt-3 pb-40 lg:grid lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-10 lg:px-6 lg:pb-16">
    <div className="flex flex-col gap-6">
      <button onClick={onBack} className="flex h-11 items-center gap-2 self-start font-bold text-soft"><ArrowRight size={20} /> رجوع للمنيو</button>
      <h1 className="font-display text-3xl">كمّل طلبك</h1>

      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white p-1 shadow-[0_0_0_2px_var(--color-line)]" role="radiogroup" aria-label="طريقة الاستلام">
        {([['pickup', 'استلام من الفرع'], ['delivery', 'توصيل']] as const).map(([v, l]) => (
          <button key={v} role="radio" aria-checked={mode === v} onClick={() => onModeChange(v)}
            className={cn('h-11 rounded-xl font-bold transition-colors', mode === v ? 'bg-asphalt text-white' : 'text-ink')}>{l}</button>
        ))}
      </div>
      <p className="-mt-3 text-sm text-soft">{mode === 'pickup' ? `من ${branchName}` : byDistance ? `التوصيل من ${branchName}، والسعر حسب المسافة.` : hasZones ? `التوصيل من ${branchName}.` : `التوصيل من ${branchName}. سعر التوصيل بيحددلك ياه الفرع لما يتصل يأكد.`}</p>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-bold">معلوماتك</h2>
        <Field id="f-name" label="الاسم" error={errors.name}>
          <Input id="f-name" autoComplete="name" value={c.name} onChange={set('name')} invalid={!!errors.name} maxLength={60} />
        </Field>
        <Field id="f-phone" label="رقم الجوال" hint={samePhone ? 'مسجّل دخول بهالرقم.' : account && requireOtp ? 'هاد مش رقم حسابك: رح يوصله كود على الواتساب لهالطلب.' : loyalty ? 'رح يوصلك كود على الواتساب، وبتسجّل دخول وبتكسب النقاط.' : 'الفرع ممكن يتصل يأكد الطلب.'} error={errors.phone}>
          <Input id="f-phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className="text-right" placeholder="07XXXXXXXX"
            value={c.phone} onChange={set('phone')} invalid={!!errors.phone} maxLength={16} />
        </Field>
        {loyalty && !account && (
          <button onClick={openAccount} className="flex items-center gap-2 rounded-2xl bg-mustard/20 px-4 py-3 text-start text-sm">
            <Star size={18} className="shrink-0 fill-mustard text-mustard" />
            <span><b>عندك نقاط؟</b> سجّل دخول برقمك عشان تستعمل مكافآتك.</span>
          </button>
        )}
      </section>

      {rewards.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-end justify-between gap-2">
            <h2 className="text-lg font-bold">استعمل نقاطك</h2>
            <span className="flex items-center gap-1 text-sm font-bold text-soft"><Star size={14} className="fill-mustard text-mustard" />رصيدك <span className="num">{fmt(me!.points)}</span></span>
          </div>
          <div className="flex flex-col gap-2" role="radiogroup" aria-label="المكافأة">
            {rewards.map(r => {
              const it = itemOf(r.item_id);
              const out = unavailable(r.item_id);
              const short = me!.points < r.points;
              const on = reward?.id === r.id;
              return (
                <button key={r.id} role="radio" aria-checked={on} disabled={short || out} onClick={() => choose(on ? null : r.id)}
                  className={cn('flex items-center gap-3 rounded-2xl border-2 bg-white p-2.5 text-start transition-colors disabled:opacity-55',
                    on ? 'border-brand-deep' : 'border-line')}>
                  <span className="size-12 shrink-0 overflow-hidden rounded-xl bg-paper">
                    {it && (it.item.image || it.cat.image) ? <img src={imgUrl(it.item.image || it.cat.image)} alt="" className="size-full object-cover" loading="lazy" /> : <Gift size={22} className="m-auto mt-3 text-brand-deep" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block leading-snug">{r.title}</b>
                    <span className="text-sm text-soft">{out ? 'خالص هسّا بهالفرع' : short ? `ضايلك ${fmt(r.points - me!.points)} ${pts(r.points - me!.points)}` : <><span className="num">{fmt(r.points)}</span> {pts(r.points)}</>}</span>
                  </span>
                  <span className={cn('grid size-6 shrink-0 place-items-center rounded-full border-2', on ? 'border-brand-deep bg-brand-deep' : 'border-line')}>{on && <span className="size-2 rounded-full bg-white" />}</span>
                </button>
              );
            })}
          </div>
          {reward && rewardAsks && !rewardFixed && (
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="حار أو عادي للمكافأة">
              {([['regular', 'عادي'], ['hot', 'حار 🌶️']] as const).map(([v, l]) => (
                <button key={v} role="radio" aria-checked={rewardSpice === v} onClick={() => setRewardSpice(v)}
                  className={cn('h-11 rounded-xl font-bold', rewardSpice === v ? 'bg-asphalt text-white' : 'bg-white shadow-[0_0_0_2px_var(--color-line)]')}>{l}</button>
              ))}
            </div>
          )}
          <p className="text-xs text-soft">مكافأة وحدة بكل طلب. إذا تم إلغاء الطلب، النقاط بترجعلك.</p>
        </section>
      )}

      {mode === 'delivery' && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-bold">عنوان التوصيل</h2>
          {byDistance && (
            <div id="f-place" tabIndex={-1} className="flex flex-col gap-2 outline-none">
              {loc && locState !== 'busy' ? (
                <div className={cn('flex flex-col gap-2 rounded-2xl border-2 bg-white px-4 py-3', quote === 'too_far' ? 'border-mustard' : 'border-brand-deep')} role="status">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 font-bold"><MapPin size={18} className="text-brand-deep" />{quoted ? <>المسافة <span className="num">{quoted.km.toFixed(1)}</span> كم</> : quote === 'too_far' ? 'المكان بعيد عن هالفرع' : 'تم تحديد مكانك'}</span>
                    {quoted && <span className="text-sm">توصيل <b className="num">{money(quoted.fee)}</b> د.أ</span>}
                  </div>
                  <p className="text-sm text-soft">{quoted ? 'السعر حسب مسافة الطريق من الفرع لمكانك.'
                    : quote === 'too_far' ? <>ما بنوصل لهالمكان من {branchName}. جرّب فرع أقرب، أو اتصل فينا <a className="num font-bold underline" href={`tel:${contactPhone}`}>{contactPhone}</a></>
                      : 'ما قدرنا نحسب المسافة هسّا. جرّب مرة ثانية، أو كمّل طلبك والسعر بيتحدد حسب المسافة.'}</p>
                  <div className="flex flex-wrap gap-x-5 text-sm font-bold">
                    <button className="min-h-11 underline" onClick={() => setMapAt({ ...loc, exact: true })}>عدّل المكان على الخريطة</button>
                    {quote === 'failed' && <button className="min-h-11 underline" onClick={() => place(loc)}>احسب مرة ثانية</button>}
                  </div>
                </div>
              ) : (
                <>
                  <p className="font-bold">وين نوصّل الطلب؟</p>
                  {lastPlace && <PlaceButton icon={<History size={24} />} title="نفس مكان آخر طلب" text={lastPlace.area} main onClick={() => place({ lat: lastPlace.lat, lng: lastPlace.lng })} disabled={locState === 'busy'} />}
                  <PlaceButton icon={<LocateFixed size={24} />} title={locState === 'busy' ? 'لحظة، بندوّر على مكانك…' : 'أنا بمكان التوصيل هسّا'} text="بناخذ موقعك لحالنا. إذا سألك التلفون، اكبس «سماح»."
                    main={!lastPlace} onClick={shareLocation} disabled={locState === 'busy'} />
                  <PlaceButton icon={<MapPin size={24} />} title="حدّد مكانك بالدبوس" text="افتح الخريطة وحط الدبوس على مكان التوصيل." onClick={() => openMap()} disabled={locState === 'busy'} />
                  <p className="text-sm text-soft">ما زبطت معك؟ اتصل فينا <a className="num font-bold underline" href={`tel:${contactPhone}`}>{contactPhone}</a></p>
                </>
              )}
              {placeError && !loc && <p className="text-sm font-semibold text-brand-deep" role="alert">{placeError}</p>}
            </div>
          )}
          {hasZones && (
            <button onClick={() => { setNotListed(!notListed); setZone(null); setC(p => ({ ...p, area: '' })); setErrors(e => ({ ...e, area: undefined })); }}
              className={cn('flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 px-4 font-bold', notListed ? 'border-brand-deep bg-brand/5 text-brand-deep' : 'border-line bg-white')}>
              {notListed ? '← رجوع لقائمة المناطق' : 'منطقتي مش بالقائمة'}
            </button>
          )}
          {askArea ? (
            <Field id="f-area" label="منطقتك" error={errors.area}>
              <ZonePicker zones={zones} value={zone} invalid={!!errors.area}
                onPick={z => { setZone(z); setC(p => ({ ...p, area: z?.name ?? '' })); if (z) setErrors(e => ({ ...e, area: undefined })); }} />
              {zone?.fee_max != null && <p className="mt-2 rounded-2xl bg-mustard/25 px-3 py-2 text-sm font-semibold">سعر التوصيل لهالمنطقة من {zone.fee.toFixed(2)} لـ {zone.fee_max.toFixed(2)} د.أ حسب مكانك بالزبط، والكول سنتر بيأكّده معك بالاتصال.</p>}
            </Field>
          ) : (
            <>
              <Field id="f-area" label="المنطقة أو الحي" error={errors.area}>
                <Input id="f-area" autoComplete="address-level3" value={c.area} onChange={set('area')} invalid={!!errors.area} maxLength={80} />
              </Field>
              {hasZones && <p className="-mt-2 rounded-2xl bg-mustard/25 px-3 py-2 text-sm font-semibold">سعر التوصيل لمنطقتك بيحكيلك ياه الكول سنتر لما يتصل يأكّد الطلب.</p>}
            </>
          )}
          <Field id="f-street" label="الشارع" optional={shortAddress} error={errors.street}>
            <Input id="f-street" autoComplete="address-line1" value={c.street} onChange={set('street')} invalid={!!errors.street} maxLength={80} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field id="f-building" label="البناية" optional={shortAddress} error={errors.building}>
              <Input id="f-building" value={c.building} onChange={set('building')} invalid={!!errors.building} maxLength={60} />
            </Field>
            <Field id="f-floor" label="الطابق والشقة" optional>
              <Input id="f-floor" value={c.floor} onChange={set('floor')} maxLength={40} />
            </Field>
          </div>
          <Field id="f-landmark" label="أقرب معلم" optional>
            <Input id="f-landmark" value={c.landmark} onChange={set('landmark')} maxLength={120} placeholder="مثلاً: جنب مسجد…" />
          </Field>
          {!byDistance && <Button variant="outline" onClick={shareLocation} disabled={locState === 'busy'} className={cn(loc && 'border-brand-deep text-brand-deep')}>
            {loc ? <><MapPin size={18} /> تم إضافة موقعك</> : <><LocateFixed size={18} />{locState === 'busy' ? 'بندوّر…' : 'أضف موقعي على الخريطة (اختياري)'}</>}
          </Button>}
          {!byDistance && locState === 'error' && <p className="-mt-2 text-sm text-soft">ما قدرنا ناخذ موقعك. العنوان المكتوب بيكفي.</p>}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">الدفع عند الاستلام</h2>
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="طريقة الدفع">
          {([['cash', 'كاش', Banknote], ['cliq', 'كليك', Smartphone]] as const).map(([v, l, Icon]) => (
            <button key={v} role="radio" aria-checked={pay === v} onClick={() => setPay(v)}
              className={cn('flex h-16 items-center justify-center gap-2 rounded-2xl border-2 bg-white font-bold transition-colors',
                pay === v ? 'border-brand-deep text-brand-deep' : 'border-line')}>
              <Icon size={22} />{l}
            </button>
          ))}
        </div>
        {pay === 'cash' ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-bold">بدك فكّة لكم؟ <span className="font-normal text-soft">(اختياري)</span></p>
            <div className="flex flex-wrap gap-2">
              {[null, 5, 10, 20, 50].map(v => (
                <button key={String(v)} onClick={() => setChange(v)} aria-pressed={change === v}
                  className={cn('h-11 rounded-full px-4 text-sm font-bold', change === v ? 'bg-asphalt text-white' : 'bg-white shadow-[0_0_0_2px_var(--color-line)]')}>
                  {v == null ? 'معي مبلغ مظبوط' : <><span className="num">{v}</span> د.أ</>}
                </button>
              ))}
            </div>
          </div>
        ) : <p className="text-sm text-soft">بتحوّل المبلغ كامل كليك وقت الاستلام. رح نعرضلك اسم الحساب بعد الطلب.</p>}
      </section>

      <Field id="f-note" label="ملاحظة على الطلب" optional>
        <Textarea id="f-note" value={note} onChange={e => setNote(e.target.value)} maxLength={300} />
      </Field>

    </div>
    <aside className="mt-6 flex flex-col gap-3 lg:sticky lg:top-4 lg:mt-12">
      <section className="rounded-3xl bg-white p-4 shadow-[0_0_0_2px_var(--color-line)]">
        <h2 className="mb-2 font-bold">ملخص الطلب</h2>
        <ul className="flex flex-col gap-1 text-sm">
          {cart.lines.map(l => (
            <li key={l.key}>
              <div className="flex justify-between gap-2"><span><span className="num">{l.qty}×</span> {l.name}{l.spice ? ` · ${spiceLabel(l)}` : ''}</span><span className="num shrink-0">{money(afterDiscount(l.price * l.qty, pct))}</span></div>
              {l.options.map(o => (
                <div key={o.id} className="flex justify-between gap-2 ps-5 text-soft">
                  <span>+ {o.name}{o.qty > 1 ? ` ×${o.qty}` : ''}</span><span className="num shrink-0">{money(afterDiscount(o.price * o.qty * l.qty, pct))}</span>
                </div>
              ))}
            </li>
          ))}
        </ul>
        {reward && (
          <div className="mt-1 flex justify-between gap-2 text-sm font-bold text-brand-deep">
            <span>🎁 {reward.title}{rewardAsks ? ` · ${(rewardFixed ?? rewardSpice) === 'hot' ? 'حار' : 'عادي'}` : ''}</span><span className="shrink-0">ببلاش</span>
          </div>
        )}
        {off > 0 && <div className="mt-2"><div className="flex justify-between gap-2 text-sm font-bold text-brand-deep"><span>وفّرت مع خصم <span className="num">{pctText(pct)}</span></span><span className="num shrink-0">{money(off)}</span></div></div>}
        {fee !== null && (
          <div className="mt-3 flex justify-between gap-2 border-t border-line pt-3 text-sm">
            <span>التوصيل ({quoted ? <><span className="num">{quoted.km.toFixed(1)}</span> كم</> : zone?.name})</span><span className="num">{money(fee)}</span>
          </div>
        )}
        <div className={cn('flex justify-between font-bold', fee === null ? 'mt-3 border-t border-line pt-3' : 'mt-1')}>
          <span>المجموع</span><span className="num">{money(total)} د.أ</span>
        </div>
        {mode === 'delivery' && fee === null && <p className="mt-1 text-sm text-soft">{picked ? `+ التوصيل (${picked.name}) ${zoneFee(picked)} د.أ، بيتم تأكيده بالاتصال` : !byDistance ? '+ التوصيل بيتحدد بالاتصال' : loc ? '+ التوصيل حسب المسافة' : '+ التوصيل، حدّد مكانك وبيطلعلك سعره'}</p>}
        {earn > 0 && (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-mustard/20 px-3 py-2 text-sm font-semibold">
            <Star size={16} className="shrink-0 fill-mustard text-mustard" />
            <span>رح تكسب <span className="num">{fmt(earn)}</span> {pts(earn)} على هالطلب{reward ? <> · رصيدك بعد المكافأة <span className="num">{fmt(me!.points - reward.points)}</span></> : null}</span>
          </p>
        )}
      </section>
      <div className="hidden flex-col gap-2 lg:flex">{alert}{submitButton}</div>
    </aside>

      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 pt-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg flex-col gap-2">{alert}{submitButton}</div>
      </div>
      {mapAt && <Suspense fallback={<div className="fixed inset-0 z-50 grid place-items-center bg-paper font-bold" role="status">عم نفتح الخريطة…</div>}>
        <MapPicker start={mapAt} exact={mapAt.exact} why={mapAt.why} known={known} contactPhone={contactPhone} onPick={p => void place(p)} onClose={() => setMapAt(null)} />
      </Suspense>}
      <PhoneCheck open={checking} phone={c.phone} contactPhone={contactPhone} guest={!!account && !samePhone} earn={earn} onClose={() => setChecking(false)}
        onVerified={device => { pass.current = { phone: normPhone(c.phone) ?? c.phone, device }; setChecking(false); setTimeout(submit, 0); }}
        onOpenOrder={showOpenOrder} />
    </div>
  );
}

// a big choice with one line that says what will happen
function PlaceButton({ icon, title, text, main, onClick, disabled }: { icon: React.ReactNode; title: string; text: string; main?: boolean; onClick: () => void; disabled: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className={cn('flex min-h-18 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-start transition-transform active:scale-[0.99] disabled:opacity-60', main ? 'border-brand-deep bg-brand-deep text-white' : 'border-line bg-white')}>
      <span className={cn('shrink-0', !main && 'text-brand-deep')}>{icon}</span>
      <span className="min-w-0"><b className="block text-lg">{title}</b><span className={cn('block text-sm', main ? 'text-white/90' : 'text-soft')}>{text}</span></span>
    </button>
  );
}
