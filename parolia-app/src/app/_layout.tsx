import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { SettingsProvider, useSettings } from '@/core/settings';
import { PrayerProvider } from '@/features/prayer/prayer-store';
import { ReadingProvider } from '@/features/reader/reading-store';

SplashScreen.preventAutoHideAsync();

function Root() {
  const { theme, ready } = useSettings();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  const nav = theme.dark ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider
      value={{
        ...nav,
        colors: { ...nav.colors, background: theme.background, card: theme.surface, text: theme.text, primary: theme.primary, border: theme.border },
      }}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="lire/[livre]/[chapitre]" />
        <Stack.Screen name="temps-calme" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SettingsProvider>
      <ReadingProvider>
        <PrayerProvider>
          <Root />
        </PrayerProvider>
      </ReadingProvider>
    </SettingsProvider>
  );
}
