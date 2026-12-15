import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { C, F } from './theme';

// Light polish of the influencer reel: warmer grade, captions, a short hook title, one gentle push-in, a branded end card.
const FPS = 30, END = 29.6;
type Cap = [number, number, string];
const CAPS: Cap[] = [
  // 0–2.5s: the original already has its own text («بروستد عالطريق، وهاد، يمان»)
  [2.6, 3.45, 'شو ماله يمان؟'], [3.48, 5.16, 'أكثر وجبة بيطلبها يمان؟'],
  [5.2, 6.84, '*بروستد أربع قطع*'], [6.86, 8.08, 'خلص، يعني زي دايماً'], [8.1, 9.28, 'من *ثلاث سنين*'], [9.3, 10.24, 'بيطلب نفس الوجبة'],
  [10.26, 11.36, '*بروستد أربع قطع*'], [11.38, 13.1, 'واليوم ضروري نعرف *شو السبب*'], [13.14, 14.98, 'مرحبا، كيفك؟'], [15.0, 15.7, 'بدنا نسألك سؤال'],
  [15.72, 17.5, 'ليش دايماً بتطلب *وجبة البروستد*؟'], [17.56, 20.14, 'صراحةً، لأنه أكثر محل'], [20.16, 21.56, 'من جوّا الجاج *طري*'],
  [21.58, 22.68, 'ومن برّا *كرنشي*'], [22.7, 24.74, 'ومن لما فتح محافظ على *نفس الرتم*'], [24.76, 26.06, 'وهيك يمان جاوبنا اليوم'],
  [26.08, 26.94, 'وإنتو احكولنا'], [26.96, 28.7, 'شو بتحبوا تطلبوا أكثر إشي'], [28.72, END, 'من *بروستد عالطريق*؟'],
];
const CUTS = [157, 206, 254, 403];  // frames where the original cuts
// a short punch-in and a soft flash on each cut
const cutFx = (f: number) => {
  const c = CUTS.find(k => f >= k && f < k + 9);
  if (c === undefined) return { s: 1, flash: 0 };
  const d = f - c;
  return { s: interpolate(d, [0, 8], [1.08, 1], { easing: Easing.out(Easing.cubic) }), flash: interpolate(d, [0, 4], [0.35, 0], { extrapolateRight: 'clamp' }) };
};
// stickers that pop on the key moments
const Pop: React.FC<{ from: number; to: number; x: number; y: number; r: number; children: React.ReactNode }> = ({ from, to, x, y, r, children }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  if (f < from || f >= to) return null;
  const sIn = spring({ frame: f - from, fps, config: { damping: 9, stiffness: 180 } });
  const out = interpolate(f, [to - 5, to], [1, 0], { extrapolateLeft: 'clamp' });
  return <div style={{ position: 'absolute', left: x, top: y, transform: `rotate(${r}deg) scale(${sIn * out})`, transformOrigin: 'center', direction: 'rtl' }}>{children}</div>;
};
const tag = (bg: string, fg: string): React.CSSProperties => ({ background: bg, color: fg, fontFamily: F.fun, fontWeight: 400, borderRadius: 22,
  boxShadow: '0 14px 28px rgba(0,0,0,.45)', display: 'flex', alignItems: 'center', gap: 14, whiteSpace: 'nowrap' });
const Stickers: React.FC = () => (
  <>
    <Pop from={160} to={204} x={560} y={420} r={6}>
      <div style={{ ...tag('#fff', C.red), fontSize: 58, padding: '8px 28px 16px' }}>
        <Img src={staticFile('food/drum17.webp')} style={{ width: 120, transform: 'rotate(-20deg)' }} />4 قطع</div>
    </Pop>
    <Pop from={258} to={306} x={300} y={430} r={-6}>
      <div style={{ ...tag(C.mustard, C.red), fontSize: 96, padding: '4px 44px 18px' }}>3 سنين!</div>
    </Pop>
    <Pop from={647} to={681} x={110} y={1040} r={-8}>
      <div style={{ position: 'relative' }}>
        <div style={{ ...tag(C.red, '#fff'), fontSize: 64, padding: '4px 30px 14px', border: `5px solid ${C.mustard}` }}>كرنشي!</div>
        <svg viewBox="0 0 60 60" style={{ position: 'absolute', left: -50, top: -46, width: 80 }}>
          {[0, 1, 2].map(i => <path key={i} d={`M50 50 L${50 - 34 * Math.cos(.35 + i * .45)} ${50 - 34 * Math.sin(.35 + i * .45)}`} stroke={C.mustard} strokeWidth="6" strokeLinecap="round" />)}
        </svg>
      </div>
    </Pop>
  </>
);
const Sfx: React.FC = () => (
  <>
    {CUTS.map(c => <Sequence key={c} from={c - 8} durationInFrames={14}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.35} /></Sequence>)}
    {[160, 258, 647].map(c => <Sequence key={c} from={c} durationInFrames={6}><Audio src={staticFile('sfx/pop.wav')} volume={0.4} /></Sequence>)}
    <Sequence from={Math.round(END * FPS) + 2} durationInFrames={34}><Audio src={staticFile('sfx/ding.wav')} volume={0.3} /></Sequence>
  </>
);
const words = (t: string) => t.split('*').map((p, i) => <span key={i} style={{ color: i % 2 ? C.mustard : '#fff' }}>{p}</span>);

