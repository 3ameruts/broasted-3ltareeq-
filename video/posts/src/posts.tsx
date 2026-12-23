import React from 'react';
import { AbsoluteFill, Img, random, useVideoConfig } from 'remotion';
import { Phone, PW, PH } from './devices';
import { Abs, Arrow, Box, Burst, Check, Flame, img, Line, Logo, Pic, Pill, Rays, Spark, Squiggle, Stage } from './kit';
import { C, F, W } from './theme';

const sticker = (bg: string, fg: string): React.CSSProperties => ({ background: bg, color: fg, borderRadius: 26, boxShadow: '0 14px 26px rgba(60,0,0,.38)', fontFamily: F.head, fontWeight: 900 });
const PhoneAt: React.FC<{ cx: number; cy: number; s: number; r: number; src: string; z?: number }> = ({ cx, cy, s, r, src, z = 10 }) => (
  <Abs x={cx - PW / 2} y={cy - PH / 2} w={PW} h={PH} s={s} r={r} z={z}>
    <Phone glow={0.25}><Img src={img(src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></Phone>
  </Abs>
);

// 1 — order online: the broasted bursts out of the phone
export const P01: React.FC = () => (
  <Stage glowY={65}>
    <Rays cx={540} cy={900} op={0.08} />
    <Logo />
    <Line y={228} size={92}>صار فيك تطلب</Line>
    <Box y={350} size={118} r={-3}>أونلاين!</Box>
    <PhoneAt cx={540} cy={1100} s={0.64} r={-7} src="ui/01-menu.png" />
    <Pic src="food/cut16.webp" x={170} y={560} w={760} r={-4} z={20} />
    <Spark x={130} y={560} s={70} /><Spark x={880} y={600} s={50} color="#fff" /><Spark x={900} y={900} s={70} />
    <Burst x={150} y={470} s={100} r={-30} /><Burst x={830} y={480} s={100} r={60} />
    <Abs x={40} y={930} r={-10} z={30}><div style={{ ...sticker(C.white, C.red), fontSize: 56, padding: '10px 34px 16px' }}>أسهل</div></Abs>
    <Abs x={800} y={1010} r={9} z={30}><div style={{ ...sticker(C.mustard, C.red), fontSize: 56, padding: '10px 34px 16px' }}>أوفر</div></Abs>
    <Pill y={1250} />
  </Stage>
);

// 2 — split the spice: a 12-piece dial, 8 hot + 4 regular
const Dial: React.FC<{ cx: number; cy: number; R: number }> = ({ cx, cy, R }) => {
  const n = 12, hot = 8, gap = 0.035;
  const pt = (a: number, r: number) => [cx + r * Math.cos(a - Math.PI / 2), cy + r * Math.sin(a - Math.PI / 2)];
  return (
    <>
      <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 5, filter: 'drop-shadow(0 24px 30px rgba(60,0,0,.45))' }}>
        <circle cx={cx} cy={cy} r={R + 18} fill={C.redDeep} />
        {Array.from({ length: n }).map((_, i) => {
          const a0 = (i / n) * Math.PI * 2 + gap, a1 = ((i + 1) / n) * Math.PI * 2 - gap;
          const [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R), [x2, y2] = pt(a1, 150), [x3, y3] = pt(a0, 150);
          return <path key={i} d={`M${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1} L${x2} ${y2} A150 150 0 0 0 ${x3} ${y3}Z`} fill={i < hot ? '#E8410F' : C.cream} />;
        })}
        <circle cx={cx} cy={cy} r={140} fill={C.white} />
      </svg>
      {Array.from({ length: n }).map((_, i) => {
        const a = ((i + 0.5) / n) * Math.PI * 2, [x, y] = pt(a, R * 0.72);
        return <div key={i} style={{ position: 'absolute', left: x - 40, top: y - 40, width: 80, height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 6 }}>
          {i < hot ? <Flame size={46} color={C.mustard} inner="#fff3c4" /> : <div style={{ width: 40, height: 40, borderRadius: 20, background: C.mustard, border: `5px solid ${C.red}` }} />}
        </div>;
      })}
      <div style={{ position: 'absolute', left: cx - 140, top: cy - 110, width: 280, textAlign: 'center', zIndex: 7, color: C.red }}>
        <div style={{ fontFamily: F.num, fontWeight: 900, fontSize: 130, lineHeight: 1 }}>12</div>
        <div style={{ fontFamily: F.head, fontWeight: 900, fontSize: 44, marginTop: -6 }}>قطعة</div>
      </div>
    </>
  );
};
export const P02: React.FC = () => (
  <Stage>
    <Logo />
    <Line y={218} size={112} font={F.fun}>قسّمها على كيفك!</Line>
    <Box y={360} size={60} r={2}>حار وعادي بنفس الوجبة</Box>
    <Dial cx={540} cy={850} R={330} />
    <Abs x={20} y={560} r={-8} z={30}><div style={{ ...sticker('#E8410F', C.white), fontSize: 50, padding: '6px 28px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>8 حار <Flame size={34} color={C.mustard} inner="#fff" /></div></Abs>
    <Arrow x={70} y={650} w={120} r={40} />
    <Abs x={800} y={1060} r={7} z={30}><div style={{ ...sticker(C.cream, C.red), fontSize: 50, padding: '6px 28px 12px' }}>4 عادي</div></Abs>
    <Arrow x={830} y={940} w={110} r={-130} flip />
    <Line y={1210} size={44} style={{ textShadow: 'none' }}>بالطلب الأونلاين.. إنت بتقرر</Line>
    <Pill y={1272} dark />
  </Stage>
);

// 3 — the family receipt
const Row: React.FC<{ a: string; b: string; strong?: boolean }> = ({ a, b, strong }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: strong ? 40 : 36, fontWeight: strong ? 900 : 700, color: strong ? C.red : C.ink, margin: '10px 0' }}>
    <span>{a}</span><span style={{ color: strong ? C.red : '#8a7f84' }}>{b}</span>
  </div>
);
const Dash = () => <div style={{ borderTop: '4px dashed #cfc5bd', margin: '18px 0' }} />;
export const P03: React.FC = () => (
  <Stage>
    <Logo />
    <Line y={222} size={86}>العيلة كلها جوعانة؟</Line>
    <Abs x={150} y={372} w={640} r={3} z={10}>
      <div style={{ background: '#fffdf8', padding: '40px 48px 70px', fontFamily: F.head, boxShadow: '0 30px 50px rgba(50,0,0,.45)',
        clipPath: 'polygon(0 0,100% 0,100% calc(100% - 22px),95% 100%,90% calc(100% - 22px),85% 100%,80% calc(100% - 22px),75% 100%,70% calc(100% - 22px),65% 100%,60% calc(100% - 22px),55% 100%,50% calc(100% - 22px),45% 100%,40% calc(100% - 22px),35% 100%,30% calc(100% - 22px),25% 100%,20% calc(100% - 22px),15% 100%,10% calc(100% - 22px),5% 100%,0 calc(100% - 22px))' }}>
        <div style={{ textAlign: 'center', fontFamily: F.fun, fontSize: 70, color: C.red, lineHeight: 1.1 }}>فاتورة اللمّة</div>
        <div style={{ textAlign: 'center', fontSize: 28, color: '#8a7f84', fontWeight: 700 }}>طاولة: كل العيلة</div>
        <Dash />
        <Row a="وجبة بروستد عائلية" b="×1" />
        <Row a="بطاطا مقرمشة" b="للكل" />
        <Row a="صوصات" b="بزيادة" />
        <Row a="سوالف وضحك" b="مجاناً" />
        <Row a="خناقة ع آخر قطعة" b="مضمونة" />
        <Dash />
        <Row a="المجموع" b="لمّة بتسوى الدنيا" strong />
        <div style={{ marginTop: 22, height: 54, background: 'repeating-linear-gradient(90deg,#2a2528 0 4px,transparent 4px 7px,#2a2528 7px 9px,transparent 9px 14px,#2a2528 14px 20px,transparent 20px 23px)' }} />
      </div>
    </Abs>
    <Pic src="food/cut16.webp" x={590} y={905} w={540} r={-6} z={20} />
    <Spark x={70} y={420} s={70} /><Squiggle x={20} y={760} w={120} r={-70} color="#fff" />
    <Box y={1222} size={52} r={-2} z={30}>وجبات 12 · 16 · 20 قطعة</Box>
  </Stage>
);

