import React from 'react';
import { Composition } from 'remotion';
import './fonts';
import { P11, P12, P20, POSTS } from './posts';
import { SH2, Stand, Stand2, SW2 } from './stand';
import { Jumaa, Jumaa2, Jumaa3, Jumaa4, Jumaa5 } from './jumaa';
import { H, W } from './theme';
import { Yaman } from './yaman';
import { Rewards } from './rewards';

export const Root: React.FC = () => (
  <>{POSTS.map((P, i) => <Composition key={i} id={`Post${String(i + 1).padStart(2, '0')}`} component={P} width={W} height={H} fps={30} durationInFrames={1} />)}
    <Composition id="Post11T" component={P11} width={W} height={1440} fps={30} durationInFrames={1} />
    <Composition id="Post12T" component={P12} width={W} height={1440} fps={30} durationInFrames={1} />
    <Composition id="Post20T" component={P20} width={W} height={1440} fps={30} durationInFrames={1} />
    <Composition id="ReelYaman" component={Yaman} width={1080} height={1920} fps={30} durationInFrames={968} />
    <Composition id="NfcStand" component={Stand} width={SW2} height={SH2} fps={30} durationInFrames={1} />
    <Composition id="NfcStand2" component={Stand2} width={SW2} height={SH2} fps={30} durationInFrames={1} />
    <Composition id="StoryJumaa" component={Jumaa} width={1080} height={1920} fps={30} durationInFrames={1} />
    <Composition id="StoryJumaa2" component={Jumaa2} width={1080} height={1920} fps={30} durationInFrames={1} />
    <Composition id="StoryJumaa3" component={Jumaa3} width={1080} height={1920} fps={30} durationInFrames={1} />
    <Composition id="StoryJumaa4" component={Jumaa4} width={1080} height={1920} fps={30} durationInFrames={1} />
    <Composition id="StoryJumaa5" component={Jumaa5} width={1080} height={1920} fps={30} durationInFrames={1} />
    <Composition id="StoryRewards" component={Rewards} width={1080} height={1920} fps={30} durationInFrames={1} /></>
);
