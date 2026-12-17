/** Les trois ambiances de lecture de Parolia : Clair, Sépia (papier) et Sombre (noir OLED). */
export type ThemeName = 'clair' | 'sepia' | 'sombre';

export type Theme = {
  name: ThemeName;
  dark: boolean;
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  accent: string;
  border: string;
  danger: string;
  success: string;
};

export const Themes: Record<ThemeName, Theme> = {
  clair: {
    name: 'clair',
    dark: false,
    background: '#F4F7FC',
    surface: '#FFFFFF',
    surfaceAlt: '#E8EEFB',
    text: '#14213D',
    textMuted: '#5A6785',
    primary: '#1F4FD1',
    onPrimary: '#FFFFFF',
    accent: '#E8A33D',
    border: '#DCE3F2',
    danger: '#D13B3B',
    success: '#2E8B57',
  },
  sepia: {
    name: 'sepia',
    dark: false,
    background: '#F4ECD8',
    surface: '#FBF5E6',
    surfaceAlt: '#EADFC4',
    text: '#3B2F22',
    textMuted: '#7A6A55',
    primary: '#8A5A2B',
    onPrimary: '#FFFFFF',
    accent: '#B5822F',
    border: '#DDCFAE',
    danger: '#B03A2E',
    success: '#4F7A3A',
  },
  sombre: {
    name: 'sombre',
    dark: true,
    background: '#000000',
    surface: '#0F1115',
    surfaceAlt: '#1A1E26',
    text: '#E9ECF2',
    textMuted: '#8D96A8',
    primary: '#7FA2FF',
    onPrimary: '#000000',
    accent: '#F0B860',
    border: '#22262F',
    danger: '#FF6B6B',
    success: '#5FC48A',
  },
};

/** Couleurs de surlignage (fond du verset). */
export const Highlights = {
  jaune: { label: 'Jaune', light: '#FFF1A8', dark: '#5A4E12' },
  vert: { label: 'Vert', light: '#C9F2D0', dark: '#1D4A2A' },
  bleu: { label: 'Bleu', light: '#CFE2FF', dark: '#1D3458' },
  rose: { label: 'Rose', light: '#FFD6E5', dark: '#5A1F36' },
  violet: { label: 'Violet', light: '#E4D7FF', dark: '#3A2766' },
} as const;

export type HighlightColor = keyof typeof Highlights;

export const Fonts = {
  serif: 'serif',
  sans: undefined as string | undefined,
};

export const MaxContentWidth = 760;