// 4 — delivery or pickup
const Scooter: React.FC = () => (
  <svg viewBox="0 0 300 200" width={330}>
    <g fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="60" cy="150" r="34" /><circle cx="235" cy="150" r="34" />
      <path d="M60 150 L120 150 L150 105 L215 105 L235 150" /><path d="M215 105 L200 45 L178 45" />
      <path d="M95 110 L150 110" />
    </g>
    <rect x="70" y="40" width="80" height="62" rx="10" fill={C.mustard} />
    <path d="M90 62 h40 M90 80 h40" stroke={C.red} strokeWidth="8" strokeLinecap="round" />
    <path d="M250 40 h40 M255 70 h30 M262 100 h22" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity=".6" />
  </svg>
);
const Bag: React.FC = () => (
  <div style={{ position: 'relative', width: 300, height: 340 }}>
    <svg viewBox="0 0 300 340" width={300} height={340} style={{ position: 'absolute', left: 0, top: 0 }}>
      <path d="M95 90 C95 20, 205 20, 205 90" fill="none" stroke={C.redDeep} strokeWidth="16" strokeLinecap="round" />
      <path d="M40 90 H260 L245 330 H55 Z" fill="#fff" stroke={C.red} strokeWidth="8" strokeLinejoin="round" />
    </svg>
    <Img src={img('brand/logo.webp')} style={{ position: 'absolute', left: 72, top: 160, width: 156 }} />
  </div>
);
export const P04: React.FC = () => (
  <Stage>
    <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 2 }}>
      <path d="M0 1000 L1080 600 L1080 1350 L0 1350Z" fill={C.mustard} />
      <path d="M0 1000 L1080 600" stroke="#fff" strokeWidth="14" />
    </svg>
    <Logo />
    <Line y={220} size={88}>إنت بتختار..</Line>
    <Box y={335} size={70} r={-2} bg={C.white}>واحنا بنجهّز!</Box>
    <Abs x={60} y={490} z={10} r={-4}><Scooter /></Abs>
    <div style={{ position: 'absolute', left: 540, top: 430, width: 480, textAlign: 'center', zIndex: 10, color: '#fff' }}>
      <div style={{ fontFamily: F.fun, fontSize: 130, lineHeight: 1 }}>توصيل</div>
      <div style={{ fontWeight: 900, fontSize: 46 }}>لباب البيت</div>
    </div>
    <div style={{ position: 'absolute', left: 60, top: 1020, width: 560, textAlign: 'center', zIndex: 10, color: C.red }}>
      <div style={{ fontFamily: F.fun, fontSize: 130, lineHeight: 1 }}>استلام</div>
      <div style={{ fontWeight: 900, fontSize: 46 }}>من الفرع ع طريقك</div>
    </div>
    <Abs x={700} y={880} z={10} r={6}><Bag /></Abs>
    <div style={{ position: 'absolute', left: 540 - 105, top: 800 - 105, width: 210, height: 210, borderRadius: 105, background: C.red, border: '12px solid #fff', zIndex: 20,
      display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.fun, fontSize: 120, color: '#fff', boxShadow: '0 18px 30px rgba(60,0,0,.4)' }}>
      <span style={{ marginTop: -10 }}>أو</span></div>
    <Spark x={330} y={680} s={50} color="#fff" /><Spark x={690} y={950} s={44} color={C.red} />
  </Stage>
);

// 5 — kids meal with hand-drawn doodles
const Crown: React.FC = () => (
  <svg viewBox="0 0 200 130" width={230}>
    <path d="M20 110 L10 30 L60 70 L100 10 L140 70 L190 30 L180 110 Z" fill={C.mustard} stroke="#fff" strokeWidth="8" strokeLinejoin="round" />
    <circle cx="100" cy="88" r="12" fill={C.red} /><circle cx="55" cy="95" r="8" fill="#fff" /><circle cx="145" cy="95" r="8" fill="#fff" />
  </svg>
);
const Doodles: React.FC = () => (
  <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 25 }}>
    <g fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="150" cy="560" r="48" /><path d="M132 548 v4 M168 548 v4 M128 572 Q150 595 172 572" />
      <path d="M930 560 l14 30 32 4 -24 22 7 32 -29 -16 -29 16 7 -32 -24 -22 32 -4Z" />
      <path d="M120 1060 c-30 -30 -60 0 -30 30 l30 30 30 -30 c30 -30 0 -60 -30 -30z" />
      <path d="M960 1000 q 30 30 0 60 q -30 30 0 60" />
      <path d="M80 800 l20 20 M100 800 l-20 20" /><path d="M990 820 l20 20 M1010 820 l-20 20" />
    </g>
  </svg>
);
export const P05: React.FC = () => (
  <Stage>
    <Logo />
    <Line y={216} size={104} font={F.fun}>وجبة الأبطال الصغار</Line>
    <Box y={352} size={64} r={2}>حجم صغير.. فرحة كبيرة</Box>
    <div style={{ position: 'absolute', left: 190, top: 560, width: 700, height: 700, borderRadius: 350, background: 'rgba(255,255,255,.09)', zIndex: 2 }} />
    <Pic src="food/cut19-kids.webp" x={225} y={500} w={640} r={-3} z={10} />
    <Abs x={600} y={440} r={18} z={30}><Crown /></Abs>
    <Doodles />
    <Spark x={830} y={760} s={60} /><Spark x={180} y={900} s={46} color="#fff" /><Spark x={880} y={1150} s={40} color="#fff" />
    <Arrow x={95} y={680} w={130} r={20} curl />
    <Line y={1258} size={44} style={{ textShadow: 'none' }}>اطلبها أونلاين أو من الفرع</Line>
  </Stage>
);

// 6 — branches on a winding road
const ROAD = 'M560 1400 C560 1240, 230 1200, 250 1030 S 860 860, 810 720 S 420 600, 470 470';
const Pin: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <svg viewBox="0 0 60 80" width={86} style={{ position: 'absolute', left: x - 43, top: y - 112, zIndex: 20, filter: 'drop-shadow(0 8px 8px rgba(0,0,0,.35))' }}>
    <path d="M30 78 C30 78 4 46 4 28 A26 26 0 0 1 56 28 C56 46 30 78 30 78Z" fill={C.mustard} stroke="#fff" strokeWidth="4" />
    <circle cx="30" cy="28" r="10" fill={C.red} />
  </svg>
);
const Tag: React.FC<{ x: number; y: number; t: string; n: number; r?: number }> = ({ x, y, t, n, r = 0 }) => (
  <Abs x={x} y={y} r={r} z={22}><div style={{ ...sticker('#fff', C.red), fontSize: 46, padding: '8px 26px 14px', display: 'flex', alignItems: 'center', gap: 14, whiteSpace: 'nowrap' }}>
    <span style={{ background: C.red, color: '#fff', borderRadius: 30, width: 52, height: 52, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.num, fontSize: 34 }}>{n}</span>{t}</div></Abs>
);
export const P06: React.FC = () => (
  <Stage>
    <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 5 }}>
      <path d={ROAD} fill="none" stroke="#fff" strokeWidth="150" strokeLinecap="round" />
      <path d={ROAD} fill="none" stroke="#3a1013" strokeWidth="128" strokeLinecap="round" />
      <path d={ROAD} fill="none" stroke={C.mustard} strokeWidth="9" strokeDasharray="36 30" />
    </svg>
    <Logo />
    <Line y={218} size={96}>قريبين منك</Line>
    <Box y={335} size={66} r={-2}>3 فروع ع طريقك</Box>
    <Pin x={250} y={1030} /><Tag x={330} y={985} t="دوّار العيادات" n={1} r={-3} />
    <Pin x={810} y={720} /><Tag x={300} y={680} t="دوّار الدرّة" n={2} r={3} />
    <Pin x={470} y={500} /><Tag x={560} y={470} t="مجمع عمّان" n={3} r={-2} />
    <Pic src="brand/mascot.png" x={860} y={930} w={140} r={12} z={15} />
    <Squiggle x={40} y={640} w={130} color="#fff" r={-10} /><Spark x={110} y={780} s={50} />
    <Pill y={1262} />
  </Stage>
);

