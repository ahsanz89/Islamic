// Search over the same compact indexes the website uses (data/s/<lang>/<book>.json and data/s/quran/<key>.json).
import { normalizeText } from './arabic-text';

export const QURAN_KEYS = { ar: 'simple', ur: 'ur', en: 'en', bn: 'bn', id: 'id', tr: 'tr', fr: 'fr', ru: 'ru', ta: 'ta', hi: 'hi' };
export const HADITH_LANGS = ['ar', 'ur', 'en', 'bn', 'id', 'tr', 'fr', 'ru', 'ta'];
export const KEEP = 60;

export const termsOf = (query, lang, mode = 'all') => {
  const norm = normalizeText(query, lang);
  return mode === 'phrase' ? [norm].filter(Boolean) : norm.split(' ').filter(Boolean);
};
export const matches = (text, terms, mode = 'all') => (!terms.length ? true : mode === 'any' ? terms.some((t) => text.includes(t)) : terms.every((t) => text.includes(t)));
export const countHits = (text, terms) => terms.reduce((n, t) => { let i = -1, c = 0; while ((i = text.indexOf(t, i + 1)) >= 0) c++; return n + c; }, 0);

/** A short piece of the text around the first hit. */
export function snippet(text, terms, width = 160) {
  const low = text.toLowerCase();
  const at = terms.map((t) => low.indexOf(t)).filter((i) => i >= 0).sort((a, b) => a - b)[0] ?? 0;
  const from = Math.max(0, at - 40);
  return `${from ? '…' : ''}${text.slice(from, from + width)}${from + width < text.length ? '…' : ''}`;
}

/** Search the rows of one hadith book index. Row = [number, text, gradeClass, sectionId]. */
export function searchHadithRows(rows, book, terms, { mode = 'all', grades = ['s', 'h', 'd', 'm', ''] } = {}) {
  const gset = new Set(grades);
  const out = []; let total = 0;
  for (const [n, text, g = '', sec] of rows) {
    if (!gset.has(g)) continue;
    if (!matches(text, terms, mode)) continue;
    total++;
    if (out.length < KEEP * 2) out.push({ c: book, n, text, g, sec, score: countHits(text, terms) });
  }
  return { out, total };
}
/** Search the Quran index. Row = [ "surah:ayah", text, juz ]. */
export function searchQuranRows(rows, terms, { mode = 'all' } = {}) {
  const out = []; let total = 0;
  for (const [k, text] of rows) {
    if (!matches(text, terms, mode)) continue;
    total++;
    if (out.length < KEEP * 2) out.push({ k, text, score: countHits(text, terms) });
  }
  return { out, total };
}
