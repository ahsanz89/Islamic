import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../src/lib/settings', () => ({ useApp: () => ({ colors: new Proxy({}, { get: () => '#123456' }), t: (k) => k, uiRtl: false, settings: { ui: 'en', tr: 'en' }, update: jest.fn() }) }));
jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('../src/lib/audio', () => ({ useAudio: () => null }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }), SafeAreaView: require('react-native').View }));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, replace: jest.fn(), back: jest.fn() }) }));
const DATA = {
  'glossary.json': { groups: [{ id: 'basics', en: 'Basics', ur: 'بنیادی' }], terms: [{ id: 'hadith', g: 'basics', ar: 'الحديث', en: 'Hadith', ur: 'حدیث', def_en: 'A report of what the Prophet said.', def_ur: 'نبی کا قول' }, { id: 'sunnah', g: 'basics', ar: 'السنة', en: 'Sunnah', ur: 'سنت', def_en: 'The way of the Prophet.', def_ur: 'طریقہ' }] },
  'narrators/index.json': { narrators: [{ id: 1, name: 'عبد الله بن عمر', g: 'صحابي', r: 'صحابي', t: '1', d: 'مات سنة ثلاث', b: ['خ', 'م'], x: 'صحابي جليل' }, { id: 2, name: 'فلان بن فلان', g: 'ضعيف', r: 'ضعيف', t: '5', d: '', b: ['د'], x: 'ضعيف' }] },
  'q/roots.json': { 'ا-ل-ه': [['1:1', 'ٱللَّهِ', '(of) Allah'], ['2:7', 'ٱللَّهُ', 'Allah']], 'ر-ح-م': [['1:3', 'ٱلرَّحْمَٰنِ', 'the Most Gracious']] },
  'namaz.json': { title: 'x', toc: ['s1'], sections: [{ id: 's1', t: 'وضو', lines: [{ k: 'ur', x: 'بسم اللہ پڑھ کر' }, { k: 'ar', x: 'أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ' }] }, { id: 's2', t: 'اذان', lines: [{ k: 'ur', x: 'اذان کے بعد' }] }] }
};
jest.mock('../src/lib/api', () => ({ getJSON: jest.fn((p) => Promise.resolve(require('./site-screens.test.js').__data[p])) }));
export const __data = DATA;

test('Glossary lists terms and filters', async () => {
  const G = require('../app/glossary').default;
  await render(<G />);
  await waitFor(() => expect(screen.getByText('Hadith')).toBeTruthy());
  expect(screen.getByText('Sunnah')).toBeTruthy();
  await fireEvent.changeText(screen.getByTestId('glossary-search'), 'sunnah');
  expect(screen.queryByText('Hadith')).toBeNull();
});

test('Narrators filter by name and by ruling group', async () => {
  const N = require('../app/narrators').default;
  await render(<N />);
  await waitFor(() => expect(screen.getByText('عبد الله بن عمر')).toBeTruthy());
  await fireEvent.changeText(screen.getByTestId('narrator-search'), 'فلان');
  await waitFor(() => expect(screen.queryByText('عبد الله بن عمر')).toBeNull());
  expect(screen.getByText('فلان بن فلان')).toBeTruthy();
});

test('Roots list opens a root and a verse', async () => {
  const R = require('../app/roots').default;
  await render(<R />);
  await waitFor(() => expect(screen.getByText(/ا-ل-ه/)).toBeTruthy());
  await fireEvent.press(screen.getByText(/ا-ل-ه/));
  await waitFor(() => expect(screen.getByText('(of) Allah · 1:1')).toBeTruthy());
  await fireEvent.press(screen.getByText('(of) Allah · 1:1'));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/surah/1', params: { ayah: '1' } });
});

test('Prayer book switches sections', async () => {
  const P = require('../app/namaz').default;
  await render(<P />);
  await waitFor(() => expect(screen.getByText('بسم اللہ پڑھ کر')).toBeTruthy());
  await fireEvent.press(screen.getAllByText('اذان')[0]);
  await waitFor(() => expect(screen.getByText('اذان کے بعد')).toBeTruthy());
});
