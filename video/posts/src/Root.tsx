import React from 'react';
import { Composition } from 'remotion';
import './fonts';
import { POSTS } from './posts';
import { H, W } from './theme';

export const Root: React.FC = () => (
  <>{POSTS.map((P, i) => <Composition key={i} id={`Post${String(i + 1).padStart(2, '0')}`} component={P} width={W} height={H} fps={30} durationInFrames={1} />)}</>
);
