import { useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';

import { Button, Card, Chip, Row, Screen, SectionTitle, T } from '@/components/ui';
import { formatDate } from '@/core/dates';
import { useTheme } from '@/core/settings';
import { CATEGORIES, usePrayers, type Prayer, type PrayerCategory } from '@/features/prayer/prayer-store';

/** Carnet de prière : sujets en cours, prières exaucées avec la date et le témoignage. */
export default function CarnetDePriere() {
  const theme = useTheme();
  const { prayers, add } = usePrayers();
  const [onglet, setOnglet] = useState<'cours' | 'exaucees'>('cours');
  const [ajout, setAjout] = useState(false);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [category, setCategory] = useState<PrayerCategory>('moi');

  const liste = prayers.filter((p) => (onglet === 'cours' ? !p.answered : p.answered));
  const inputStyle = [styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surface }];

  const enregistrer = () => {
    if (!title.trim()) return;
    add({ title: title.trim(), details: details.trim(), category });
    setTitle('');
    setDetails('');
    setAjout(false);
    setOnglet('cours');
  };

  return (
    <Screen>
      <T variant="title">Carnet de prière</T>
      <T variant="muted">Garde tes sujets de prière et note les réponses de Dieu. Tout reste sur ton téléphone.</T>

      {ajout ? (
        <Card>
          <T variant="heading">Nouveau sujet</T>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Pour quoi veux-tu prier ?"
            placeholderTextColor={theme.textMuted}
            style={inputStyle}
          />
          <TextInput
            value={details}
            onChangeText={setDetails}
            placeholder="Détails (facultatif)"
            placeholderTextColor={theme.textMuted}
            multiline
            style={[inputStyle, styles.multi]}
          />
          <Row>
            {(Object.keys(CATEGORIES) as PrayerCategory[]).map((c) => (
              <Chip
                key={c}
                label={`${CATEGORIES[c].emoji} ${CATEGORIES[c].label}`}
                selected={category === c}
                onPress={() => setCategory(c)}
              />
            ))}
          </Row>
          <Row gap={10}>
            <Button title="Annuler" kind="ghost" onPress={() => setAjout(false)} />
            <Button title="Ajouter" onPress={enregistrer} disabled={!title.trim()} style={styles.flex} />
          </Row>
        </Card>
      ) : (
        <Button title="＋ Ajouter un sujet de prière" onPress={() => setAjout(true)} />
      )}

      <Row>
        <Chip label={`En cours (${prayers.filter((p) => !p.answered).length})`} selected={onglet === 'cours'} onPress={() => setOnglet('cours')} />
        <Chip
          label={`Exaucées ✨ (${prayers.filter((p) => p.answered).length})`}
          selected={onglet === 'exaucees'}
          onPress={() => setOnglet('exaucees')}
        />
      </Row>

      {liste.length === 0 && (
        <T variant="muted" style={styles.empty}>
          {onglet === 'cours'
            ? 'Aucun sujet pour l’instant. « Ne vous inquiétez de rien ; mais en toute chose faites connaître vos besoins à Dieu. » (Philippiens 4:6)'
            : 'Quand Dieu répond à une prière, marque-la « Exaucée » : tu garderas la trace de sa fidélité.'}
        </T>
      )}
      {liste.map((p) => (
        <PrayerCard key={p.id} prayer={p} />
      ))}
      {onglet === 'cours' && liste.length > 0 && (
        <SectionTitle>Touche « J’ai prié » chaque fois que tu pries pour un sujet</SectionTitle>
      )}
    </Screen>
  );
}

function PrayerCard({ prayer }: { prayer: Prayer }) {
  const theme = useTheme();
  const { update, remove, prayed } = usePrayers();
  const [temoigner, setTemoigner] = useState(false);
  const [testimony, setTestimony] = useState(prayer.testimony ?? '');
  const cat = CATEGORIES[prayer.category];

  const supprimer = () =>
    Alert.alert('Supprimer ce sujet ?', prayer.title, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => remove(prayer.id) },
    ]);

  return (
    <Card>
      <T variant="small">
        {cat.emoji} {cat.label} · depuis le {formatDate(prayer.createdAt)}
      </T>
      <T variant="heading">{prayer.title}</T>
      {!!prayer.details && <T variant="muted">{prayer.details}</T>}

      {prayer.answered ? (
        <View style={[styles.answered, { backgroundColor: theme.surfaceAlt }]}>
          <T style={{ color: theme.success, fontWeight: '800' }}>
            ✨ Exaucée le {prayer.answeredAt ? formatDate(prayer.answeredAt) : ''}
          </T>
          {!!prayer.testimony && <T>{prayer.testimony}</T>}
        </View>
      ) : temoigner ? (
        <View style={styles.gap}>
          <TextInput
            value={testimony}
            onChangeText={setTestimony}
            multiline
            autoFocus
            placeholder="Raconte comment Dieu a répondu (facultatif)"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, styles.multi, { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }]}
          />
          <Row gap={10}>
            <Button title="Annuler" kind="ghost" onPress={() => setTemoigner(false)} />
            <Button
              title="Marquer exaucée ✨"
              style={styles.flex}
              onPress={() => update(prayer.id, { answered: true, answeredAt: new Date().toISOString(), testimony: testimony.trim() })}
            />
          </Row>
        </View>
      ) : (
        <Row gap={8}>
          <Chip label={`🙏 J’ai prié${prayer.prayedCount ? ` (${prayer.prayedCount})` : ''}`} onPress={() => prayed(prayer.id)} />
          <Chip label="✨ Exaucée" onPress={() => setTemoigner(true)} />
          <Chip label="🗑️" onPress={supprimer} />
        </Row>
      )}
      {prayer.answered && (
        <Row gap={8}>
          <Chip label="Remettre en cours" onPress={() => update(prayer.id, { answered: false, answeredAt: undefined })} />
          <Chip label="🗑️" onPress={supprimer} />
        </Row>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 10 },
  input: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  multi: { minHeight: 80, textAlignVertical: 'top' },
  empty: { textAlign: 'center', marginVertical: 24, fontStyle: 'italic' },
  answered: { borderRadius: 14, padding: 12, gap: 6 },
});
