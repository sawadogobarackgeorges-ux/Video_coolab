import { StyleSheet, TextInput } from 'react-native';

import { Button, Card, Chip, Row, Screen, SectionTitle, T } from '@/components/ui';
import { useSettings } from '@/core/settings';
import { isSupabaseConfigured } from '@/core/supabase';

/** Réglages : prénom, ambiance (clair, sépia, sombre OLED), texte, lecture pure. */
export default function Reglages() {
  const { settings, update, theme } = useSettings();

  return (
    <Screen>
      <T variant="title">Réglages</T>

      <SectionTitle>Mon prénom</SectionTitle>
      <TextInput
        value={settings.firstName}
        onChangeText={(firstName) => update({ firstName })}
        placeholder="Ton prénom"
        placeholderTextColor={theme.textMuted}
        style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surface }]}
      />

      <SectionTitle>Ambiance</SectionTitle>
      <Row>
        <Chip label="Automatique" selected={settings.theme === 'auto'} onPress={() => update({ theme: 'auto' })} />
        <Chip label="☀️ Clair" selected={settings.theme === 'clair'} onPress={() => update({ theme: 'clair' })} />
        <Chip label="📜 Sépia" selected={settings.theme === 'sepia'} onPress={() => update({ theme: 'sepia' })} />
        <Chip label="🌙 Sombre" selected={settings.theme === 'sombre'} onPress={() => update({ theme: 'sombre' })} />
      </Row>

      <SectionTitle>Lecture</SectionTitle>
      <Card>
        <T>Taille du texte : {settings.fontSize}</T>
        <Row gap={10}>
          <Button title="A−" kind="secondary" onPress={() => update({ fontSize: Math.max(14, settings.fontSize - 1) })} />
          <Button title="A+" kind="secondary" onPress={() => update({ fontSize: Math.min(34, settings.fontSize + 1) })} />
        </Row>
        <T style={{ fontFamily: 'serif', fontSize: settings.fontSize, lineHeight: settings.fontSize * settings.lineHeight }}>
          Au commencement, Dieu créa les cieux et la terre.
        </T>
        <T>Interligne</T>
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
        <Chip
          label={settings.pureReading ? '✓ Lecture pure (sans numéros)' : 'Lecture pure (sans numéros)'}
          selected={settings.pureReading}
          onPress={() => update({ pureReading: !settings.pureReading })}
        />
      </Card>

      <SectionTitle>Compte et communauté</SectionTitle>
      <Card>
        <T variant="muted">
          {isSupabaseConfigured
            ? 'Bientôt : crée ton compte pour retrouver tes notes partout, rejoindre un groupe de lecture et le mur de prière.'
            : 'Bientôt : comptes, groupes de lecture et mur de prière. En attendant, tout est gardé sur ce téléphone, même sans internet.'}
        </T>
      </Card>

      <T variant="small" style={styles.about}>
        Parolia 2 · Bible Louis Segond 1910 · créée par Sawadogo Barack
      </T>
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  about: { textAlign: 'center', marginTop: 16 },
});
