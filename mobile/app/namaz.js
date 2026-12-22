import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../src/lib/settings';
import { getJSON } from '../src/lib/api';
import { Card, ErrorBox, Header, Loader, Screen, useAsync } from '../src/components/ui';
import { T } from '../src/components/text';
import { ChipRow, FilterChip } from '../src/components/m3';
import { FONTS } from '../src/lib/theme';

/** The prayer book (Urdu, with Arabic duas and hadith references), read one section at a time. */
export default function Namaz() {
  const { colors } = useApp();
  const router = useRouter();
  const [open, setOpen] = useState(0);
  const { data, error, loading, reload } = useAsync(() => getJSON('namaz.json'), []);
  const sec = data?.sections[open];
  return (
    <Screen>
      <Header title="نماز کی کتاب" subtitle="تکبیر سے سلام تک — ہر بات کے ساتھ حدیث کا حوالہ" onBack={() => router.back()} />
      {loading ? <Loader /> : error ? <ErrorBox onRetry={reload} /> : (
        <>
          <ChipRow>{data.sections.map((s, i) => <FilterChip key={s.id} label={s.t} selected={open === i} onPress={() => setOpen(i)} />)}</ChipRow>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }}>
            <T variant="titleLarge" style={{ fontFamily: FONTS.urMedium, writingDirection: 'rtl', textAlign: 'right' }}>{sec.t}</T>
            {sec.lines.map((l, i) => (
              <Card key={i} style={{ padding: 12 }}>
                {l.k === 'ar'
                  ? <T style={{ fontFamily: FONTS.quran, writingDirection: 'rtl', textAlign: 'right' }} size={26} color={colors.primary}>{l.x}</T>
                  : <T style={{ fontFamily: FONTS.ur, writingDirection: 'rtl', textAlign: 'right', lineHeight: 36 }} size={17}>{l.x}</T>}
              </Card>
            ))}
          </ScrollView>
        </>
      )}
    </Screen>
  );
}
