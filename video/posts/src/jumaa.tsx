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

// v3: Friday morning: warm sunrise over a city-and-mosque skyline, bold modern type
const Skyline: React.FC<{ y: number; color: string }> = ({ y, color }) => {
  const b: [number, number, number][] = [[0, 150, 90], [80, 210, 70], [140, 170, 100], [230, 120, 60], [600, 140, 80], [670, 230, 60], [720, 170, 110], [820, 260, 70], [880, 150, 100], [970, 200, 110]];
  return (
    <svg width={W} height={H - y + 40} style={{ position: 'absolute', left: 0, top: y - 40, zIndex: 6 }}>
      <g fill={color} transform="translate(0 40)">
        {b.map(([x, h, w], i) => <rect key={i} x={x} y={360 - h} width={w} height={h + 2000} />)}
        {/* mosque in the middle */}
        <path d="M330 360 V260 Q330 170 450 150 Q570 170 570 260 V360Z" />
        <rect x="444" y="118" width="12" height="36" rx="4" />
        <path d="M285 360 V120 L300 92 L315 120 V360Z" /><rect x="280" y="160" width="40" height="10" rx="4" />
        <path d="M585 360 V120 L600 92 L615 120 V360Z" /><rect x="580" y="160" width="40" height="10" rx="4" />
        <rect x="0" y="355" width={W} height="2000" />
      </g>
      {[[100, 240], [190, 260], [760, 230], [900, 270], [1000, 250]].map(([x, yy], i) =>
        <rect key={i} x={x} y={yy + 40} width={14} height={20} fill={GOLD} opacity={0.75} />)}
    </svg>
  );
};
const Bird: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <svg viewBox="0 0 40 16" width={40 * s} height={16 * s} style={{ position: 'absolute', left: x, top: y, zIndex: 5 }}>
    <path d="M2 10 Q11 0 20 9 Q29 0 38 10" fill="none" stroke={C.redDeep} strokeWidth="3" strokeLinecap="round" />
  </svg>
);
export const Jumaa3: React.FC = () => (
  <AbsoluteFill style={{ direction: 'rtl', overflow: 'hidden', fontFamily: F.head,
    background: `linear-gradient(180deg, ${C.redLo} 0%, ${C.red} 30%, #D9361A 58%, #F08A2E 72%, ${C.mustard} 80%)` }}>
    <div style={{ position: 'absolute', left: W / 2 - 300, top: 1040, width: 600, height: 600, borderRadius: 300, zIndex: 2,
      background: 'radial-gradient(circle, #FFF4D6 0%, #FFE09A 45%, rgba(250,182,76,0) 72%)' }} />
    <div style={{ position: 'absolute', left: W / 2 - 170, top: 1170, width: 340, height: 340, borderRadius: 170, background: '#FFE7AE', zIndex: 3, opacity: 0.95 }} />
    <Bird x={250} y={1130} s={1.8} /><Bird x={350} y={1080} s={1.2} /><Bird x={720} y={1150} s={1.5} /><Bird x={650} y={1095} s={1.0} />
    <Skyline y={1330} color="#4a0306" />
    <div style={{ position: 'absolute', left: 0, top: 300, width: W, textAlign: 'center', zIndex: 10, lineHeight: 1 }}>
      <div style={{ fontFamily: F.fun, fontSize: 250, color: '#fff', textShadow: '0 10px 0 rgba(90,0,4,.35)' }}>جمعة</div>
      <div style={{ fontFamily: F.fun, fontSize: 210, color: C.mustard, marginTop: 10, textShadow: '0 10px 0 rgba(90,0,4,.35)' }}>مباركة</div>
    </div>
    <div style={{ position: 'absolute', left: 0, top: 860, width: W, display: 'flex', justifyContent: 'center', zIndex: 10 }}>
      <div style={{ color: '#fff', fontWeight: 700, fontSize: 40, padding: '10px 40px 16px', border: '3px solid rgba(255,255,255,.7)', borderRadius: 60, textAlign: 'center', lineHeight: 1.5 }}>
        لا تنسوا سورة الكهف<br />والصلاة على النبي ﷺ</div>
    </div>
    <Logo y={1590} w={260} x={(W - 260) / 2} />
  </AbsoluteFill>
);

