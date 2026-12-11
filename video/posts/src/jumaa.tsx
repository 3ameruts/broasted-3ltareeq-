import React from 'react';
import { AbsoluteFill, continueRender, delayRender } from 'remotion';
import '@fontsource/aref-ruqaa/arabic-700.css';
import '@fontsource/amiri/arabic-700.css';
import { Logo } from './kit';
import { C, F } from './theme';

// Friday greeting story, 1080x1920. Keeps text out of the top 250px and bottom 300px (IG/FB story UI).
const h = delayRender('jumaa fonts');
Promise.all(['700 80px "Aref Ruqaa"', '700 40px Amiri'].map(f => document.fonts.load(f, 'جمعة مباركة'))).then(() => continueRender(h)).catch(() => continueRender(h));

const GOLD = '#F3C46B', GOLD2 = '#C9963F';
const W = 1080, H = 1920;
const RUQAA = '"Aref Ruqaa", serif', AMIRI = '"Amiri", serif';

const Lantern: React.FC<{ x: number; len: number; s: number }> = ({ x, len, s }) => (
  <div style={{ position: 'absolute', left: x - 50 * s, top: 0, width: 100 * s, zIndex: 6 }}>
    <div style={{ width: 2, height: len, margin: '0 auto', background: `linear-gradient(${GOLD2}, ${GOLD})` }} />
    <div style={{ position: 'relative' }}>
      <div style={{ position: 'absolute', left: '50%', top: 70 * s, width: 260 * s, height: 260 * s, marginLeft: -130 * s, borderRadius: '50%',
        background: 'radial-gradient(closest-side, rgba(255,196,90,.45), transparent)' }} />
      <svg viewBox="0 0 100 190" width={100 * s} height={190 * s} style={{ position: 'relative' }}>
        <path d="M50 0 v10" stroke={GOLD} strokeWidth="3" />
        <path d="M30 10 h40 l8 18 h-56z" fill={GOLD} />
        <path d="M22 28 h56 l12 40 -12 70 h-56 l-12 -70z" fill="rgba(255,190,90,.25)" stroke={GOLD} strokeWidth="3.5" />
        <path d="M50 28 v110 M22 28 L10 68 L22 138 M78 28 L90 68 L78 138 M10 68 h80" fill="none" stroke={GOLD} strokeWidth="2.5" />
        <ellipse cx="50" cy="83" rx="10" ry="16" fill="#FFE3A3" />
        <path d="M22 138 h56 l-8 18 h-40z" fill={GOLD} />
        <path d="M50 156 v20" stroke={GOLD} strokeWidth="3" /><circle cx="50" cy="182" r="6" fill={GOLD} />
      </svg>
    </div>
  </div>
);

// an eight-point star tile for the faint background pattern
const Pattern: React.FC = () => (
  <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, opacity: 0.09 }}>
    <defs>
      <pattern id="star8" width="120" height="120" patternUnits="userSpaceOnUse">
        <g fill="none" stroke={GOLD} strokeWidth="2">
          <rect x="30" y="30" width="60" height="60" />
          <rect x="30" y="30" width="60" height="60" transform="rotate(45 60 60)" />
          <circle cx="60" cy="60" r="14" />
          <path d="M0 0 L30 30 M120 0 L90 30 M0 120 L30 90 M120 120 L90 90" />
        </g>
      </pattern>
    </defs>
    <rect width={W} height={H} fill="url(#star8)" />
  </svg>
);

