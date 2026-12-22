// Word by word and letter by letter reading (the phone version of the website's Quran reader modes).
// Words, transliteration and meanings come from the Quran data (q/<n>.json "w"); the letter split comes from quran-letters.js
// (Unicode rules, no guessing). Sounds are the Learn Quran recordings, or the phone's Arabic voice.
import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useApp } from '../lib/settings';
import { T } from './text';
import { BottomSheet, FilterChip } from './m3';
import { breakdown, lettersLine, practiceRows } from '../lib/quran-letters';
import { playLesson, stopLesson, untilLessonIdle } from '../lib/learn-audio';
import { playWordRef } from '../lib/arabic-audio';
import { FONTS } from '../lib/theme';

const DOT = 'ـ';
const ROLE = { consonant: 'Letter', 'long-vowel': 'Long vowel', silent: 'Silent', merged: 'Merges into the next letter', carrier: 'Sign' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** The letters of one word, with the signs on each, and what each one sounds like. */
export function LetterSheet({ word, surah, v, pos, visible, onClose }) {
  const { colors } = useApp();
  const clusters = useMemo(() => (word ? breakdown(word.a) : []), [word]);
  const first = (cl) => { const i = cl.findIndex((c) => c.ch && c.role !== 'silent'); return i >= 0 ? i : cl.findIndex((c) => c.ch); };
  const [sel, setSel] = useState(0);
  const [playing, setPlaying] = useState(-1);
  const run = useRef(0);
  useEffect(() => { setSel(first(clusters)); setPlaying(-1); }, [clusters]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { run.current += 1; stopLesson(); }, []);
  if (!word) return null;
  const c = clusters[sel] || clusters[0];
  const stop = () => { run.current += 1; stopLesson(); setPlaying(-1); };
  const say = async (text, idx) => { stop(); setPlaying(idx); await playLesson({ text }); await untilLessonIdle(); setPlaying(-1); };
  const soundItOut = async () => {
    stop();
    const my = run.current;
    for (const cl of clusters) {
      if (run.current !== my) return;
      if (!cl.ch || cl.role === 'silent') continue;
      setSel(cl.i); setPlaying(cl.i);
      await playLesson({ text: cl.syllableAr || cl.letter.arName });
      await untilLessonIdle();
      await wait(120);
    }
    if (run.current !== my) return;
    setPlaying(-1);
    playWordRef([surah, v, pos], word.a);
  };
  const rows = c && c.role === 'consonant' ? practiceRows(c.ch) : [];
  const card = { borderRadius: 16, backgroundColor: colors.surfaceMid, padding: 12, gap: 6 };
  return (
    <BottomSheet visible={visible} onClose={() => { stop(); onClose(); }} title={`${word.tl || ''}${word.en ? ` · ${word.en}` : ''}`}>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <T style={{ fontFamily: FONTS.quran, writingDirection: 'rtl' }} size={44} color={colors.ink}>{word.a}</T>
        <T size={14} color={colors.muted} style={{ letterSpacing: 1 }}>{lettersLine(word.a)}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
        <FilterChip label="Hear the word" icon="volume-high-outline" onPress={() => playWordRef([surah, v, pos], word.a)} />
        <FilterChip label="Sound it out" icon="play-outline" onPress={soundItOut} />
      </View>
      <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }} testID="letter-tiles">
        {clusters.map((cl, i) => cl.ch ? (
          <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: i === sel }} accessibilityLabel={`${cl.letter.name} ${cl.role === 'silent' ? 'silent' : cl.sound || ''}`} testID={`tile-${i}`}
            onPress={() => { setSel(i); if (cl.role !== 'silent') say(cl.syllableAr || cl.letter.arName, i); }}
            style={{ minWidth: 72, alignItems: 'center', gap: 2, padding: 8, borderRadius: 14, borderWidth: i === sel ? 2 : 1, borderColor: i === sel ? colors.primary : colors.outlineVariant, backgroundColor: i === playing ? colors.primaryContainer : colors.surface }}>
            <T style={{ fontFamily: FONTS.quran }} size={30}>{`${cl.ch}${cl.stretch ? DOT : ''}${cl.marks.map((m) => m.ch).join('')}`}</T>
            <T size={11.5} weight="uiSemi">{cl.letter.name}</T>
            <T size={11.5} color={colors.muted}>{cl.role === 'silent' ? 'silent' : cl.sound || '–'}</T>
          </Pressable>
        ) : null)}
      </View>
      {c && c.ch ? (
        <View style={card}>
          <T weight="uiBold" size={16}>{`${c.letter.fullName}${c.letter.form && c.letter.form !== c.letter.fullName ? ` · ${c.letter.form}` : ''}`}</T>
          <T size={13} color={colors.muted}>{`${ROLE[c.role]}${c.sound ? ` · reads “${c.sound}”` : ''}${c.letter.arName ? ` · name: ${c.letter.arName}` : ''}`}</T>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <FilterChip label="Hear the letter name" onPress={() => say(c.letter.arName, c.i)} />
            {c.syllableAr ? <FilterChip label="Hear this sound" onPress={() => say(c.syllableAr, c.i)} /> : null}
          </View>
          <T size={14}>{c.letter.how}</T>
          {c.letter.mouth ? <T size={13} color={colors.muted}>{`Where it is made: ${c.letter.mouth}`}</T> : null}
          {c.notes.map((n, i) => <T key={i} size={14}>{n}</T>)}
          {c.marks.length ? <T weight="uiBold" size={14}>Signs on this letter</T> : null}
          {c.marks.map((m, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <T style={{ fontFamily: FONTS.quran }} size={30}>{`${DOT}${m.ch}`}</T>
              <View style={{ flex: 1 }}>
                <T weight="uiBold" size={14}>{`${m.name}${m.urdu ? ` · ${m.urdu}` : ''}`}</T>
                <T size={13.5}>{m.how}</T>
              </View>
            </View>
          ))}
          {rows.length ? <T weight="uiBold" size={14} style={{ marginTop: 6 }}>This letter with each sign</T> : null}
          {rows.map((r) => (
            <Pressable key={r.id} onPress={() => say(r.ar, c.i)} accessibilityRole="button" accessibilityLabel={`${r.label} ${r.roman}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 }}>
              <T style={{ fontFamily: FONTS.quran, width: 56, textAlign: 'center' }} size={28}>{r.ar}</T>
              <T size={13.5} style={{ flex: 1 }}>{r.label}</T>
              <T size={13.5} color={colors.muted}>{r.roman}</T>
            </Pressable>
          ))}
        </View>
      ) : null}
    </BottomSheet>
  );
}

/** The words of one ayah as cards (Arabic, transliteration, meaning). Tap plays the word; in letter mode it opens the letters. */
export const WordCards = memo(function WordCards({ verse, surah, mode }) {
  const { colors } = useApp();
  const [open, setOpen] = useState(null);
  const words = verse.w || [];
  if (!words.length) return null;
  return (
    <View>
      <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 }} testID="word-cards">
        {words.map((w, i) => (
          <Pressable key={i} testID={`word-${verse.v}-${i + 1}`} accessibilityRole="button" accessibilityLabel={`${w.a} ${w.tl || ''} ${w.en || ''}`}
            onPress={() => (mode === 'letter' ? setOpen(i) : playWordRef([surah, verse.v, i + 1], w.a))}
            style={{ minWidth: 76, alignItems: 'center', gap: 2, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, borderColor: colors.outlineVariant, backgroundColor: colors.surface }}>
            <T style={{ fontFamily: FONTS.quran, writingDirection: 'rtl' }} size={26}>{w.a}</T>
            {w.tl ? <T size={12} color={colors.muted} style={{ fontStyle: 'italic' }}>{w.tl}</T> : null}
            {w.en ? <T size={13} style={{ textAlign: 'center' }}>{w.en}</T> : null}
            {mode === 'word' ? <T size={12} weight="uiSemi" color={colors.primary} onPress={() => setOpen(i)}>Letters</T> : null}
          </Pressable>
        ))}
      </View>
      <LetterSheet visible={open != null} word={open != null ? words[open] : null} surah={surah} v={verse.v} pos={(open ?? 0) + 1} onClose={() => setOpen(null)} />
    </View>
  );
});