// v4: v3's sunrise skyline + v2's cream card and Ruqaa calligraphy
export const Jumaa4: React.FC = () => {
  const CX = 110, CY = 250, CW = W - 220, CH = 800;
  return (
    <AbsoluteFill style={{ direction: 'rtl', overflow: 'hidden', fontFamily: F.head,
      background: `linear-gradient(180deg, ${C.redLo} 0%, ${C.red} 30%, #D9361A 58%, #F08A2E 72%, ${C.mustard} 80%)` }}>
      <Khatam cx={W / 2} cy={CY + 40} r={360} color={GOLD} sw={3} op={0.35} />
      <Khatam cx={60} cy={1080} r={140} color={GOLD} sw={2} op={0.3} />
      <Khatam cx={W - 50} cy={980} r={110} color={GOLD} sw={2} op={0.3} />
      <div style={{ position: 'absolute', left: W / 2 - 300, top: 1040, width: 600, height: 600, borderRadius: 300, zIndex: 2,
        background: 'radial-gradient(circle, #FFF4D6 0%, #FFE09A 45%, rgba(250,182,76,0) 72%)' }} />
      <div style={{ position: 'absolute', left: W / 2 - 170, top: 1170, width: 340, height: 340, borderRadius: 170, background: '#FFE7AE', zIndex: 3, opacity: 0.95 }} />
      <Bird x={250} y={1130} s={1.8} /><Bird x={350} y={1080} s={1.2} /><Bird x={720} y={1150} s={1.5} /><Bird x={650} y={1095} s={1.0} />
      <Skyline y={1330} color="#4a0306" />
      <div style={{ position: 'absolute', left: CX, top: CY, width: CW, height: CH, background: C.cream, borderRadius: 60, zIndex: 8,
        boxShadow: '0 40px 70px rgba(40,0,0,.45)', border: `6px solid ${GOLD}` }}>
        <div style={{ position: 'absolute', inset: 16, borderRadius: 46, border: `2px solid ${GOLD2}`, opacity: 0.6 }} />
      </div>
      <div style={{ position: 'absolute', left: 0, top: CY + 56, width: W, display: 'flex', justifyContent: 'center', zIndex: 9 }}>
        <div style={{ background: C.red, color: GOLD, fontFamily: AMIRI, fontWeight: 700, fontSize: 38, padding: '2px 38px 10px', borderRadius: 40 }}>يوم الجمعة</div>
      </div>
      <div style={{ position: 'absolute', left: 0, top: CY + 120, width: W, textAlign: 'center', zIndex: 9, fontFamily: RUQAA, fontWeight: 700, color: C.red, lineHeight: 1.05,
        textShadow: `0 7px 0 ${GOLD}` }}>
        <div style={{ fontSize: 215 }}>جمعة</div>
        <div style={{ fontSize: 180, marginTop: -30 }}>مباركة</div>
      </div>
      <div style={{ position: 'absolute', left: (W - 400) / 2, top: CY + 560, width: 400, display: 'flex', alignItems: 'center', gap: 14, zIndex: 9 }}>
        <div style={{ flex: 1, height: 3, background: `linear-gradient(90deg, transparent, ${GOLD2})` }} />
        <div style={{ width: 16, height: 16, background: GOLD2, transform: 'rotate(45deg)' }} />
        <div style={{ flex: 1, height: 3, background: `linear-gradient(90deg, ${GOLD2}, transparent)` }} />
      </div>
      <div style={{ position: 'absolute', left: CX + 50, top: CY + 595, width: CW - 100, textAlign: 'center', zIndex: 9, color: C.ink, fontFamily: AMIRI, fontWeight: 700, fontSize: 52, lineHeight: 1.5 }}>
        اللهم صلِّ وسلّم وبارك<br /><span style={{ color: C.red }}>على نبيّنا محمد ﷺ</span>
      </div>
      <Logo y={1590} w={260} x={(W - 260) / 2} />
    </AbsoluteFill>
  );
};

