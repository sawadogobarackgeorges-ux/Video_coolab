import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Chip, Row, T } from '@/components/ui';
import { useTheme } from '@/core/settings';
import { PHASES, psalmOfDay } from '@/features/quiet_time/session';
import { getChapter } from '@/features/reader/bible';

const DUREES = [5, 15, 30];

/** Temps calme : minuteur guidé en trois temps (silence, psaume, prière). */
export default function TempsCalme() {
  const theme = useTheme();
  const [minutes, setMinutes] = useState(5);
  const [start, setStart] = useState<number | null>(null);
  const [pause, setPause] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const psaume = psalmOfDay();
  const versets = getChapter(19, psaume);

  useEffect(() => {
    if (start === null || pause !== null) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [start, pause]);

  const total = minutes * 60;
  const elapsed = start === null ? 0 : Math.min(total, ((pause ?? now) - start) / 1000);
  const fini = start !== null && elapsed >= total;

  // Phase en cours
  let acc = 0;
  let phaseIndex = 0;
  let phaseElapsed = 0;
  for (let i = 0; i < PHASES.length; i++) {
    const len = PHASES[i].share * total;
    if (elapsed < acc + len || i === PHASES.length - 1) {
      phaseIndex = i;
      phaseElapsed = elapsed - acc;
      break;
    }
    acc += len;
  }
  const phase = PHASES[phaseIndex];
  const phaseLen = phase.share * total;
  const verseIndex = Math.min(versets.length - 1, Math.floor((phaseElapsed / phaseLen) * versets.length));
  const reste = Math.max(0, Math.ceil(total - elapsed));
  const mm = String(Math.floor(reste / 60)).padStart(2, '0');
  const ss = String(reste % 60).padStart(2, '0');

  const lancer = () => {
    const t = Date.now();
    setNow(t);
    setStart(t);
    setPause(null);
  };
  const basculerPause = () => {
    if (start === null) return;
    if (pause === null) setPause(Date.now());
    else {
      setStart(start + (Date.now() - pause));
      setPause(null);
      setNow(Date.now());
    }
  };

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.dark ? '#000' : theme.surfaceAlt }]}>
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={[styles.close, { color: theme.textMuted }]}>✕</Text>
        </Pressable>
      </View>

      {start === null ? (
        <View style={styles.center}>
          <T style={styles.big}>🕊️</T>
          <T variant="title" style={styles.centerText}>
            Temps calme
          </T>
          <T variant="muted" style={styles.centerText}>
            Silence, le Psaume {psaume} lu lentement, puis la prière.
          </T>
          <Row gap={10} style={styles.centerRow}>
            {DUREES.map((d) => (
              <Chip key={d} label={`${d} min`} selected={minutes === d} onPress={() => setMinutes(d)} />
            ))}
          </Row>
          <Button title="Commencer" onPress={lancer} style={styles.wide} />
        </View>
      ) : fini ? (
        <View style={styles.center}>
          <T style={styles.big}>🙏</T>
          <T variant="title" style={styles.centerText}>
            Amen
          </T>
          <T variant="muted" style={styles.centerText}>
            « Que la paix de Dieu garde ton cœur. » Bonne journée avec Lui.
          </T>
          <Button title="Terminer" onPress={() => router.back()} style={styles.wide} />
        </View>
      ) : (
        <View style={styles.center}>
          <T variant="label">
            {phaseIndex + 1}/3 · {phase.title}
          </T>
          <T style={[styles.timer, { color: theme.primary }]}>
            {mm}:{ss}
          </T>
          {phase.key === 'psaume' ? (
            <View style={styles.verseBox}>
              <T style={[styles.verse, { color: theme.text }]}>{versets[verseIndex]}</T>
              <T variant="small" style={styles.centerText}>
                Psaume {psaume}:{verseIndex + 1}
              </T>
            </View>
          ) : (
            <T variant="muted" style={[styles.centerText, styles.hint]}>
              {phase.hint}
            </T>
          )}
          <View style={[styles.bar, { backgroundColor: theme.border }]}>
            <View style={[styles.barFill, { backgroundColor: theme.primary, width: `${(elapsed / total) * 100}%` }]} />
          </View>
          <Button title={pause === null ? 'Pause' : 'Reprendre'} kind="secondary" onPress={basculerPause} style={styles.wide} />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: 'row', justifyContent: 'flex-end', padding: 16 },
  close: { fontSize: 26 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 18 },
  centerText: { textAlign: 'center' },
  centerRow: { justifyContent: 'center' },
  big: { fontSize: 64, lineHeight: 76 },
  wide: { alignSelf: 'stretch', maxWidth: 420, width: '100%', marginHorizontal: 'auto' },
  timer: { fontSize: 64, fontWeight: '200', fontVariant: ['tabular-nums'] },
  hint: { fontSize: 19, lineHeight: 28, maxWidth: 520 },
  verseBox: { gap: 10, maxWidth: 620, minHeight: 160, justifyContent: 'center' },
  verse: { fontSize: 23, lineHeight: 36, fontFamily: 'serif', fontStyle: 'italic', textAlign: 'center' },
  bar: { height: 6, borderRadius: 3, alignSelf: 'stretch', maxWidth: 420, width: '100%', marginHorizontal: 'auto', overflow: 'hidden' },
  barFill: { height: 6 },
});
