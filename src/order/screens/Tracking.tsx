import { useEffect, useState } from 'react';
import { Bike, Check, Copy, Phone, RotateCcw } from 'lucide-react';
import { arrivalText, courierNow, type CourierNow, FINAL_STATUSES, getOrder, markOrderDone, money, orderFor, splitLine, type Tracked } from '../data';
import { afterDiscount, pctText } from '../discount';
import { spiceText } from '../spice';
import { Button } from '../ui/button';
import { InstallPrompt } from './InstallPrompt';
import { RateOrder } from './RateOrder';
import { PushCard } from './PushCard';
import { OrderPointsCard } from './Account';
import { isRewardLine } from '../account';
import { cn } from '../ui/cn';

const STEPS = {
  pickup: ['وصل طلبك للفرع', 'عم يتحضّر', 'جاهز للاستلام', 'تم الاستلام'],
  delivery: ['وصل طلبك للفرع', 'عم يتحضّر', 'بالطريق إليك', 'تم التوصيل'],
};
// a delivery linked to the delivery system has one more step, and moves by itself
const COURIER_STEPS = ['وصل طلبك للفرع', 'عم يتحضّر', 'الكابتن استلم الطلب', 'بالطريق إليك', 'تم الاستلام'];
// a printed order is already in the kitchen, so it counts as being prepared
const stepOf = (o: Tracked) => ({ new: o.printed_at ? 1 : 0, accepted: 1, ready: 2, delivered: 3, rejected: -1, no_show: -1 }[o.status]);

