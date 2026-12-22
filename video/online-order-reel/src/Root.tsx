import React from 'react';
import { Composition } from 'remotion';
import { BRANCHES, BranchesReel } from './Branches';
import { LOYALTY, LoyaltyReel } from './Loyalty';
import { Reel } from './Reel';
import TL from './timeline.json';

export const Root: React.FC = () => (
  <>
    <Composition id="Reel" component={Reel} width={1080} height={1920} fps={TL.fps} durationInFrames={Math.round(TL.duration * TL.fps)} />
    <Composition id="Loyalty" component={LoyaltyReel} width={1080} height={1920} fps={LOYALTY.fps} durationInFrames={LOYALTY.duration * LOYALTY.fps} defaultProps={{ audio: false }} />
    <Composition id="Branches" component={BranchesReel} width={1080} height={1920} fps={BRANCHES.fps} durationInFrames={BRANCHES.duration * BRANCHES.fps} defaultProps={{ audio: false }} />
  </>
);
