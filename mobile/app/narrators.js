import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../src/lib/settings';
import { getJSON } from '../src/lib/api';
import { ErrorBox, Header, Loader, Screen, useAsync } from '../src/components/ui';
import { T } from '../src/components/text';
import { ChipRow, FilterChip, SearchBar } from '../src/components/m3';
import { normalizeArabic } from '../src/lib/arabic-text';
import { BOOKS, GRADE_GROUPS, L10N, groupOf } from '../src/lib/narrators-core';
import { FONTS } from '../src/lib/theme';

const PAGE = 40;

export default function Narrators() {
  const { settings, colors } = useApp();
  const router = useRouter();
  const lg = settings.ui === 'ur' || settings.ui === 'ar' ? settings.ui : 'en';
  const L = L10N[lg];
  const bi = lg === 'ar' ? 1 : 0;
  const [q, setQ] = useState('');
  const [grp, setGrp] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState(null);
  const { data, error, loading, reload } = useAsync(() => getJSON('narrators/index.json'), []);
  const prepared = useMemo(() => (data?.narrators || []).map((n) => ({ ...n, norm: normalizeArabic(n.name), grp: groupOf(n.g).k })), [data]);
  const counts = useMemo(() => prepared.reduce((c, n) => ({ ...c, [n.grp]: (c[n.grp] || 0) + 1 }), {}), [prepared]);
  const list = useMemo(() => {
    const words = normalizeArabic(q).split(' ').filter(Boolean);
    return prepared.filter((n) => (!grp || n.grp === grp) && words.every((w) => n.norm.includes(w)));
  }, [prepared, q, grp]);
  useEffect(() => setShown(PAGE), [q, grp]);
  return (
    <Screen>
      <Header title={L.title} subtitle={L.lead} onBack={() => router.back()} />
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}><SearchBar value={q} onChangeText={setQ} placeholder={L.search} testID="narrator-search" /></View>
      {loading ? <Loader /> : error ? <ErrorBox onRetry={reload} /> : (
        <FlatList data={list.slice(0, shown)} keyExtractor={(n) => String(n.id)} contentContainerStyle={{ paddingBottom: 40 }}
          onEndReached={() => setShown((s) => (s < list.length ? s + PAGE : s))} onEndReachedThreshold={0.5}
          ListHeaderComponent={(
            <View style={{ gap: 8, paddingBottom: 8 }}>
              <ChipRow>
                <FilterChip label={`${L.all} ${prepared.length.toLocaleString()}`} selected={!grp} onPress={() => setGrp('')} />
                {GRADE_GROUPS.filter((g) => counts[g.k]).map((g) => <FilterChip key={g.k} label={`${lg === 'ar' ? g.al : g[lg] || g.en} ${counts[g.k].toLocaleString()}`} selected={grp === g.k} onPress={() => setGrp(grp === g.k ? '' : g.k)} />)}
              </ChipRow>
              <T size={12.5} color={colors.muted} style={{ paddingHorizontal: 16 }}>{`${list.length.toLocaleString()} ${L.results}`}</T>
            </View>
          )}
          ListEmptyComponent={<T style={{ padding: 16 }} color={colors.muted}>{L.none}</T>}
          ListFooterComponent={<T size={12} color={colors.muted} style={{ padding: 16 }}>{`${L.source} ${L.note}`}</T>}
          renderItem={({ item: n }) => {
            const g = groupOf(n.g);
            const isOpen = open === n.id;
            return (
              <View style={{ marginHorizontal: 16, marginBottom: 10, padding: 14, borderRadius: 16, backgroundColor: colors.surfaceMid, gap: 6 }} testID={`narrator-${n.id}`}>
                <T onPress={() => setOpen(isOpen ? null : n.id)} style={{ fontFamily: FONTS.ar, writingDirection: 'rtl', textAlign: 'right' }} size={20}>{n.name}</T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {n.g ? <T size={12.5} weight="uiBold" color={colors.primary}>{lg === 'ar' ? (n.r || g.al) : (g[lg] || g.en)}</T> : null}
                  {n.t ? <T size={12.5} color={colors.muted}>{`${L.gen1} ${n.t}`}</T> : null}
                  {n.d ? <T size={12.5} color={colors.muted} style={{ fontFamily: FONTS.ar }}>{n.d}</T> : null}
                </View>
                {n.b && n.b.length ? <T size={12} color={colors.muted}>{n.b.map((c) => BOOKS[c]?.[bi] || c).join(' · ')}</T> : null}
                {isOpen ? <T style={{ fontFamily: FONTS.ar, writingDirection: 'rtl', textAlign: 'right' }} size={18}>{`${n.name} ${n.x}`}</T> : null}
                <T size={13} weight="uiSemi" color={colors.primary} onPress={() => setOpen(isOpen ? null : n.id)}>{isOpen ? L.less : L.full}</T>
              </View>
            );
          }} />
      )}
    </Screen>
  );
}
