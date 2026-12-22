import './fonts';
import { Phone as PhoneIcon } from 'lucide-react';
import React from 'react';
import { AbsoluteFill, Audio, Img, random, staticFile } from 'remotion';
import { easeInOut, expoOut, ramp, useGsap, useT } from './lib';
import { C, F } from './theme';

// Branches (15 s): a drawn map of Irbid in the brand colours. A red road drives from branch to branch
// (real positions from the site's branch list), each one drops a pin, then the whole map, then «أو اطلب أونلاين».
export const BRANCHES = { fps: 30, duration: 15 } as const;

// lat/lng → map px (1 km ≈ 380 px), north up
const LAT0 = 32.565, LNG0 = 35.845, KM = 380, OX = 230, OY = 300;
const P = (lat: number, lng: number) => ({ x: OX + (lng - LNG0) * 94 * KM, y: OY + (LAT0 - lat) * 111 * KM });
const B = [
  { name: 'دوار العيادات', ...P(32.5232267, 35.8535855) },
  { name: 'مجمع عمّان', ...P(32.5371237, 35.8703857) },
  { name: 'دوار الدرة', ...P(32.5580735, 35.8733664) },
];
const MW = 1560, MH = 2400, EXT = 1400; // decoration spreads EXT px past the map on every side
// the road: right-angle-ish streets from branch to branch
const R: { x: number; y: number }[] = [
  { x: B[0].x, y: B[0].y }, { x: B[0].x, y: B[0].y - 220 }, { x: B[1].x - 260, y: B[0].y - 420 }, { x: B[1].x - 260, y: B[1].y }, { x: B[1].x, y: B[1].y },
  { x: B[1].x, y: B[1].y - 300 }, { x: B[2].x - 160, y: B[2].y + 380 }, { x: B[2].x - 160, y: B[2].y }, { x: B[2].x, y: B[2].y },
];
const SEG = R.slice(1).map((p, i) => Math.hypot(p.x - R[i].x, p.y - R[i].y));
const TOTAL = SEG.reduce((a, b) => a + b, 0);
const at = (d: number) => {
  let k = Math.max(0, Math.min(TOTAL, d));
  for (let i = 0; i < SEG.length; i++) {
    if (k <= SEG[i]) { const f = k / SEG[i]; return { x: R[i].x + (R[i + 1].x - R[i].x) * f, y: R[i].y + (R[i + 1].y - R[i].y) * f }; }
    k -= SEG[i];
  }
  return R[R.length - 1];
};
const lenTo = (bi: number) => { const idx = [0, 4, 8][bi]; return SEG.slice(0, idx).reduce((a, b) => a + b, 0); };
const D = 'M' + R.map(p => `${p.x} ${p.y}`).join(' L');

// timing: the road reaches each branch at these seconds
const ARRIVE = [1.6, 4.6, 7.4];
const roadLen = (t: number) => {
  if (t < ARRIVE[0]) return 0;
  for (let i = 0; i < 2; i++) if (t < ARRIVE[i + 1]) {
    const a = ARRIVE[i] + .9, b = ARRIVE[i + 1];
    return lenTo(i) + (lenTo(i + 1) - lenTo(i)) * easeInOut(ramp(t, a, b));
  }
  return TOTAL;
};

// streets and blocks (decoration, seeded so every frame is the same)
const STREETS = (() => {
  const s: { d: string; w: number }[] = [];
  for (let i = 0; i < 24; i++) { const y = -EXT + 60 + i * 225 + random('h' + i) * 60; s.push({ d: `M${-EXT} ${y} C ${MW * .3} ${y + (random('a' + i) - .5) * 140}, ${MW * .7} ${y + (random('b' + i) - .5) * 140}, ${MW + EXT} ${y + (random('c' + i) - .5) * 80}`, w: i % 3 ? 14 : 26 }); }
  for (let i = 0; i < 22; i++) { const x = -EXT + 40 + i * 205 + random('v' + i) * 50; s.push({ d: `M ${x} ${-EXT} C ${x + (random('d' + i) - .5) * 160} ${MH * .35}, ${x + (random('e' + i) - .5) * 160} ${MH * .65}, ${x + (random('f' + i) - .5) * 90} ${MH + EXT}`, w: i % 3 ? 14 : 26 }); }
  return s;
})();
const BLOCKS = Array.from({ length: 700 }, (_, i) => ({ x: -EXT + random('bx' + i) * (MW + 2 * EXT), y: -EXT + random('by' + i) * (MH + 2 * EXT), w: 60 + random('bw' + i) * 110, h: 50 + random('bh' + i) * 90, park: random('bp' + i) > .9 }));

