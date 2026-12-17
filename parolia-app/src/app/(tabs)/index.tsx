import { router } from 'expo-router';
import { Share, StyleSheet, View } from 'react-native';

import { Button, Card, Row, Screen, SectionTitle, T } from '@/components/ui';
import { greeting } from '@/core/dates';
import { useSettings } from '@/core/settings';
import { verseOfDay } from '@/features/daily/verse-of-day';
import { usePrayers } from '@/features/prayer/prayer-store';
import { reference } from '@/features/reader/bible';
import { useReading } from '@/features/reader/reading-store';

/** Tableau de bord spirituel : verset du jour, reprise de la lecture, Temps calme. */
export default function Accueil() {
  const { settings, theme } = useSettings();
  const { last, streak } = useReading();
  const { prayers } = usePrayers();
  const verse = verseOfDay();
  const enCours = prayers.filter((p) => !p.answered).length;
  const exaucees = prayers.filter((p) => p.answered).length;

  const partager = () =>
    Share.share({ message: `« ${verse.text} »\n— ${verse.ref}\n\nParolia, un verset chaque jour 📖` });

  return (
    <Screen>
      <View style={styles.header}>
        <T variant="muted">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</T>
        <T variant="title">
          {greeting()}
          {settings.firstName ? `, ${settings.firstName}` : ''} 🌿
        </T>
      </View>

      <View style={[styles.hero, { backgroundColor: theme.primary }]}>
        <T style={[styles.heroLabel, { color: theme.onPrimary }]}>📖 Verset du jour</T>
        <T style={[styles.heroText, { color: theme.onPrimary }]}>« {verse.text} »</T>
        <T style={[styles.heroRef, { color: theme.onPrimary }]}>{verse.ref}</T>
        <Row gap={10} style={styles.heroActions}>
          <Button
            title="Lire le chapitre"
            kind="secondary"
            onPress={() => router.push({ pathname: '/lire/[livre]/[chapitre]', params: { livre: verse.b, chapitre: verse.c } })}
          />
          <Button title="Partager" kind="secondary" onPress={partager} />
        </Row>
      </View>

      <Card onPress={() => router.push('/temps-calme')} style={{ backgroundColor: theme.surfaceAlt }}>
        <T variant="heading">🕊️ Temps calme</T>
        <T variant="muted">5, 15 ou 30 minutes : silence, un psaume lu lentement, puis la prière.</T>
      </Card>

      <SectionTitle>Ma lecture</SectionTitle>
      <Card
        onPress={() =>
          router.push({
            pathname: '/lire/[livre]/[chapitre]',
            params: { livre: last?.book ?? 43, chapitre: last?.chapter ?? 1 },
          })
        }>
        <T variant="small">{last ? 'Reprendre là où tu t’es arrêté' : 'Commencer par l’Évangile de Jean'}</T>
        <T variant="heading">{last ? reference(last.book, last.chapter) : 'Jean 1'}</T>
      </Card>

      <Row gap={12} style={styles.stats}>
        <Card style={styles.stat}>
          <T style={styles.statNumber}>🔥 {streak.days}</T>
          <T variant="small">
            {streak.days > 1 ? 'jours de suite' : 'jour de suite'}
            {streak.readToday ? ' · lu aujourd’hui ✓' : ''}
          </T>
        </Card>
        <Card style={styles.stat} onPress={() => router.push('/priere')}>
          <T style={styles.statNumber}>🙏 {enCours}</T>
          <T variant="small">
            {enCours > 1 ? 'prières en cours' : 'prière en cours'}
            {exaucees ? ` · ${exaucees} exaucée${exaucees > 1 ? 's' : ''}` : ''}
          </T>
        </Card>
      </Row>
      {streak.graceUsed > 0 && (
        <T variant="small">💛 {streak.graceUsed} jour de grâce utilisé : un jour manqué ne casse pas ta série.</T>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 2, marginTop: 8 },
  hero: { borderRadius: 26, padding: 22, gap: 10 },
  heroLabel: { fontSize: 13, fontWeight: '700', opacity: 0.85 },
  heroText: { fontSize: 21, lineHeight: 30, fontFamily: 'serif', fontStyle: 'italic' },
  heroRef: { fontSize: 15, fontWeight: '800' },
  heroActions: { marginTop: 6 },
  stats: { flexWrap: 'nowrap' },
  stat: { flex: 1, gap: 4 },
  statNumber: { fontSize: 24, fontWeight: '800' },
});