export const Jumaa: React.FC = () => {
  const AX = 150, AY = 520, AW = W - 300, AH = 1000;
  const arch = (inset: number) => {
    const x0 = AX + inset, x1 = AX + AW - inset, y0 = AY + inset, y1 = AY + AH - inset, mid = (x0 + x1) / 2, sh = 230;
    return `M${x0} ${y1} V${y0 + sh} C${x0} ${y0 + 60}, ${mid - 120} ${y0 + 30}, ${mid} ${y0 - 40} C${mid + 120} ${y0 + 30}, ${x1} ${y0 + 60}, ${x1} ${y0 + sh} V${y1} Z`;
  };
  return (
    <AbsoluteFill style={{ direction: 'rtl', overflow: 'hidden', fontFamily: F.head,
      background: `radial-gradient(ellipse 80% 55% at 50% 52%, ${C.redHi} 0%, ${C.red} 45%, ${C.redLo} 75%, #4a0306 100%)` }}>
      <Pattern />
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, zIndex: 3 }}>
        <defs><linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFE3A3" /><stop offset=".5" stopColor={GOLD} /><stop offset="1" stopColor={GOLD2} /></linearGradient></defs>
        <path d={arch(0)} fill="rgba(60,0,4,.28)" stroke="url(#gold)" strokeWidth="6" />
        <path d={arch(22)} fill="none" stroke="url(#gold)" strokeWidth="2" opacity=".8" />
        {/* crescent at the top of the arch */}
        <mask id="cres"><rect width={W} height={H} fill="#fff" /><circle cx={W / 2 + 26} cy={AY - 140} r="52" fill="#000" /></mask>
        <circle cx={W / 2} cy={AY - 130} r="58" fill="url(#gold)" mask="url(#cres)" />
        {[[180, 380], [880, 330], [960, 560], [120, 640], [220, 1650], [880, 1700]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 3 : 4.5} fill="#FFE3A3" opacity=".8" />)}
      </svg>
      <Lantern x={120} len={250} s={1.15} />
      <Lantern x={W - 120} len={330} s={1.0} />
      <Lantern x={300} len={120} s={0.75} />
      <Lantern x={W - 300} len={170} s={0.8} />
      <div style={{ position: 'absolute', left: 0, top: AY + 160, width: W, textAlign: 'center', zIndex: 10, fontFamily: RUQAA, fontWeight: 700, lineHeight: 1.05,
        filter: 'drop-shadow(0 8px 12px rgba(40,0,0,.5))' }}>
        <div style={{ background: 'linear-gradient(180deg,#FFF1C9 0%, #F3C46B 55%, #C9963F 100%)', WebkitBackgroundClip: 'text', color: 'transparent', fontSize: 250, padding: '30px 0 60px', margin: '-30px 0 -60px' }}>جمعة</div>
        <div style={{ background: 'linear-gradient(180deg,#FFF1C9 0%, #F3C46B 55%, #C9963F 100%)', WebkitBackgroundClip: 'text', color: 'transparent', fontSize: 200, padding: '30px 0 70px', margin: '-40px 0 -70px' }}>مباركة</div>
      </div>
      <div style={{ position: 'absolute', left: (W - 380) / 2, top: AY + 750, width: 380, display: 'flex', alignItems: 'center', gap: 14, zIndex: 10 }}>
        <div style={{ flex: 1, height: 2, background: `linear-gradient(90deg, transparent, ${GOLD})` }} />
        <div style={{ width: 14, height: 14, background: GOLD, transform: 'rotate(45deg)' }} />
        <div style={{ flex: 1, height: 2, background: `linear-gradient(90deg, ${GOLD}, transparent)` }} />
      </div>
      <div style={{ position: 'absolute', left: AX + 40, top: AY + 790, width: AW - 80, textAlign: 'center', zIndex: 10, color: '#fff', fontFamily: AMIRI, fontWeight: 700, fontSize: 50, lineHeight: 1.5 }}>
        تقبّل الله منّا ومنكم<br />صالح الأعمال
      </div>
      <Logo y={1560} w={250} x={(W - 250) / 2} />
    </AbsoluteFill>
  );
};