// 7 — late night cravings
const Skyline: React.FC = () => {
  const b = [[0, 140, 120], [110, 230, 90], [195, 170, 120], [310, 260, 80], [385, 150, 110], [490, 200, 95], [580, 120, 120], [695, 240, 85], [775, 180, 110], [880, 270, 90], [965, 160, 115]];
  return (
    <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 3 }}>
      {b.map(([x, h, w], i) => <g key={i}><rect x={x} y={1350 - h} width={w} height={h} fill="#5a0307" />
        {Array.from({ length: Math.floor(h / 46) }).map((_, j) => Array.from({ length: Math.floor(w / 34) }).map((__, k) =>
          ((i + j + k) % 3 === 0) && <rect key={`${j}-${k}`} x={x + 12 + k * 30} y={1350 - h + 18 + j * 44} width={14} height={20} fill={C.mustard} opacity={0.8} />))}</g>)}
    </svg>
  );
};
export const P07: React.FC = () => (
  <Stage tone="night">
    <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 2 }}>
      <defs><mask id="moon"><rect width="1080" height="1350" fill="#fff" /><circle cx="910" cy="150" r="80" fill="#000" /></mask></defs>
      <circle cx="880" cy="170" r="90" fill={C.mustard} mask="url(#moon)" />
      {[[120, 120], [260, 60], [180, 260], [700, 90], [990, 330], [60, 420], [1010, 520], [640, 250]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 4 : 6} fill="#fff" opacity=".8" />)}
    </svg>
    <Spark x={90} y={170} s={40} color="#fff" /><Spark x={760} y={300} s={34} color="#fff" />
    <Logo />
    <Line y={232} size={112} font={F.fun}>جوعان آخر الليل؟</Line>
    <Box y={380} size={72} r={-2}>إحنا لسّا صاحيين!</Box>
    <Skyline />
    <div style={{ position: 'absolute', left: 190, top: 560, width: 700, height: 560, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(250,182,76,.55), transparent)', zIndex: 4 }} />
    <Pic src="food/cut-zinger.webp" x={185} y={570} w={710} r={-3} z={10} />
    <Line y={1110} size={56} z={20}>الجوع ما بيعرف ساعة.. وإحنا كمان</Line>
    <Pill y={1250} dark />
  </Stage>
);

// 8 — freshness, modern: giant word, one clean hero drumstick (cut from the shoot photo 17) floating over outline type
const ROWW: React.CSSProperties = { position: 'absolute', left: -60, width: W + 120, textAlign: 'center', fontFamily: F.fun, fontSize: 330, lineHeight: 1, zIndex: 3, whiteSpace: 'nowrap' };
const Chip: React.FC<{ t: string; on?: boolean }> = ({ t, on }) => (
  <div style={{ fontFamily: F.head, fontWeight: 900, fontSize: 40, padding: '8px 34px 12px', borderRadius: 60, whiteSpace: 'nowrap',
    background: on ? C.mustard : 'transparent', color: on ? C.red : '#fff', border: `4px solid ${on ? C.mustard : '#fff'}` }}>{t}</div>
);
export const P08: React.FC = () => (
  <Stage glowY={45}>
    <Logo />
    <div style={{ ...ROWW, top: 175, color: '#fff', textShadow: `0 12px 0 ${C.redDeep}` }}>فريش</div>
    <div style={{ ...ROWW, top: 470, color: 'transparent', WebkitTextStroke: '4px rgba(255,255,255,.3)' }}>فريش فريش</div>
    <div style={{ ...ROWW, top: 750, color: 'transparent', WebkitTextStroke: '4px rgba(255,255,255,.35)' }}>فريش فريش</div>
    <div style={{ position: 'absolute', left: 220, top: 990, width: 640, height: 70, borderRadius: '50%', background: 'rgba(40,0,0,.55)', filter: 'blur(26px)', zIndex: 5 }} />
    <Pic src="food/drum17.webp" x={130} y={520} w={820} r={6} z={10} style={{ filter: 'drop-shadow(0 40px 40px rgba(40,0,0,.55)) saturate(1.1) contrast(1.05)' }} />
    <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 11 }}>
      <g stroke={C.mustard} strokeWidth="12" strokeLinecap="round">
        <path d="M110 700 L50 670" /><path d="M100 780 L30 780" /><path d="M120 860 L60 895" />
        
      </g>
    </svg>
    <Abs x={730} y={520} r={8} z={20}><div style={{ ...sticker(C.mustard, C.red), fontSize: 44, padding: '6px 28px 12px' }}>طالعة هلّق!</div></Abs>
    <Line y={1075} size={80} z={20}>من المقلى لإيدك.. ع طول</Line>
    <div style={{ position: 'absolute', top: 1205, left: 0, width: W, display: 'flex', justifyContent: 'center', gap: 22, zIndex: 20 }}>
      <Chip t="سخن" on /><Chip t="مقرمش" /><Chip t="طازة كل يوم" />
    </div>
  </Stage>
);

// 9 — pick your hero: three sandwiches face off, each card says what really sets it apart
type Hero = { name: string; src: string; bread: string; sauce: string; extra: string; heat: 'hot' | 'mild' | 'both' };
const Info: React.FC<{ l: string; v: string }> = ({ l, v }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, padding: '6px 2px', borderBottom: '2px dashed #e3d8cd', fontSize: 23, whiteSpace: 'nowrap' }}>
    <span style={{ color: '#8a7f84', fontWeight: 700 }}>{l}</span><span style={{ color: C.ink, fontWeight: 900 }}>{v}</span>
  </div>
);
const Heat: React.FC<{ heat: Hero['heat'] }> = ({ heat }) => (
  <div style={{ marginTop: 12, display: 'flex', justifyContent: 'center' }}>
    {heat === 'hot'
      ? <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#E8410F', color: '#fff', borderRadius: 40, padding: '4px 20px 8px', fontWeight: 900, fontSize: 28 }}>
          <Flame size={24} color={C.mustard} inner="#fff" />حار وبس<Flame size={24} color={C.mustard} inner="#fff" /></div>
      : heat === 'mild'
      ? <div style={{ display: 'flex', alignItems: 'center', borderRadius: 40, border: `3px solid ${C.red}`, color: C.red, background: '#fff', padding: '3px 24px 7px', fontWeight: 900, fontSize: 28 }}>عادي وبس</div>
      : <div style={{ display: 'flex', borderRadius: 40, overflow: 'hidden', border: `3px solid ${C.red}`, fontWeight: 900, fontSize: 26 }}>
          <div style={{ background: C.red, color: '#fff', padding: '3px 18px 7px', display: 'flex', alignItems: 'center', gap: 6 }}><Flame size={20} color={C.mustard} inner="#fff" />حار</div>
          <div style={{ color: C.red, padding: '3px 18px 7px' }}>أو عادي</div></div>}
  </div>
);
const Card: React.FC<{ h: Hero; x: number; y: number; w: number; z: number; star?: boolean }> = ({ h, x, y, w, z, star }) => (
  <Abs x={x} y={y} w={w} z={z}>
    <div style={{ position: 'relative', background: C.cream, borderRadius: 30, padding: 12, boxShadow: '0 30px 44px rgba(50,0,0,.45)', border: `7px solid ${star ? C.mustard : '#fff'}`, fontFamily: F.head }}>
      <div style={{ position: 'relative', height: w * 0.62, borderRadius: 20, background: `radial-gradient(circle at 50% 65%, ${C.redHi}, ${C.redLo})` }}>
        <Img src={img(h.src)} style={{ position: 'absolute', left: '50%', top: '54%', width: '92%', transform: 'translate(-50%,-50%)', filter: 'drop-shadow(0 16px 14px rgba(0,0,0,.45))' }} />
      </div>
      <div style={{ textAlign: 'center', fontFamily: F.fun, fontSize: star ? 50 : 44, color: C.red, margin: '12px 0 4px', whiteSpace: 'nowrap' }}>{h.name}</div>
      <div style={{ padding: '0 8px 8px' }}>
        <Info l="الخبز" v={h.bread} /><Info l="الصوص" v={h.sauce} /><Info l="المميز" v={h.extra} />
        <Heat heat={h.heat} />
      </div>
    </div>
  </Abs>
);
const VS: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <div style={{ position: 'absolute', left: x - 50, top: y - 50, width: 100, height: 100, borderRadius: 50, background: C.white, color: C.red, zIndex: 40,
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.num, fontWeight: 900, fontSize: 44, boxShadow: '0 12px 24px rgba(50,0,0,.45)', border: `6px solid ${C.mustard}`, direction: 'ltr' }}>VS</div>
);
const RANCH: Hero = { name: 'تشكن رانش', src: 'food/sw-ranch.webp', bread: 'برغر', sauce: 'رانش', extra: 'تيركي + جبنة', heat: 'mild' };
const DYNA: Hero = { name: 'تشكن دايناميت', src: 'food/sw-dynamite.webp', bread: 'برغر', sauce: 'دايناميت', extra: 'هالبينو + مخلل', heat: 'hot' };
const TOAST: Hero = { name: 'تشكن توست', src: 'food/sw-toast.webp', bread: 'توست', sauce: 'صوص + تشيز', extra: 'كول سلو', heat: 'both' };
export const P09: React.FC = () => (
  <Stage>
    <Rays cx={540} cy={820} op={0.06} />
    <Logo />
    <Line y={212} size={104} font={F.fun}>مين بطلك اليوم؟</Line>
    <Box y={350} size={54} r={-2}>رانش ولا دايناميت ولا توست؟</Box>
    <Card h={TOAST} x={22} y={560} w={322} z={10} />
    <Card h={RANCH} x={736} y={560} w={322} z={10} />
    <Card h={DYNA} x={360} y={500} w={360} z={20} star />
    <VS x={352} y={700} /><VS x={728} y={700} />
    <Spark x={50} y={460} s={56} /><Spark x={975} y={470} s={44} color="#fff" />
    <Box y={1186} size={52} r={-2}>صوّت لبطلك بالتعليقات</Box>
    <Line y={1268} size={38} style={{ textShadow: 'none' }}>اطلبه أونلاين أو من أقرب فرع</Line>
  </Stage>
);

