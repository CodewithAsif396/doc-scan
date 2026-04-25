export const Colors = {
  // Primary brand
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primaryLight: '#3B82F6',
  primaryGhost: 'rgba(37,99,235,0.12)',

  // Accent
  accent: '#06B6D4',
  accentDark: '#0891B2',

  // Success / Warning / Error
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',

  // Backgrounds
  background: '#0F172A',
  surface: '#1E293B',
  surfaceElevated: '#263348',
  card: '#1E293B',

  // Text
  textPrimary: '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textOnPrimary: '#FFFFFF',

  // Borders
  border: '#334155',
  borderLight: '#1E293B',

  // Filters
  filterBW: '#F8FAFC',
  filterGray: '#94A3B8',
  filterMagic: '#A78BFA',
  filterSharpen: '#FCD34D',
  filterColor: '#34D399',

  // Gradients (as arrays for LinearGradient)
  gradientPrimary: ['#2563EB', '#06B6D4'] as string[],
  gradientDark: ['#0F172A', '#1E293B'] as string[],
  gradientCard: ['#1E293B', '#263348'] as string[],
};

export type ColorKey = keyof typeof Colors;
