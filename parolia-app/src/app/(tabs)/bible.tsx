import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Chip, Row, Screen, T } from '@/components/ui';
import { useTheme } from '@/core/settings';
import { BOOKS, TRANSLATION, normalize, parseReference } from '@/features/reader/bible';
import { useReading } from '@/features/reader/reading-store';

function ouvrir(book: number, chapter: number, verse?: number) {
  router.push({ pathname: '/lire/[livre]/[chapitre]', params: { livre: book, chapitre: chapter, ...(verse ? { verset: verse } : {}) } });
}

/** Choix du livre et du chapitre, ou recherche d'une référence (« Jean 3:16 »). */
export default function Bible() {
  const theme = useTheme();
  const { chaptersRead } = useReading();
  const [testament, setTestament] = useState<'AT' | 'NT'>('NT');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<number | null>(null);

  const ref = parseReference(query);
  const q = normalize(query);
  const books = q ? BOOKS.filter((b) => normalize(b.name).includes(q)) : BOOKS.filter((b) => b.t === testament);

  return (
    <Screen>
      <T variant="title">Bible</T>
      <T variant="muted">{TRANSLATION.name} · disponible sans internet</T>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Chercher un livre ou « Jean 3:16 »"
        placeholderTextColor={theme.textMuted}
        returnKeyType="go"
        onSubmitEditing={() => ref && ouvrir(ref.book, ref.chapter, ref.verse)}
        style={[styles.search, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]}
      />
      {ref && (
        <Pressable onPress={() => ouvrir(ref.book, ref.chapter, ref.verse)} style={[styles.goto, { backgroundColor: theme.primary }]}>
          <T style={{ color: theme.onPrimary, fontWeight: '700' }}>
            Aller à {BOOKS.find((b) => b.n === ref.book)?.name} {ref.chapter}
            {ref.verse ? `:${ref.verse}` : ''} →
          </T>
        </Pressable>
      )}

      {!q && (
        <Row>
          <Chip label="Ancien Testament" selected={testament === 'AT'} onPress={() => setTestament('AT')} />
          <Chip label="Nouveau Testament" selected={testament === 'NT'} onPress={() => setTestament('NT')} />
        </Row>
      )}

      <View style={[styles.list, { borderColor: theme.border, backgroundColor: theme.surface }]}>
        {books.map((b, i) => {
          const lus = Array.from({ length: b.chapters }, (_, c) => chaptersRead[`${b.n}:${c + 1}`]).filter(Boolean).length;
          return (
            <View key={b.n} style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.border }}>
              <Pressable onPress={() => setOpen(open === b.n ? null : b.n)} style={styles.book}>
                <T style={styles.bookName}>{b.name}</T>
                <T variant="small">
                  {lus ? `${lus}/` : ''}
                  {b.chapters} ch.
                </T>
              </Pressable>
              {open === b.n && (
                <View style={styles.grid}>
                  {Array.from({ length: b.chapters }, (_, c) => {
                    const lu = !!chaptersRead[`${b.n}:${c + 1}`];
                    return (
                      <Pressable
                        key={c}
                        onPress={() => ouvrir(b.n, c + 1)}
                        style={[styles.cell, { backgroundColor: lu ? theme.primary : theme.surfaceAlt }]}>
                        <T style={[styles.cellText, { color: lu ? theme.onPrimary : theme.text }]}>{c + 1}</T>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16 },
  goto: { borderRadius: 14, padding: 14 },
  list: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  book: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 15 },
  bookName: { fontSize: 17, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 14, paddingBottom: 16 },
  cell: { width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cellText: { fontSize: 16, fontWeight: '700' },
});
