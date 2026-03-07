export const Colors = {
  // Primary - Emerald Green
  primary: '#1B6B4A',
  primaryLight: '#2D9B6A',
  primaryDark: '#0D3D2A',
  primaryBg: '#E8F5EE',

  // Gold accents
  gold: '#C9A84C',
  goldLight: '#E8C97B',
  goldDark: '#A07830',
  goldBg: '#FBF4E3',

  // Backgrounds
  background: '#F8F5ED',
  cream: '#FFFBF0',
  card: '#FFFFFF',

  // Text
  text: '#1C2B2B',
  textLight: '#3A5050',
  textMuted: '#7A9090',
  textInverse: '#FFFFFF',

  // UI
  border: '#E4DDD0',
  divider: '#EDE8E0',
  shadow: 'rgba(0,0,0,0.08)',
  overlay: 'rgba(0,0,0,0.5)',

  // States
  success: '#2D9B6A',
  error: '#D94F4F',
  warning: '#E89B2D',
  info: '#3A7BD5',

  // Misc
  green50: '#E8F5EE',
  green100: '#C8E9D8',
  green200: '#96D4B4',
  amber50: '#FBF4E3',
  amber100: '#F3E2C0',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
};

export const Typography = {
  h1: { fontSize: 28, fontWeight: '700' as const, color: Colors.text },
  h2: { fontSize: 22, fontWeight: '700' as const, color: Colors.text },
  h3: { fontSize: 18, fontWeight: '600' as const, color: Colors.text },
  h4: { fontSize: 16, fontWeight: '600' as const, color: Colors.text },
  body: { fontSize: 15, fontWeight: '400' as const, color: Colors.text },
  bodySmall: { fontSize: 13, fontWeight: '400' as const, color: Colors.textLight },
  caption: { fontSize: 11, fontWeight: '400' as const, color: Colors.textMuted },
  label: { fontSize: 12, fontWeight: '600' as const, color: Colors.textMuted },
};

export const Shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
};
