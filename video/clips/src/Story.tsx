import './fonts';
import { Globe } from 'lucide-react';
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, random, staticFile, useCurrentFrame } from 'remotion';
import { backOut } from './fx';
import { expoOut, ramp, Sheen } from './lib';
import { C, F, FPS } from './theme';
import type { StoryDef } from './stories';

// A tidy story: the clip untouched in the middle, a small title at the top, a small order strip at the bottom.
export const Story: React.FC<{ def: StoryDef }> = ({ def }) => {
  const t = useCurrentFrame() / FPS;
  const top = def.y ?? 300, at = def.cover ? 0 : .25;
  const k = def.cover ? 1 : backOut(ramp(t, at, at + .45), 2), strip = expoOut(ramp(t, .9, 1.35));
  return (
    <AbsoluteFill style={{ background: '#000', direction: 'rtl' }}>
      <OffthreadVideo src={staticFile(def.src)} muted style={{ width: '100%', height: '100%', filter: 'saturate(1.08) contrast(1.04)' }} />
      {def.steam && <Steam t={t} />}
      {/* soft shade behind the top and bottom so the text reads on any background */}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.32) 0%, transparent 24%, transparent 76%, rgba(0,0,0,.38) 100%)' }} />
      <div style={{ position: 'absolute', top, left: 0, width: 1080, display: 'flex', flexDirection: 'column', alignItems: 'center',
        transform: `translateY(${(1 - Math.min(k, 1)) * -60}px) scale(${def.cover ? 1 : .7 + .3 * k})`, opacity: def.cover ? 1 : Math.min(1, k * 3) }}>
        <div style={{ position: 'relative', padding: def.lines.length > 1 ? '6px 60px 16px' : '2px 40px 12px', borderRadius: 32, background: 'rgba(255,255,255,.96)', color: C.redDeep,
          font: `400 ${def.size ?? (def.lines.length > 1 ? 84 : 74)}px/1.32 ${F.fun}`, textAlign: 'center', whiteSpace: 'nowrap', boxShadow: '0 16px 40px rgba(0,0,0,.35)', overflow: 'hidden',
          transform: `rotate(${-1.5 + Math.sin(t * 1.6) * .6}deg)` }}>
          {def.lines.map((l, i) => <div key={i}>{l}</div>)}
          <Sheen t={t} at={at + .6} dur={.8} />
        </div>
      </div>
      <Sparks t={t} at={at + .15} y={top + 60} seed={def.id} />
      {/* the order strip */}
      <div style={{ position: 'absolute', bottom: 250, left: 0, width: 1080, display: 'flex', justifyContent: 'center', opacity: strip, transform: `translateY(${(1 - strip) * 40}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '12px 30px 12px 22px', borderRadius: 60, background: 'rgba(20,10,10,.55)', border: '1.5px solid rgba(255,255,255,.35)',
          backdropFilter: 'blur(14px)', color: '#fff', boxShadow: '0 14px 30px rgba(0,0,0,.3)' }}>
          <Img src={staticFile('brand/logo.webp')} style={{ height: 64 }} />
          <div style={{ width: 2, height: 48, background: 'rgba(255,255,255,.35)' }} />
          <div>
            <div style={{ font: `400 38px/1.2 ${F.fun}`, color: C.mustard }}>اطلب أونلاين</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, font: `700 28px ${F.num}` }}><Globe size={26} /><span style={{ direction: 'ltr' }}>order.broasted3ltareeq.com</span></div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Sparks: React.FC<{ t: number; at: number; y: number; seed: string }> = ({ t, at, y, seed }) => {
  const k = t - at; if (k < 0 || k > .8) return null;
  return <>{Array.from({ length: 12 }, (_, i) => {
    const a = random(seed + 'a' + i) * Math.PI * 2, d = (120 + random(seed + 'd' + i) * 260) * Math.min(1, k * 3), s = 8 + random(seed + 's' + i) * 12;
    return <div key={i} style={{ position: 'absolute', left: 540 + Math.cos(a) * d * 1.5 - s / 2, top: y + Math.sin(a) * d * .5 - s / 2, width: s, height: s, borderRadius: s,
      background: i % 3 ? C.mustard : '#fff', opacity: 1 - k / .8, boxShadow: `0 0 10px ${C.mustard}` }} />;
  })}</>;
};

const Steam: React.FC<{ t: number }> = ({ t }) => <>{Array.from({ length: 6 }, (_, i) => {
  const p = ((t * .28 + i / 6) % 1);
  return <div key={i} style={{ position: 'absolute', left: 200 + i * 120 + Math.sin(t * 1.8 + i) * 40, top: 1350 - p * 800, width: 200, height: 300, borderRadius: '50%',
    background: 'radial-gradient(closest-side, rgba(255,255,255,.13), transparent)', filter: 'blur(20px)', opacity: Math.sin(p * Math.PI) * .7, transform: `scale(${.6 + p})` }} />;
})}</>;
