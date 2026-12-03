import React from 'react';
import { Composition } from 'remotion';
import { Clip } from './Clip';
import { CLIPS } from './clips';

export const Root: React.FC = () => (
  <>{CLIPS.map(d => <Composition key={d.id} id={d.id} component={() => <Clip def={d} />} width={1080} height={1920} fps={30} durationInFrames={Math.floor(d.seconds * 30)} />)}</>
);
