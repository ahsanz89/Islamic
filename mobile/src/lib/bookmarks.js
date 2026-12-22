// Saved verses and hadith. Same item shape as the website ({ key, type: 'ayah' | 'hadith', title, preview, s, v | c, n })
// so a backup made on one can be restored on the other. Kept on this phone only.
import { useSyncExternalStore } from 'react';
import { load, save } from './storage';

export const BOOKMARKS_KEY = 'dalil.bookmarks.v1';
let list = [];
let loaded = false;
let loading = null;
const subs = new Set();
const emit = () => subs.forEach((f) => f());

export function initBookmarks() {
  if (!loading) loading = load(BOOKMARKS_KEY, []).then((v) => { list = Array.isArray(v) ? v : []; loaded = true; emit(); });
  return loading;
}
export const getBookmarks = () => list;
export const isSaved = (key) => list.some((b) => b.key === key);

/** Add the item, or remove it if it is already saved. Returns true when it is now saved. */
export function toggleBookmark(item) {
  const exists = isSaved(item.key);
  list = exists ? list.filter((b) => b.key !== item.key) : [{ ...item, at: Date.now() }, ...list];
  save(BOOKMARKS_KEY, list);
  emit();
  return !exists;
}
/** Used by restore: merge bookmarks from a backup without duplicating. */
export function mergeBookmarks(a, b) {
  const seen = new Set();
  return [...(a || []), ...(b || [])].filter((x) => x && x.key && !seen.has(x.key) && seen.add(x.key)).sort((x, y) => (y.at || 0) - (x.at || 0));
}
export async function setBookmarks(next) { list = next; await save(BOOKMARKS_KEY, list); emit(); }

export function useBookmarks() {
  initBookmarks();
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, getBookmarks, getBookmarks);
}
export const bookmarksLoaded = () => loaded;
