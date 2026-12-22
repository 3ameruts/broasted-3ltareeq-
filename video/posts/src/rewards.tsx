import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Logo } from './kit';
import { C, F } from './theme';

// Story: «منيو النقاط». Every reward and its points, as stops along a road (the same rewards as the live order site).
const ROWS: [number, string, string?][] = [
  [1500, 'مشروب غازي لتر'],
  [1750, 'كول سلو كبير'],
  [2500, 'ريزو'],
  [3000, 'علبة بطاطا'],
  [4500, 'أي ساندويش', 'كل أصناف الساندويش'],
  [5500, 'كومبو', 'بروستد أو تندر'],
  [8500, 'وجبة 8 قطع تندر'],
  [15000, 'وجبة 12 قطعة بروستد'],
];
const fmt = (n: number) => n.toLocaleString('en-US');
const TOP = 590, ROW = 118, ROAD_X = 1080 - 150;

export const Rewards: React.FC = () => (
  <AbsoluteFill style={{ background: `radial-gradient(120% 70% at 50% 25%, ${C.redHi}, ${C.red} 55%, ${C.redLo})`, direction: 'rtl', overflow: 'hidden' }}>
    {/* soft diagonal stripes, like the bucket */}
    <AbsoluteFill style={{ background: 'repeating-linear-gradient(120deg, rgba(255,255,255,.035) 0 40px, transparent 40px 110px)' }} />
    <Logo y={110} w={270} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 290, textAlign: 'center' }}>
      <div style={{ font: `400 132px ${F.fun}`, color: C.mustard, lineHeight: 1.05, textShadow: `0 6px 0 ${C.redDeep}` }}>منيو النقاط</div>
      <div style={{ display: 'inline-block', marginTop: 18, padding: '10px 36px 16px', borderRadius: 50, background: '#fff', color: C.red, font: `900 46px ${F.head}` }}>
        كل دينار = <span style={{ font: `900 50px ${F.num}` }}>100</span> نقطة
      </div>
    </div>

    {/* the road the points travel along */}
    <div style={{ position: 'absolute', left: ROAD_X, top: TOP - 40, width: 64, height: ROWS.length * ROW + 40, background: '#4a0a0e', borderLeft: `5px solid ${C.mustard}`, borderRight: `5px solid ${C.mustard}`, borderRadius: 10 }}>
      <div style={{ position: 'absolute', left: 25, top: 0, bottom: 0, width: 6, backgroundImage: 'repeating-linear-gradient(to bottom, #fff 0 30px, transparent 30px 52px)' }} />
    </div>

    {ROWS.map(([p, name, sub], i) => {
      const y = TOP + i * ROW, big = i === ROWS.length - 1;
      return (
        <React.Fragment key={p}>
          <div style={{ position: 'absolute', left: ROAD_X + 32 - 22, top: y + 24, width: 44, height: 44, borderRadius: 22, background: C.mustard, border: `6px solid #fff`, boxShadow: '0 4px 10px rgba(0,0,0,.3)', zIndex: 3 }} />
          <div style={{ position: 'absolute', right: 1080 - ROAD_X + 20, left: 70, top: y, height: ROW - 18, borderRadius: 28, background: big ? C.mustard : C.cream,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 30px', boxShadow: '0 8px 0 rgba(0,0,0,.18)' }}>
            <div style={{ lineHeight: 1.15, whiteSpace: 'nowrap', textAlign: 'right', marginTop: -6 }}>
              <div style={{ font: `900 ${sub ? 42 : big ? 42 : 46}px ${F.head}`, color: C.ink }}>{name} <span style={{ color: C.red }}>ببلاش</span></div>
              {sub && <div style={{ font: `700 26px ${F.head}`, color: '#7a6a62', marginTop: -10, lineHeight: 1 }}>{sub}</div>}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 22px 10px', borderRadius: 40, background: big ? C.red : C.redDeep, color: '#fff', flex: 'none' }}>
              <span style={{ font: `900 46px ${F.num}` }} dir="ltr">{fmt(p)}</span>
            </div>
          </div>
        </React.Fragment>
      );
    })}

    <div style={{ position: 'absolute', left: 0, right: 0, top: TOP + ROWS.length * ROW + 20, textAlign: 'center', color: '#fff' }}>
      <div style={{ font: `800 40px ${F.head}` }}>سجّل برقم تلفونك واطلب أونلاين</div>
      <div style={{ display: 'inline-block', marginTop: 14, padding: '8px 34px 12px', borderRadius: 40, background: 'rgba(255,255,255,.14)', font: `700 40px ${F.num}` }} dir="ltr">order.broasted3ltareeq.com</div>
    </div>
    {/* road along the bottom */}
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1790, height: 110, background: '#4a0a0e', borderTop: `6px solid ${C.mustard}`, borderBottom: `6px solid ${C.mustard}` }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 43, height: 12, backgroundImage: 'repeating-linear-gradient(to left, #fff 0 60px, transparent 60px 100px)' }} />
    </div>
  </AbsoluteFill>
);
