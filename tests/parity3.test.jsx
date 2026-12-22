import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

vi.mock('@/components/Providers', () => ({ useApp: () => ({ t: (k) => k, settings: { ui: 'en', tr: ['en'] }, update: vi.fn() }) }));
vi.mock('@/components/ui', () => ({ LanguageSelect: () => <select aria-label="lang" />, TranslationChips: () => <div>chips</div> }));
const files = { 'collections.json': { collections: [{ id: 'x', en: 'Book X', count: 3 }] }, 'q/surahs.json': { surahs: [{}, {}, {}] }, 'c/x.json': { sections: [{ id: 1 }, { id: 2 }] } };
vi.mock('@/lib/client-data', () => ({ getJSON: (p) => Promise.resolve(files[p]), getCollections: () => Promise.resolve(files['collections.json']) }));

import Welcome from '../src/components/Welcome';
import OfflinePage from '../src/app/offline/OfflinePage';
import { filesFor } from '../src/lib/offline';

beforeEach(() => localStorage.clear());

describe('first-run welcome', () => {
  it('shows on a first visit and is dismissed for good by Start', () => {
    render(<Welcome />);
    expect(screen.getByTestId('welcome')).toBeTruthy();
    fireEvent.click(screen.getByText('Start'));
    expect(screen.queryByTestId('welcome')).toBeNull();
    expect(localStorage.getItem('hl.onboarded')).toBe('1');
  });
  it('never interrupts someone who already has settings', () => {
    localStorage.setItem('hl.settings', '{"ui":"ur"}');
    render(<Welcome />);
    expect(screen.queryByTestId('welcome')).toBeNull();
    expect(localStorage.getItem('hl.onboarded')).toBe('1');
  });
  it('Skip also dismisses', () => {
    render(<Welcome />);
    fireEvent.click(screen.getByText('Skip'));
    expect(screen.queryByTestId('welcome')).toBeNull();
  });
});

describe('offline downloads', () => {
  it('lists the files each download needs', async () => {
    expect(await filesFor('essentials')).toContain('q/surahs.json');
    expect(await filesFor('quran')).toEqual(['q/1.json', 'q/2.json', 'q/3.json']);
    expect(await filesFor('hadith:x')).toEqual(['c/x.json', 'c/x/1.json', 'c/x/2.json']);
  });
  it('downloads into the cache and records it, then removes it', async () => {
    const store = new Map();
    const cache = { match: async (u) => store.get(u), put: async (u, r) => store.set(u, r), delete: async (u) => store.delete(u) };
    vi.stubGlobal('caches', { open: async () => cache });
    Object.defineProperty(navigator, 'serviceWorker', { value: { register: vi.fn().mockResolvedValue({}) }, configurable: true });
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true })));
    render(<OfflinePage />);
    const row = await screen.findByTestId('dl-hadith:x');
    fireEvent.click(row.querySelector('button'));
    await waitFor(() => expect(screen.getByTestId('dl-hadith:x').textContent).toMatch(/Saved on this device · 3 files/));
    expect(store.size).toBe(3);
    fireEvent.click(screen.getByTestId('dl-hadith:x').querySelectorAll('button')[1]);
    await waitFor(() => expect(store.size).toBe(0));
    expect(JSON.parse(localStorage.getItem('dalil.offline.v1'))['hadith:x']).toBeUndefined();
  });
  it('shows a failure message and keeps going state clean when a file fails', async () => {
    vi.stubGlobal('caches', { open: async () => ({ match: async () => undefined, put: async () => {}, delete: async () => {} }) });
    Object.defineProperty(navigator, 'serviceWorker', { value: { register: vi.fn().mockResolvedValue({}) }, configurable: true });
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500 })));
    render(<OfflinePage />);
    const row = await screen.findByTestId('dl-essentials');
    fireEvent.click(row.querySelector('button'));
    await screen.findByRole('alert');
    expect(localStorage.getItem('dalil.offline.v1')).toBeNull();
  });
});
