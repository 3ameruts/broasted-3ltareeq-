import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Box, Line, Logo, Spark } from './kit';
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
export const Stand: React.FC = () => {
  const Q = 280, QX = (SW2 - Q) / 2, QY = 412;
  return (
    <AbsoluteFill style={{ direction: 'rtl', overflow: 'hidden', fontFamily: F.head,
      background: `radial-gradient(ellipse 90% 70% at 50% 45%, ${C.redHi} 0%, ${C.red} 55%, ${C.redLo} 100%)` }}>
      <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.06) 1.4px, transparent 1.6px)', backgroundSize: '20px 20px' }} />
      {/* a soft road curve, like the one in the logo, behind the bottom */}
      <svg width={SW2} height={SH2} style={{ position: 'absolute', left: 0, top: 0 }}>
        <path d={`M-40 ${SH2 + 25} C 160 ${SH2 - 70}, 480 ${SH2 + 30}, ${SW2 + 40} ${SH2 - 50}`} fill="none" stroke="rgba(0,0,0,.18)" strokeWidth="70" strokeLinecap="round" />
        <path d={`M-40 ${SH2 + 25} C 160 ${SH2 - 70}, 480 ${SH2 + 30}, ${SW2 + 40} ${SH2 - 50}`} fill="none" stroke={C.mustard} strokeWidth="4" strokeDasharray="18 16" opacity=".7" />
      </svg>
      <Logo y={46} w={240} x={(SW2 - 240) / 2} />
      <div style={{ position: 'absolute', top: 196, left: 0, width: SW2, display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 6, zIndex: 20 }}>
        <Star s={38} r={-14} /><Star s={46} r={-7} /><Star s={56} /><Star s={46} r={7} /><Star s={38} r={14} />
      </div>
      <Line y={258} size={58} font={F.fun} w={SW2}>رأيك بيفرق معنا!</Line>
      <Box y={330} size={34} r={-2} w={SW2}>قيّمنا ع جوجل بثواني</Box>
      {/* QR area: plain white, the printer puts the code here */}
      <div style={{ position: 'absolute', left: QX, top: QY, width: Q, height: Q, background: '#fff', borderRadius: 26, boxShadow: '0 18px 30px rgba(50,0,0,.4)', zIndex: 10 }} />
      <svg width={SW2} height={SH2} style={{ position: 'absolute', left: 0, top: 0, zIndex: 11 }}>
        <g fill="none" stroke={C.mustard} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
          {[[QX - 20, QY - 20, 1, 1], [QX + Q + 20, QY - 20, -1, 1], [QX - 20, QY + Q + 20, 1, -1], [QX + Q + 20, QY + Q + 20, -1, -1]].map(([x, y, dx, dy], i) =>
            <path key={i} d={`M${x} ${y + dy * 48} V${y + dy * 14} Q${x} ${y} ${x + dx * 14} ${y} H${x + dx * 48}`} />)}
        </g>
      </svg>
      <div style={{ position: 'absolute', left: QX + Q - 40, top: QY + Q - 58, width: 96, height: 96, borderRadius: 48, background: C.mustard, border: '5px solid #fff', zIndex: 20,
        display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 20px rgba(50,0,0,.4)' }}><NfcIcon s={70} /></div>
      <div style={{ position: 'absolute', top: QY + Q + 46, left: 0, width: SW2, display: 'flex', justifyContent: 'center', gap: 4, zIndex: 20 }}>
        <StepChip n={1} t="قرّب تلفونك" /><StepChip n={2} t="اختار 5 نجوم" /><StepChip n={3} t="اكتب رأيك" />
      </div>
      <Line y={QY + Q + 150} size={24} w={SW2} style={{ textShadow: 'none', fontWeight: 700, opacity: 0.9 }}>أو امسح الكود بالكاميرا</Line>
      <Spark x={60} y={210} s={34} /><Spark x={560} y={250} s={26} color="#fff" />
    </AbsoluteFill>
  );
};
