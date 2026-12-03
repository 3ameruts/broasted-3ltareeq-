import './fonts';
import React from 'react';
import { AbsoluteFill, Img, OffthreadVideo, random, staticFile, useCurrentFrame } from 'remotion';
import { backOut, Mascot } from './fx';
import { ramp, Sheen } from './lib';
import { C, F, FPS } from './theme';
import type { ClipDef, Plate } from './clips';

// One kitchen clip: the original video (old text removed), new Lalezar text on die-cut plates over the same spot,
// emoji stickers, sparkles, a little steam on hot food, the logo in the corner and the mascot peeking at the end.
const BG = { white: { bg: '#fff', fg: C.redDeep, edge: '#e9e1d6' }, mustard: { bg: C.mustard, fg: C.redDeep, edge: C.brown }, red: { bg: C.red, fg: '#fff', edge: C.redDark } };

export const Clip: React.FC<{ def: ClipDef }> = ({ def }) => {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{ background: '#000', direction: 'rtl' }}>
      <OffthreadVideo src={staticFile(def.src)} muted style={{ width: '100%', height: '100%', filter: 'saturate(1.08) contrast(1.04)' }} />
      {def.steam && <Steam t={t} />}
      <AbsoluteFill style={{ background: 'radial-gradient(130% 90% at 50% 50%, transparent 60%, rgba(0,0,0,.28) 100%)' }} />
      <Logo t={t} />
      <div style={{ position: 'absolute', top: def.y, left: 0, width: 1080, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        {def.plates.map((p, i) => <PlateView key={i} t={t} p={p} i={i} />)}
      </div>
      {def.plates.map((p, i) => <Sparks key={i} t={t} at={p.at + .12} y={def.y + 60 + i * 175} seed={def.id + i} />)}
      {def.emoji?.map((e, i) => <Emoji key={i} t={t} {...e} />)}
      {def.mascot && <Mascot t={t} x={170} y={1600} h={300} enter={def.mascot.at} hops={[def.mascot.at + .55]} wave bubbleSide="right"
        says={def.mascot.say ? [{ at: def.mascot.at + .3, end: 99, text: def.mascot.say }] : []} />}
    </AbsoluteFill>
  );
};

// a die-cut plate that slams in (it starts big, so the spot under it is covered from the first frame)
const PlateView: React.FC<{ t: number; p: Plate; i: number }> = ({ t, p, i }) => {
  const k = ramp(t, p.at, p.at + .38), s = backOut(k, 2.6), c = BG[p.bg];
  const wob = Math.sin(t * 2.2 + i) * 1.2;
  if (t < p.at - .001 && p.at > 0) return <div style={{ height: p.size * 1.35 + 18 }} />;
  return (
    <div style={{ position: 'relative', padding: '0 40px 10px', borderRadius: 34, background: c.bg, color: c.fg, font: `400 ${p.size}px/1.35 ${F.fun}`, whiteSpace: 'nowrap',
      border: '7px solid #fff', boxShadow: `0 10px 0 ${c.edge}, 0 26px 50px rgba(0,0,0,.4)`, overflow: 'hidden',
      transform: `scale(${p.at === 0 ? 1.25 - .25 * Math.min(s, 1.1) : 1.6 - .6 * Math.min(s, 1.15)}) rotate(${p.rot + wob + (1 - k) * 10}deg)`, opacity: p.at === 0 ? 1 : Math.min(1, k * 4) }}>
      {p.text}<Sheen t={t} at={p.at + .5} dur={.8} />
    </div>
  );
};

const Sparks: React.FC<{ t: number; at: number; y: number; seed: string }> = ({ t, at, y, seed }) => {
  const k = t - at; if (k < 0 || k > .8) return null;
  return <>{Array.from({ length: 12 }, (_, i) => {
    const a = random(seed + 'a' + i) * Math.PI * 2, d = (160 + random(seed + 'd' + i) * 320) * Math.min(1, k * 3), s = 10 + random(seed + 's' + i) * 16;
    return <div key={i} style={{ position: 'absolute', left: 540 + Math.cos(a) * d * 1.4 - s / 2, top: y + Math.sin(a) * d * .7 - s / 2, width: s, height: s, borderRadius: s,
      background: i % 3 ? C.mustard : '#fff', opacity: 1 - k / .8, boxShadow: `0 0 12px ${C.mustard}` }} />;
  })}</>;
};

const Emoji: React.FC<{ t: number; e: string; at: number; x: number; y: number; size: number }> = ({ t, e, at, x, y, size }) => {
  const k = backOut(ramp(t, at, at + .4), 3); if (t < at) return null;
  return <div style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, fontSize: size, lineHeight: 1, transform: `scale(${k}) rotate(${Math.sin(t * 4) * 10}deg) translateY(${Math.sin(t * 3) * 8}px)`,
    filter: 'drop-shadow(0 10px 14px rgba(0,0,0,.35))' }}>{e}</div>;
};

const Logo: React.FC<{ t: number }> = ({ t }) => {
  const k = backOut(ramp(t, .1, .55), 2.2);
  return <div style={{ position: 'absolute', right: 36, top: 250, width: 210, transform: `scale(${k}) rotate(${Math.sin(t * 1.6) * 2}deg)`, transformOrigin: '100% 0' }}>
    <Img src={staticFile('brand/logo.webp')} style={{ width: 210, filter: 'drop-shadow(0 8px 16px rgba(0,0,0,.45))' }} />
  </div>;
};

const Steam: React.FC<{ t: number }> = ({ t }) => <>{Array.from({ length: 7 }, (_, i) => {
  const p = ((t * .3 + i / 7) % 1);
  return <div key={i} style={{ position: 'absolute', left: 180 + i * 110 + Math.sin(t * 1.8 + i) * 40, top: 1500 - p * 900, width: 200, height: 300, borderRadius: '50%',
    background: 'radial-gradient(closest-side, rgba(255,255,255,.16), transparent)', filter: 'blur(20px)', opacity: Math.sin(p * Math.PI) * .7, transform: `scale(${.6 + p})` }} />;
})}</>;