// 10 — live order tracking
const Step: React.FC<{ x: number; y: number; n: number; t: string; sub: string; r: number; last?: boolean }> = ({ x, y, n, t, sub, r, last }) => (
  <Abs x={x} y={y} r={r} z={30}>
    <div style={{ ...sticker(last ? C.mustard : '#fff', C.red), padding: '14px 20px 16px', display: 'flex', alignItems: 'center', gap: 14 }}>
      {last ? <Check size={56} bg={C.red} /> : <div style={{ width: 56, height: 56, borderRadius: 28, background: C.red, color: '#fff', fontFamily: F.num, fontSize: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{n}</div>}
      <div><div style={{ fontSize: 40, lineHeight: 1.1, whiteSpace: 'nowrap' }}>{t}</div><div style={{ fontSize: 26, color: C.ink, fontWeight: 700 }}>{sub}</div></div>
    </div>
  </Abs>
);
export const P10: React.FC = () => (
  <Stage>
    <Logo />
    <Line y={218} size={94}>طلبك وين صار؟</Line>
    <Box y={335} size={64} r={-2}>تابعه لحظة بلحظة!</Box>
    <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 4 }}>
      <path d="M890 560 C 1050 640, 300 640, 190 760 S 1000 900, 890 960 S 120 1040, 190 1150" fill="none" stroke="#fff" strokeWidth="7" strokeDasharray="4 22" strokeLinecap="round" opacity=".8" />
    </svg>
    <PhoneAt cx={540} cy={870} s={0.55} r={4} src="ui/13-tracking.png" />
    <Step x={710} y={500} n={1} t="وصلنا طلبك" sub="ثبّتناه بالمطبخ" r={4} />
    <Step x={40} y={690} n={2} t="عم نجهّزه" sub="سخن من المقلى" r={-4} />
    <Step x={710} y={900} n={3} t="بالطريق لعندك" sub="مع الكابتن" r={3} />
    <Step x={40} y={1080} n={4} t="وصل!" sub="صحتين وعافية" r={-3} last />
    <Pill y={1262} />
  </Stage>
);