// Order status page (tracking link). Refreshes every 10 seconds until the order is finished.
export function Tracking({ token, onNewOrder, onReorder, onAccount }: { token: string; onNewOrder: () => void; onReorder: () => void; onAccount?: () => void }) {
  const [o, setO] = useState<Tracked | null | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  const [courier, setCourier] = useState<CourierNow | null>(null);
  useEffect(() => {
    let stop = false; let timer = 0;
    const tick = async () => {
      try { const r = await getOrder(token); const c = r?.courier_ref ? await courierNow(r.courier_ref) : null; if (!stop) { if (c || !r?.courier_ref) setCourier(c); setO(r); } if (r && FINAL_STATUSES.includes(r.status)) { markOrderDone(token); return; } }
      catch { /* keep the last known state; try again */ }
      if (!stop) timer = window.setTimeout(tick, 10000);
    };
    tick();
    return () => { stop = true; clearTimeout(timer); };
  }, [token]);

  if (o === undefined) return <p className="px-4 py-24 text-center text-soft">عم نجيب طلبك…</p>;
  if (o === null) return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-24 text-center">
      <p className="font-bold">ما لقينا هالطلب.</p>
      <Button onClick={onNewOrder}>اطلب من المنيو</Button>
    </div>
  );

  const linked = o.type === 'delivery' && !!o.courier_step && stepOf(o) >= 0;
  const steps = linked ? COURIER_STEPS : STEPS[o.type];
  const last = steps.length - 1;
  const step = !linked ? stepOf(o) : o.status === 'delivered' ? last : { waiting: 1, assigned: 2, on_the_way: courier?.left === false ? 2 : 3, delivered: last }[o.courier_step!];
  // not printed after 3 minutes: the branch printer may be off, so ask the customer to call
  const stuck = o.status === 'new' && !o.printed_at && Date.now() - new Date(o.created_at).getTime() > 3 * 60000;
  const copy = async () => { try { await navigator.clipboard.writeText(o.cliq_alias ?? ''); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ } };

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-5 px-4 pt-4 pb-16">
      <div className="rounded-3xl bg-asphalt p-5 text-white">
        <p className="text-sm text-white/70">رقم طلبك</p>
        <p className="font-display text-5xl leading-tight"><span className="num">{o.number}</span> <span className="text-2xl text-mustard">{o.code}</span></p>
        <p className="mt-1 text-white/80">{o.branch} · {o.type === 'pickup' ? 'استلام من الفرع' : 'توصيل'}</p>
      </div>

      {step < 0 ? (
        <div className="rounded-3xl bg-white p-5 shadow-[0_0_0_2px_var(--color-line)]" role="status">
          <p className="text-lg font-bold text-brand-deep">{o.status === 'rejected' ? 'للأسف ما قدرنا نجهّز طلبك' : 'تم إلغاء الطلب'}</p>
          {o.reject_reason && <p className="mt-1 text-soft">{o.reject_reason}</p>}
        </div>
      ) : (
        <ol className="flex flex-col gap-0 rounded-3xl bg-white p-5 shadow-[0_0_0_2px_var(--color-line)]" aria-live="polite">
          {steps.map((label, i) => (
            <li key={label} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span className={cn('grid size-8 place-items-center rounded-full text-sm font-bold',
                  i < step || step === last ? 'bg-brand-deep text-white' : i === step ? 'bg-mustard text-ink ring-4 ring-mustard/30' : 'bg-paper text-soft')}>
                  {i < step || step === last ? <Check size={16} strokeWidth={3} /> : i + 1}
                </span>
                {i < steps.length - 1 && <span className={cn('my-1 w-0.5 flex-1', i < step ? 'bg-brand-deep' : 'bg-line')} />}
              </div>
              <div className="pb-5 pt-1">
                <p className={cn('font-bold', i > step && 'text-soft font-semibold')}>{label}</p>
                {linked && i === step && (i === 2 || i === 3) && (
                  <div className="mt-2 flex items-center gap-2 rounded-2xl bg-mustard/25 px-3 py-2 text-sm font-bold">
                    <Bike size={18} className="shrink-0 text-brand-deep" />
                    <div>
                      <p className="text-balance">{i === 2 ? 'الكابتن استلم طلبك ورح يطلع قريب' : 'الكابتن استلم طلبك وصار بالطريق عليك'}</p>
                      {i === 3 && courier?.minutes != null && <p className="text-brand-deep">{arrivalText(courier.minutes)}</p>}
                    </div>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}

      {stuck && (
        <div className="flex flex-col gap-3 rounded-3xl bg-mustard/30 p-5" role="alert">
          <p className="font-bold">طلبك لسا ما وصل للفرع. اتصل فينا نتأكد.</p>
          <a href={`tel:${o.contact_phone}`} className="num flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand-deep font-bold text-white"><Phone size={18} />{o.contact_phone}</a>
        </div>
      )}

      {o.pay_method === 'cliq' && o.cliq_alias && step >= 0 && (
        <div className="rounded-3xl bg-mustard/25 p-5">
          <p className="font-bold">الدفع كليك عند الاستلام</p>
          <p className="mt-1 text-sm text-soft">حوّل المبلغ كامل (مع التوصيل إذا في) على:</p>
          <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl bg-white px-4 py-3">
            <div><p className="num text-lg font-bold">{o.cliq_alias}</p>{o.cliq_name && <p className="text-sm text-soft">{o.cliq_name}</p>}</div>
            <Button variant="outline" size="sm" onClick={copy}><Copy size={16} />{copied ? 'انسخ ✓' : 'انسخ'}</Button>
          </div>
        </div>
      )}

      <div className="rounded-3xl bg-white p-5 shadow-[0_0_0_2px_var(--color-line)]">
        <ul className="flex flex-col gap-1 text-sm">
          {o.items.map((it, i) => {
            const { base, extras } = splitLine(it.line_total, it.qty, it.options);
            if (isRewardLine(it.name)) return (
              <li key={i} className="flex justify-between gap-2 font-bold text-brand-deep">
                <span>🎁 {it.name.replace(/^مكافأة نقاط:\s*/, '')}{it.spice ? ` · ${spiceText(it.spice)}` : ''}</span><span className="shrink-0">ببلاش</span>
              </li>
            );
            return (
              <li key={i}>
                <div className="flex justify-between gap-2">
                  <span><span className="num">{it.qty}×</span> {it.name}{it.spice ? ` · ${spiceText(it.spice, it.spice_hot, it.spice_regular)}` : ''}{it.note ? ` («${it.note}»)` : ''}</span><span className="num shrink-0">{money(afterDiscount(base, Number(o.discount_pct ?? 0)))}</span>
                </div>
                {extras.map((x, j) => (
                  <div key={j} className="flex justify-between gap-2 ps-5 text-soft">
                    <span>+ {x.name}{x.qty > 1 ? ` ×${x.qty}` : ''}</span><span className="num shrink-0">{money(afterDiscount(x.total, Number(o.discount_pct ?? 0)))}</span>
                  </div>
                ))}
              </li>
            );
          })}
        </ul>
        {Number(o.discount ?? 0) > 0 && <div className="mt-2"><div className="flex justify-between gap-2 text-sm font-bold text-brand-deep"><span>وفّرت مع خصم <span className="num">{pctText(Number(o.discount_pct))}</span></span><span className="num shrink-0">{money(Number(o.discount))}</span></div></div>}
        {o.type === 'delivery' && o.delivery_fee != null && (
          <div className="mt-3 flex justify-between gap-2 border-t border-line pt-3 text-sm">
            <span>التوصيل{o.delivery_zone ? ` (${o.delivery_zone})` : ''}</span><span className="num">{money(Number(o.delivery_fee))}</span>
          </div>
        )}
        <div className={cn('flex justify-between font-bold', o.type === 'delivery' && o.delivery_fee != null ? 'mt-1' : 'mt-3 border-t border-line pt-3')}>
          <span>المجموع</span><span className="num">{money(Number(o.subtotal) + Number(o.delivery_fee ?? 0))} د.أ</span>
        </div>
        <p className="mt-1 text-sm text-soft">الدفع عند الاستلام: {o.pay_method === 'cash' ? 'كاش' : 'كليك'}{o.type === 'delivery' && o.delivery_fee == null
          ? (o.delivery_range ? ` · + التوصيل${o.delivery_zone ? ` (${o.delivery_zone})` : ''} ${o.delivery_range} د.أ، بيتم تأكيده بالاتصال` : ' · + التوصيل بيتحدد بالاتصال') : ''}</p>
      </div>

      <OrderPointsCard token={token} status={o.status} onOpen={() => onAccount?.()} />
      {['new', 'accepted'].includes(o.status) && <PushCard token={token} />}
      {/* rate once the order is out (or confirmed for 25 minutes, since the kitchen works on the POS) */}
      {(!linked || o.status === 'delivered') && ((['ready', 'delivered'].includes(o.status) || (o.status === 'accepted' && o.accepted_at && Date.now() - new Date(o.accepted_at).getTime() > 25 * 60000))) && <RateOrder token={token} />}
      {!!orderFor(token)?.lines?.length && ['delivered', 'accepted', 'ready'].includes(o.status) && (
        <Button size="lg" className="w-full" onClick={onReorder}><RotateCcw size={18} /> اطلب نفس الطلب مرة ثانية</Button>
      )}
      {['new', 'accepted', 'ready'].includes(o.status) && (
        <p className="rounded-2xl bg-white px-4 py-3 text-sm shadow-[0_0_0_2px_var(--color-line)]">
          <b>بدك تعدّل طلبك أو تزيد عليه؟</b> تواصل معنا على <a className="num font-bold text-brand-deep underline" href={`tel:${o.contact_phone}`}>{o.contact_phone}</a> وبنعدّله إلك.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <a href={`tel:${o.contact_phone}`} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-white font-bold shadow-[0_0_0_2px_var(--color-line)]">
          <Phone size={18} /> اتصل فينا
        </a>
        <Button variant="accent" onClick={onNewOrder}><RotateCcw size={18} /> طلب جديد</Button>
      </div>
      <InstallPrompt />
      <p className="text-center text-sm text-soft">احفظ هالرابط عشان تتابع طلبك.</p>
    </div>
  );
}
