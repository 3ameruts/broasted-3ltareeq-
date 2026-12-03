// The five kitchen clips: what each one says and where (the plates sit exactly over the old, removed text).
export type Plate = { text: string; at: number; bg: 'white' | 'mustard' | 'red'; size: number; rot: number };
export type ClipDef = { id: string; src: string; seconds: number; y: number; plates: Plate[]; emoji?: { e: string; at: number; x: number; y: number; size: number }[]; steam?: boolean; mascot?: { at: number; say: string } };

export const CLIPS: ClipDef[] = [
  { id: 'Clip3281', src: 'clean/IMG_3281.mp4', seconds: 9.56, y: 828, steam: true,
    plates: [{ text: 'زيتنا فريش دايماً', at: 0, bg: 'white', size: 104, rot: -2 }],
    emoji: [{ e: '✨', at: .45, x: 860, y: 770, size: 96 }],
    mascot: { at: 7.6, say: 'يمّي! 😋' } },
  { id: 'Clip3282', src: 'clean/IMG_3282.mp4', seconds: 9.83, y: 935,
    plates: [
      { text: 'مقرمشة', at: 0, bg: 'white', size: 150, rot: -3 },
      { text: 'مقرمشة', at: .45, bg: 'mustard', size: 150, rot: 2 },
      { text: 'مقرمشة!', at: .9, bg: 'red', size: 150, rot: -2 },
    ],
    emoji: [{ e: '🍟', at: 1.3, x: 880, y: 900, size: 110 }],
    mascot: { at: 8.0, say: '' } },
  { id: 'Clip3283', src: 'clean/IMG_3283.mp4', seconds: 8.7, y: 790, steam: true,
    plates: [
      { text: 'فريش دايماً', at: 0, bg: 'white', size: 110, rot: -2 },
      { text: 'ومقرمش!', at: .55, bg: 'mustard', size: 110, rot: 2 },
    ],
    emoji: [{ e: '😌', at: .9, x: 180, y: 1000, size: 100 }, { e: '👌', at: 1.15, x: 880, y: 760, size: 100 }],
    mascot: { at: 6.9, say: 'طلع من المقلى هلأ!' } },
  { id: 'Clip3284', src: 'clean/IMG_3284.mp4', seconds: 5.96, y: 300,
    plates: [
      { text: 'وجبتك جاهزة!', at: .15, bg: 'white', size: 104, rot: -2 },
      { text: 'فريش ومقرمشة', at: .7, bg: 'red', size: 96, rot: 2 },
    ],
    emoji: [{ e: '😋', at: 1.2, x: 170, y: 330, size: 100 }],
    mascot: { at: 4.4, say: 'يلا اطلب! 😋' } },
  { id: 'Clip3285', src: 'clean/IMG_3285.mp4', seconds: 8.86, y: 885, steam: true,
    plates: [{ text: 'تندر مقرمش', at: 0, bg: 'mustard', size: 120, rot: -2 }],
    emoji: [{ e: '🔥', at: .45, x: 850, y: 840, size: 110 }],
    mascot: { at: 7.0, say: 'مقرمش كثير! 🔥' } },
];
