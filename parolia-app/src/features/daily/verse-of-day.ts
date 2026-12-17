import versets from '../../../assets/bible/versets.json';

import { dayNumber } from '@/core/dates';

export type DailyVerse = { ref: string; text: string; b: number; c: number };

const LIST = versets as DailyVerse[];

/** Le verset du jour : le même choix que sur le site et le widget Parolia. */
export function verseOfDay(date = new Date(), shift = 0): DailyVerse {
  const n = LIST.length;
  return LIST[(((dayNumber(date) * 7 + shift) % n) + n) % n];
}
