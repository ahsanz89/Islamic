import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { act } from 'react';
import { mergeBookmarks, toggleBookmark, getBookmarks, setBookmarks, isSaved } from '../src/lib/bookmarks';
import { mergeSnapshots, parseBackup, exportText } from '../src/lib/backup';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../src/lib/settings', () => ({ useApp: () => ({ colors: new Proxy({}, { get: () => '#123456' }), t: (k) => k, uiRtl: false, settings: { ui: 'en', tr: 'en', tr2: '', arSize: 30, harakat: true }, update: jest.fn() }) }));
jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('../src/lib/audio', () => ({ useAudio: () => null }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }), SafeAreaView: require('react-native').View }));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, replace: jest.fn(), back: jest.fn() }) }));
jest.mock('../src/lib/api', () => ({ getCollection: jest.fn(() => Promise.resolve({ sections: [{ id: 'a', from: 1, to: 50 }] })) }));

const item = { key: 'h:bukhari:1', type: 'hadith', c: 'bukhari', n: 1, title: 'Bukhari 1', preview: 'Actions are by intentions' };

beforeEach(async () => { await setBookmarks([]); mockPush.mockClear(); });

test('toggle saves and removes, without duplicates', () => {
  expect(toggleBookmark(item)).toBe(true);
  expect(isSaved(item.key)).toBe(true);
  expect(toggleBookmark(item)).toBe(false);
  expect(getBookmarks()).toEqual([]);
});

test('merging keeps both sides once', () => {
  const m = mergeBookmarks([item], [item, { key: 'q:1:1', type: 'ayah', s: 1, v: 1, title: 'Al-Fatihah 1:1' }]);
  expect(m.map((b) => b.key).sort()).toEqual(['h:bukhari:1', 'q:1:1']);
});

test('a backup from the website brings its bookmarks, and ours go into the backup', () => {
  const web = { v: 1, at: 5, settings: {}, web: { bookmarks: [{ key: 'q:2:255', type: 'ayah', s: 2, v: 255, title: 'Al-Baqarah 2:255' }] } };
  const merged = mergeSnapshots({ v: 1, at: 1, settings: {}, bookmarks: [item] }, web);
  expect(merged.bookmarks.map((b) => b.key).sort()).toEqual(['h:bukhari:1', 'q:2:255']);
  expect(parseBackup(exportText(merged)).bookmarks).toHaveLength(2);
});

test('Bookmarks screen lists saved items, opens a verse and removes one', async () => {
  await setBookmarks([item, { key: 'q:1:2', type: 'ayah', s: 1, v: 2, title: 'Al-Fatihah 1:2', preview: 'Praise be to Allah' }]);
  const Bookmarks = require('../app/bookmarks').default;
  await render(<Bookmarks />);
  expect(screen.getByText('Bukhari 1')).toBeTruthy();
  await fireEvent.press(screen.getByText('Al-Fatihah 1:2'));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/surah/1', params: { ayah: '2' } });
  await act(async () => { fireEvent.press(screen.getAllByLabelText('unsave')[0]); });
  expect(getBookmarks()).toHaveLength(1);
});
