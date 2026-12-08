import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { C, F, W } from './theme';

export const img = (p: string) => staticFile(p);
type S = React.CSSProperties;

// the red stage: radial light in the middle, darker corners, a soft grain of dots
export const Stage: React.FC<{ children: React.ReactNode; glowY?: number; tone?: 'day' | 'night' }> = ({ children, glowY = 48, tone = 'day' }) => (
  <AbsoluteFill style={{ direction: 'rtl', overflow: 'hidden', fontFamily: F.head,
    background: tone === 'night'
      ? `radial-gradient(ellipse 90% 60% at 50% 70%, ${C.redHi} 0%, ${C.red} 45%, ${C.redLo} 75%, #4a0306 100%)`
      : `radial-gradient(ellipse 85% 70% at 50% ${glowY}%, ${C.redHi} 0%, ${C.red} 50%, ${C.redLo} 100%)` }}>
    <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.05) 1.6px, transparent 1.8px)', backgroundSize: '26px 26px' }} />
    {children}
  </AbsoluteFill>
);

export const Abs: React.FC<{ x: number; y: number; w?: number; h?: number; r?: number; s?: number; z?: number; style?: S; children?: React.ReactNode }> =
  ({ x, y, w, h, r = 0, s = 1, z, style, children }) => (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, transform: `rotate(${r}deg) scale(${s})`, zIndex: z, ...style }}>{children}</div>
  );

export const Pic: React.FC<{ src: string; x: number; y: number; w: number; r?: number; z?: number; shadow?: boolean; flip?: boolean; style?: S }> =
  ({ src, x, y, w, r = 0, z, shadow = true, flip, style }) => (
    <Img src={img(src)} style={{ position: 'absolute', left: x, top: y, width: w, zIndex: z, transform: `rotate(${r}deg) ${flip ? 'scaleX(-1)' : ''}`,
      filter: shadow ? 'drop-shadow(0 28px 30px rgba(40,0,0,.5))' : undefined, ...style }} />
  );

export const Logo: React.FC<{ y?: number; w?: number; x?: number }> = ({ y = 34, w = 230, x }) => (
  <Img src={img('brand/logo.webp')} style={{ position: 'absolute', top: y, left: x ?? (W - w) / 2, width: w, zIndex: 50, filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.25))' }} />
);

// white line of text
export const Line: React.FC<{ y: number; size: number; children: React.ReactNode; color?: string; font?: string; x?: number; w?: number; style?: S; z?: number }> =
  ({ y, size, children, color = C.white, font = F.head, x = 0, w = W, style, z = 20 }) => (
    <div style={{ position: 'absolute', top: y, left: x, width: w, textAlign: 'center', fontFamily: font, fontWeight: 900, fontSize: size, lineHeight: 1.15,
      color, textShadow: '0 6px 0 rgba(90,0,4,.35)', zIndex: z, ...style }}>{children}</div>
  );

// the mustard highlight box with red text, slightly tilted
export const Box: React.FC<{ y: number; size: number; children: React.ReactNode; r?: number; x?: number; w?: number; bg?: string; fg?: string; font?: string; z?: number }> =
  ({ y, size, children, r = -2, x = 0, w = W, bg = C.mustard, fg = C.red, font = F.head, z = 21 }) => (
    <div style={{ position: 'absolute', top: y, left: x, width: w, display: 'flex', justifyContent: 'center', zIndex: z }}>
      <div style={{ background: bg, color: fg, fontFamily: font, fontWeight: 900, fontSize: size, lineHeight: 1.25, padding: `${size * 0.06}px ${size * 0.4}px ${size * 0.12}px`,
        borderRadius: 14, transform: `rotate(${r}deg)`, boxShadow: '0 10px 0 rgba(90,0,4,.35)', whiteSpace: 'nowrap' }}>{children}</div>
    </div>
  );

export const Pill: React.FC<{ y: number; text?: string; dark?: boolean }> = ({ y, text = 'order.broasted3ltareeq.com', dark }) => (
  <div style={{ position: 'absolute', top: y, left: 0, width: W, display: 'flex', justifyContent: 'center', zIndex: 40 }}>
    <div style={{ direction: 'ltr', display: 'flex', alignItems: 'center', gap: 14, background: dark ? C.redDeep : C.white, color: dark ? C.white : C.red, fontFamily: F.num, fontWeight: 900,
      fontSize: 36, padding: '12px 34px 14px', borderRadius: 60, boxShadow: '0 10px 24px rgba(60,0,0,.35)' }}>
      <svg width="34" height="34" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke={dark ? C.mustard : C.red} strokeWidth="2.4" />
        <path d="M2 12h20M12 2c3 3 3 17 0 20M12 2c-3 3-3 17 0 20" fill="none" stroke={dark ? C.mustard : C.red} strokeWidth="2" /></svg>
      {text}
    </div>
  </div>
);

