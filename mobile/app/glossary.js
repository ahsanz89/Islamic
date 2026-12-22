import React, { useMemo, useState } from 'react';
import { SectionList, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../src/lib/settings';
import { getJSON } from '../src/lib/api';
import { ErrorBox, Header, Loader, Screen, useAsync } from '../src/components/ui';
import { T } from '../src/components/text';
import { SearchBar } from '../src/components/m3';
import { FONTS } from '../src/lib/theme';

export default function Glossary() {
  const { t, settings, colors } = useApp();
  const router = useRouter();
  const [f, setF] = useState('');
  const { data, error, loading, reload } = useAsync(() => getJSON('glossary.json'), []);
  const urdu = settings.ui === 'ur' || settings.ui === 'ar';
  const sections = useMemo(() => {
    if (!data) return [];
    const q = f.trim().toLowerCase();
    const match = (x) => !q || `${x.ar} ${x.en} ${x.ur} ${x.def_en} ${x.def_ur}`.toLowerCase().includes(q);
    return data.groups.map((g) => ({ title: g[settings.ui] || g.en, data: data.terms.filter((x) => x.g === g.id && match(x)) })).filter((s) => s.data.length);
  }, [data, f, settings.ui]);
  return (
    <Screen>
      <Header title={t('glossary')} subtitle={data ? `${data.terms.length} ${t('terms')}` : ''} onBack={() => router.back()} />
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}><SearchBar value={f} onChangeText={setF} placeholder={t('search')} testID="glossary-search" /></View>
      {loading ? <Loader /> : error ? <ErrorBox onRetry={reload} /> : (
        <SectionList sections={sections} keyExtractor={(x) => x.id} stickySectionHeadersEnabled={false} contentContainerStyle={{ paddingBottom: 40 }}
          renderSectionHeader={({ section }) => <T variant="titleMedium" style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 6 }}>{section.title}</T>}
          renderItem={({ item: x }) => (
            <View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 4, borderBottomWidth: 1, borderBottomColor: colors.line }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T weight="uiBold" style={{ flex: 1 }}>{urdu ? x.ur : x.en}</T>
                <T style={{ fontFamily: FONTS.ar, writingDirection: 'rtl' }} size={20} color={colors.primary}>{x.ar}</T>
              </View>
              <T>{x.def_en}</T>
              <T style={{ fontFamily: FONTS.ur, writingDirection: 'rtl', textAlign: 'right' }} size={16} color={colors.muted}>{x.def_ur}</T>
            </View>
          )} />
      )}
    </Screen>
  );
}
