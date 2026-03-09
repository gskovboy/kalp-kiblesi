import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeName = 'zumrut' | 'kabe' | 'medine';

export interface ThemeColors {
  primary: string;
  primaryLight: string;
  primaryDark: string;
  primaryBg: string;
  gold: string;
  goldLight: string;
  goldDark: string;
  goldBg: string;
  background: string;
  cream: string;
  card: string;
  text: string;
  textLight: string;
  textMuted: string;
  textInverse: string;
  border: string;
  divider: string;
  shadow: string;
  overlay: string;
  success: string;
  error: string;
  warning: string;
  info: string;
  green50: string;
  green100: string;
  green200: string;
  amber50: string;
  amber100: string;
}

export interface AppTheme {
  name: ThemeName;
  label: string;
  description: string;
  emoji: string;
  isPremium: boolean;
  preview: string[];
  colors: ThemeColors;
}

const THEME_KEY = '@nuryolu_theme';
const THEME_KEY_OLD = '@islamimate_theme';

export const THEMES: Record<ThemeName, AppTheme> = {
  zumrut: {
    name: 'zumrut',
    label: 'Zümrüt',
    description: 'Klasik zümrüt yeşil ve altın',
    emoji: '💚',
    isPremium: false,
    preview: ['#1B6B4A', '#C9A84C', '#F8F5ED'],
    colors: {
      primary: '#1B6B4A',
      primaryLight: '#2D9B6A',
      primaryDark: '#0D3D2A',
      primaryBg: '#E8F5EE',
      gold: '#C9A84C',
      goldLight: '#E8C97B',
      goldDark: '#A07830',
      goldBg: '#FBF4E3',
      background: '#F8F5ED',
      cream: '#FFFBF0',
      card: '#FFFFFF',
      text: '#1C2B2B',
      textLight: '#3A5050',
      textMuted: '#7A9090',
      textInverse: '#FFFFFF',
      border: '#E4DDD0',
      divider: '#EDE8E0',
      shadow: 'rgba(0,0,0,0.08)',
      overlay: 'rgba(0,0,0,0.5)',
      success: '#2D9B6A',
      error: '#D94F4F',
      warning: '#E89B2D',
      info: '#3A7BD5',
      green50: '#E8F5EE',
      green100: '#C8E9D8',
      green200: '#96D4B4',
      amber50: '#FBF4E3',
      amber100: '#F3E2C0',
    },
  },
  kabe: {
    name: 'kabe',
    label: 'Kabe',
    description: 'Premium koyu tema, altın vurgular',
    emoji: '🕋',
    isPremium: true,
    preview: ['#0D1117', '#C9A84C', '#1A1F2E'],
    colors: {
      primary: '#C9A84C',
      primaryLight: '#E8C97B',
      primaryDark: '#A07830',
      primaryBg: '#1F1A08',
      gold: '#F0D080',
      goldLight: '#F8E8B0',
      goldDark: '#C9A84C',
      goldBg: '#1A1408',
      background: '#0D1117',
      cream: '#111318',
      card: '#1A1F2E',
      text: '#E8DFD0',
      textLight: '#C0B8A8',
      textMuted: '#8A8070',
      textInverse: '#0D1117',
      border: '#2E2820',
      divider: '#1E1C18',
      shadow: 'rgba(0,0,0,0.5)',
      overlay: 'rgba(0,0,0,0.7)',
      success: '#4CAF50',
      error: '#EF5350',
      warning: '#F0A030',
      info: '#42A5F5',
      green50: '#1A1408',
      green100: '#252010',
      green200: '#303018',
      amber50: '#1A1408',
      amber100: '#252010',
    },
  },
  medine: {
    name: 'medine',
    label: 'Medine',
    description: 'Huzur dolu açık mavi ve krem',
    emoji: '🕌',
    isPremium: true,
    preview: ['#2176AE', '#B8860B', '#EEF4FB'],
    colors: {
      primary: '#2176AE',
      primaryLight: '#3A96D4',
      primaryDark: '#14567E',
      primaryBg: '#E0EEF8',
      gold: '#B8860B',
      goldLight: '#D4A832',
      goldDark: '#8B6408',
      goldBg: '#FFF8E7',
      background: '#EEF4FB',
      cream: '#F7FBFF',
      card: '#FFFFFF',
      text: '#1A2744',
      textLight: '#2C4070',
      textMuted: '#6B80A8',
      textInverse: '#FFFFFF',
      border: '#C8D8F0',
      divider: '#D8E8F8',
      shadow: 'rgba(33,118,174,0.10)',
      overlay: 'rgba(0,0,0,0.5)',
      success: '#2D9B6A',
      error: '#D94F4F',
      warning: '#E89B2D',
      info: '#2176AE',
      green50: '#E0EEF8',
      green100: '#C0DDF0',
      green200: '#90C0E0',
      amber50: '#FFF8E7',
      amber100: '#FFF0C8',
    },
  },
};

interface ThemeContextValue {
  theme: AppTheme;
  themeName: ThemeName;
  setTheme: (name: ThemeName) => Promise<void>;
  C: ThemeColors;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: THEMES.zumrut,
  themeName: 'zumrut',
  setTheme: async () => {},
  C: THEMES.zumrut.colors,
  isDark: false,
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeName, setThemeName] = useState<ThemeName>('zumrut');

  useEffect(() => {
    (async () => {
      let saved = await AsyncStorage.getItem(THEME_KEY);
      if (!saved) saved = await AsyncStorage.getItem(THEME_KEY_OLD);
      if (saved === 'zumrut' || saved === 'kabe' || saved === 'medine') {
        setThemeName(saved);
      }
    })();
  }, []);

  const setTheme = async (name: ThemeName) => {
    setThemeName(name);
    await AsyncStorage.setItem(THEME_KEY, name);
  };

  const theme = THEMES[themeName];
  const isDark = themeName === 'kabe';

  return (
    <ThemeContext.Provider value={{ theme, themeName, setTheme, C: theme.colors, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
