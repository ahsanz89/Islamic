'use client';
// Web "Download Manager": saves chosen content into the browser's cache so it opens without internet.
// Mirrors the mobile Download Manager (essentials, Quran text, one hadith book at a time).
import { getJSON } from '@/lib/client-data';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
export const CACHE_NAME = 'dalil-offline-v1';
export const KEY = 'dalil.offline.v1'; // { [id]: { at, files } }

export const supported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'caches' in window;

export function loadState() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
function saveState(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }

export async function registerWorker() {
  if (!supported()) return false;
  try { await navigator.serviceWorker.register(`${BASE}/sw.js`, { scope: `${BASE}/` }); return true; } catch { return false; }
}

/** The data files a download id needs (relative to /data/). */
export async function filesFor(id) {
  if (id === 'essentials') return ['collections.json', 'duas.json', 'glossary.json', 'namaz.json', 'q/surahs.json'];
  if (id === 'quran') {
    const surahs = await getJSON('q/surahs.json');
    const n = (surahs.surahs || surahs).length || 114;
    return Array.from({ length: n }, (_, i) => `q/${i + 1}.json`);
  }
  if (id.startsWith('hadith:')) {
    const cid = id.slice(7);
    const col = await getJSON(`c/${cid}.json`);
    return [`c/${cid}.json`, ...col.sections.map((s) => `c/${cid}/${s.id}.json`)];
  }
  return [];
}

/** Saves a download. `onProgress(done, total)`; stops quietly if `signal` aborts. Returns the number saved. */
export async function download(id, onProgress = () => {}, signal) {
  await registerWorker();
  const files = await filesFor(id);
  const cache = await caches.open(CACHE_NAME);
  let done = 0;
  for (const f of files) {
    if (signal?.aborted) throw new Error('cancelled');
    const url = `${BASE}/data/${f}`;
    if (!(await cache.match(url))) {
      const r = await fetch(url, { signal });
      if (!r.ok) throw new Error(`${r.status} ${f}`);
      await cache.put(url, r);
    }
    onProgress(++done, files.length);
  }
  const s = loadState();
  s[id] = { at: Date.now(), files: files.length };
  saveState(s);
  return files.length;
}

export async function remove(id) {
  const files = await filesFor(id).catch(() => []);
  const cache = await caches.open(CACHE_NAME);
  for (const f of files) await cache.delete(`${BASE}/data/${f}`);
  const s = loadState();
  delete s[id];
  saveState(s);
}
