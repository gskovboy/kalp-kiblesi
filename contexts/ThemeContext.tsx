import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeName = 'light' | 'dark';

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
  colors: ThemeColors;
}

const THEME_KEY = '@nuryolu_theme';
const THEME_KEY_OLD = '@islamimate_theme';

export const THEMES: Record<ThemeName, AppTheme> = {
  light: {
    name: 'light',
    label: 'Açık Tema',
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
  dark: {
    name: 'dark',
    label: 'Koyu Tema',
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
};

interface ThemeContextValue {
  theme: AppTheme;
  themeName: ThemeName;
  setTheme: (name: ThemeName) => Promise<void>;
  toggleTheme: () => Promise<void>;
  resetTheme: () => Promise<void>;
  C: ThemeColors;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: THEMES.light,
  themeName: 'light',
  setTheme: async () => {},
  toggleTheme: async () => {},
  resetTheme: async () => {},
  C: THEMES.light.colors,
  isDark: false,
});

function normalizeSavedTheme(saved: string | null): ThemeName {
  if (saved === 'dark' || saved === 'kabe') return 'dark';
  return 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeName, setThemeName] = useState<ThemeName>('light');

  useEffect(() => {
    (async () => {
      let saved = await AsyncStorage.getItem(THEME_KEY);
      if (!saved) saved = await AsyncStorage.getItem(THEME_KEY_OLD);
      if (saved) {
        setThemeName(normalizeSavedTheme(saved));
      }
    })();
  }, []);

  const setTheme = async (name: ThemeName) => {
    setThemeName(name);
    await AsyncStorage.setItem(THEME_KEY, name);
  };

  const toggleTheme = async () => {
    await setTheme(themeName === 'dark' ? 'light' : 'dark');
  };

  const resetTheme = async () => {
    setThemeName('light');
    await AsyncStorage.multiRemove([THEME_KEY, THEME_KEY_OLD]).catch(() => {});
  };

  const theme = THEMES[themeName];
  const isDark = themeName === 'dark';

  return (
    <ThemeContext.Provider
      value={{ theme, themeName, setTheme, toggleTheme, resetTheme, C: theme.colors, isDark }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
