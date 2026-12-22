import React, { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../src/lib/settings';
import { getJSON } from '../src/lib/api';
import { ErrorBox, Header, Loader, Screen, useAsync } from '../src/components/ui';
import { T } from '../src/components/text';
import { FilterChip, ListItem, SearchBar } from '../src/components/m3';
import { normalizeArabic } from '../src/lib/arabic-text';
import { FONTS } from '../src/lib/theme';

export default function Roots() {
  const { t, colors } = useApp();
  const router = useRouter();
  const [f, setF] = useState('');
  const [root, setRoot] = useState(null);
  const { data, error, loading, reload } = useAsync(() => getJSON('q/roots.json'), []);
  const list = useMemo(() => {
    if (!data) return [];
    const q = normalizeArabic(f).replace(/[\s-]/g, '');
    return Object.entries(data).filter(([k]) => !q || normalizeArabic(k).replace(/[\s-]/g, '').includes(q)).slice(0, 300);
  }, [data, f]);
  if (root && data) {
    const occ = data[root] || [];
    return (
      <Screen>
        <Header title={root} subtitle={`${occ.length} ${t('occurrences')}`} onBack={() => setRoot(null)} />
        <FlatList data={occ} keyExtractor={(o, i) => `${o[0]}-${i}`} contentContainerStyle={{ paddingBottom: 40 }} initialNumToRender={20}
          renderItem={({ item: [key, word, en] }) => {
            const [s, v] = key.split(':');
            return <ListItem divider onPress={() => router.push({ pathname: `/surah/${s}`, params: { ayah: v } })} label={`${word} ${key}`}
              headline={<T style={{ fontFamily: FONTS.quran, writingDirection: 'rtl', textAlign: 'right' }} size={26}>{word}</T>} supporting={`${en} · ${key}`} />;
          }} />
      </Screen>
    );
  }
  return (
    <Screen>
      <Header title={t('roots')} subtitle={data ? `${Object.keys(data).length.toLocaleString()} ${t('roots').toLowerCase()} · Quranic Arabic Corpus` : ''} onBack={() => router.back()} />
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}><SearchBar value={f} onChangeText={setF} placeholder={t('searchRoots')} testID="roots-search" /></View>
      {loading ? <Loader /> : error ? <ErrorBox onRetry={reload} /> : (
        <FlatList data={list} numColumns={3} keyExtractor={([k]) => k} contentContainerStyle={{ padding: 12, paddingBottom: 40, gap: 8 }} columnWrapperStyle={{ gap: 8 }}
          renderItem={({ item: [k, occ] }) => <View style={{ flex: 1 }}><FilterChip label={`${k}  ${occ.length}`} onPress={() => setRoot(k)} /></View>} />
      )}
    </Screen>
  );
}
