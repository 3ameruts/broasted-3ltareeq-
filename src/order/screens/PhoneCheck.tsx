import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { sendOtp, verifyOtp, type OtpResult } from '../data';
import { dropSession, readAccount, saveAccount } from '../account';
import { Sheet } from '../ui/drawer';
import { Button } from '../ui/button';
import { Input } from '../ui/field';

const SEND_ERRORS: Record<string, string> = {
  bad_phone: 'الرقم مش صحيح.',
  blocked: 'للأسف ما بنقدر نستقبل طلبك أونلاين. تواصل معنا على الرقم.',
  too_many: 'طلبت كود كثير. استنى شوي وجرّب.',
  busy: 'في ضغط هسّا، جرّب بعد دقايق.',
  not_configured: 'التأكيد بالواتساب مش متاح هسّا. تواصل معنا على الرقم.',
};

// WhatsApp code: sent when the sheet opens, the customer types it. It gives a pass for this order and signs the phone in
// to «حسابي» on this device (points, rewards). login: a code just to sign in, without an order.
export function PhoneCheck({ open, phone, contactPhone, onClose, onVerified, onOpenOrder, login, guest, earn }: { open: boolean; phone: string; contactPhone?: string; onClose: () => void; onVerified: (device: string) => void; onOpenOrder?: (r: OtpResult) => void; login?: boolean; guest?: boolean; earn?: number }) {
  const [code, setCode] = useState('');
  const [late, setLate] = useState(false);   // the first wait is over: offer a phone call instead
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const sentFor = useRef('');

  const send = async () => {
    setBusy(true); setMessage('');
    try {
      const r = await sendOtp(phone, login);
      if (r.ok) { setWait(60); sentFor.current = phone; }
      else if (r.error === 'open_order' && onOpenOrder) { onOpenOrder(r); }   // no code for a phone with an order still open
      else if (r.error === 'wait') setWait(r.seconds ?? 60);
      else setMessage(SEND_ERRORS[r.error ?? ''] ?? 'ما زبط نبعت الكود، جرّب مرة ثانية.');
    } catch { setMessage('ما زبط نبعت الكود، تأكد من الإنترنت.'); }
    setBusy(false);
  };
  useEffect(() => { if (open) { setCode(''); setLate(false); if (sentFor.current !== phone) send(); } }, [open, phone]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!wait) return; const t = setTimeout(() => { setWait(w => w - 1); if (wait === 1) setLate(true); }, 1000); return () => clearTimeout(t); }, [wait]);

  const check = async (value = code) => {
    if (value.length !== 6 || busy) return;
    setBusy(true); setMessage('');
    try {
      const r: OtpResult = await verifyOtp(phone, value);
      if (r.ok && r.device) {
        sentFor.current = '';
        // ordering with another number while signed in: the code is for this order only, the device keeps its own account
        const mine = readAccount();
        if (r.session && r.phone) {
          if (login || !mine || mine.phone === r.phone) saveAccount({ session: r.session, phone: r.phone, name: r.name ?? null });
          else dropSession(r.session);
        }
        onVerified(r.device);
      }
      else if (r.error === 'wrong_code') { setMessage(r.left ? `الكود غلط. ضايلك ${r.left} محاولات.` : 'الكود غلط. اطلب كود جديد.'); setCode(''); }
      else if (r.error === 'expired') setMessage('الكود انتهى. اطلب كود جديد.');
      else setMessage('محاولات كثير. اطلب كود جديد.');
    } catch { setMessage('ما زبط، تأكد من الإنترنت وجرّب.'); }
    setBusy(false);
  };

  return (
    <Sheet open={open} onOpenChange={x => !x && onClose()} title={login ? 'تسجيل الدخول' : 'تأكيد رقمك'}
      footer={<Button size="lg" className="w-full" onClick={() => check()} disabled={busy || code.length !== 6}>{busy ? 'لحظة…' : 'تأكيد'}</Button>}>
      <div className="flex flex-col gap-4 pb-2">
        <p className="flex items-start gap-2">
          <MessageCircle size={22} className="mt-0.5 shrink-0 text-emerald-600" />
          <span>بعتنالك كود من 6 أرقام على <b>الواتساب</b> على رقم <b className="num" dir="ltr">{phone}</b>. اكتبه هون {login ? 'عشان تدخل على حسابك.' : 'عشان نأكّد طلبك.'}</span>
        </p>
        {!login && !!earn && (
          <p className="rounded-2xl bg-mustard/20 px-3 py-2 text-sm font-semibold">⭐ {guest ? 'هالكود لهالطلب بس، وبتنحسب لهالرقم' : 'وبنفس الكود بتسجّل دخول، وبتنحسبلك'} <span className="num">{earn.toLocaleString('en-US')}</span> نقطة{guest ? '.' : ' على هالطلب.'}</p>
        )}
        <Input value={code} onChange={e => { const v = e.target.value.replace(/\D/g, '').slice(0, 6); setCode(v); if (v.length === 6) check(v); }}
          inputMode="numeric" autoComplete="one-time-code" dir="ltr" placeholder="••••••" aria-label="كود التأكيد"
          className="num h-16 text-center text-3xl tracking-[0.5em]" autoFocus />
        {message && <p className="text-sm font-semibold text-brand-deep" role="alert">{message}</p>}
        <div className="flex items-center justify-between text-sm">
          <button className="font-bold text-soft underline" onClick={onClose}>غيّر الرقم</button>
          {wait > 0 ? <span className="text-soft">بتقدر تطلب كود جديد بعد <span className="num">{wait}</span> ث</span>
            : <button className="font-bold text-brand-deep underline disabled:opacity-50" onClick={send} disabled={busy}>ابعتلي كود جديد</button>}
        </div>
        {(late || message) && contactPhone && (
          <a href={`tel:${contactPhone}`} className="flex items-center gap-3 rounded-2xl bg-paper px-4 py-3 text-sm shadow-[0_0_0_2px_var(--color-line)]">
            <Phone size={20} className="shrink-0 text-brand-deep" />
            <span><b>ما وصلك الكود أو ما عندك واتساب؟</b> اتصل فينا على <b className="num" dir="ltr">{contactPhone}</b> {login ? 'ومنساعدك.' : 'ومنسجّلك الطلب.'}</span>
          </a>
        )}
      </div>
    </Sheet>
  );
}
