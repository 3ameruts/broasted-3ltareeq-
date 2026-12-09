import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
import { Box, img, Line, Logo, Spark } from './kit';
import { C, F } from './theme';

// NFC review stand, A6 + 3mm bleed (111x154mm). Canvas 656x910 css px, rendered at 2x = 1312x1820 (~300dpi).
// Keep content 48px (8mm) inside the edge; the QR square stays plain white for the printer's code.
export const SW2 = 656, SH2 = 910;
const Star: React.FC<{ s: number; r?: number }> = ({ s, r = 0 }) => (
  <svg viewBox="0 0 24 24" width={s} height={s} style={{ transform: `rotate(${r}deg)`, filter: 'drop-shadow(0 4px 0 rgba(90,0,4,.35))' }}>
    <path d="M12 1.8l3.1 6.4 7 1-5.1 4.9 1.2 7-6.2-3.3-6.2 3.3 1.2-7L1.9 9.2l7-1z" fill={C.mustard} stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);
const NfcIcon: React.FC<{ s: number }> = ({ s }) => (
  <svg viewBox="0 0 64 64" width={s} height={s}>
    <rect x="22" y="12" width="20" height="36" rx="4" fill="none" stroke={C.red} strokeWidth="4" />
    <circle cx="32" cy="42" r="2.4" fill={C.red} />
    {[0, 1].map(i => <g key={i} fill="none" stroke={C.red} strokeWidth="4" strokeLinecap="round">
      <path d={`M${14 - i * 7} ${22 - i * 4} q ${-6 - i * 2} ${8 + i * 4} 0 ${16 + i * 8}`} />
      <path d={`M${50 + i * 7} ${22 - i * 4} q ${6 + i * 2} ${8 + i * 4} 0 ${16 + i * 8}`} />
    </g>)}
  </svg>
);
const StepChip: React.FC<{ n: number; t: string }> = ({ n, t }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, width: 170 }}>
    <div style={{ width: 44, height: 44, borderRadius: 22, background: C.mustard, color: C.red, fontFamily: F.num, fontWeight: 900, fontSize: 26,
      display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 0 rgba(90,0,4,.35)' }}>{n}</div>
    <div style={{ color: '#fff', fontFamily: F.head, fontWeight: 900, fontSize: 21, whiteSpace: 'nowrap' }}>{t}</div>
  </div>
);
const BigStar: React.FC<{ x: number; y: number; s: number; r: number; op: number }> = ({ x, y, s, r, op }) => (
  <svg viewBox="0 0 24 24" width={s} height={s} style={{ position: 'absolute', left: x, top: y, transform: `rotate(${r}deg)`, opacity: op }}>
    <path d="M12 1.8l3.1 6.4 7 1-5.1 4.9 1.2 7-6.2-3.3-6.2 3.3 1.2-7L1.9 9.2l7-1z" fill="none" stroke={C.mustard} strokeWidth="1" strokeLinejoin="round" />
  </svg>
);
const TapTarget: React.FC<{ cx: number; cy: number }> = ({ cx, cy }) => (
  <>
    {[110, 86, 62].map((r, i) => <div key={r} style={{ position: 'absolute', left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: r, zIndex: 12,
      border: i === 2 ? 'none' : `4px ${i === 0 ? 'dashed' : 'solid'} ${C.red}`, opacity: i === 0 ? 0.45 : 0.8, background: i === 2 ? C.red : 'transparent' }} />)}
    <div style={{ position: 'absolute', left: cx - 40, top: cy - 40, width: 80, height: 80, zIndex: 13 }}>
      <svg viewBox="0 0 64 64" width={80} height={80}>
        <rect x="22" y="12" width="20" height="36" rx="4" fill="none" stroke="#fff" strokeWidth="4" />
        <circle cx="32" cy="42" r="2.4" fill="#fff" />
        <g fill="none" stroke={C.mustard} strokeWidth="4" strokeLinecap="round"><path d="M14 22 q -6 8 0 16" /><path d="M50 22 q 6 8 0 16" /><path d="M7 18 q -8 12 0 24" /><path d="M57 18 q 8 12 0 24" /></g>
      </svg>
    </div>
  </>
);
export const Stand: React.FC = () => {
  const PX = 44, PY = 352, PW2 = SW2 - PX * 2, PH2 = 330;
  const qrS = 214, qrX = PX + 34, qrY = PY + 38;
  const tapX = PX + PW2 - 34 - 110, tapY = qrY + qrS / 2;
  return (
    <AbsoluteFill style={{ direction: 'rtl', overflow: 'hidden', fontFamily: F.head,
      background: `radial-gradient(ellipse 90% 65% at 50% 40%, ${C.redHi} 0%, ${C.red} 55%, ${C.redLo} 100%)` }}>
      <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.06) 1.4px, transparent 1.6px)', backgroundSize: '20px 20px' }} />
      <BigStar x={-90} y={120} s={300} r={-18} op={0.22} /><BigStar x={470} y={-60} s={260} r={14} op={0.18} /><BigStar x={430} y={700} s={320} r={8} op={0.16} />
      <Logo y={40} w={210} x={(SW2 - 210) / 2} />
      <Line y={186} size={70} font={F.fun} w={SW2}>عجبك الأكل؟</Line>
      <Box y={276} size={40} r={-2} w={SW2}>قيّمنا ع جوجل</Box>
      {/* the ticket panel: QR on one side, NFC tap zone on the other */}
      <div style={{ position: 'absolute', left: PX, top: PY, width: PW2, height: PH2, background: C.cream, borderRadius: 34, zIndex: 9,
        boxShadow: '0 24px 40px rgba(50,0,0,.45)', border: `5px solid ${C.mustard}` }} />
      <div style={{ position: 'absolute', left: SW2 / 2 - 1, top: PY + 30, width: 0, height: PH2 - 60, borderLeft: '3px dashed #d8c9bb', zIndex: 10 }} />
      <div style={{ position: 'absolute', left: qrX, top: qrY, width: qrS, height: qrS, background: '#fff', borderRadius: 18, zIndex: 11, boxShadow: '0 0 0 3px #eadfd4', padding: 8, boxSizing: 'border-box' }}>
        <Img src={img('brand/review-qr.png')} style={{ width: '100%', height: '100%' }} /></div>
      <TapTarget cx={tapX + 0} cy={tapY} />
      <div style={{ position: 'absolute', left: SW2 / 2 - 30, top: tapY - 30, width: 60, height: 60, borderRadius: 30, background: C.mustard, color: C.red, zIndex: 14,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.fun, fontSize: 32, border: '4px solid #fff' }}><span style={{ marginTop: -4 }}>أو</span></div>
      {[[qrX + qrS / 2, 'امسح الكود'], [tapX, 'قرّب تلفونك هون']].map(([x, t]) => (
        <div key={t as string} style={{ position: 'absolute', left: (x as number) - 130, top: PY + PH2 - 62, width: 260, textAlign: 'center', zIndex: 12, color: C.red, fontWeight: 900, fontSize: 26 }}>{t}</div>
      ))}
      <div style={{ position: 'absolute', top: 712, left: 0, width: SW2, display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 8, zIndex: 20 }}>
        <Star s={40} r={-12} /><Star s={48} r={-6} /><Star s={58} /><Star s={48} r={6} /><Star s={40} r={12} />
      </div>
      <Line y={782} size={36} w={SW2}>رأيك بيفرق معنا</Line>
      <Line y={830} size={22} w={SW2} style={{ textShadow: 'none', fontWeight: 700, opacity: 0.85 }}>شكراً لأنك اخترت بروستد ع الطريق</Line>
      <Spark x={64} y={300} s={30} /><Spark x={568} y={200} s={24} color="#fff" />
    </AbsoluteFill>
  );
};

