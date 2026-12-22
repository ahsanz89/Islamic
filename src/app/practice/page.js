import { Suspense } from 'react';
import { readSurahs } from '@/lib/server-data';
import PracticePage from './PracticePage';

export const metadata = { title: 'Practice recitation', description: 'Recite an ayah and check that every word was heard. A word check only, not a tajweed judge.' };

export default function Page() {
  const surahs = readSurahs().surahs.map((s) => ({ n: s.n, name: s.name, en: s.en, verses: s.verses }));
  return <Suspense><PracticePage surahs={surahs} /></Suspense>;
}