// hand-drawn doodles
export const Arrow: React.FC<{ x: number; y: number; w?: number; r?: number; flip?: boolean; color?: string; curl?: boolean }> = ({ x, y, w = 150, r = 0, flip, color = C.mustard, curl }) => (
  <svg viewBox="0 0 150 110" style={{ position: 'absolute', left: x, top: y, width: w, transform: `rotate(${r}deg) ${flip ? 'scaleX(-1)' : ''}`, zIndex: 30, overflow: 'visible' }}>
    <path d={curl ? 'M10 20 C 60 -10, 110 10, 80 45 C 60 70, 40 40, 75 35 C 110 30, 130 60, 132 92' : 'M10 15 C 50 5, 110 25, 130 90'} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" />
    <path d="M108 80 L132 95 L140 66" fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const Spark: React.FC<{ x: number; y: number; s?: number; color?: string; r?: number }> = ({ x, y, s = 60, color = C.mustard, r = 0 }) => (
  <svg viewBox="0 0 40 40" style={{ position: 'absolute', left: x, top: y, width: s, transform: `rotate(${r}deg)`, zIndex: 30 }}>
    <path d="M20 2 C21 14 26 19 38 20 C26 21 21 26 20 38 C19 26 14 21 2 20 C14 19 19 14 20 2Z" fill={color} />
  </svg>
);
export const Burst: React.FC<{ x: number; y: number; s?: number; color?: string; r?: number }> = ({ x, y, s = 90, color = C.white, r = 0 }) => (
  <svg viewBox="0 0 60 60" style={{ position: 'absolute', left: x, top: y, width: s, transform: `rotate(${r}deg)`, zIndex: 30 }}>
    {[0, 1, 2].map(i => <path key={i} d={`M30 30 L${30 + 26 * Math.cos(-1.2 + i * .55)} ${30 + 26 * Math.sin(-1.2 + i * .55)}`} stroke={color} strokeWidth="5" strokeLinecap="round" />)}
  </svg>
);
export const Squiggle: React.FC<{ x: number; y: number; w?: number; color?: string; r?: number }> = ({ x, y, w = 160, color = C.mustard, r = 0 }) => (
  <svg viewBox="0 0 160 30" style={{ position: 'absolute', left: x, top: y, width: w, transform: `rotate(${r}deg)`, zIndex: 30 }}>
    <path d="M5 15 Q 25 0, 45 15 T 85 15 T 125 15 T 155 15" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" />
  </svg>
);
export const Flame: React.FC<{ size?: number; color?: string; inner?: string; style?: S }> = ({ size = 50, color = '#FF7A1A', inner = C.mustard, style }) => (
  <svg viewBox="0 0 40 52" width={size} height={size * 1.3} style={style}>
    <path d="M20 2 C24 14 36 18 36 33 C36 44 28 50 20 50 C12 50 4 44 4 33 C4 24 10 20 12 12 C15 18 17 20 18 22 C20 15 18 8 20 2Z" fill={color} />
    <path d="M20 24 C22 31 28 33 28 40 C28 46 24 48 20 48 C16 48 12 46 12 40 C12 35 16 33 17 29 C18 31 19 32 20 33 C21 30 20 27 20 24Z" fill={inner} />
  </svg>
);
export const Check: React.FC<{ size?: number; bg?: string; fg?: string }> = ({ size = 44, bg = C.ok, fg = C.white }) => (
  <svg viewBox="0 0 24 24" width={size} height={size}><circle cx="12" cy="12" r="12" fill={bg} /><path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke={fg} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
// big soft light rays behind a hero
export const Rays: React.FC<{ cx: number; cy: number; r?: number; n?: number; op?: number }> = ({ cx, cy, r = 900, n = 18, op = .07 }) => (
  <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 1 }}>
    {Array.from({ length: n }).map((_, i) => {
      const a0 = (i / n) * Math.PI * 2, a1 = a0 + Math.PI / n;
      return <path key={i} d={`M${cx} ${cy} L${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} L${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}Z`} fill={`rgba(255,220,160,${op})`} />;
    })}
  </svg>
);