// a taller canvas (3:4, Instagram's grid) keeps the 4:5 layout centred
const Mid: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { height } = useVideoConfig();
  return <AbsoluteFill style={{ transform: `translateY(${(height - 1350) / 2}px)` }}>{children}</AbsoluteFill>;
};
// 11 — every road leads here: the road runs to our real 12-piece bucket, road signs on the roadside
const GREEN = '#0E6B3A';
const HZ = 985;  // where the road meets the bucket
const Road: React.FC = () => (
  <svg width={W} height={1500} style={{ position: 'absolute', left: 0, top: 0, zIndex: 3, overflow: 'visible' }}>
    <defs>
      <linearGradient id="asph" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a3436" /><stop offset="1" stopColor="#1e1a1b" /></linearGradient>
    </defs>
    <path d={`M395 ${HZ} L685 ${HZ} L1150 1500 L-70 1500 Z`} fill="url(#asph)" />
    <path d={`M395 ${HZ} L-70 1500`} stroke="#fff" strokeWidth="9" opacity=".85" />
    <path d={`M685 ${HZ} L1150 1500`} stroke="#fff" strokeWidth="9" opacity=".85" />
    {[0, .2, .45, .75].map((t0, i) => {
      const t1 = t0 + [.1, .13, .16, .2][i], h = 1350 - HZ;
      const y0 = HZ + h * t0, y1 = HZ + h * t1, w0 = 8 + 26 * t0, w1 = 8 + 26 * t1;
      return <path key={i} d={`M${540 - w0 / 2} ${y0} L${540 + w0 / 2} ${y0} L${540 + w1 / 2} ${y1} L${540 - w1 / 2} ${y1} Z`} fill={C.mustard} />;
    })}
  </svg>
);
const HwySign: React.FC = () => (
  <Abs x={24} y={640} w={330} r={-3} z={25}>
    <div style={{ background: GREEN, borderRadius: 20, border: '6px solid #fff', boxShadow: '0 0 0 4px ' + GREEN + ', 0 22px 34px rgba(40,0,0,.5)', padding: '12px 20px 14px', color: '#fff', fontFamily: F.head, fontWeight: 900 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div>
          <div style={{ fontSize: 31, lineHeight: 1.15, whiteSpace: 'nowrap' }}>بروستد عالطريق</div>
          <div style={{ fontSize: 20, opacity: .9, marginTop: 2 }}>سخن · مقرمش · فريش</div>
        </div>
        <svg width="58" height="58" viewBox="0 0 100 100"><path d="M50 8 L86 46 H62 V92 H38 V46 H14 Z" fill="#fff" /></svg>
      </div>
      <div style={{ height: 3, background: 'rgba(255,255,255,.85)', margin: '9px 0 7px', borderRadius: 2 }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 25 }}><span>مخرج الجوع</span><span>0 كم</span></div>
    </div>
    <div style={{ position: 'absolute', left: 150, top: '100%', width: 18, height: 380, background: 'linear-gradient(90deg,#8b8f94,#d9dde0,#7c8085)', zIndex: -1 }} />
  </Abs>
);
const SpeedSign: React.FC = () => (
  <Abs x={862} y={668} z={24} r={4}>
    <div style={{ width: 176, height: 176, borderRadius: 88, background: '#fff', border: '19px solid #E21B1B', boxShadow: '0 22px 34px rgba(40,0,0,.5)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: C.ink, fontFamily: F.num, fontWeight: 900 }}>
      <div style={{ fontSize: 70, lineHeight: .9 }}>12</div>
      <div style={{ fontSize: 26, fontFamily: F.head }}>قطعة</div>
    </div>
    <div style={{ position: 'absolute', left: 79, top: 170, width: 18, height: 340, background: 'linear-gradient(90deg,#8b8f94,#d9dde0,#7c8085)', zIndex: -1 }} />
    <div style={{ position: 'absolute', left: -120, top: -62, width: 316, textAlign: 'center' }}>
      <span style={{ ...sticker(C.mustard, C.red), fontSize: 24, padding: '4px 14px 7px', display: 'inline-block', whiteSpace: 'nowrap' }}>الحد الأدنى للجوعانين</span>
    </div>
  </Abs>
);
export const P11: React.FC = () => (
  <Stage glowY={55}><Mid>
    <Rays cx={540} cy={720} op={0.1} />
    <div style={{ position: 'absolute', left: 540 - 430, top: 720 - 430, width: 860, height: 860, borderRadius: 430, zIndex: 2,
      background: 'radial-gradient(circle, rgba(255,214,120,.75) 0%, rgba(250,182,76,.45) 32%, rgba(250,182,76,0) 68%)' }} />
    <Logo />
    <Line y={206} size={92}>كل الطرق بتوصل</Line>
    <Box y={318} size={92} r={-2}>عالطريق!</Box>
    <Road />
    <div style={{ position: 'absolute', left: 540 - 220, top: HZ - 30, width: 440, height: 70, borderRadius: '50%', zIndex: 9,
      background: 'radial-gradient(closest-side, rgba(0,0,0,.6), rgba(0,0,0,0))' }} />
    <Img src={img('food/bucket12.webp')} style={{ position: 'absolute', left: 540 - 205, top: HZ + 12 - 555, width: 410, zIndex: 10,
      filter: 'drop-shadow(0 0 3px rgba(255,255,255,.9)) drop-shadow(0 18px 26px rgba(40,0,0,.45))' }} />
    <HwySign />
    <SpeedSign />
  </Mid>
  </Stage>
);

// 12 — the hunger traffic light: red = hungry, amber = frying, green = go eat; asks which colour you're on
const Lamp: React.FC<{ color: string; glow: string; label: string; sub: string; x: number }> = ({ color, glow, label, sub, x }) => (
  <>
    <div style={{ position: 'absolute', left: x - 92, top: 530, width: 184, height: 184, borderRadius: 92, zIndex: 22,
      background: `radial-gradient(circle at 38% 34%, #fff 0%, ${glow} 18%, ${color} 58%, ${color} 100%)`,
      boxShadow: `0 0 50px 14px ${color}aa, inset 0 -10px 18px rgba(0,0,0,.3)` }} />
    <div style={{ position: 'absolute', left: x - 92 - 4, top: 512, width: 192, height: 40, borderRadius: '96px 96px 0 0', background: '#1d1a1b', zIndex: 23,
      boxShadow: '0 6px 8px rgba(0,0,0,.4)' }} />
    <div style={{ position: 'absolute', left: x - 150, top: 780, width: 300, textAlign: 'center', zIndex: 24, fontFamily: F.head, fontWeight: 900 }}>
      <div style={{ ...sticker(C.white, C.ink), display: 'inline-block', fontSize: 40, padding: '2px 22px 8px', borderBottom: `8px solid ${color}` }}>{label}</div>
      <div style={{ color: C.white, fontSize: 30, marginTop: 10, textShadow: '0 3px 0 rgba(90,0,4,.35)' }}>{sub}</div>
    </div>
  </>
);
export const P12: React.FC = () => (
  <Stage glowY={45}><Mid>
    <Rays cx={540} cy={620} op={0.07} />
    <Logo />
    <Line y={206} size={100}>إشارة الجوع</Line>
    <Box y={330} size={70} r={-2}>إنت على أي لون هلّق؟</Box>
    {/* housing */}
    <div style={{ position: 'absolute', left: 60, top: 490, width: 960, height: 264, borderRadius: 60, zIndex: 20,
      background: 'linear-gradient(180deg,#3a3537,#1e1a1b)', border: `8px solid ${C.mustard}`, boxShadow: '0 30px 44px rgba(40,0,0,.55)' }} />
    <div style={{ position: 'absolute', left: 520, top: 754, width: 40, height: 30, background: '#1e1a1b', zIndex: 19 }} />
    <Lamp x={870} color="#E21B1B" glow="#ff8a7a" label="وقّف!" sub="بطنك بيصوّت" />
    <Lamp x={540} color="#F5A400" glow="#ffe28a" label="استعد" sub="عم نقلي طلبك" />
    <Lamp x={210} color="#19B35A" glow="#a6f5c4" label="انطلق!" sub="طلبك جاهز سخن" />
    <Img src={img('food/drum17.webp')} style={{ position: 'absolute', left: 230, top: 950, width: 620, zIndex: 30, transform: 'rotate(-6deg)',
      filter: 'drop-shadow(0 30px 30px rgba(40,0,0,.55))' }} />
  </Mid>
  </Stage>
);


// 13 — pick a side: team broasted or team tender, a diagonal split with a «ولا؟» badge; answers go in the comments.
// No food cut-outs: big type, outline echoes and the brand mascot on the road.
const Team: React.FC<{ t: string; sub: string; y: number; dark?: boolean }> = ({ t, sub, y, dark }) => (
  <Abs x={0} y={y} w={W} z={20}>
    <div style={{ textAlign: 'center', lineHeight: 1 }}>
      <div style={{ fontFamily: F.head, fontWeight: 900, fontSize: 52, color: dark ? C.red : C.mustard }}>فريق</div>
      <div style={{ fontFamily: F.fun, fontSize: 200, color: dark ? C.redDeep : '#fff', textShadow: dark ? '0 8px 0 rgba(255,255,255,.45)' : `0 10px 0 ${C.redDeep}` }}>{t}</div>
      <div style={{ display: 'inline-block', marginTop: 8, fontFamily: F.head, fontWeight: 800, fontSize: 40, padding: '6px 30px 12px', borderRadius: 40,
        color: dark ? '#fff' : C.red, background: dark ? C.redDeep : C.mustard }}>{sub}</div>
    </div>
  </Abs>
);
const Echo: React.FC<{ t: string; y: number; r: number; color: string }> = ({ t, y, r, color }) => (
  <div style={{ position: 'absolute', left: -200, width: W + 400, top: y, textAlign: 'center', fontFamily: F.fun, fontSize: 300, lineHeight: 1, whiteSpace: 'nowrap',
    color: 'transparent', WebkitTextStroke: `3px ${color}`, transform: `rotate(${r}deg)`, zIndex: 1 }}>{t}</div>
);
export const P13: React.FC = () => (
  <AbsoluteFill style={{ background: C.red, overflow: 'hidden' }}>
    <AbsoluteFill style={{ background: `radial-gradient(70% 50% at 50% 22%, ${C.redHi}, ${C.red} 60%, ${C.redLo})` }} />
    <Echo t="بروستد بروستد" y={40} r={-6} color="rgba(255,255,255,.10)" />
    <AbsoluteFill style={{ background: `linear-gradient(160deg, #ffd27a, ${C.mustard} 60%, #e89a1c)`, clipPath: 'polygon(0 62%, 100% 38%, 100% 100%, 0 100%)', zIndex: 1 }}>
      <Echo t="تندر تندر تندر" y={960} r={-6} color="rgba(142,5,11,.12)" />
    </AbsoluteFill>
    {/* the road along the split */}
    <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 2 }}>
      <line x1={-20} y1={842} x2={1100} y2={508} stroke={C.redDeep} strokeWidth={70} />
      <line x1={-20} y1={842} x2={1100} y2={508} stroke="#fff" strokeWidth={8} strokeDasharray="44 34" />
      <line x1={-20} y1={806} x2={1100} y2={472} stroke={C.mustard} strokeWidth={6} />
      <line x1={-20} y1={878} x2={1100} y2={544} stroke={C.mustard} strokeWidth={6} />
    </svg>
    <Logo y={34} w={200} />
    <Team t="البروستد" sub="مقرمش.. وبيطقطق" y={200} />
    <Team t="التندر" sub="بدون عظم.. وبيتغمّس" y={855} dark />
    {/* the mascot stands on the road, the badge beside it */}
    <Pic src="brand/mascot.png" x={150} y={470} w={170} r={-10} z={25} style={{ filter: 'drop-shadow(0 16px 14px rgba(40,0,0,.45))' }} />
    <Abs x={W / 2 + 40} y={640 - 115} w={230} h={230} z={30}>
      <div style={{ width: 230, height: 230, borderRadius: 115, background: C.ink, border: `10px solid #fff`, boxShadow: '0 20px 40px rgba(0,0,0,.4)', display: 'grid', placeItems: 'center', transform: 'rotate(-8deg)' }}>
        <span style={{ fontFamily: F.fun, fontSize: 110, color: C.mustard, lineHeight: 1, marginTop: 10 }}>ولا؟</span>
      </div>
    </Abs>
    <Abs x={0} y={1235} w={W} z={30}>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <div style={{ ...sticker(C.redDeep, '#fff'), fontSize: 46, padding: '12px 44px 18px', borderRadius: 60 }}>اختار فريقك.. واكتبلنا بالكومنتات</div>
      </div>
    </Abs>
  </AbsoluteFill>
);

// 14 — open hours: a 24-hour clock whose rim is a ring road; the stretch we're open (12 noon → 3 am, 15 of 24 hours) is lit. No food cut-outs.
export const P14: React.FC = () => {
  const cx = W / 2, cy = 650, R = 300;
  // 24-hour dial, midnight at the top
  const pt = (h: number, r = R) => { const a = (h / 24) * 2 * Math.PI - Math.PI / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  const [x12, y12] = pt(12), [x3, y3] = pt(27);
  return (
    <Stage glowY={45}>
      <Logo y={34} w={200} />
      <Line y={185} size={64} color={C.mustard}>جوعان بأي ساعة؟</Line>
      <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 5 }}>
        <circle cx={cx} cy={cy} r={R + 60} fill="rgba(70,0,4,.35)" />
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={C.redDeep} strokeWidth={86} />
        <circle cx={cx} cy={cy} r={R + 47} fill="none" stroke="rgba(250,182,76,.45)" strokeWidth={5} />
        <circle cx={cx} cy={cy} r={R - 47} fill="none" stroke="rgba(250,182,76,.45)" strokeWidth={5} />
        {/* lit: 12 noon (bottom) clockwise through the evening and midnight to 3 am */}
        <path d={`M${x12} ${y12} A${R} ${R} 0 1 1 ${x3} ${y3}`} fill="none" stroke={C.mustard} strokeWidth={64} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="#fff" strokeWidth={7} strokeDasharray="30 26" opacity={.9} />
        {Array.from({ length: 24 }, (_, h) => { const [a0, b0] = pt(h, R - 72), [a1, b1] = pt(h, R - (h % 6 ? 86 : 104)); return <line key={h} x1={a0} y1={b0} x2={a1} y2={b1} stroke="#fff" strokeWidth={h % 6 ? 5 : 10} strokeLinecap="round" opacity={h % 6 ? .6 : 1} />; })}
      </svg>
      {/* markers on the road */}
      <Abs x={x12 - 95} y={y12 - 36} w={190} z={10}><div style={{ ...sticker('#fff', C.red), fontSize: 38, padding: '4px 0 10px', textAlign: 'center' }}>12 الظهر</div></Abs>
      <Abs x={x3 - 90} y={y3 - 36} w={180} z={10} r={20}><div style={{ ...sticker(C.ink, C.mustard), fontSize: 38, padding: '4px 0 10px', textAlign: 'center' }}>3 الفجر</div></Abs>
      <Abs x={cx - 200} y={cy - 120} w={400} z={10}>
        <div style={{ textAlign: 'center', color: '#fff', lineHeight: 1 }}>
          <div style={{ fontFamily: F.num, fontWeight: 900, fontSize: 170, textShadow: `0 8px 0 ${C.redDeep}` }}>15</div>
          <div style={{ fontFamily: F.head, fontWeight: 900, fontSize: 54, marginTop: -4 }}>ساعة باليوم</div>
        </div>
      </Abs>
      <Line y={1050} size={78}>كل يوم.. وإحنا عالطريق</Line>
      <Line y={1150} size={42} color="#ffe2b0">من 12 الظهر لـ 3 الفجر، بالفروع الثلاثة</Line>
      <Pill y={1240} />
    </Stage>
  );
};

