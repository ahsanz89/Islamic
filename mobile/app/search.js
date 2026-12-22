import React, { useRef, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../src/lib/settings';
import { getCollections, getJSON } from '../src/lib/api';
import { Header, Loader, Screen } from '../src/components/ui';
import { T } from '../src/components/text';
import { BottomSheet, ChipRow, FilterChip, ListItem, SearchBar, Segmented, LeadingBadge } from '../src/components/m3';
import { GRADE_CLASSES, gradeColors, gradeName } from '../src/lib/grades';
import { HADITH_LANGS, KEEP, QURAN_KEYS, searchHadithRows, searchQuranRows, snippet, termsOf } from '../src/lib/search-core';
import { baseLang } from '../src/lib/languages';

const LANG_NAME = { ar: 'العربية', ur: 'اردو', en: 'English', bn: 'বাংলা', id: 'Indonesia', tr: 'Türkçe', fr: 'Français', ru: 'Русский', ta: 'தமிழ்' };

export default function Search() {
  const { t, settings, colors } = useApp();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [scope, setScope] = useState('hadith');
  const pref = baseLang(settings.tr || 'en');
  const [lang, setLang] = useState(HADITH_LANGS.includes(pref) ? pref : 'en');
  const [books, setBooks] = useState(['bukhari', 'muslim']);
  const [grades, setGrades] = useState(['s', 'h', 'd', 'm', '']);
  const [cols, setCols] = useState(null);
  const [state, setState] = useState({ status: 'idle', results: [], total: 0, terms: [] });
  const run = useRef(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  React.useEffect(() => { getCollections().then((d) => setCols(d.collections)).catch(() => setCols([])); }, []);

  const toggle = (list, set, v) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  async function go() {
    const id = ++run.current;
    const query = q.trim();
    if (query.length < 2) { setState({ status: 'short', results: [], total: 0, terms: [] }); return; }
    const terms = termsOf(query, lang);
    setState({ status: 'running', results: [], total: 0, terms });
    try {
      if (scope === 'quran') {
        const rows = await getJSON(`s/quran/${QURAN_KEYS[lang] || 'en'}.json`);
        const { out, total } = searchQuranRows(rows, terms);
        if (id === run.current) setState({ status: 'done', results: out.sort((a, b) => b.score - a.score).slice(0, KEEP), total, terms });
        return;
      }
      let all = []; let total = 0;
      for (const c of books) {
        const rows = await getJSON(`s/${lang}/${c}.json`).catch(() => []);
        if (id !== run.current) return;
        const r = searchHadithRows(rows, c, terms, { grades });
        all = all.concat(r.out); total += r.total;
      }
      if (id === run.current) setState({ status: 'done', results: all.sort((a, b) => b.score - a.score).slice(0, KEEP), total, terms });
    } catch { if (id === run.current) setState({ status: 'error', results: [], total: 0, terms }); }
  }

  const nameOf = (c) => { const b = (cols || []).find((x) => x.id === c); return b ? (settings.ui === 'ur' ? b.ur : settings.ui === 'ar' ? b.ar : b.en) : c; };
  const open = async (r) => {
    if (r.k) { const [s, a] = r.k.split(':'); router.push({ pathname: `/surah/${s}`, params: { ayah: a } }); return; }
    router.push({ pathname: `/section/${r.c}/${r.sec}`, params: { focus: String(r.n) } });
  };

  return (
    <Screen>
      <Header title={t('search')} onBack={() => router.back()} />
      <View style={{ paddingHorizontal: 16, gap: 10, paddingBottom: 8 }}>
        <SearchBar value={q} onChangeText={setQ} placeholder={t('searchHint')} testID="search-input" onSubmit={go} />
        <Segmented value={scope} onChange={setScope} options={[['hadith', t('hadith')], ['quran', t('quran')]]} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}>
            <FilterChip icon="options-outline" label={`${LANG_NAME[lang]}${scope === 'hadith' ? ` · ${books.length} ${books.length === 1 ? 'book' : 'books'}` : ''}`} onPress={() => setFiltersOpen(true)} />
          </View>
          <FilterChip label={t('search')} icon="search" selected onPress={go} />
        </View>
      </View>
      <BottomSheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters" doneLabel="Done">
        <T variant="labelLarge" color={colors.muted}>Language</T>
        <View style={{ marginHorizontal: -16 }}><ChipRow>{HADITH_LANGS.map((l) => <FilterChip key={l} label={LANG_NAME[l]} selected={lang === l} onPress={() => setLang(l)} />)}</ChipRow></View>
        {scope === 'hadith' ? (
          <>
            <T variant="labelLarge" color={colors.muted} style={{ marginTop: 12 }}>Books</T>
            <View style={{ marginHorizontal: -16 }}><ChipRow>{(cols || []).map((c) => <FilterChip key={c.id} label={c.en} selected={books.includes(c.id)} onPress={() => toggle(books, setBooks, c.id)} />)}</ChipRow></View>
            <T variant="labelLarge" color={colors.muted} style={{ marginTop: 12 }}>Grade</T>
            <View style={{ marginHorizontal: -16 }}>
              <ChipRow>{[...GRADE_CLASSES, ''].map((k) => <FilterChip key={k || 'none'} label={gradeName(k, settings.ui)} selected={grades.includes(k)} onPress={() => toggle(grades, setGrades, k)} />)}</ChipRow>
            </View>
          </>
        ) : null}
      </BottomSheet>
      {state.status === 'running' ? <Loader /> : state.status === 'short' ? <T style={{ padding: 16 }} color={colors.muted}>{t('searchShort')}</T>
        : state.status === 'error' ? <T style={{ padding: 16 }} color={colors.muted}>{t('offline')}</T> : (
          <FlatList data={state.results} keyExtractor={(r) => r.k || `${r.c}:${r.n}`} contentContainerStyle={{ paddingBottom: 40 }}
            ListHeaderComponent={state.status === 'done' ? <T style={{ paddingHorizontal: 16, paddingBottom: 6 }} color={colors.muted}>{state.total ? `${state.total.toLocaleString()} ${t('results')}${state.total > KEEP ? ` · ${KEEP}` : ''}` : t('noResults')}</T> : null}
            renderItem={({ item: r }) => {
              const gc = gradeColors(r.g, colors);
              return (
                <ListItem divider onPress={() => open(r)} label={r.k ? r.k : `${nameOf(r.c)} ${r.n}`}
                  leading={<LeadingBadge icon={r.k ? 'book-outline' : 'library-outline'} />}
                  headline={r.k ? `${t('quran')} ${r.k}` : `${nameOf(r.c)} ${r.n}`}
                  supporting={snippet(r.text, state.terms)}
                  trailing={r.k ? null : <View style={{ backgroundColor: gc.bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}><T size={11.5} weight="uiSemi" color={gc.fg}>{gradeName(r.g, settings.ui)}</T></View>} />
              );
            }} />
        )}
    </Screen>
  );
}
