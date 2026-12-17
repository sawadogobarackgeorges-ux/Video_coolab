/**
 * La Bible Louis Segond 1910, rangée dans l'appli : la lecture marche 100 % hors ligne.
 * Chaque livre est un fichier JSON : un tableau de chapitres, chacun un tableau de versets.
 * (Fichier généré : la liste des livres vient de assets/bible/books.json.)
 */
import booksData from '../../../assets/bible/books.json';

export type Book = { n: number; name: string; chapters: number; t: 'AT' | 'NT' };

export const BOOKS = booksData as Book[];

export const TRANSLATION = { code: 'LSG', name: 'Louis Segond 1910' };

const loaders: Record<number, () => string[][]> = {
  1: () => require('../../../assets/bible/lsg/b01.json'),
  2: () => require('../../../assets/bible/lsg/b02.json'),
  3: () => require('../../../assets/bible/lsg/b03.json'),
  4: () => require('../../../assets/bible/lsg/b04.json'),
  5: () => require('../../../assets/bible/lsg/b05.json'),
  6: () => require('../../../assets/bible/lsg/b06.json'),
  7: () => require('../../../assets/bible/lsg/b07.json'),
  8: () => require('../../../assets/bible/lsg/b08.json'),
  9: () => require('../../../assets/bible/lsg/b09.json'),
  10: () => require('../../../assets/bible/lsg/b10.json'),
  11: () => require('../../../assets/bible/lsg/b11.json'),
  12: () => require('../../../assets/bible/lsg/b12.json'),
  13: () => require('../../../assets/bible/lsg/b13.json'),
  14: () => require('../../../assets/bible/lsg/b14.json'),
  15: () => require('../../../assets/bible/lsg/b15.json'),
  16: () => require('../../../assets/bible/lsg/b16.json'),
  17: () => require('../../../assets/bible/lsg/b17.json'),
  18: () => require('../../../assets/bible/lsg/b18.json'),
  19: () => require('../../../assets/bible/lsg/b19.json'),
  20: () => require('../../../assets/bible/lsg/b20.json'),
  21: () => require('../../../assets/bible/lsg/b21.json'),
  22: () => require('../../../assets/bible/lsg/b22.json'),
  23: () => require('../../../assets/bible/lsg/b23.json'),
  24: () => require('../../../assets/bible/lsg/b24.json'),
  25: () => require('../../../assets/bible/lsg/b25.json'),
  26: () => require('../../../assets/bible/lsg/b26.json'),
  27: () => require('../../../assets/bible/lsg/b27.json'),
  28: () => require('../../../assets/bible/lsg/b28.json'),
  29: () => require('../../../assets/bible/lsg/b29.json'),
  30: () => require('../../../assets/bible/lsg/b30.json'),
  31: () => require('../../../assets/bible/lsg/b31.json'),
  32: () => require('../../../assets/bible/lsg/b32.json'),
  33: () => require('../../../assets/bible/lsg/b33.json'),
  34: () => require('../../../assets/bible/lsg/b34.json'),
  35: () => require('../../../assets/bible/lsg/b35.json'),
  36: () => require('../../../assets/bible/lsg/b36.json'),
  37: () => require('../../../assets/bible/lsg/b37.json'),
  38: () => require('../../../assets/bible/lsg/b38.json'),
  39: () => require('../../../assets/bible/lsg/b39.json'),
  40: () => require('../../../assets/bible/lsg/b40.json'),
  41: () => require('../../../assets/bible/lsg/b41.json'),
  42: () => require('../../../assets/bible/lsg/b42.json'),
  43: () => require('../../../assets/bible/lsg/b43.json'),
  44: () => require('../../../assets/bible/lsg/b44.json'),
  45: () => require('../../../assets/bible/lsg/b45.json'),
  46: () => require('../../../assets/bible/lsg/b46.json'),
  47: () => require('../../../assets/bible/lsg/b47.json'),
  48: () => require('../../../assets/bible/lsg/b48.json'),
  49: () => require('../../../assets/bible/lsg/b49.json'),
  50: () => require('../../../assets/bible/lsg/b50.json'),
  51: () => require('../../../assets/bible/lsg/b51.json'),
  52: () => require('../../../assets/bible/lsg/b52.json'),
  53: () => require('../../../assets/bible/lsg/b53.json'),
  54: () => require('../../../assets/bible/lsg/b54.json'),
  55: () => require('../../../assets/bible/lsg/b55.json'),
  56: () => require('../../../assets/bible/lsg/b56.json'),
  57: () => require('../../../assets/bible/lsg/b57.json'),
  58: () => require('../../../assets/bible/lsg/b58.json'),
  59: () => require('../../../assets/bible/lsg/b59.json'),
  60: () => require('../../../assets/bible/lsg/b60.json'),
  61: () => require('../../../assets/bible/lsg/b61.json'),
  62: () => require('../../../assets/bible/lsg/b62.json'),
  63: () => require('../../../assets/bible/lsg/b63.json'),
  64: () => require('../../../assets/bible/lsg/b64.json'),
  65: () => require('../../../assets/bible/lsg/b65.json'),
  66: () => require('../../../assets/bible/lsg/b66.json'),
};

const cache = new Map<number, string[][]>();

export function getBook(n: number): Book | undefined {
  return BOOKS.find((b) => b.n === n);
}

/** Les versets d'un chapitre (le premier verset est à l'indice 0). */
export function getChapter(book: number, chapter: number): string[] {
  if (!cache.has(book)) {
    const load = loaders[book];
    if (!load) return [];
    cache.set(book, load());
  }
  return cache.get(book)?.[chapter - 1] ?? [];
}

export function getVerse(book: number, chapter: number, verse: number): string | undefined {
  return getChapter(book, chapter)[verse - 1];
}

export function reference(book: number, chapter: number, verse?: number, verseEnd?: number) {
  const name = getBook(book)?.name ?? '?';
  if (!verse) return `${name} ${chapter}`;
  return `${name} ${chapter}:${verse}${verseEnd && verseEnd !== verse ? `-${verseEnd}` : ''}`;
}

/** Chapitre suivant ou précédent, en passant d'un livre à l'autre. */
export function neighbourChapter(book: number, chapter: number, step: 1 | -1) {
  const current = getBook(book);
  if (!current) return null;
  const next = chapter + step;
  if (next >= 1 && next <= current.chapters) return { book, chapter: next };
  const other = getBook(book + step);
  if (!other) return null;
  return { book: other.n, chapter: step === 1 ? 1 : other.chapters };
}

/** Trouve une référence tapée à la main, par exemple « Jean 3:16 » ou « 1 co 13 ». */
export function parseReference(text: string) {
  const m = text.trim().match(/^(.+?)\s+(\d+)(?:[:.,](\d+))?(?:-(\d+))?$/);
  if (!m) return null;
  const wanted = normalize(m[1]);
  const book =
    BOOKS.find((b) => normalize(b.name) === wanted) ?? BOOKS.find((b) => normalize(b.name).startsWith(wanted));
  if (!book) return null;
  const chapter = Number(m[2]);
  if (chapter < 1 || chapter > book.chapters) return null;
  return { book: book.n, chapter, verse: m[3] ? Number(m[3]) : undefined, verseEnd: m[4] ? Number(m[4]) : undefined };
}

export function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
