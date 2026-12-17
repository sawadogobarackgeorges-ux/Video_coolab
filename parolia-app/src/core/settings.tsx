import { createContext, use, useMemo, type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';

import { usePersistentState } from './storage';
import { Themes, type Theme, type ThemeName } from './theme';

export type Settings = {
  /** 'auto' suit le réglage du téléphone (clair ou sombre). */
  theme: ThemeName | 'auto';
  fontSize: number;
  lineHeight: number;
  /** Lecture pure : sans numéros de versets, comme un livre. */
  pureReading: boolean;
  firstName: string;
};

const DEFAULTS: Settings = { theme: 'auto', fontSize: 19, lineHeight: 1.6, pureReading: false, firstName: '' };

type SettingsContextValue = {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  theme: Theme;
  ready: boolean;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: PropsWithChildren) {
  const [settings, setSettings, ready] = usePersistentState<Settings>('reglages', DEFAULTS);
  const scheme = useColorScheme();
  const themeName: ThemeName = settings.theme === 'auto' ? (scheme === 'dark' ? 'sombre' : 'clair') : settings.theme;

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      update: (patch) => setSettings((prev) => ({ ...prev, ...patch })),
      theme: Themes[themeName],
      ready,
    }),
    [settings, setSettings, themeName, ready],
  );

  return <SettingsContext value={value}>{children}</SettingsContext>;
}

export function useSettings() {
  const ctx = use(SettingsContext);
  if (!ctx) throw new Error('useSettings doit être utilisé dans SettingsProvider');
  return ctx;
}

export function useTheme() {
  return useSettings().theme;
}
