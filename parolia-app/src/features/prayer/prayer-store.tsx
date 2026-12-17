import { createContext, use, useMemo, type PropsWithChildren } from 'react';

import { usePersistentState } from '@/core/storage';

export type PrayerCategory = 'moi' | 'famille' | 'eglise' | 'monde';

export const CATEGORIES: Record<PrayerCategory, { label: string; emoji: string }> = {
  moi: { label: 'Pour moi', emoji: '🙏' },
  famille: { label: 'Famille', emoji: '🏠' },
  eglise: { label: 'Église', emoji: '⛪' },
  monde: { label: 'Le monde', emoji: '🌍' },
};

export type Prayer = {
  id: string;
  title: string;
  details: string;
  category: PrayerCategory;
  createdAt: string;
  answered: boolean;
  answeredAt?: string;
  testimony?: string;
  prayedCount: number;
};

type PrayerContextValue = {
  prayers: Prayer[];
  ready: boolean;
  add: (p: Pick<Prayer, 'title' | 'details' | 'category'>) => void;
  update: (id: string, patch: Partial<Prayer>) => void;
  remove: (id: string) => void;
  prayed: (id: string) => void;
};

const PrayerContext = createContext<PrayerContextValue | null>(null);

export function PrayerProvider({ children }: PropsWithChildren) {
  const [prayers, setPrayers, ready] = usePersistentState<Prayer[]>('prieres', []);

  const value = useMemo<PrayerContextValue>(
    () => ({
      prayers,
      ready,
      add: (p) =>
        setPrayers((prev) => [
          {
            ...p,
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            createdAt: new Date().toISOString(),
            answered: false,
            prayedCount: 0,
          },
          ...prev,
        ]),
      update: (id, patch) => setPrayers((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x))),
      remove: (id) => setPrayers((prev) => prev.filter((x) => x.id !== id)),
      prayed: (id) => setPrayers((prev) => prev.map((x) => (x.id === id ? { ...x, prayedCount: x.prayedCount + 1 } : x))),
    }),
    [prayers, setPrayers, ready],
  );

  return <PrayerContext value={value}>{children}</PrayerContext>;
}

export function usePrayers() {
  const ctx = use(PrayerContext);
  if (!ctx) throw new Error('usePrayers doit être utilisé dans PrayerProvider');
  return ctx;
}
