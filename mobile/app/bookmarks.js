import React from 'react';
import { FlatList, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../src/lib/settings';
import { toggleBookmark, useBookmarks } from '../src/lib/bookmarks';
import { Button, EmptyState, Header, Screen } from '../src/components/ui';
import { T } from '../src/components/text';
import { IconButton, LeadingBadge, ListItem } from '../src/components/m3';
import { getCollection } from '../src/lib/api';

/** Where a saved item opens. Hadith go to the chapter that holds them. */
async function openItem(router, b) {
  if (b.type === 'ayah') return router.push({ pathname: `/surah/${b.s}`, params: { ayah: String(b.v) } });
  if (b.type === 'hadith') {
    try {
      const col = await getCollection(b.c);
      const sec = col.sections.find((s) => Number(b.n) >= s.from && Number(b.n) <= s.to);
      if (sec) return router.push({ pathname: `/section/${b.c}/${sec.id}`, params: { focus: String(b.n) } });
    } catch { /* offline and never opened: fall through */ }
    return router.push(`/collection/${b.c}`);
  }
  return null;
}

export default function Bookmarks() {
  const { t } = useApp();
  const router = useRouter();
  const list = useBookmarks();
  return (
    <Screen>
      <Header title={t('bookmarks')} onBack={() => router.back()} />
      {!list.length ? <EmptyState icon="bookmark-outline" title={t('bookmarks')} text={t('emptyBookmarks')} action={<Button label={t('quran')} onPress={() => router.push('/quran')} />} /> : (
        <FlatList data={list} keyExtractor={(b) => b.key} contentContainerStyle={{ paddingBottom: 32 }}
          renderItem={({ item: b }) => (
            <ListItem divider onPress={() => openItem(router, b)} label={b.title} testID={`bm-${b.key}`}
              leading={<LeadingBadge icon={b.type === 'ayah' ? 'book-outline' : 'library-outline'} />}
              headline={b.title} supporting={b.preview ? `${b.preview}…` : undefined}
              trailing={<IconButton icon="close" label={t('unsave')} size={20} onPress={() => toggleBookmark(b)} />} />
          )} />
      )}
    </Screen>
  );
}
