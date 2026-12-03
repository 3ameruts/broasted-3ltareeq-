import React from 'react';
import { Composition } from 'remotion';
import { Clip } from './Clip';
import { CLIPS } from './clips';
import { Story } from './Story';
import { STORIES } from './stories';

export const Root: React.FC = () => (
  <>
    {STORIES.map(d => <Composition key={d.id} id={d.id} component={() => <Story def={d} />} width={1080} height={1920} fps={30} durationInFrames={Math.floor(d.seconds * 30)} />)}
    {CLIPS.map(d => <Composition key={d.id} id={d.id} component={() => <Clip def={d} />} width={1080} height={1920} fps={30} durationInFrames={Math.floor(d.seconds * 30)} />)}
  </>
);