const Caption: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS, { fps } = useVideoConfig();
  const c = CAPS.find(([a, b]) => t >= a && t < b);
  if (!c) return null;
  const pop = spring({ frame: f - Math.round(c[0] * FPS), fps, config: { damping: 14, stiffness: 220 } });
  return (
    <div style={{ position: 'absolute', left: 50, right: 50, top: 1250, display: 'flex', justifyContent: 'center', direction: 'rtl' }}>
      <div style={{ fontFamily: F.fun, fontWeight: 400, fontSize: 84, lineHeight: 1.3, letterSpacing: 0.5, textAlign: 'center', transform: `scale(${0.85 + 0.15 * pop}) rotate(${(1 - pop) * -3}deg)`, opacity: pop,
        WebkitTextStroke: '14px #1a0b0c', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(0,0,0,.45)' }}>{words(c[2])}</div>
    </div>
  );
};

const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const o = interpolate(f, [4, 12, 92, 102], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const y = interpolate(f, [4, 14], [-30, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ position: 'absolute', top: 250, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: o, transform: `translateY(${y}px)`, direction: 'rtl' }}>
      <div style={{ background: C.mustard, color: C.red, fontFamily: F.fun, fontWeight: 400, fontSize: 70, padding: '4px 36px 12px', borderRadius: 18,
        transform: 'rotate(-2deg)', boxShadow: '0 12px 26px rgba(0,0,0,.4)' }}>من 3 سنين نفس الوجبة! ليش؟</div>
    </div>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame() - Math.round(END * FPS), { fps } = useVideoConfig();
  if (f < 0) return null;
  const s = spring({ frame: f, fps, config: { damping: 13 } });
  const o = interpolate(f, [0, 6], [0, 1], { extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ opacity: o, direction: 'rtl', alignItems: 'center', justifyContent: 'center',
      background: `radial-gradient(ellipse 85% 60% at 50% 45%, ${C.redHi} 0%, ${C.red} 55%, ${C.redLo} 100%)` }}>
      <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.06) 2px, transparent 2.2px)', backgroundSize: '34px 34px' }} />
      <Img src={staticFile('brand/logo.webp')} style={{ width: 620, transform: `scale(${0.8 + 0.2 * s})`, filter: 'drop-shadow(0 16px 26px rgba(0,0,0,.35))' }} />
      <div style={{ marginTop: 40, fontFamily: F.head, fontWeight: 900, fontSize: 64, color: '#fff', opacity: interpolate(f, [8, 16], [0, 1], { extrapolateRight: 'clamp' }) }}>إربد</div>
      <div style={{ marginTop: 26, background: C.mustard, color: C.red, fontFamily: F.head, fontWeight: 900, fontSize: 50, padding: '6px 34px 14px', borderRadius: 60,
        opacity: interpolate(f, [14, 22], [0, 1], { extrapolateRight: 'clamp' }) }}>اطلب أونلاين · الرابط بالبايو</div>
    </AbsoluteFill>
  );
};

export const Yaman: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS, fx = cutFx(f);
  // one gentle push-in while he gives the answer
  const z = (t >= 17.4 && t < 22.7 ? interpolate(t, [17.4, 17.9], [1, 1.07], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) }) : 1) * fx.s;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ transform: `scale(${z})` }}>
        <OffthreadVideo src={staticFile('raw/yaman.mp4')} style={{ width: '100%', height: '100%', objectFit: 'cover',
          filter: 'sepia(0.12) saturate(1.14) contrast(1.04) brightness(1.02)' }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: '#fff', opacity: fx.flash }} />
      <Hook />
      <Stickers />
      <Caption />
      <Sfx />
      <EndCard />
    </AbsoluteFill>
  );
};
