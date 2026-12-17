import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Chip, Row, T } from '@/components/ui';
import { useSettings } from '@/core/settings';
import { Highlights, MaxContentWidth, Themes, type HighlightColor, type ThemeName } from '@/core/theme';
import { getBook, getChapter, neighbourChapter, reference, TRANSLATION } from '@/features/reader/bible';
import { useReading, verseKey } from '@/features/reader/reading-store';

const TAGS = ['Foi', 'Espérance', 'Amour', 'Guérison', 'Sagesse', 'Paix', 'Promesse', 'Prière'];

/** Lecteur biblique : surlignage, notes, signets, lecture pure, thèmes et taille du texte. */
export default function Lecteur() {
  const params = useLocalSearchParams<{ livre: string; chapitre: string; verset?: string }>();
  const book = Number(params.livre) || 43;
  const chapter = Number(params.chapitre) || 1;
  const target = params.verset ? Number(params.verset) : undefined;

  const { settings, update, theme } = useSettings();
  const { annotations, annotate, setLast, markChapterRead, chaptersRead } = useReading();
  const verses = getChapter(book, chapter);
  const info = getBook(book);

  const [selected, setSelected] = useState<number[]>(target ? [target] : []);
  const [showSettings, setShowSettings] = useState(false);
  const [noteFor, setNoteFor] = useState<number[] | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const positions = useRef<Record<number, number>>({});

  useEffect(() => {
    setLast(book, chapter);
  }, [book, chapter, setLast]);

  useEffect(() => {
    if (!target) return;
    const t = setTimeout(() => {
      const y = positions.current[target];
      if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, y - 120), animated: true });
    }, 350);
    return () => clearTimeout(t);
  }, [target, book, chapter]);

  const lu = !!chaptersRead[`${book}:${chapter}`];
  const dark = theme.dark;
  const size = settings.fontSize;
  const lineHeight = Math.round(size * settings.lineHeight);

  const aller = (step: 1 | -1) => {
    const n = neighbourChapter(book, chapter, step);
    if (n) router.replace({ pathname: '/lire/[livre]/[chapitre]', params: { livre: n.book, chapitre: n.chapter } });
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    if (!lu && contentSize.height > 0 && layoutMeasurement.height + contentOffset.y >= contentSize.height - 40) {
      markChapterRead(book, chapter);
    }
  };

  const toggle = (v: number) =>
    setSelected((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v].sort((a, b) => a - b)));

  const keys = selected.map((v) => verseKey(book, chapter, v));
  const selectionText = () => {
    const first = selected[0];
    const last = selected[selected.length - 1];
    const text = selected.map((v) => verses[v - 1]).join(' ');
    return `« ${text} »\n— ${reference(book, chapter, first, last)} (${TRANSLATION.code})`;
  };

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.background }]} edges={['top', 'left', 'right', 'bottom']}>
      <View style={[styles.topbar, { borderColor: theme.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.iconBtn}>
          <Text style={[styles.icon, { color: theme.primary }]}>‹</Text>
        </Pressable>
        <Pressable onPress={() => router.navigate('/bible')} style={styles.titleBox}>
          <T style={styles.title}>
            {info?.name} {chapter}
          </T>
          <T variant="small">{TRANSLATION.code}</T>
        </Pressable>
        <Pressable onPress={() => setShowSettings(true)} hitSlop={12} style={styles.iconBtn}>
          <Text style={[styles.aa, { color: theme.primary }]}>Aa</Text>
        </Pressable>
      </View>

      <ScrollView ref={scroll} onScroll={onScroll} scrollEventThrottle={200} contentContainerStyle={styles.content}>
        {settings.pureReading ? (
          <Text style={[styles.pure, { color: theme.text, fontSize: size, lineHeight }]}>{verses.join(' ')}</Text>
        ) : (
          verses.map((text, i) => {
            const v = i + 1;
            const a = annotations[verseKey(book, chapter, v)];
            const isSel = selected.includes(v);
            const bg = a?.color ? Highlights[a.color][dark ? 'dark' : 'light'] : 'transparent';
            return (
              <Pressable
                key={v}
                onLayout={(e) => (positions.current[v] = e.nativeEvent.layout.y)}
                onPress={() => toggle(v)}
                style={[styles.verse, { backgroundColor: bg }, isSel && { borderColor: theme.primary, borderWidth: 1.5 }]}>
                <Text style={[styles.verseText, { color: theme.text, fontSize: size, lineHeight }]}>
                  <Text style={[styles.num, { color: theme.primary, fontSize: size * 0.62 }]}>{v} </Text>
                  {text}
                  {a?.bookmark ? ' 🔖' : ''}
                  {a?.note ? ' 📝' : ''}
                </Text>
                {a?.note ? (
                  <Text style={[styles.note, { color: theme.textMuted }]}>
                    {a.note}
                    {a.tags?.length ? `  ${a.tags.map((t) => '#' + t).join(' ')}` : ''}
                  </Text>
                ) : a?.tags?.length ? (
                  <Text style={[styles.note, { color: theme.textMuted }]}>{a.tags.map((t) => '#' + t).join(' ')}</Text>
                ) : null}
              </Pressable>
            );
          })
        )}

        <View style={styles.footer}>
          <Button
            title={lu ? 'Chapitre lu ✓' : 'J’ai lu ce chapitre'}
            kind={lu ? 'secondary' : 'primary'}
            onPress={() => markChapterRead(book, chapter)}
          />
          <Row gap={10} style={styles.nav}>
            <Button title="‹ Précédent" kind="ghost" onPress={() => aller(-1)} style={styles.flex} />
            <Button title="Suivant ›" kind="ghost" onPress={() => aller(1)} style={styles.flex} />
          </Row>
        </View>
      </ScrollView>

      {selected.length > 0 && !settings.pureReading && (
        <View style={[styles.actions, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <T variant="small">{reference(book, chapter, selected[0], selected[selected.length - 1])}</T>
          <Row gap={10}>
            {(Object.keys(Highlights) as HighlightColor[]).map((c) => (
              <Pressable
                key={c}
                accessibilityLabel={`Surligner en ${Highlights[c].label}`}
                onPress={() => {
                  annotate(keys, { color: c });
                  setSelected([]);
                }}
                style={[styles.swatch, { backgroundColor: Highlights[c][dark ? 'dark' : 'light'], borderColor: theme.border }]}
              />
            ))}
            <Pressable
              accessibilityLabel="Enlever la couleur"
              onPress={() => {
                annotate(keys, { color: undefined });
                setSelected([]);
              }}
              style={[styles.swatch, styles.swatchNone, { borderColor: theme.textMuted }]}>
              <Text style={{ color: theme.textMuted }}>✕</Text>
            </Pressable>
          </Row>
          <Row gap={8}>
            <Chip label="📝 Note" onPress={() => setNoteFor(selected)} />
            <Chip
              label="🔖 Signet"
              onPress={() => {
                const has = keys.every((k) => annotations[k]?.bookmark);
                annotate(keys, { bookmark: !has });
                setSelected([]);
              }}
            />
            <Chip label="📤 Partager" onPress={() => Share.share({ message: selectionText() + '\n\nParolia 📖' })} />
            <Chip label="Fermer" onPress={() => setSelected([])} />
          </Row>
        </View>
      )}

      <NoteEditor
        verses={noteFor}
        initialNote={noteFor ? annotations[verseKey(book, chapter, noteFor[0])]?.note ?? '' : ''}
        initialTags={noteFor ? annotations[verseKey(book, chapter, noteFor[0])]?.tags ?? [] : []}
        title={noteFor ? reference(book, chapter, noteFor[0], noteFor[noteFor.length - 1]) : ''}
        onClose={() => setNoteFor(null)}
        onSave={(note, tags) => {
          if (noteFor) annotate(noteFor.map((v) => verseKey(book, chapter, v)), { note: note.trim() || undefined, tags });
          setNoteFor(null);
          setSelected([]);
        }}
      />

      <Modal visible={showSettings} transparent animationType="slide" onRequestClose={() => setShowSettings(false)}>
        <Pressable style={styles.backdrop} onPress={() => setShowSettings(false)} />
        <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
          <T variant="heading">Affichage</T>
          <T variant="label">Ambiance</T>
          <Row>
            {(['clair', 'sepia', 'sombre'] as ThemeName[]).map((n) => (
              <Pressable
                key={n}
                onPress={() => update({ theme: n })}
                style={[
                  styles.themeBtn,
                  { backgroundColor: Themes[n].background, borderColor: theme.name === n ? theme.primary : theme.border },
                ]}>
                <Text style={{ color: Themes[n].text, fontWeight: '700' }}>
                  {n === 'clair' ? 'Clair' : n === 'sepia' ? 'Sépia' : 'Sombre'}
                </Text>
              </Pressable>
            ))}
          </Row>
          <T variant="label">Taille du texte : {size}</T>
          <Row gap={10}>
            <Button title="A−" kind="secondary" onPress={() => update({ fontSize: Math.max(14, size - 1) })} />
            <Button title="A+" kind="secondary" onPress={() => update({ fontSize: Math.min(34, size + 1) })} />
          </Row>
          <T variant="label">Interligne</T>
          <Row>
            {[1.4, 1.6, 1.9].map((l) => (
              <Chip
                key={l}
                label={l === 1.4 ? 'Serré' : l === 1.6 ? 'Normal' : 'Aéré'}
                selected={settings.lineHeight === l}
                onPress={() => update({ lineHeight: l })}
              />
            ))}
          </Row>
          <T variant="label">Lecture pure</T>
          <Chip
            label={settings.pureReading ? '✓ Sans numéros ni notes, comme un livre' : 'Lire sans numéros ni notes'}
            selected={settings.pureReading}
            onPress={() => update({ pureReading: !settings.pureReading })}
          />
          <Button title="Fermer" onPress={() => setShowSettings(false)} />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function NoteEditor({
  verses,
  title,
  initialNote,
  initialTags,
  onClose,
  onSave,
}: {
  verses: number[] | null;
  title: string;
  initialNote: string;
  initialTags: string[];
  onClose: () => void;
  onSave: (note: string, tags: string[]) => void;
}) {
  const { theme } = useSettings();
  const [note, setNote] = useState(initialNote);
  const [tags, setTags] = useState<string[]>(initialTags);
  const [openedFor, setOpenedFor] = useState<number[] | null>(null);

  if (verses !== openedFor) {
    setOpenedFor(verses);
    setNote(initialNote);
    setTags(initialTags);
  }

  return (
    <Modal visible={!!verses} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
        <T variant="heading">📝 Note · {title}</T>
        <TextInput
          value={note}
          onChangeText={setNote}
          multiline
          autoFocus
          placeholder="Ce que ce verset me dit aujourd’hui…"
          placeholderTextColor={theme.textMuted}
          style={[styles.noteInput, { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }]}
        />
        <T variant="label">Thèmes</T>
        <Row>
          {TAGS.map((t) => (
            <Chip
              key={t}
              label={'#' + t}
              selected={tags.includes(t)}
              onPress={() => setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))}
            />
          ))}
        </Row>
        <Row gap={10}>
          <Button title="Annuler" kind="ghost" onPress={onClose} />
          <Button title="Enregistrer" onPress={() => onSave(note, tags)} style={styles.flex} />
        </Row>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: { width: 48, height: 44, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 34, lineHeight: 38 },
  aa: { fontSize: 20, fontWeight: '700' },
  titleBox: { flex: 1, alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
  content: { padding: 18, paddingBottom: 220, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  pure: { fontFamily: 'serif', textAlign: 'justify' },
  verse: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4, marginVertical: 1, borderWidth: 1.5, borderColor: 'transparent' },
  verseText: { fontFamily: 'serif' },
  num: { fontWeight: '800', fontFamily: undefined },
  note: { fontSize: 14, fontStyle: 'italic', marginTop: 4 },
  footer: { marginTop: 28, gap: 12 },
  nav: { flexWrap: 'nowrap' },
  actions: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 16,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 12,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  swatch: { width: 34, height: 34, borderRadius: 17, borderWidth: 1 },
  swatchNone: { alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { padding: 22, gap: 14, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingBottom: 36 },
  themeBtn: { borderWidth: 2, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 12 },
  noteInput: { minHeight: 110, borderWidth: 1, borderRadius: 14, padding: 12, fontSize: 16, textAlignVertical: 'top' },
});
