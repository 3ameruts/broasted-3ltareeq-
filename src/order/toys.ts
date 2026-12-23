import type { Item } from '../lib/types';

// Kids' meals come with a toy: the customer says if it is for a boy or a girl. It travels as the item's note
// («لعبة ولد»), so the call center, the receipt and the tracking page all show it.
export type Toys = { boy: number; girl: number };
export const hasToy = (item: Item) => /لعبة/.test(item.contents ?? '');
export const toyNote = (kind: keyof Toys, note: string) => [kind === 'boy' ? 'لعبة ولد' : 'لعبة بنت', note.trim()].filter(Boolean).join(' - ');
export const TOY_NOTE_MAX = 100; // the database takes 120 letters, and the toy is written first
