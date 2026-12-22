'use client';
// Which ayat the reader has completed in Practice recitation: { "<surah>": [ayah numbers] }.
// Same shape as the phone app's `recitationDone`, so a backup carries it between them.
export const RECITATION_KEY = 'dalil.recitation.v1';
export const loadDone = () => { try { return JSON.parse(localStorage.getItem(RECITATION_KEY) || '{}'); } catch { return {}; } };
export const saveDone = (d) => { try { localStorage.setItem(RECITATION_KEY, JSON.stringify(d)); } catch { /* storage full */ } };
/** The browser's speech recogniser (Chrome, Edge, Safari), or null. */
export const recogniser = () => (typeof window === 'undefined' ? null : window.SpeechRecognition || window.webkitSpeechRecognition || null);