// v5: light cream background, a tall red Andalusian arch with a mashrabiya lattice, Friday hadith
const Lattice: React.FC<{ id: string; color: string; op: number }> = ({ id, color, op }) => (
  <defs>
    <pattern id={id} width="90" height="90" patternUnits="userSpaceOnUse">
      <g fill="none" stroke={color} strokeWidth="2" opacity={op}>
        <path d="M45 0 L90 45 L45 90 L0 45Z" />
        <path d="M45 18 L72 45 L45 72 L18 45Z" />
        <circle cx="45" cy="45" r="8" />
        <circle cx="0" cy="0" r="8" /><circle cx="90" cy="0" r="8" /><circle cx="0" cy="90" r="8" /><circle cx="90" cy="90" r="8" />
      </g>
    </pattern>
  </defs>
);
// pointed horseshoe arch, the shape of a mosque window
const archPath = (x0: number, x1: number, y0: number, y1: number) => {
  const mid = (x0 + x1) / 2, sp = y0 + 330;
  return `M${x0} ${y1} V${sp} C${x0 - 30} ${y0 + 170}, ${mid - 170} ${y0 + 20}, ${mid} ${y0} C${mid + 170} ${y0 + 20}, ${x1 + 30} ${y0 + 170}, ${x1} ${sp} V${y1} Z`;
};
const Corner: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <svg viewBox="0 0 160 160" width={160} height={160} style={{ position: 'absolute', left: x, top: y, transform: `rotate(${r}deg)`, zIndex: 4 }}>
    <g fill="none" stroke={C.red} strokeWidth="4" strokeLinecap="round">
      <path d="M10 150 V40 Q10 10 40 10 H150" />
      <path d="M30 150 V60 Q30 30 60 30 H150" opacity=".5" />
      <path d="M10 40 Q55 40 55 85 Q55 55 85 55 Q85 10 40 10" />
    </g>
    <circle cx="70" cy="70" r="7" fill={C.mustard} />
  </svg>
);
export const Jumaa5: React.FC = () => {
  const X0 = 130, X1 = W - 130, Y0 = 300, Y1 = 1480;
  return (
    <AbsoluteFill style={{ direction: 'rtl', overflow: 'hidden', fontFamily: F.head, background: C.cream }}>
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, zIndex: 1 }}>
        <Lattice id="latOut" color={C.red} op={0.07} />
        <Lattice id="latIn" color={GOLD} op={0.16} />
        <defs><linearGradient id="g5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFE3A3" /><stop offset=".5" stopColor={GOLD} /><stop offset="1" stopColor={GOLD2} /></linearGradient>
          <radialGradient id="r5" cx="50%" cy="38%" r="70%"><stop offset="0" stopColor={C.redHi} /><stop offset=".6" stopColor={C.red} /><stop offset="1" stopColor={C.redDeep} /></radialGradient></defs>
        <rect width={W} height={H} fill="url(#latOut)" />
        <path d={archPath(X0 - 34, X1 + 34, Y0 - 40, Y1 + 34)} fill="none" stroke={C.red} strokeWidth="3" opacity=".35" />
        <path d={archPath(X0, X1, Y0, Y1)} fill="url(#r5)" />
        <path d={archPath(X0, X1, Y0, Y1)} fill="url(#latIn)" />
        <path d={archPath(X0 + 22, X1 - 22, Y0 + 26, Y1 - 22)} fill="none" stroke="url(#g5)" strokeWidth="4" />
        <path d={archPath(X0 + 36, X1 - 36, Y0 + 44, Y1 - 36)} fill="none" stroke="url(#g5)" strokeWidth="1.5" opacity=".7" />
        {/* the finial on top of the arch */}
        <g transform={`translate(${W / 2} ${Y0 - 40})`} fill={C.red}>
          <rect x="-4" y="-70" width="8" height="70" rx="3" /><circle cx="0" cy="-40" r="14" /><circle cx="0" cy="-74" r="9" />
        </g>
        <rect x={X0 - 60} y={Y1 + 34} width={X1 - X0 + 120} height="10" rx="5" fill={C.red} />
      </svg>
      <Corner x={30} y={40} r={0} /><Corner x={W - 190} y={40} r={90} />
      <div style={{ position: 'absolute', left: 0, top: Y0 + 190, width: W, display: 'flex', justifyContent: 'center', zIndex: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, color: GOLD, fontFamily: AMIRI, fontWeight: 700, fontSize: 40 }}>
          <span style={{ width: 12, height: 12, background: GOLD, transform: 'rotate(45deg)' }} />سيّد الأيام<span style={{ width: 12, height: 12, background: GOLD, transform: 'rotate(45deg)' }} />
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, top: Y0 + 250, width: W, textAlign: 'center', zIndex: 8, fontFamily: RUQAA, fontWeight: 700, lineHeight: 1.05,
        filter: 'drop-shadow(0 8px 10px rgba(40,0,0,.45))' }}>
        <div style={{ background: 'linear-gradient(180deg,#FFF6DE 0%, #FFE3A3 45%, #F3C46B 100%)', WebkitBackgroundClip: 'text', color: 'transparent', fontSize: 230, padding: '30px 0 60px', margin: '-30px 0 -60px' }}>جمعة</div>
        <div style={{ background: 'linear-gradient(180deg,#FFF6DE 0%, #FFE3A3 45%, #F3C46B 100%)', WebkitBackgroundClip: 'text', color: 'transparent', fontSize: 190, padding: '30px 0 70px', margin: '-40px 0 -70px' }}>مباركة</div>
      </div>
      <div style={{ position: 'absolute', left: X0 + 80, top: Y0 + 770, width: X1 - X0 - 160, zIndex: 8, textAlign: 'center' }}>
        <div style={{ color: GOLD, fontFamily: AMIRI, fontWeight: 700, fontSize: 38, marginBottom: 6 }}>قال رسول الله ﷺ</div>
        <div style={{ color: C.cream, fontFamily: AMIRI, fontWeight: 700, fontSize: 46, lineHeight: 1.6 }}>
          إنّ من أفضلِ أيّامكم يومَ الجمعة<br />فأكثِروا عليَّ من الصلاةِ فيه
        </div>
        <div style={{ color: GOLD, fontFamily: AMIRI, fontWeight: 700, fontSize: 32, marginTop: 14 }}>رواه أبو داود</div>
      </div>
      <Logo y={1560} w={250} x={(W - 250) / 2} />
    </AbsoluteFill>
  );
};
