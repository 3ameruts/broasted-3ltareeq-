import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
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

// 8 — freshness: the word is made of broasted, and a meter that is maxed out
const Meter: React.FC<{ cx: number; cy: number; R: number }> = ({ cx, cy, R }) => {
  const segs = [{ t: 'بارد', c: '#d9cfc6' }, { t: 'دافي', c: C.mustard }, { t: 'سخن', c: '#F07A1E' }, { t: 'فريش!', c: '#fff' }];
  const at = (deg: number, r: number) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
  const needle = -14;
  return (
    <>
      <svg width={W} height={1350} style={{ position: 'absolute', left: 0, top: 0, zIndex: 12, filter: 'drop-shadow(0 16px 20px rgba(50,0,0,.4))' }}>
        {segs.map((g, k) => {
          const a0 = 180 + k * 45 + 1.5, a1 = 180 + (k + 1) * 45 - 1.5;
          const [x0, y0] = at(a0, R), [x1, y1] = at(a1, R);
          return <path key={k} d={`M${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1}`} fill="none" stroke={g.c} strokeWidth={70} />;
        })}
        {Array.from({ length: 17 }).map((_, k) => { const a = 180 + k * 11.25, [x0, y0] = at(a, R - 52), [x1, y1] = at(a, R - (k % 4 === 0 ? 82 : 68));
          return <line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.8} />; })}
        <path d={`M${at(needle - 90, 16)[0]} ${at(needle - 90, 16)[1]} L${at(needle, R - 20)[0]} ${at(needle, R - 20)[1]} L${at(needle + 90, 16)[0]} ${at(needle + 90, 16)[1]}Z`} fill={C.mustard} stroke={C.redDeep} strokeWidth={3} />
        <circle cx={cx} cy={cy} r={38} fill="#fff" /><circle cx={cx} cy={cy} r={16} fill={C.red} />
      </svg>
      {segs.map((g, k) => { const [x, y] = at(180 + (k + 0.5) * 45, R + (k === 3 ? 115 : 72));
        return <div key={k} style={{ position: 'absolute', left: x - 110, top: y - 34, width: 220, textAlign: 'center', zIndex: 13, fontFamily: F.fun, fontSize: k === 3 ? 62 : 44,
          color: k === 3 ? C.mustard : 'rgba(255,255,255,.8)', textShadow: '0 4px 0 rgba(90,0,4,.4)' }}>{g.t}</div>; })}
    </>
  );
};
const PHOTO_WORD: React.CSSProperties = { position: 'absolute', left: 0, top: 210, width: W, textAlign: 'center', fontFamily: F.fun, fontSize: 470, lineHeight: 1 };
export const P08: React.FC = () => (
  <Stage glowY={40}>
    <Logo />
    <div style={{ ...PHOTO_WORD, color: C.redDeep, WebkitTextStroke: `22px ${C.redDeep}`, transform: 'translate(0, 18px)', zIndex: 8, opacity: 0.55 }}>فريش</div>
    <div style={{ ...PHOTO_WORD, zIndex: 9, color: '#fff', WebkitTextStroke: '22px #fff' }}>فريش</div>
    <div style={{ ...PHOTO_WORD, zIndex: 10, color: 'transparent', backgroundImage: `url(${img('food/photo16.jpg')})`,
      backgroundSize: '1150px auto', backgroundPosition: '45% 55%', WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>فريش</div>
    <Abs x={36} y={250} r={-12} z={20}><div style={{ ...sticker(C.mustard, C.red), fontSize: 40, padding: '6px 24px 12px' }}>مصنوعة من بروستد</div></Abs>
    <Arrow x={110} y={330} w={110} r={70} color="#fff" />
    <Meter cx={540} cy={1130} R={270} />
    <Line y={1180} size={40} z={20} style={{ textShadow: 'none', opacity: 0.85 }}>مقياس الفريشنس عنّا</Line>
    <Box y={1240} size={58} r={-2} z={25}>من المقلى لإيدك.. ع طول</Box>
  </Stage>
);

// 9 — pick your hero: sandwich player cards
const Stat: React.FC<{ l: string; v: number }> = ({ l, v }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '7px 0' }}>
    <div style={{ width: 92, fontSize: 25, fontWeight: 900, color: C.ink }}>{l}</div>
    <div style={{ flex: 1, height: 16, borderRadius: 8, background: '#eadfd4', overflow: 'hidden' }}><div style={{ width: `${v}%`, height: '100%', background: v >= 80 ? C.red : '#E8410F', borderRadius: 8 }} /></div>
  </div>
);
const Card: React.FC<{ name: string; src: string; s: [number, number, number]; x: number; y: number; r: number; z: number; sc?: number }> = ({ name, src, s, x, y, r, z, sc = 1 }) => (
  <Abs x={x} y={y} w={330} r={r} s={sc} z={z}>
    <div style={{ background: C.cream, borderRadius: 30, padding: 12, boxShadow: '0 30px 40px rgba(50,0,0,.45)', border: `8px solid ${C.mustard}` }}>
      <div style={{ position: 'relative', height: 250, borderRadius: 20, background: `radial-gradient(circle at 50% 60%, ${C.redHi}, ${C.redLo})`, overflow: 'visible' }}>
        <Img src={img(src)} style={{ position: 'absolute', left: -10, top: 20, width: 310, filter: 'drop-shadow(0 14px 14px rgba(0,0,0,.4))' }} />
        <div style={{ position: 'absolute', left: 12, top: 12, width: 74, height: 74, borderRadius: 37, background: C.mustard, color: C.red, fontFamily: F.num, fontWeight: 900, fontSize: 38,
          display: 'flex', alignItems: 'center', justifyContent: 'center', border: '4px solid #fff' }}>{Math.round((s[0] + s[1] + s[2]) / 3)}</div>
      </div>
      <div style={{ textAlign: 'center', fontFamily: F.fun, fontSize: 48, color: C.red, margin: '10px 0 4px', whiteSpace: 'nowrap' }}>{name}</div>
      <div style={{ padding: '0 8px 8px' }}><Stat l="قرمشة" v={s[0]} /><Stat l="حرارة" v={s[1]} /><Stat l="شبعة" v={s[2]} /></div>
    </div>
  </Abs>
);
export const P09: React.FC = () => (
  <Stage>
    <Rays cx={540} cy={800} op={0.06} />
    <Logo />
    <Line y={216} size={108} font={F.fun}>اختار بطلك اليوم!</Line>
    <Card name="تشكن توست" src="food/cut15.webp" s={[80, 30, 96]} x={30} y={520} r={-9} z={10} />
    <Card name="تشكن رانش" src="food/cut11.webp" s={[86, 45, 88]} x={720} y={520} r={9} z={10} />
    <Card name="مايتي زنجر" src="food/cut-zinger.webp" s={[96, 92, 90]} x={375} y={430} r={0} z={20} sc={1.08} />
    <Spark x={60} y={400} s={60} /><Spark x={960} y={420} s={50} color="#fff" />
    <Box y={1160} size={56} r={-2}>مين بطلك؟ قلّنا بالتعليقات</Box>
    <Line y={1262} size={40} style={{ textShadow: 'none' }}>اطلبه أونلاين أو من أقرب فرع</Line>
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

export const POSTS = [P01, P02, P03, P04, P05, P06, P07, P08, P09, P10];
export const Blank: React.FC = () => <AbsoluteFill />;