// 15 — tag your friend: a chat on cream, the friend who's «full»… then «just one piece»… then the last one. No food cut-outs.
const Bubble: React.FC<{ y: number; me?: boolean; children: React.ReactNode; time: string; r?: number }> = ({ y, me, children, time, r = 0 }) => (
  <Abs x={me ? 50 : 320} y={y} w={710} z={10} r={r}>
    <div style={{ display: 'flex', justifyContent: me ? 'flex-end' : 'flex-start' }}>
      <div style={{ position: 'relative', maxWidth: 710, padding: '22px 36px 26px', borderRadius: 46, [me ? 'borderBottomLeftRadius' : 'borderBottomRightRadius']: 10,
        background: me ? C.red : '#fff', color: me ? '#fff' : C.ink, fontFamily: F.head, fontWeight: 900, fontSize: 58, lineHeight: 1.25, boxShadow: '0 14px 30px rgba(120,40,10,.18)' }}>
        {children}
        <div style={{ fontFamily: F.num, fontWeight: 700, fontSize: 24, opacity: .6, marginTop: 4, textAlign: 'left' }} dir="ltr">{time}</div>
      </div>
    </div>
  </Abs>
);
export const P15: React.FC = () => (
  <AbsoluteFill style={{ direction: 'rtl', overflow: 'hidden', background: `radial-gradient(90% 70% at 50% 35%, #fffaf1, ${C.cream} 55%, #f3e2c4)` }}>
    <AbsoluteFill style={{ backgroundImage: `radial-gradient(${C.red}14 1.6px, transparent 1.8px)`, backgroundSize: '26px 26px' }} />
    {/* chat header */}
    <Abs x={0} y={0} w={W} h={150} z={20}>
      <div style={{ height: 150, background: C.red, display: 'flex', alignItems: 'center', gap: 22, padding: '0 50px', boxShadow: '0 8px 20px rgba(80,0,0,.25)' }}>
        <div style={{ width: 96, height: 96, borderRadius: 48, background: C.mustard, display: 'grid', placeItems: 'center', fontFamily: F.fun, fontSize: 56, color: C.redDeep }}>ص</div>
        <div style={{ color: '#fff', lineHeight: 1.1 }}>
          <div style={{ fontFamily: F.head, fontWeight: 900, fontSize: 46 }}>صاحبي</div>
          <div style={{ fontFamily: F.head, fontWeight: 700, fontSize: 28, opacity: .8 }}>بيكتب...</div>
        </div>
      </div>
    </Abs>
    <Logo y={28} w={170} x={50} />
    <Bubble y={205} me time="9:41 PM">بطلب بروستد.. بدك؟</Bubble>
    <Bubble y={375} time="9:41 PM">لا لا، شبعان والله</Bubble>
    <Abs x={0} y={545} w={W} z={10}><div style={{ textAlign: 'center', fontFamily: F.head, fontWeight: 800, fontSize: 30, color: '#9a7f6a' }}>— وصل الطلب —</div></Abs>
    <Bubble y={605} time="10:12 PM" r={1}>بس قطعة وحدة..</Bubble>
    <Bubble y={775} time="10:14 PM" r={-1}>هاي آخر قطعة.. والله</Bubble>
    <Bubble y={945} me time="10:15 PM">وين راحت الوجبة؟؟</Bubble>
    <Abs x={0} y={1135} w={W} z={20}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ display: 'inline-block', ...sticker(C.mustard, C.redDeep), fontSize: 60, padding: '12px 48px 20px', borderRadius: 60, transform: 'rotate(-2deg)' }}>منشن صاحبك اللي «شبعان»</div>
      </div>
    </Abs>
    <Abs x={0} y={1265} w={W} z={20}><div style={{ textAlign: 'center', fontFamily: F.num, fontWeight: 700, fontSize: 32, color: C.red }} dir="ltr">order.broasted3ltareeq.com</div></Abs>
  </AbsoluteFill>
);

// 16 — winter: rain over the red, a drawn thermometer (outside: cold, our broasted: hot), stay under the blanket and we deliver. No food cut-outs.
export const P16: React.FC = () => {
  const drops = Array.from({ length: 70 }, (_, i) => ({ x: (i * 157) % W, y: (i * 263) % 1350, l: 30 + (i * 37) % 50, o: .12 + ((i * 13) % 10) / 40 }));
  return (
    <Stage glowY={60} tone="night">
      <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 1 }}>
        {drops.map((d, i) => <line key={i} x1={d.x} y1={d.y} x2={d.x - d.l * .35} y2={d.y + d.l} stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={d.o} />)}
      </svg>
      <Logo y={34} w={200} />
      {/* thermometer */}
      <svg width={260} height={900} style={{ position: 'absolute', left: 60, top: 230, zIndex: 5, overflow: 'visible', transform: 'scale(.82)', transformOrigin: '0 0' }}>
        <defs><linearGradient id="hot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.mustard} /><stop offset=".55" stopColor="#ff5a1f" /><stop offset="1" stopColor={C.redHi} /></linearGradient></defs>
        <rect x={80} y={20} width={100} height={700} rx={50} fill="#fff" />
        <circle cx={130} cy={790} r={95} fill="#fff" />
        <rect x={100} y={130} width={60} height={640} rx={30} fill="url(#hot)" />
        <circle cx={130} cy={790} r={72} fill={C.redHi} />
        <rect x={100} y={40} width={60} height={110} rx={30} fill="#bfe3ff" />
        {[200, 300, 400, 500, 600].map(y => <line key={y} x1={185} y1={y} x2={215} y2={y} stroke="#fff" strokeWidth={8} strokeLinecap="round" />)}
        {/* steam over the bulb */}
        <g stroke={C.mustard} strokeWidth={10} fill="none" strokeLinecap="round">
          <path d="M235 760 c20 -25 -20 -45 0 -70" /><path d="M265 790 c20 -25 -20 -45 0 -70" />
        </g>
      </svg>
      <Abs x={330} y={240} w={700} z={10}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontFamily: F.head, fontWeight: 800, fontSize: 44, color: '#bfe3ff' }}>برا</div>
          <div style={{ fontFamily: F.fun, fontSize: 230, lineHeight: 1, color: 'rgba(191,227,255,.18)', WebkitTextStroke: '7px #dff1ff' }}>برد</div>
        </div>
      </Abs>
      <Abs x={330} y={640} w={700} z={10}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontFamily: F.head, fontWeight: 800, fontSize: 44, color: C.mustard }}>والبروستد</div>
          <div style={{ fontFamily: F.fun, fontSize: 210, lineHeight: 1, color: '#fff', textShadow: `0 10px 0 ${C.redDeep}, 0 0 60px ${C.mustard}99` }}>سخن</div>
        </div>
      </Abs>
      <Line y={1060} size={60}>خليك تحت البطانية..</Line>
      <Line y={1140} size={50} color={C.mustard}>وإحنا بنوصلك لباب البيت</Line>
      <Pill y={1240} />
    </Stage>
  );
};

