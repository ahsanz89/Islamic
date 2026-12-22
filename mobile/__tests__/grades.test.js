import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { gradeClass, gradeOf, pickGrade, gradeName } from '../src/lib/grades';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
let mockSettings = { ui: 'en', tr: 'en', tr2: '', arSize: 30, harakat: true };
jest.mock('../src/lib/settings', () => ({ useApp: () => ({ colors: new Proxy({}, { get: () => '#123456' }), t: (k) => k, uiRtl: false, settings: mockSettings, update: jest.fn() }) }));
jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('../src/lib/audio', () => ({ useAudio: () => null }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }), SafeAreaView: require('react-native').View }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }) }));

const COLS = { collections: [
  { id: 'bukhari', en: 'Sahih al-Bukhari', ar: 'صحيح البخاري', ur: 'صحیح بخاری', count: 7, langs: ['ar'], sections: [] },
  { id: 'abudawud', en: 'Sunan Abi Dawud', ar: 'سنن أبي داود', ur: 'سنن ابی داؤد', count: 5, langs: ['ar'], sections: [] },
  { id: 'ahmad', en: 'Musnad Ahmad', ar: 'مسند أحمد', ur: 'مسند احمد', count: 9, langs: ['ar'], sections: [] }
] };
const COUNTS = { bukhari: { s: 7, h: 0, d: 0, m: 0, u: 0 }, abudawud: { s: 2, h: 1, d: 1, m: 1, u: 0 }, ahmad: { s: 0, h: 0, d: 0, m: 0, u: 9 } };
jest.mock('../src/lib/api', () => ({
  getCollections: jest.fn(() => Promise.resolve(COLS)),
  getJSON: jest.fn((p) => (p === 'grades.json' ? Promise.resolve(COUNTS) : p === 'grades/abudawud.json' ? Promise.resolve({ s: [1, 2], h: [3], d: [4], m: [5], u: 0 }) : Promise.resolve(COLS.collections[1]))),
  getHadith: jest.fn((cid, n) => Promise.resolve({ h: { n, ar: `نص ${n}`, t: {}, g: [['Al-Albani', 'Hasan']] } }))
}));

describe('grade rules (same as the website)', () => {
  test('words map to the four classes', () => {
    expect(gradeOf('Sahih')).toBe('s'); expect(gradeOf('Hasan')).toBe('h'); expect(gradeOf("Da'if")).toBe('d'); expect(gradeOf('Maudu (fabricated)')).toBe('m'); expect(gradeOf('')).toBe('');
    expect(gradeOf('Hasan Sahih')).toBe('s');
  });
  test('Bukhari and Muslim are always sahih, an ungraded book stays ungraded', () => {
    expect(gradeClass(undefined, 'bukhari')).toBe('s');
    expect(gradeClass([], 'ahmad')).toBe('');
  });
  test('the first priority scholar decides', () => {
    expect(pickGrade([['Someone', 'Sahih'], ['Al-Albani', "Da'if"]])).toEqual(['Al-Albani', "Da'if"]);
    expect(gradeName('d', 'ar')).toBe('ضعيف');
    expect(gradeName('', 'en')).toBe('Not graded');
  });
});

describe('hadith card badge', () => {
  const HadithCard = require('../src/components/HadithCard').default;
  test('shows the class and the original wording when it differs', async () => {
    await render(<HadithCard col={{ id: 'abudawud', en: 'Abu Dawud', ar: '', ur: '' }} h={{ n: 3, ar: 'نص', t: {}, g: [['Al-Albani', 'Hasan Sahih']] }} />);
    expect(screen.getByText('Sahih')).toBeTruthy();
    expect(screen.getByText('Hasan Sahih')).toBeTruthy();
  });
  test('says Not graded rather than guessing', async () => {
    await render(<HadithCard col={{ id: 'ahmad', en: 'Ahmad', ar: '', ur: '' }} h={{ n: 3, ar: 'نص', t: {} }} />);
    expect(screen.getByText('Not graded')).toBeTruthy();
  });
});

describe('Hadith by grade screen', () => {
  const Grades = require('../app/grades').default;
  test('totals, ungraded books, and opening a list', async () => {
    await render(<Grades />);
    await waitFor(() => expect(screen.getByText('Books with recorded gradings')).toBeTruthy());
    expect(screen.getByText('Books with no recorded gradings yet')).toBeTruthy();
    expect(screen.getAllByText(/Musnad Ahmad/).length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByText('Sahih 2'));
    await waitFor(() => expect(screen.getAllByText('نص 1').length).toBeGreaterThan(0));
  });
});
