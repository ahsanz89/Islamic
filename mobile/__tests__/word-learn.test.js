import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { breakdown, rebuild, segment } from '../src/lib/quran-letters';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../src/lib/settings', () => ({ useApp: () => ({ colors: new Proxy({}, { get: () => '#123456' }), t: (k) => k, uiRtl: false, settings: { ui: 'en' }, update: jest.fn() }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }), SafeAreaView: require('react-native').View }));
const mockPlay = jest.fn(() => Promise.resolve('recording'));
jest.mock('../src/lib/learn-audio', () => ({ playLesson: (...a) => mockPlay(...a), stopLesson: jest.fn(), untilLessonIdle: () => Promise.resolve() }));
const mockWord = jest.fn();
jest.mock('../src/lib/arabic-audio', () => ({ playWordRef: (...a) => mockWord(...a) }));

const BISMILLAH = 'بِسۡمِ';
const VERSE = { v: 1, w: [{ a: 'بِسۡمِ', tl: 'bis'+'mi', en: 'In (the) name' }, { a: 'ٱللَّهِ', tl: 'l-lahi', en: '(of) Allah' }] };

test('a word splits into letters and joins back exactly', () => {
  expect(rebuild(BISMILLAH)).toBe(BISMILLAH);
  expect(segment(BISMILLAH).filter((c) => c.ch).map((c) => c.ch)).toEqual(['ب', 'س', 'م']);
  const [ba, seen] = breakdown(BISMILLAH);
  expect(ba.marks.map((m) => m.kind)).toContain('vowel');
  expect(seen.marks.map((m) => m.kind)).toContain('sukoon');
});
test('Alif Wasla is silent', () => { expect(breakdown('ٱللَّهِ')[0].role).toBe('silent'); });

const { WordCards } = require('../src/components/WordLearn');
beforeEach(() => { mockPlay.mockClear(); mockWord.mockClear(); });

test('word mode: tapping a word plays it, Letters opens the breakdown', async () => {
  await render(<WordCards verse={VERSE} surah={1} mode="word" />);
  await fireEvent.press(screen.getByTestId('word-1-1'));
  expect(mockWord).toHaveBeenCalledWith([1, 1, 1], 'بِسۡمِ');
  await fireEvent.press(screen.getAllByText('Letters')[0]);
  await waitFor(() => expect(screen.getByTestId('letter-tiles')).toBeTruthy());
  expect(screen.getByText('Hear the word')).toBeTruthy();
});

test('letter mode: tapping a word opens letters and a tile plays its sound', async () => {
  await render(<WordCards verse={VERSE} surah={1} mode="letter" />);
  await fireEvent.press(screen.getByTestId('word-1-1'));
  await waitFor(() => expect(screen.getByTestId('tile-1')).toBeTruthy());
  await fireEvent.press(screen.getByTestId('tile-1'));
  await waitFor(() => expect(mockPlay).toHaveBeenCalled());
  expect(screen.getAllByText(/Signs on this letter/).length).toBeGreaterThan(0);
});