// camera: follows the road head, then pulls back to the whole map
const cam = (t: number) => {
  const head = at(roadLen(t));
  const s0 = 1.25, sAll = .5, OVX = (B[0].x + B[2].x) / 2, OVY = B[2].y + 170 / sAll;
  const intro = ramp(t, 0, 1.6, 0, 1, easeInOut), out = ramp(t, 8.3, 9.6, 0, 1, easeInOut);
  const startS = sAll + (s0 - sAll) * intro;
  const s = startS + (sAll - startS) * out;
  const cx0 = OVX + (head.x - OVX) * intro, cy0 = OVY + (head.y + 120 - OVY) * intro;
  const cx = cx0 + (OVX - cx0) * out, cy = cy0 + (OVY - cy0) * out;
  return { s, x: 540 - cx * s, y: 960 - cy * s };
};

const Pin: React.FC<{ t: number; i: number; cs: number }> = ({ t, i, cs }) => {
  const k = ramp(t, ARRIVE[i], ARRIVE[i] + .55), b = B[i];
  if (k <= 0) return null;
  const bounce = 1 + Math.sin(Math.PI * Math.min(1, k * 1.4)) * .18;
  const inv = 1 / cs; // pins keep their screen size while the map zooms
  const ring = ramp(t, ARRIVE[i], ARRIVE[i] + 1.1);
  return (
    <div style={{ position: 'absolute', left: b.x, top: b.y, transform: `scale(${inv})`, transformOrigin: '0 0', zIndex: 5 }}>
      <div style={{ position: 'absolute', left: -110, top: -110, width: 220, height: 220, borderRadius: 110, border: `8px solid ${C.red}`, opacity: 1 - ring, transform: `scale(${.3 + ring * 1.4})` }} />
      <div style={{ position: 'absolute', left: -75, top: -200, width: 150, transformOrigin: '50% 100%', transform: `translateY(${(1 - expoOut(k)) * -260}px) scale(${bounce})`, opacity: Math.min(1, k * 3) }}>
        <svg width="150" height="200" viewBox="0 0 150 200" style={{ position: 'absolute', left: 0, top: 0, filter: 'drop-shadow(0 14px 14px rgba(60,10,10,.35))' }}>
          <path d="M75 198 C 60 160 6 120 6 72 A 69 69 0 1 1 144 72 C 144 120 90 160 75 198 Z" fill={C.red} stroke="#fff" strokeWidth="6" />
        </svg>
        <div style={{ position: 'absolute', left: 17, top: 14, width: 116, height: 116, borderRadius: 58, background: '#fff', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
          <Img src={staticFile('logo.webp')} style={{ width: 104 }} />
        </div>
      </div>
      <div style={{ position: 'absolute', left: -260, width: 520, top: 30, display: 'flex', justifyContent: 'center', opacity: ramp(t, ARRIVE[i] + .25, ARRIVE[i] + .55), transform: `translateY(${(1 - ramp(t, ARRIVE[i] + .25, ARRIVE[i] + .6, 0, 1, expoOut)) * 30}px)` }}>
        <div style={{ padding: '10px 34px 16px', borderRadius: 40, background: C.ink, color: '#fff', font: `900 56px ${F.head}`, whiteSpace: 'nowrap', boxShadow: '0 12px 30px rgba(0,0,0,.3)', borderBottom: `6px solid ${C.mustard}` }}>{b.name}</div>
      </div>
    </div>
  );
};

const MapScene: React.FC = () => {
  const t = useT();
  const c = cam(t), L = roadLen(t), head = at(L);
  return (
    <AbsoluteFill style={{ background: '#f3e6cf', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: MW, height: MH, transformOrigin: '0 0', transform: `translate(${c.x}px, ${c.y}px) scale(${c.s})` }}>
        <svg width={MW + 2 * EXT} height={MH + 2 * EXT} viewBox={`${-EXT} ${-EXT} ${MW + 2 * EXT} ${MH + 2 * EXT}`} style={{ position: 'absolute', left: -EXT, top: -EXT }}>
          <rect x={-EXT} y={-EXT} width={MW + 2 * EXT} height={MH + 2 * EXT} fill="#f6ead5" />
          {BLOCKS.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx={14} fill={b.park ? '#d9e3b8' : '#ecdcc0'} />)}
          {STREETS.map((s, i) => <path key={i} d={s.d} fill="none" stroke="#fffaf0" strokeWidth={s.w} strokeLinecap="round" />)}
          {STREETS.filter(s => s.w > 20).map((s, i) => <path key={'c' + i} d={s.d} fill="none" stroke="#e8c98a" strokeWidth={3} strokeDasharray="22 22" />)}
          {/* the red road (casing, road, centre line) */}
          <path d={D} fill="none" stroke={C.mustard} strokeWidth={62} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${L} ${TOTAL + 10}`} />
          <path d={D} fill="none" stroke={C.redDeep} strokeWidth={46} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${L} ${TOTAL + 10}`} />
          <path d={D} fill="none" stroke="#fff" strokeWidth={6} strokeLinejoin="round" strokeDasharray="26 22" mask="url(#m)" />
          <defs><mask id="m"><path d={D} fill="none" stroke="#fff" strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${L} ${TOTAL + 10}`} /></mask></defs>
        </svg>
        {/* the road head */}
        {L > 0 && L < TOTAL && <div style={{ position: 'absolute', left: head.x - 30, top: head.y - 30, width: 60, height: 60, borderRadius: 30, background: C.mustard, boxShadow: `0 0 0 10px ${C.mustard}55, 0 0 40px ${C.mustard}` }} />}
        {B.map((_, i) => <Pin key={i} t={t} i={i} cs={c.s} />)}
      </div>
      <AbsoluteFill style={{ background: 'radial-gradient(120% 80% at 50% 50%, transparent 60%, rgba(110,40,10,.25) 100%)', pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};

export const BranchesReel: React.FC<{ audio?: boolean }> = ({ audio }) => {
  const t = useT();
  const ref = useGsap((tl, q) => {
    tl.fromTo(q('.q1'), { y: -60, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'back.out(2)' }, .2)
      .to(q('.q1'), { y: -60, opacity: 0, duration: .3, ease: 'power2.in' }, 8.1)
      .fromTo(q('.q2'), { scale: .5, opacity: 0 }, { scale: 1, opacity: 1, duration: .55, ease: 'back.out(2.2)' }, 9.5)
      .to(q('.q2'), { y: -40, opacity: 0, duration: .3, ease: 'power2.in' }, 11.2)
      .fromTo(q('.end'), { clipPath: 'circle(0% at 50% 55%)' }, { clipPath: 'circle(150% at 50% 55%)', duration: .8, ease: 'power3.inOut' }, 11.4)
      .fromTo(q('.e1'), { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: .5, stagger: .3, ease: 'back.out(2)' }, 11.9)
      .fromTo(q('.e2'), { scale: .6, opacity: 0 }, { scale: 1, opacity: 1, duration: .5, stagger: .2, ease: 'back.out(2)' }, 13.0);
  });
  return (
    <AbsoluteFill ref={ref} style={{ direction: 'rtl', background: '#000' }}>
      <MapScene />
      <div className="q1" style={{ position: 'absolute', left: 0, right: 0, top: 250, textAlign: 'center', opacity: 0 }}>
        <span style={{ display: 'inline-block', padding: '14px 46px 24px', borderRadius: 60, background: C.red, color: '#fff', font: `900 76px ${F.head}`, boxShadow: '0 18px 40px rgba(120,20,10,.35)' }}>وين أقرب فرع؟</span>
      </div>
      <div className="q2" style={{ position: 'absolute', left: 0, right: 0, top: 250, textAlign: 'center', opacity: 0 }}>
        <div style={{ display: 'inline-block', padding: '18px 46px 26px', borderRadius: 50, background: C.ink, color: '#fff', font: `900 70px ${F.head}`, lineHeight: 1.25, boxShadow: '0 18px 40px rgba(0,0,0,.35)' }}>
          <span style={{ color: C.mustard, font: `900 84px ${F.num}` }}>3</span> فروع بإربد<br /><span style={{ font: `800 50px ${F.head}` }}>واحد قريب منك أكيد</span>
        </div>
      </div>
      {/* end: or order online */}
      <AbsoluteFill className="end" style={{ background: `radial-gradient(90% 60% at 50% 40%, ${C.red}, ${C.redDeep} 70%, #6e0b10)`, clipPath: 'circle(0% at 50% 55%)' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 300, textAlign: 'center', color: '#fff', lineHeight: 1.2 }}>
          <div className="e1" style={{ font: `900 92px ${F.head}`, opacity: 0 }}>تعال لأقرب فرع..</div>
          <div className="e1" style={{ font: `900 118px ${F.head}`, color: C.mustard, opacity: 0 }}>أو اطلب أونلاين</div>
          <div className="e1" style={{ font: `800 62px ${F.head}`, opacity: 0 }}>وبتوصلك لعندك</div>
        </div>
        <Img className="e2" src={staticFile('logo.webp')} style={{ position: 'absolute', left: 540 - 220, top: 880, width: 440, opacity: 0 }} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1250, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
          <span className="e2" style={{ padding: '16px 40px', borderRadius: 50, background: '#fff', color: C.redDeep, font: `700 46px ${F.num}`, opacity: 0 }} dir="ltr">order.broasted3ltareeq.com</span>
          <span className="e2" style={{ display: 'inline-flex', alignItems: 'center', gap: 16, padding: '12px 40px', borderRadius: 50, background: 'rgba(255,255,255,.14)', color: '#fff', font: `800 50px ${F.num}`, opacity: 0 }} dir="ltr"><PhoneIcon size={44} /> 0792892666</span>
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1580, height: 110, background: '#5c0a10', borderTop: `6px solid ${C.mustard}`, borderBottom: `6px solid ${C.mustard}` }}>
          <div style={{ position: 'absolute', left: -((t * 400) % 100), right: 0, top: 43, height: 12, backgroundImage: 'repeating-linear-gradient(to left, #fff 0 60px, transparent 60px 100px)' }} />
        </div>
      </AbsoluteFill>
      {audio && <Audio src={staticFile('branches-audio.wav')} />}
    </AbsoluteFill>
  );
};
