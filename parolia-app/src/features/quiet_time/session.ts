import { dayNumber } from '@/core/dates';

/** Psaumes proposés pour le Temps calme (Lectio Divina), un par jour. */
const PSAUMES = [23, 46, 91, 121, 139, 27, 62, 103, 16, 4, 63, 84, 131, 34, 42];

export function psalmOfDay(d = new Date()) {
  return PSAUMES[dayNumber(d) % PSAUMES.length];
}

export type Phase = { key: 'silence' | 'psaume' | 'priere'; title: string; hint: string; share: number };

/** Une session : silence, puis le psaume lu lentement, puis la prière libre. */
export const PHASES: Phase[] = [
  { key: 'silence', title: 'Silence', hint: 'Respire lentement. Laisse de côté tes soucis. Dieu est là.', share: 0.2 },
  { key: 'psaume', title: 'Lectio Divina', hint: 'Lis lentement. Arrête-toi sur le mot qui te touche.', share: 0.5 },
  { key: 'priere', title: 'Prière libre', hint: 'Parle à Dieu de ce que tu as lu, de ta journée, de ceux que tu aimes.', share: 0.3 },
];
