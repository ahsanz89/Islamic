import { beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import { fireEvent, render, screen, waitFor, act } from '@testing-library/react';
import { exportText, mergeSnapshots, parseBackup, readLocalSnapshot, restoreFrom } from '../src/lib/backup';
import { RECITATION_KEY } from '../src/lib/recitation-store';

vi.mock('next/link', () => ({ default: ({ href, children, ...r }) => <a href={href} {...r}>{children}</a> }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }), useSearchParams: () => new URLSearchParams('s=1&a=2') }));
vi.mock('@/components/Providers', () => ({ useApp: () => ({ t: (k) => k, settings: { ui: 'en' } }) }));
vi.mock('@/components/ui', () => ({ Loader: () => <div>loading</div> }));
vi.mock('@/lib/audio-engine', () => ({ playAyah: vi.fn() }));
vi.mock('@/lib/reading-log', async (orig) => ({ ...(await orig()), recordRead: vi.fn() }));
vi.mock('@/lib/client-data', () => ({ getJSON: () => Promise.resolve([{ v: 1, ar: 'ٱلۡحَمۡدُ لِلَّهِ' }, { v: 2, ar: 'ٱلۡحَمۡدُ لِلَّهِ رَبِّ ٱلۡعَـٰلَمِینَ' }]) }));

beforeEach(() => localStorage.clear());

describe('shared copies stay identical to the phone app', () => {
  for (const f of ['recitation-core.js', 'narrators-core.js', 'quran-letters.js', 'grades.mjs|grades.js']) {
    const [web, app = web] = f.split('|');
    it(`${web}`, () => {
      const a = fs.readFileSync(`src/lib/${web}`, 'utf8');
      const b = fs.readFileSync(`mobile/src/lib/${app}`, 'utf8');
      // the app copy of grades.js only adds the colour helpers at the end
      expect(b.startsWith(a.trimEnd())).toBe(true);
    });
  }
});

describe('backup carries bookmarks and recitation progress both ways', () => {
  it('reads app-style bookmarks and recitation progress', () => {
    const fromApp = { v: 1, at: 9, settings: { recitationDone: { 1: [1, 2] } }, bookmarks: [{ key: 'q:2:255', type: 'ayah', s: 2, v: 255, title: 'Al-Baqarah 2:255' }], favs: [], learn: {}, arabic: {}, speed: 'slow' };
    localStorage.setItem('hl.bookmarks', JSON.stringify([{ key: 'h:bukhari:1', type: 'hadith', c: 'bukhari', n: 1, title: 'Bukhari 1' }]));
    localStorage.setItem(RECITATION_KEY, JSON.stringify({ 1: [3] }));
    const merged = restoreFrom(exportText(fromApp));
    expect(JSON.parse(localStorage.getItem('hl.bookmarks')).map((b) => b.key).sort()).toEqual(['h:bukhari:1', 'q:2:255']);
    expect(JSON.parse(localStorage.getItem(RECITATION_KEY))[1].sort()).toEqual([1, 2, 3]);
    const out = parseBackup(exportText(readLocalSnapshot()));
    expect(out.bookmarks).toHaveLength(2);
    expect(out.settings.recitationDone[1]).toEqual([1, 2, 3]);
    expect(merged.bookmarks).toHaveLength(2);
  });
});

describe('Practice recitation page', () => {
  const Practice = async () => (await import('../src/app/practice/PracticePage')).default;
  const surahs = [{ n: 1, name: 'Al-Fatihah', en: 'The Opening', verses: 7 }];
  it('says so when the browser has no speech recognition', async () => {
    const P = await Practice();
    render(<P surahs={surahs} />);
    await waitFor(() => expect(screen.getByText(/does not offer speech recognition/)).toBeTruthy());
  });
  it('a complete recitation marks the ayah done and unlocks the next one', async () => {
    let inst;
    window.SpeechRecognition = class { constructor() { inst = this; } start() {} stop() { this.onend && this.onend(); } abort() {} };
    const P = await Practice();
    render(<P surahs={surahs} />);
    await waitFor(() => expect(screen.getByTestId('rec-start')).toBeTruthy());
    expect(screen.getByTestId('rec-next').disabled).toBe(true);
    fireEvent.click(screen.getByTestId('rec-start'));
    const alt = [{ transcript: 'الحمد لله رب العالمين', confidence: 0.9 }];
    act(() => inst.onresult({ results: [Object.assign([alt[0]], { length: 1 })] }));
    fireEvent.click(screen.getByTestId('rec-stop'));
    await waitFor(() => expect(screen.getByText(/Every word of the ayah was heard/)).toBeTruthy());
    expect(JSON.parse(localStorage.getItem(RECITATION_KEY))[1]).toEqual([2]);
    expect(screen.getByText('Completed')).toBeTruthy();
    delete window.SpeechRecognition;
  });
});