// v2: modern, not Ramadan: cream card, gold eight-point rosette, mosque line art, salawat
const Khatam: React.FC<{ cx: number; cy: number; r: number; color: string; sw: number; op?: number }> = ({ cx, cy, r, color, sw, op = 1 }) => (
  <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, opacity: op }}>
    <g fill="none" stroke={color} strokeWidth={sw} strokeLinejoin="round">
      <rect x={cx - r} y={cy - r} width={r * 2} height={r * 2} />
      <rect x={cx - r} y={cy - r} width={r * 2} height={r * 2} transform={`rotate(45 ${cx} ${cy})`} />
      <circle cx={cx} cy={cy} r={r * 0.62} />
      <rect x={cx - r * .62} y={cy - r * .62} width={r * 1.24} height={r * 1.24} transform={`rotate(22.5 ${cx} ${cy})`} />
      <rect x={cx - r * .62} y={cy - r * .62} width={r * 1.24} height={r * 1.24} transform={`rotate(67.5 ${cx} ${cy})`} />
    </g>
  </svg>
);
const Mosque: React.FC<{ w: number; color: string }> = ({ w, color }) => (
  <svg viewBox="0 0 500 200" width={w} height={w * 0.4}>
    <g fill={color}>
      <path d="M150 200 V120 Q150 40 250 20 Q350 40 350 120 V200Z" />
      <rect x="244" y="0" width="12" height="24" rx="4" />
      <path d="M70 200 V70 L82 50 L94 70 V200Z" /><rect x="66" y="96" width="32" height="8" rx="3" />
      <path d="M406 200 V70 L418 50 L430 70 V200Z" /><rect x="402" y="96" width="32" height="8" rx="3" />
      <path d="M110 200 V150 Q110 128 132 122 Q150 128 150 150 V200Z" opacity=".75" />
      <path d="M350 200 V150 Q350 128 368 122 Q390 128 390 150 V200Z" opacity=".75" />
      <rect x="0" y="194" width="500" height="6" rx="3" />
    </g>
    <path d="M232 200 V150 Q232 132 250 128 Q268 132 268 150 V200Z" fill={C.cream} />
  </svg>
);
export const Jumaa2: React.FC = () => {
  const CX = 100, CY = 430, CW = W - 200, CH = 1060;
  return (
    <AbsoluteFill style={{ direction: 'rtl', overflow: 'hidden', fontFamily: F.head,
      background: `linear-gradient(160deg, ${C.redHi} 0%, ${C.red} 45%, ${C.redLo} 100%)` }}>
      <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(115deg, rgba(255,255,255,.05) 0 60px, transparent 60px 160px)' }} />
      <Khatam cx={W / 2} cy={CY + 10} r={330} color={GOLD} sw={3} op={0.55} />
      <Khatam cx={W - 60} cy={H - 260} r={240} color={GOLD} sw={2} op={0.25} />
      <Khatam cx={70} cy={260} r={150} color={GOLD} sw={2} op={0.3} />
      <div style={{ position: 'absolute', left: CX, top: CY, width: CW, height: CH, background: C.cream, borderRadius: 60, zIndex: 5,
        boxShadow: '0 40px 80px rgba(40,0,0,.45)', border: `6px solid ${GOLD}` }}>
        <div style={{ position: 'absolute', inset: 18, borderRadius: 46, border: `2px solid ${GOLD2}`, opacity: 0.6 }} />
      </div>
      <div style={{ position: 'absolute', left: 0, top: CY + 70, width: W, display: 'flex', justifyContent: 'center', zIndex: 8 }}>
        <div style={{ background: C.red, color: GOLD, fontFamily: AMIRI, fontWeight: 700, fontSize: 40, padding: '4px 40px 12px', borderRadius: 40 }}>يوم الجمعة</div>
      </div>
      <div style={{ position: 'absolute', left: 0, top: CY + 150, width: W, textAlign: 'center', zIndex: 8, fontFamily: RUQAA, fontWeight: 700, color: C.red, lineHeight: 1.05,
        textShadow: `0 8px 0 ${GOLD}` }}>
        <div style={{ fontSize: 240 }}>جمعة</div>
        <div style={{ fontSize: 200, marginTop: -30 }}>مباركة</div>
      </div>
      <div style={{ position: 'absolute', left: (W - 420) / 2, top: CY + 640, width: 420, display: 'flex', alignItems: 'center', gap: 14, zIndex: 8 }}>
        <div style={{ flex: 1, height: 3, background: `linear-gradient(90deg, transparent, ${GOLD2})` }} />
        <div style={{ width: 16, height: 16, background: GOLD2, transform: 'rotate(45deg)' }} />
        <div style={{ flex: 1, height: 3, background: `linear-gradient(90deg, ${GOLD2}, transparent)` }} />
      </div>
      <div style={{ position: 'absolute', left: CX + 60, top: CY + 680, width: CW - 120, textAlign: 'center', zIndex: 8, color: C.ink, fontFamily: AMIRI, fontWeight: 700, fontSize: 48, lineHeight: 1.55 }}>
        اللهم صلِّ وسلّم وبارك<br />على نبيّنا محمد
      </div>
      <div style={{ position: 'absolute', left: (W - 520) / 2, top: CY + CH - 26 - 208, zIndex: 8, opacity: 0.9 }}><Mosque w={520} color={C.red} /></div>
      <Logo y={1560} w={250} x={(W - 250) / 2} />
    </AbsoluteFill>
  );
};
