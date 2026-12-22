import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../src/lib/settings';
import { getCollections, getHadith, getJSON } from '../src/lib/api';
import { Card, ErrorBox, Header, Loader, Screen, useAsync } from '../src/components/ui';
import { T } from '../src/components/text';
import { ChipRow, FilterChip, ListItem } from '../src/components/m3';
import HadithCard from '../src/components/HadithCard';
import { GRADE_CLASSES, GRADE_INFO, gradeColors, gradeName } from '../src/lib/grades';

const PAGE = 15;
const MEANING = {
  s: 'Its chain is connected through upright, accurate narrators, with no hidden defect.',
  h: 'Like sahih, but a narrator has slightly less accuracy. It can be used as evidence.',
  d: 'The chain has a break or a narrator with a fault. It is not used for rulings.',
  m: 'Falsely attributed to the Prophet (peace be upon him). It must not be narrated as his saying, except to warn against it.'
};
const bookName = (b, ui) => (ui === 'ur' ? b.ur : ui === 'ar' ? b.ar : b.en) || b.en;

function Pill({ cls, children }) {
  const { colors } = useApp();
  const gc = gradeColors(cls, colors);
  return <View style={{ alignSelf: 'flex-start', backgroundColor: gc.bg, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 3 }}><T size={13} weight="uiBold" color={gc.fg}>{children}</T></View>;
}

/** The hadith of one grade in one book, loaded a page at a time. */
function GradeList({ book, g }) {
  const { t, settings } = useApp();
  const [limit, setLimit] = useState(PAGE);
  const { data, error, loading, reload } = useAsync(async () => {
    const [idx, col] = await Promise.all([getJSON(`grades/${book.id}.json`), getJSON(`c/${book.id}.json`)]);
    return { nums: idx[g] || [], col };
  }, [book.id, g]);
  const nums = data?.nums || [];
  const rows = useAsync(async () => {
    if (!data) return [];
    const hs = await Promise.all(nums.slice(0, limit).map((n) => getHadith(book.id, n).then((r) => r.h).catch(() => null)));
    return hs.filter(Boolean);
  }, [data, limit]);
  if (loading) return <Loader />;
  if (error) return <ErrorBox onRetry={reload} />;
  if (!nums.length) return <T color="#888">—</T>;
  return (
    <View style={{ gap: 12 }}>
      <T variant="bodySmall">{`${nums.length.toLocaleString()} ${t('hadiths')} · ${gradeName(g, settings.ui)} · ${bookName(book, settings.ui)}`}</T>
      {(rows.data || []).map((h) => <HadithCard key={h.n} col={data.col} h={h} />)}
      {rows.loading ? <Loader /> : null}
      {nums.length > limit ? <FilterChip label={`${t('loadMore')} (${nums.length - limit})`} onPress={() => setLimit((l) => l + PAGE)} /> : null}
    </View>
  );
}

export default function Grades() {
  const { t, settings, colors } = useApp();
  const router = useRouter();
  const [pick, setPick] = useState(null); // { id, g }
  const { data, error, loading, reload } = useAsync(async () => {
    const [cols, counts] = await Promise.all([getCollections(), getJSON('grades.json')]);
    return cols.collections.map((c) => ({ ...c, g: counts[c.id] || null }));
  }, []);
  const totals = useMemo(() => (data || []).reduce((a, b) => (b.g ? { s: a.s + b.g.s, h: a.h + b.g.h, d: a.d + b.g.d, m: a.m + b.g.m } : a), { s: 0, h: 0, d: 0, m: 0 }), [data]);
  const graded = (data || []).filter((b) => b.g && b.g.s + b.g.h + b.g.d + b.g.m > 0);
  const none = (data || []).filter((b) => !b.g || b.g.s + b.g.h + b.g.d + b.g.m === 0);
  const book = pick && (data || []).find((b) => b.id === pick.id);
  return (
    <Screen>
      <Header title={t('gradesBrowse')} subtitle={t('gradesIntro')} onBack={() => router.back()} />
      {loading ? <Loader /> : error ? <ErrorBox onRetry={reload} /> : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {GRADE_CLASSES.map((k) => (
              <Card key={k} style={{ gap: 4, flexBasis: '47%', flexGrow: 1 }}>
                <Pill cls={k}>{`${GRADE_INFO[k].en} · ${GRADE_INFO[k].ar}`}</Pill>
                <T weight="uiBlack" size={24}>{totals[k].toLocaleString()}</T>
                <T weight="uiBold" size={13.5}>{GRADE_INFO[k].meaning}</T>
                <T size={12.5} color={colors.muted}>{MEANING[k]}</T>
              </Card>
            ))}
          </View>
          <T variant="titleMedium">Books with recorded gradings</T>
          <Card style={{ padding: 0 }}>
            {graded.map((b, i) => (
              <View key={b.id} style={{ paddingHorizontal: 16, paddingVertical: 10, gap: 6, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
                <T weight="uiBold">{bookName(b, settings.ui)}</T>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {GRADE_CLASSES.filter((k) => b.g[k]).map((k) => (
                    <FilterChip key={k} label={`${gradeName(k, settings.ui)} ${b.g[k].toLocaleString()}`} selected={pick?.id === b.id && pick.g === k} onPress={() => setPick({ id: b.id, g: k })} />
                  ))}
                  {b.g.u ? <T size={12.5} color={colors.muted} style={{ alignSelf: 'center' }}>{`${t('ungraded')} ${b.g.u.toLocaleString()}`}</T> : null}
                </ScrollView>
              </View>
            ))}
          </Card>
          <T size={12.5} color={colors.muted}>{t('gradeConsensus')} (Sahih al-Bukhari, Sahih Muslim). For the other books the grade comes from recorded scholars (Al-Albani first, then Zubair Ali Zai and others). Hasan Sahih counts as Sahih; Munkar, Shadh and Matruk count as Da'if.</T>
          {book && pick ? <View style={{ gap: 8 }}><T variant="titleMedium">{`${bookName(book, settings.ui)} — ${gradeName(pick.g, settings.ui)}`}</T><GradeList book={book} g={pick.g} /></View> : null}
          {none.length ? (
            <Card style={{ gap: 6 }}>
              <T variant="titleMedium">Books with no recorded gradings yet</T>
              <T size={13} color={colors.muted}>Their sources carry no gradings, so these hadith are marked “{t('ungraded')}”. A grade is never guessed; it has to come from a scholar.</T>
              <T size={13}>{none.map((b) => bookName(b, settings.ui)).join(' · ')}</T>
            </Card>
          ) : null}
        </ScrollView>
      )}
    </Screen>
  );
}