// stand v3: red top, mustard bottom; a phone whose screen holds the QR, and a separate NFC tap target
export const Stand2: React.FC = () => {
  const FW = 262, FH = 420, FX = (SW2 - FW) / 2, FY = 330, BZ = 14;
  const qr = 224;
  return (
    <AbsoluteFill style={{ direction: 'rtl', overflow: 'hidden', fontFamily: F.head, background: C.mustard }}>
      <svg width={SW2} height={SH2} style={{ position: 'absolute', left: 0, top: 0 }}>
        <defs><radialGradient id="rg" cx="50%" cy="35%" r="70%"><stop offset="0" stopColor={C.redHi} /><stop offset=".6" stopColor={C.red} /><stop offset="1" stopColor={C.redLo} /></radialGradient></defs>
        <path d={`M0 0 H${SW2} V560 C ${SW2 - 120} 620, 470 520, 330 575 S 110 640, 0 590 Z`} fill="url(#rg)" />
        <path d={`M0 590 C 110 640, 190 630, 330 575 S ${SW2 - 120} 620, ${SW2} 560`} fill="none" stroke="#fff" strokeWidth="6" strokeDasharray="22 16" opacity=".8" />
      </svg>
      <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.06) 1.4px, transparent 1.6px)', backgroundSize: '20px 20px' }} />
      <Logo y={34} w={190} x={(SW2 - 190) / 2} />
      <Line y={168} size={80} font={F.fun} w={SW2}>رأيك يهمّنا!</Line>
      <div style={{ position: 'absolute', top: 270, left: 0, width: SW2, textAlign: 'center', color: '#fff', fontWeight: 900, fontSize: 30, zIndex: 20 }}>
        قيّمنا بـ <span style={{ background: C.mustard, color: C.red, borderRadius: 10, padding: '0 12px 4px' }}>5 نجوم</span> ع جوجل</div>
      {/* phone: the QR sits on its screen */}
      <div style={{ position: 'absolute', left: FX, top: FY, width: FW, height: FH, borderRadius: 44, padding: BZ, zIndex: 15,
        background: 'linear-gradient(145deg,#3b3639,#121012 60%,#2a2628)', boxShadow: '0 40px 60px rgba(40,0,0,.5), 0 0 0 2px #4b4548 inset' }}>
        <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 32, background: '#fff', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: '50%', top: 12, width: 80, height: 22, marginLeft: -40, borderRadius: 12, background: '#111' }} />
          <div style={{ position: 'absolute', top: 50, left: 0, width: '100%', display: 'flex', justifyContent: 'center', gap: 4 }}>
            {[0, 1, 2, 3, 4].map(i => <Star key={i} s={36} />)}
          </div>
          <div style={{ position: 'absolute', left: (FW - BZ * 2 - qr) / 2, top: 100, width: qr, height: qr, borderRadius: 14, boxShadow: '0 0 0 3px #f0e6dc', padding: 4, boxSizing: 'border-box' }}>
            <Img src={img('brand/review-qr2.png')} style={{ width: '100%', height: '100%' }} /></div>
          <div style={{ position: 'absolute', bottom: 22, left: 0, width: '100%', textAlign: 'center', color: C.red, fontWeight: 900, fontSize: 22 }}>امسح الكود بالكاميرا</div>
        </div>
      </div>
      {/* NFC tap target on the mustard side */}
      <div style={{ position: 'absolute', left: 36, top: 640, width: 150, height: 150, borderRadius: 75, border: `4px dashed ${C.red}`, zIndex: 16,
        display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 118, height: 118, borderRadius: 59, background: C.red, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 20px rgba(90,0,4,.35)' }}>
          <svg viewBox="0 0 64 64" width={74} height={74}>
            <rect x="22" y="12" width="20" height="36" rx="4" fill="none" stroke="#fff" strokeWidth="4" /><circle cx="32" cy="42" r="2.4" fill="#fff" />
            <g fill="none" stroke={C.mustard} strokeWidth="4" strokeLinecap="round"><path d="M14 22 q -6 8 0 16" /><path d="M50 22 q 6 8 0 16" /><path d="M7 18 q -8 12 0 24" /><path d="M57 18 q 8 12 0 24" /></g>
          </svg>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 31, top: 798, width: 160, textAlign: 'center', color: C.red, fontWeight: 900, fontSize: 25, lineHeight: 1.15, zIndex: 16 }}>أو قرّب<br />تلفونك هون</div>
      <div style={{ position: 'absolute', left: 470, top: 660, width: 150, textAlign: 'center', color: C.red, zIndex: 16 }}>
        <div style={{ fontFamily: F.fun, fontSize: 46, lineHeight: 1.05 }}>شكراً</div>
        <div style={{ fontFamily: F.fun, fontSize: 34, lineHeight: 1.1 }}>إنك</div>
        <div style={{ fontFamily: F.fun, fontSize: 34, lineHeight: 1.1 }}>معنا</div>
      </div>
      <Spark x={70} y={200} s={32} /><Spark x={560} y={250} s={26} color="#fff" /><Spark x={560} y={830} s={30} color={C.red} /><Spark x={470} y={640} s={22} color={C.red} />
    </AbsoluteFill>
  );
};
