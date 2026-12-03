// Story versions of the eight kitchen clips: a small title at the top (off the food) and a small order strip at the bottom.
// `cover` = the title sits exactly over a removed caption (IMG_5413), so it is there from the first frame.
export type StoryDef = { id: string; src: string; seconds: number; lines: string[]; y?: number; size?: number; cover?: boolean; steam?: boolean; audio: 'own' | 'kitchen' };
export const STORIES: StoryDef[] = [
  { id: 'Story3281', src: 'clean/IMG_3281_t.mp4', seconds: 9.5, lines: ['رز وتندر... والصوص عليه 😋'], steam: true, audio: 'own' },
  // the fries move too much for the old caption to be rebuilt from other frames, so this one keeps its idea in the middle, covering that spot
  { id: 'Story3282', src: 'clean/IMG_3282.mp4', seconds: 9.8, lines: ['مقرمشة', 'مقرمشة', 'مقرمشة! 🍟'], y: 915, size: 128, cover: true, audio: 'own' },
  { id: 'Story3283', src: 'clean/IMG_3283_t.mp4', seconds: 8.6, lines: ['فريش دايماً ومقرمش 👌'], steam: true, audio: 'own' },
  { id: 'Story3284', src: 'clean/IMG_3284.mp4', seconds: 5.9, lines: ['وجبتك جاهزة 😋'], audio: 'own' },
  { id: 'Story3285', src: 'clean/IMG_3285_t.mp4', seconds: 8.8, lines: ['تندر مقرمش 🔥'], steam: true, audio: 'own' },
  { id: 'Story5412', src: 'clean/IMG_5412.mp4', seconds: 9.1, lines: ['بروستد وبطاطا... ع أصولها 🍗'], steam: true, audio: 'kitchen' },
  { id: 'Story5413', src: 'clean/IMG_5413.mp4', seconds: 9.0, lines: ['نكهة بتشدّك', 'من أول لقمة! 🔥'], y: 372, cover: true, audio: 'kitchen' },
  { id: 'Story5414', src: 'clean/IMG_5414.mp4', seconds: 9.25, lines: ['سندويشتك... فريش وسخنة 🥪'], audio: 'kitchen' },
];