// 17 — the hunger GPS: a navigation screen, from «شارع الجوع» turn right onto «شارع الشبع»; all drawn, no food cut-outs
export const P17: React.FC = () => {
  const V = [90, 300, 530, 770, 990], H = [400, 690, 900];
  const route = 'M300 1010 L300 690 L770 690 L770 625';
  const street = { position: 'absolute', zIndex: 6, fontFamily: F.head, fontWeight: 900, fontSize: 36, color: C.redDeep, whiteSpace: 'nowrap' } as const;
  return (
    <AbsoluteFill style={{ direction: 'rtl', overflow: 'hidden', background: '#f1e2c6' }}>
      <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0 }}>
        <rect x={565} y={730} width={170} height={135} rx={18} fill="#d5dfb2" />
        <rect x={125} y={435} width={140} height={215} rx={18} fill="#e6d2ae" />
        <rect x={335} y={435} width={160} height={215} rx={18} fill="#e6d2ae" />
        <rect x={335} y={730} width={160} height={135} rx={18} fill="#e6d2ae" />
        <rect x={805} y={730} width={150} height={135} rx={18} fill="#e6d2ae" />
        {V.map(x => <line key={x} x1={x} y1={0} x2={x} y2={1350} stroke="#fffaf0" strokeWidth={x === 300 || x === 770 ? 58 : 34} />)}
        {H.map(y => <line key={y} x1={0} y1={y} x2={W} y2={y} stroke="#fffaf0" strokeWidth={y === 690 ? 58 : 34} />)}
        <g fill="none" strokeLinejoin="round" strokeLinecap="round">
          <path d={route} stroke={C.redDeep} strokeWidth={50} />
          <path d={route} stroke={C.redHi} strokeWidth={36} />
          <path d={route} stroke="#fff" strokeWidth={5} strokeDasharray="22 20" />
        </g>
        {/* you are here */}
        <circle cx={300} cy={870} r={62} fill={C.mustard} opacity={.4} />
        <circle cx={300} cy={870} r={42} fill="#fff" />
        <path d="M300 842 L322 892 L300 880 L278 892 Z" fill={C.red} />
        {/* destination pin */}
        <ellipse cx={770} cy={628} rx={42} ry={12} fill="rgba(60,0,0,.35)" />
        <path d="M770 625 C 742 565 640 510 640 432 A 130 130 0 1 1 900 432 C 900 510 798 565 770 625 Z" fill={C.red} stroke="#fff" strokeWidth={8} />
        <circle cx={770} cy={432} r={106} fill={C.cream} />
      </svg>
      <Logo y={376} w={184} x={678} />
      <div style={{ ...street, left: 40, top: 745, width: 220, textAlign: 'center' }}>شارع الجوع</div>
      <div style={{ ...street, left: 400, top: 585, width: 240, textAlign: 'center' }}>شارع الشبع</div>
      {/* the instruction card */}
      <div style={{ position: 'absolute', left: 44, right: 44, top: 44, height: 226, borderRadius: 44, background: C.red, zIndex: 20, display: 'flex', alignItems: 'center', gap: 36, padding: '0 44px', boxShadow: '0 16px 34px rgba(80,20,0,.32)' }}>
        <svg width={130} height={130} viewBox="0 0 130 130" style={{ flex: 'none' }}>
          <path d="M28 118 V66 Q28 44 50 44 H102 M76 14 L108 44 L76 74" fill="none" stroke={C.mustard} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div style={{ color: '#fff', fontFamily: F.head, whiteSpace: 'nowrap' }}>
          <div style={{ fontWeight: 700, fontSize: 42, lineHeight: 1.3 }}>جوعان؟ بعد 200 متر</div>
          <div style={{ fontWeight: 900, fontSize: 74, lineHeight: 1.3 }}>لف ع شارع الشبع</div>
        </div>
      </div>
      {/* the arrival sheet */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 960, bottom: 0, borderRadius: '56px 56px 0 0', background: C.red, zIndex: 20, textAlign: 'center', boxShadow: '0 -14px 34px rgba(80,20,0,.28)' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 22, fontFamily: F.fun, fontSize: 108, lineHeight: 1.04, color: '#fff' }}>
          الوجبة الصح<br /><span style={{ color: C.mustard }}>ع الطريق الصح</span>
        </div>
      </div>
      <Pill y={1250} />
    </AbsoluteFill>
  );
};

// 18 — low battery: your stomach is on 5%, the charger's cable is our road; mustard ground, all drawn, no food cut-outs
export const P18: React.FC = () => {
  const cable = 'M540 880 V905 Q540 975 610 975 H1120';
  return (
    <AbsoluteFill style={{ direction: 'rtl', overflow: 'hidden', background: `radial-gradient(85% 65% at 50% 45%, #ffcf7d, ${C.mustard} 65%, #efa336)` }}>
      <Logo y={36} w={220} />
      <Line y={205} size={150} font={F.fun} color={C.redDeep} style={{ textShadow: 'none' }}>بطنك ع آخر شحن؟</Line>
      <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 5 }}>
        {/* the cable is the road */}
        <path d={cable} fill="none" stroke={C.redDeep} strokeWidth={74} />
        <path d={cable} fill="none" stroke={C.red} strokeWidth={58} />
        <path d={cable} fill="none" stroke="#fff" strokeWidth={7} strokeDasharray="34 28" />
        {/* plug, not in yet */}
        <rect x={496} y={772} width={20} height={44} rx={6} fill={C.ink} />
        <rect x={564} y={772} width={20} height={44} rx={6} fill={C.ink} />
        <path d="M462 808 H618 V842 Q618 892 568 892 H512 Q462 892 462 842 Z" fill={C.ink} />
        {/* battery */}
        <rect x={905} y={500} width={46} height={130} rx={18} fill={C.ink} />
        <rect x={140} y={410} width={760} height={310} rx={64} fill={C.cream} stroke={C.ink} strokeWidth={26} />
        <rect x={178} y={448} width={70} height={234} rx={30} fill={C.red} />
      </svg>
      <div dir="ltr" style={{ position: 'absolute', left: 250, width: 630, top: 410, height: 310, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 6, fontFamily: F.num, fontWeight: 900, fontSize: 230, lineHeight: 1, color: C.red }}>5%</div>
      <Line y={1050} size={130} font={F.fun} color={C.redDeep} style={{ textShadow: 'none' }}>اشحنه ببروستد</Line>
      <Pill y={1240} />
    </AbsoluteFill>
  );
};

