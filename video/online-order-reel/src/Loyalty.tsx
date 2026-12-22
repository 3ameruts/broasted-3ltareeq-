import './fonts';
import { Gift, Star } from 'lucide-react';
import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useVideoConfig } from 'remotion';
import { Phone, PH, PW, SH, Shot, SW, Tap } from './devices';
import { Cream, easeInOut, easeOut, expoOut, Night, Pill, ramp, Sheen, useGsap, useT } from './lib';
import { C, F } from './theme';
import taps from '../public/ui/loyalty-taps.json';

// Loyalty reel (25 s): order online, sign in with your phone, collect 100 points a dinar, swap them for free food.
// The phone screens are the real site on a local build with a demo customer («أحمد»), captured by capture/loyalty.cjs.
// Sound: effects only (public/loyalty-audio.wav when present), no music and no voices.
export const LOYALTY = { fps: 30, duration: 25, scenes: { hook: [0, 3.5], signin: [3.5, 10.5], rewards: [10.5, 17.5], use: [17.5, 21], end: [21, 25] } } as const;

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const X0 = (1080 - PW) / 2, Y0 = 370;

// 1) hook: «كل دينار = 100 نقطة»
const Hook: React.FC = () => {
  const t = useT();
  const ref = useGsap((tl, q) => {
    tl.fromTo(q('.lg'), { scale: 2.4, opacity: 0, filter: 'blur(18px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: .6, ease: 'expo.out' }, .05)
      .fromTo(q('.coin'), { scale: 0, rotate: -120 }, { scale: 1, rotate: 0, duration: .7, ease: 'back.out(2)' }, .55)
      .fromTo(q('.l1'), { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: .5 }, .9)
      .fromTo(q('.l2'), { scale: .3, opacity: 0 }, { scale: 1, opacity: 1, duration: .6, ease: 'back.out(2.4)' }, 1.25)
      .fromTo(q('.l3'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .5 }, 1.9)
      .to(q('.all'), { y: -120, opacity: 0, filter: 'blur(8px)', duration: .35, ease: 'power2.in' }, 3.15);
  });
  const n = ramp(t, 1.25, 2.1, 0, 100, easeOut);
  return (
    <AbsoluteFill ref={ref}>
      <Night glow={C.red} />
      <div className="all" style={{ position: 'absolute', inset: 0 }}>
        <Img className="lg" src={staticFile('logo.webp')} style={{ position: 'absolute', left: 540 - 230, top: 300, width: 460, opacity: 0 }} />
        <div className="coin" style={{ position: 'absolute', left: 540 - 110, top: 640, width: 220, height: 220, borderRadius: 110, background: `radial-gradient(circle at 35% 30%, #ffe08a, ${C.mustard} 55%, #d18f00)`,
          boxShadow: `0 0 80px ${C.mustard}88, inset 0 -10px 0 #c98400`, display: 'grid', placeItems: 'center' }}>
          <Star size={120} fill={C.redDeep} color={C.redDeep} />
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 930, textAlign: 'center', color: '#fff' }}>
          <div className="l1" style={{ font: `800 70px ${F.head}`, opacity: 0 }}>كل دينار بتطلبه أونلاين</div>
          <div className="l2" style={{ font: `900 190px ${F.num}`, color: C.mustard, lineHeight: 1.1, opacity: 0, textShadow: `0 10px 40px ${C.mustard}55` }}>
            <span dir="ltr">{fmt(n)}</span> <span style={{ font: `900 110px ${F.head}`, color: '#fff' }}>نقطة</span>
          </div>
          <div className="l3" style={{ font: `700 54px ${F.head}`, opacity: 0, color: '#ffffffd0' }}>وبتبدّلها بأكل ببلاش</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 2) the real sign-in on the phone
type Screen = { at: number; src: string; how: 'cut' | 'fade' | 'sheet' };
const SIGN: Screen[] = [
  { at: 0, src: 'ui/L01-menu.png', how: 'cut' },
  { at: 1.25, src: 'ui/L02-login.png', how: 'sheet' },
  { at: 2.0, src: 'ui/L03-phone.png', how: 'cut' },
  { at: 2.75, src: 'ui/L04-code.png', how: 'sheet' },
  { at: 3.3, src: 'ui/L05-code-typing.png', how: 'cut' },
  { at: 3.6, src: 'ui/L06-code-done.png', how: 'cut' },
  { at: 4.3, src: 'ui/L07-welcome.png', how: 'fade' },
  { at: 5.4, src: 'ui/L08-account.png', how: 'fade' },
];
const STEPS: [number, string][] = [[.3, 'اطلب أونلاين'], [1.25, 'سجّل برقم تلفونك'], [2.75, 'بيوصلك كود'], [4.3, 'ونقاطك قدّامك']];
const Screens: React.FC<{ list: Screen[]; t: number }> = ({ list, t }) => {
  const cur = list.reduce((a, s, i) => (t >= s.at ? i : a), 0);
  return <>{list.map((s, i) => {
    if (i !== cur && i !== cur - 1) return null;
    const nxt = list[cur], p = easeOut(ramp(t, nxt.at, nxt.at + .3));
    const o = i === cur ? (s.how === 'cut' ? 1 : p) : 1, y = i === cur && s.how === 'sheet' ? (1 - p) * 12 : 0;
    return <div key={i} style={{ position: 'absolute', inset: 0, opacity: o, transform: `translateY(${y}%)`, zIndex: i === cur ? 2 : 1, background: C.cream }}><Shot src={s.src} /></div>;
  })}</>;
};
const StepPill: React.FC<{ t: number; steps: [number, string][]; first?: number }> = ({ t, steps, first = 1 }) => {
  const i = steps.reduce((a, s, k) => (t >= s[0] ? k : a), -1);
  if (i < 0) return null;
  const k = ramp(t, steps[i][0], steps[i][0] + .35);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 250, display: 'flex', justifyContent: 'center', zIndex: 20 }}>
      <div style={{ transform: `scale(${.7 + .3 * expoOut(k)})`, opacity: k }}>
        <Pill style={{ background: C.redDeep, color: '#fff', border: 'none', font: `900 54px ${F.head}` }}><span style={{ font: `900 46px ${F.num}`, color: C.mustard }}>{i + first}</span>{steps[i][1]}</Pill>
      </div>
    </div>
  );
};
const SignIn: React.FC = () => {
  const t = useT();
  const enter = expoOut(ramp(t, 0, .7));
  const zoom = easeInOut(ramp(t, 5.6, 6.4));
  return (
    <AbsoluteFill>
      <Cream />
      <StepPill t={t} steps={STEPS} />
      <div style={{ position: 'absolute', inset: 0, perspective: 2000 }}>
        <div style={{ position: 'absolute', left: X0, top: Y0, width: PW, height: PH, transformOrigin: '50% 30%',
          transform: `translateY(${(1 - enter) * 900 + zoom * 120}px) rotateX(${(1 - enter) * 25}deg) scale(${.92 + zoom * .22})` }}>
          <Phone glow={ramp(t, 4.3, 4.8) * (1 - ramp(t, 5.2, 5.6))}>
            <Screens list={SIGN} t={t} />
            <Tap t={t} at={1.1} x={taps.login.x * SW} y={taps.login.y * SH} />
            <Tap t={t} at={2.6} x={taps.send.x * SW} y={taps.send.y * SH} />
            <div style={{ position: 'absolute', inset: 0, zIndex: 9, opacity: ramp(t, 5.5, 5.7) * (1 - ramp(t, 6.4, 6.8)) }}><Sheen at={5.6} dur={.8} /></div>
          </Phone>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 3) the counter climbs and the rewards pop as it passes them
const REWARDS: [number, string][] = [[1500, 'مشروب لتر'], [3000, 'علبة بطاطا'], [4500, 'ساندويش'], [5500, 'كومبو'], [8500, '8 قطع تندر'], [15000, '12 قطعة بروستد']];
const Rewards: React.FC = () => {
  const t = useT();
  const n = ramp(t, .5, 5.6, 0, 15000, x => easeInOut(x));
  const out = ramp(t, 6.6, 7);
  return (
    <AbsoluteFill>
      <Night glow={C.mustard} />
      <div style={{ position: 'absolute', inset: 0, opacity: 1 - out, transform: `translateY(${-out * 80}px)` }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 270, textAlign: 'center', color: '#fff', font: `800 60px ${F.head}`, opacity: ramp(t, 0, .4) }}>اجمع نقاطك..</div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 360, textAlign: 'center', font: `900 170px ${F.num}`, color: C.mustard, textShadow: `0 10px 50px ${C.mustard}66` }}>
          <span dir="ltr">{fmt(n)}</span>
        </div>
        {/* road progress bar */}
        <div style={{ position: 'absolute', left: 90, right: 90, top: 600, height: 34, borderRadius: 17, background: '#ffffff1c', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: `${(n / 15000) * 100}%`, borderRadius: 17, background: C.mustard }} />
          <div style={{ position: 'absolute', inset: '15px 10px', backgroundImage: 'repeating-linear-gradient(to left, #2a2528 0 26px, transparent 26px 44px)', opacity: .5 }} />
        </div>
        <div style={{ position: 'absolute', left: 70, right: 70, top: 700, display: 'flex', flexDirection: 'column', gap: 22 }}>
          {REWARDS.map(([p, name], i) => {
            const at = .5 + 5.1 * (i + 1) / REWARDS.length - .2, k = ramp(t, at, at + .4);
            const reached = n >= p;
            return (
              <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '20px 30px', borderRadius: 30, background: reached ? '#fff' : '#ffffff14',
                transform: `translateX(${(1 - expoOut(k)) * -120}px) scale(${reached ? 1 + .06 * Math.sin(Math.PI * ramp(t, at, at + .4)) : 1})`, opacity: .25 + .75 * k }}>
                <span style={{ display: 'grid', placeItems: 'center', width: 84, height: 84, borderRadius: 24, background: reached ? C.redDeep : '#ffffff22', flex: 'none' }}><Gift size={46} color={reached ? C.mustard : '#fff'} /></span>
                <span style={{ flex: 1, font: `900 54px ${F.head}`, color: reached ? C.ink : '#fff' }}>{name} <span style={{ color: reached ? C.redDeep : C.mustard }}>ببلاش</span></span>
                <span style={{ font: `900 44px ${F.num}`, color: reached ? C.redDeep : '#ffffffaa' }} dir="ltr">{fmt(p)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 4) swap the points: pick a reward in «حسابي»
const USE: Screen[] = [{ at: 0, src: 'ui/L09-rewards.png', how: 'cut' }, { at: 1.75, src: 'ui/L10-picked.png', how: 'fade' }];
const Use: React.FC = () => {
  const t = useT();
  const enter = expoOut(ramp(t, 0, .6));
  return (
    <AbsoluteFill>
      <Cream />
      <StepPill t={t} steps={[[.1, 'بدّلها بأكل ببلاش']]} first={5} />
      <div style={{ position: 'absolute', left: X0, top: Y0, width: PW, height: PH, transform: `translateY(${(1 - enter) * 300}px) scale(${.92 + .02 * enter})`, opacity: enter }}>
        <Phone glow={ramp(t, 1.8, 2.2) * (1 - ramp(t, 3, 3.4))}>
          <Screens list={USE} t={t} />
          <Tap t={t} at={1.6} x={taps.use.x * SW} y={taps.use.y * SH} />
        </Phone>
      </div>
    </AbsoluteFill>
  );
};

// 5) end card
const End: React.FC = () => {
  const ref = useGsap((tl, q) => {
    tl.fromTo(q('.w'), { y: 80, opacity: 0, scale: .8 }, { y: 0, opacity: 1, scale: 1, duration: .5, stagger: .28, ease: 'back.out(2)' }, .1)
      .fromTo(q('.lg'), { scale: .5, opacity: 0 }, { scale: 1, opacity: 1, duration: .6, ease: 'expo.out' }, 1.0)
      .fromTo(q('.url'), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .5 }, 1.4);
  });
  return (
    <AbsoluteFill ref={ref} style={{ background: `radial-gradient(90% 60% at 50% 40%, ${C.red}, ${C.redDeep} 70%, #6e0b10)` }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 330, textAlign: 'center', lineHeight: 1.15 }}>
        {['اطلب..', 'واجمع..', 'وكُل ببلاش'].map((w, i) => <div key={w} className="w" style={{ font: `900 ${i === 2 ? 150 : 120}px ${F.head}`, color: i === 2 ? C.mustard : '#fff', opacity: 0 }}>{w}</div>)}
      </div>
      <Img className="lg" src={staticFile('logo.webp')} style={{ position: 'absolute', left: 540 - 250, top: 1000, width: 500, opacity: 0 }} />
      <div className="url" style={{ position: 'absolute', left: 0, right: 0, top: 1360, textAlign: 'center', opacity: 0 }}>
        <span style={{ display: 'inline-block', padding: '16px 40px', borderRadius: 50, background: '#fff', color: C.redDeep, font: `700 44px ${F.num}` }} dir="ltr">order.broasted3ltareeq.com</span>
      </div>
      {/* the road along the bottom, like the bucket */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1520, height: 120, background: '#5c0a10', borderTop: `6px solid ${C.mustard}`, borderBottom: `6px solid ${C.mustard}` }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 51, height: 12, backgroundImage: 'repeating-linear-gradient(to left, #fff 0 60px, transparent 60px 100px)' }} />
      </div>
    </AbsoluteFill>
  );
};

const SCENES: Record<keyof typeof LOYALTY.scenes, React.FC> = { hook: Hook, signin: SignIn, rewards: Rewards, use: Use, end: End };
export const LoyaltyReel: React.FC<{ audio?: boolean }> = ({ audio }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: '#000', direction: 'rtl' }}>
      {(Object.keys(LOYALTY.scenes) as (keyof typeof LOYALTY.scenes)[]).map(k => {
        const [a, b] = LOYALTY.scenes[k], S = SCENES[k];
        return <Sequence key={k} name={k} from={Math.round(a * fps)} durationInFrames={Math.round((b - a) * fps)}><S /></Sequence>;
      })}
      {audio && <Audio src={staticFile('loyalty-audio.wav')} />}
    </AbsoluteFill>
  );
};
