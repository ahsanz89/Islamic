import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { termsOf, matches, searchHadithRows, searchQuranRows, snippet } from '../src/lib/search-core';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../src/lib/settings', () => ({ useApp: () => ({ colors: new Proxy({}, { get: () => '#123456' }), t: (k) => k, uiRtl: false, settings: { ui: 'en', tr: 'en' }, update: jest.fn() }) }));
jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('../src/lib/audio', () => ({ useAudio: () => null }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }), SafeAreaView: require('react-native').View }));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, replace: jest.fn(), back: jest.fn() }) }));
const HADITH = [[1, 'actions are but by intentions', 's', '1'], [2, 'the best of you is the one who learns the quran', 's', '2'], [3, 'a weak report about intentions', 'd', '3']];
jest.mock('../src/lib/api', () => ({
  getCollections: jest.fn(() => Promise.resolve({ collections: [{ id: 'bukhari', en: 'Sahih al-Bukhari', ar: '', ur: '' }] })),
  getJSON: jest.fn((p) => Promise.resolve(p.startsWith('s/quran') ? [['1:2', 'praise be to allah lord of the worlds', 1]] : HADITH))
}));

test('terms are normalised and matched', () => {
  expect(termsOf('Intentions  ', 'en')).toEqual(['intentions']);
  expect(matches('actions are by intentions', ['actions', 'intentions'])).toBe(true);
  expect(matches('actions', ['actions', 'intentions'])).toBe(false);
  expect(matches('actions', ['actions', 'intentions'], 'any')).toBe(true);
});
test('arabic search ignores vowel marks', () => {
  expect(termsOf('الصَّلَاة', 'ar')).toEqual(['الصلاه']);
});
test('hadith rows respect the grade filter', () => {
  const t = termsOf('intentions', 'en');
  expect(searchHadithRows(HADITH, 'bukhari', t).total).toBe(2);
  expect(searchHadithRows(HADITH, 'bukhari', t, { grades: ['s'] }).out.map((r) => r.n)).toEqual([1]);
});
test('quran rows and snippet', () => {
  expect(searchQuranRows([['1:2', 'praise be to allah', 1], ['1:3', 'the merciful', 1]], ['merciful']).out[0].k).toBe('1:3');
  expect(snippet('a'.repeat(300) + ' target ' + 'b'.repeat(300), ['target']).includes('target')).toBe(true);
});

test('Search screen finds a hadith and opens its chapter', async () => {
  const Search = require('../app/search').default;
  await render(<Search />);
  await fireEvent.changeText(screen.getByTestId('search-input'), 'intentions');
  await fireEvent.press(screen.getAllByText('search').pop());
  await waitFor(() => expect(screen.getAllByText(/Sahih al-Bukhari 1/).length).toBeGreaterThan(0));
  await fireEvent.press(screen.getAllByText(/Sahih al-Bukhari 1/)[0]);
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/section/bukhari/1', params: { focus: '1' } });
});