// 19 — one letter: the «ع» of our name is a road, and every line shares it: ع الغدا، ع العشا، ع السهرة، ع الطريق. Type and road only, no food cut-outs
const AIN = 'M925 548 C860 470 690 480 672 590 C660 672 740 712 880 700 C700 712 590 800 600 930 C612 1085 800 1140 965 1060';
const AinRoad: React.FC<{ y?: number }> = ({ y = 0 }) => (
  <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 5 }}>
    <defs>
      <filter id="asphalt" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .9 0 0 0 -.42" /></filter>
      <mask id="ainMask"><path d={AIN} fill="none" stroke="#fff" strokeWidth={118} strokeLinecap="round" strokeLinejoin="round" /></mask>
      <linearGradient id="ainTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#453d41" /><stop offset="1" stopColor="#241f22" /></linearGradient>
    </defs>
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" transform={`translate(0 ${y})`}>
      <path d={AIN} stroke="rgba(50,0,3,.55)" strokeWidth={150} transform="translate(-10 52)" style={{ filter: 'blur(16px)' }} />
      {/* the slab's thickness */}
      {Array.from({ length: 28 }, (_, i) => <path key={i} d={AIN} stroke={i > 25 ? '#8a4d08' : '#c67a14'} strokeWidth={146} transform={`translate(0 ${28 - i})`} />)}
      <path d={AIN} stroke={C.mustard} strokeWidth={146} />
      <path d={AIN} stroke="url(#ainTop)" strokeWidth={118} />
      <g mask="url(#ainMask)"><rect x={500} y={400} width={580} height={800} filter="url(#asphalt)" opacity={.28} /></g>
      {/* two runs of dashes, so they don't pile up at the waist of the letter */}
      <path d="M925 548 C860 470 690 480 672 590 C660 672 740 712 880 700" stroke="#fff" strokeWidth={11} strokeDasharray="40 37" />
      <path d="M735 752 C650 795 594 850 600 930 C612 1085 800 1140 965 1060" stroke="#fff" strokeWidth={11} strokeDasharray="38 34" />
    </g>
  </svg>
);
export const P19: React.FC = () => {
  const words = ['الغدا', 'العشا', 'السهرة'];
  const word: React.CSSProperties = { fontFamily: F.fun, lineHeight: 1, whiteSpace: 'nowrap', textShadow: `0 7px 0 ${C.redDeep}` };
  return (
    <Stage glowY={55}>
      <Line y={-22} size={376} font={F.fun} style={{ lineHeight: 1.1, textShadow: `0 14px 0 ${C.redDeep}` }}>بروستد</Line>
      <AinRoad y={-4} />
      {words.map((w, i) => <div key={w} style={{ ...word, position: 'absolute', right: W - 498, top: 425 + i * 168, zIndex: 10, fontSize: 150, color: '#fff' }}>{w}</div>)}
      <div style={{ ...word, position: 'absolute', right: W - 498, top: 940, zIndex: 10, fontSize: 184, color: C.mustard, textShadow: `0 10px 0 ${C.redDeep}` }}>الطريق</div>
      <Logo y={1212} w={188} x={W - 60 - 188} />
      <div dir="ltr" style={{ position: 'absolute', left: 60, top: 1230, zIndex: 20, background: '#fff', color: C.red, borderRadius: 60, padding: '10px 38px 14px', fontFamily: F.num, fontWeight: 700, fontSize: 44, whiteSpace: 'nowrap' }}>order.broasted3ltareeq.com</div>
    </Stage>
  );
};

// 20 — the ع of post 19 with its twist: the letter is a golden crispy crust (procedural: bumps + noise lit from the top left) and the road runs over it
const AIN_PTS = (() => {
  const n = AIN.match(/-?\d+(\.\d+)?/g)!.map(Number), out: [number, number][] = [];
  for (let i = 2; i + 5 < n.length; i += 6) {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = [n[i - 2], n[i - 1], ...n.slice(i, i + 6)];
    for (let k = 0; k < 14; k++) { const t = k / 14, u = 1 - t; out.push([u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3, u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3]); }
  }
  return [...out, [965, 1060] as [number, number]];
})();
const BUMPS = AIN_PTS.flatMap(([x, y], i) => Array.from({ length: 5 }, (_, k) => {
  const a = random(`ca${i}-${k}`) * Math.PI * 2, d = 46 + random(`cd${i}-${k}`) * 24;
  return { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, r: 16 + random(`cr${i}-${k}`) * 17 };
})).filter(c => Math.hypot((c.x - 815) / 1.9, c.y - 606) > 26 + c.r && Math.hypot(c.x - 925, c.y - 632) > 22 + c.r); // keep the eye of the letter open
const Crust: React.FC = () => <>
  <path d={AIN} fill="none" stroke="#000" strokeWidth={122} strokeLinecap="round" strokeLinejoin="round" />
  {BUMPS.map((c, i) => <circle key={i} cx={c.x} cy={c.y} r={c.r} />)}
</>;
export const P20: React.FC = () => {
  const word: React.CSSProperties = { position: 'absolute', right: W - 470, zIndex: 10, fontFamily: F.fun, lineHeight: 1, whiteSpace: 'nowrap' };
  return (
    <Stage glowY={60} tone="night">
      <div style={{ position: 'absolute', left: 380, top: 380, width: 860, height: 860, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,150,40,.5), transparent 65%)' }} />
      <Line y={-22} size={376} font={F.fun} style={{ lineHeight: 1.1, textShadow: `0 14px 0 ${C.redDeep}` }}>بروستد</Line>
      <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 5 }}>
        <defs>
          <filter id="crust" filterUnits="userSpaceOnUse" x={440} y={380} width={640} height={840} colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="4" seed="11" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="22" xChannelSelector="R" yChannelSelector="G" result="shape" />
            <feGaussianBlur in="shape" stdDeviation="13" result="puff" />
            <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.5 0 0 0 -.3" result="rough0" />
            <feGaussianBlur in="rough0" stdDeviation="1.6" result="rough" />
            <feTurbulence type="fractalNoise" baseFrequency=".16" numOctaves="3" seed="5" result="c" />
            <feColorMatrix in="c" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.6 0 0 0 -.35" result="crumb" />
            <feComposite in="rough" in2="crumb" operator="arithmetic" k1="0" k2="1" k3=".17" k4="0" result="skin" />
            <feComposite in="puff" in2="skin" operator="arithmetic" k1="0" k2=".55" k3=".42" k4="0" result="height" />
            <feDiffuseLighting in="height" surfaceScale="17" diffuseConstant="1.05" lightingColor="#fff" result="lit"><feDistantLight azimuth="235" elevation="48" /></feDiffuseLighting>
            {/* light level → fried colours: deep brown in the creases, gold, then pale crisp edges */}
            <feComponentTransfer in="lit" result="gold">
              <feFuncR type="table" tableValues=".36 .52 .70 .85 .94 .99" /><feFuncG type="table" tableValues=".11 .20 .33 .47 .60 .76" /><feFuncB type="table" tableValues=".04 .06 .09 .14 .21 .34" />
            </feComponentTransfer>
            <feSpecularLighting in="height" surfaceScale="12" specularConstant=".22" specularExponent="14" lightingColor="#fff3d0" result="spec"><feDistantLight azimuth="235" elevation="52" /></feSpecularLighting>
            <feComposite in="gold" in2="spec" operator="arithmetic" k1="0" k2="1" k3=".55" k4="0" result="sum" />
            <feComposite in="sum" in2="shape" operator="in" />
          </filter>
        </defs>
        <g transform="translate(-14 4)">
          <g transform="translate(-14 40)" opacity=".6" style={{ filter: 'blur(22px)' }}><Crust /></g>
          <g filter="url(#crust)"><Crust /></g>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={AIN} stroke="rgba(70,25,0,.55)" strokeWidth={76} style={{ filter: 'blur(5px)' }} />
            <path d={AIN} stroke={C.mustard} strokeWidth={66} />
            <path d={AIN} stroke="#2a2427" strokeWidth={55} />
            <path d="M925 548 C860 470 690 480 672 590 C660 672 740 712 880 700" stroke="#fff" strokeWidth={7} strokeDasharray="28 27" />
            <path d="M735 752 C650 795 594 850 600 930 C612 1085 800 1140 965 1060" stroke="#fff" strokeWidth={7} strokeDasharray="28 27" />
          </g>
        </g>
      </svg>
      {['الغدا', 'العشا', 'السهرة'].map((w, i) => <div key={w} style={{ ...word, top: 425 + i * 168, fontSize: 142, color: '#fff', textShadow: `0 7px 0 ${C.redDeep}` }}>{w}</div>)}
      <div style={{ ...word, top: 940, fontSize: 176, color: C.mustard, textShadow: `0 10px 0 ${C.redDeep}` }}>الطريق</div>
      <Logo y={1212} w={188} x={W - 60 - 188} />
      <div dir="ltr" style={{ position: 'absolute', left: 60, top: 1230, zIndex: 20, background: '#fff', color: C.red, borderRadius: 60, padding: '10px 38px 14px', fontFamily: F.num, fontWeight: 700, fontSize: 44, whiteSpace: 'nowrap' }}>order.broasted3ltareeq.com</div>
    </Stage>
  );
};

export const POSTS = [P01, P02, P03, P04, P05, P06, P07, P08, P09, P10, P11, P12, P13, P14, P15, P16, P17, P18, P19, P20];
export const Blank: React.FC = () => <AbsoluteFill />;
