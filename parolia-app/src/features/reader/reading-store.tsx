import { createContext, use, useMemo, type PropsWithChildren } from 'react';

import { dayKey } from '@/core/dates';
import { usePersistentState } from '@/core/storage';
import type { HighlightColor } from '@/core/theme';

export type Annotation = {
  color?: HighlightColor;
  note?: string;
  tags?: string[];
  bookmark?: boolean;
  updatedAt: string;
};

type ReadingData = {
  /** Annotations par verset, clé « livre:chapitre:verset ». */
  annotations: Record<string, Annotation>;
  last: { book: number; chapter: number } | null;
  /** Jours où au moins un chapitre a été lu (AAAA-MM-JJ). */
  daysRead: string[];
  /** Chapitres lus, clé « livre:chapitre » → jour de lecture. */
  chaptersRead: Record<string, string>;
};

const EMPTY: ReadingData = { annotations: {}, last: null, daysRead: [], chaptersRead: {} };

export const verseKey = (book: number, chapter: number, verse: number) => `${book}:${chapter}:${verse}`;

type ReadingContextValue = ReadingData & {
  ready: boolean;
  annotate: (keys: string[], patch: Partial<Annotation> | null) => void;
  setLast: (book: number, chapter: number) => void;
  markChapterRead: (book: number, chapter: number) => void;
  streak: { days: number; graceUsed: number; readToday: boolean };
};

const ReadingContext = createContext<ReadingContextValue | null>(null);

export function ReadingProvider({ children }: PropsWithChildren) {
  const [data, setData, ready] = usePersistentState<ReadingData>('lecture', EMPTY);

  const value = useMemo<ReadingContextValue>(
    () => ({
      ...data,
      ready,
      annotate: (keys, patch) =>
        setData((prev) => {
          const annotations = { ...prev.annotations };
          for (const k of keys) {
            if (patch === null) {
              delete annotations[k];
              continue;
            }
            const merged: Annotation = { ...annotations[k], ...patch, updatedAt: new Date().toISOString() };
            const empty = !merged.color && !merged.note && !merged.bookmark && !merged.tags?.length;
            if (empty) delete annotations[k];
            else annotations[k] = merged;
          }
          return { ...prev, annotations };
        }),
      setLast: (book, chapter) =>
        setData((prev) =>
          prev.last?.book === book && prev.last?.chapter === chapter ? prev : { ...prev, last: { book, chapter } },
        ),
      markChapterRead: (book, chapter) =>
        setData((prev) => {
          const today = dayKey();
          const k = `${book}:${chapter}`;
          if (prev.chaptersRead[k] === today && prev.daysRead.includes(today)) return prev;
          return {
            ...prev,
            chaptersRead: { ...prev.chaptersRead, [k]: today },
            daysRead: prev.daysRead.includes(today) ? prev.daysRead : [...prev.daysRead, today].slice(-400),
          };
        }),
      streak: computeStreak(data.daysRead),
    }),
    [data, setData, ready],
  );

  return <ReadingContext value={value}>{children}</ReadingContext>;
}

export function useReading() {
  const ctx = use(ReadingContext);
  if (!ctx) throw new Error('useReading doit être utilisé dans ReadingProvider');
  return ctx;
}

/**
 * Série bienveillante : un jour manqué est pardonné (« jour de grâce »),
 * au plus une fois par semaine. Aujourd'hui ne casse jamais la série tant que la journée n'est pas finie.
 */
export function computeStreak(daysRead: string[]) {
  const set = new Set(daysRead);
  const today = new Date();
  const readToday = set.has(dayKey(today));
  let days = 0;
  let graceUsed = 0;
  let lastGrace = -Infinity;
  const d = new Date(today);
  if (!readToday) d.setDate(d.getDate() - 1);
  for (let i = 0; i < 800; i++) {
    if (set.has(dayKey(d))) {
      days++;
    } else {
      const before = new Date(d);
      before.setDate(before.getDate() - 1);
      if (days > 0 && set.has(dayKey(before)) && days - lastGrace >= 7) {
        graceUsed++;
        lastGrace = days;
      } else {
        break;
      }
    }
    d.setDate(d.getDate() - 1);
  }
  return { days, graceUsed, readToday };
}
