export const colors = {
  primary: '#2563EB',
  primaryDark: '#1E3A8A',
  primaryMuted: '#DBEAFE',
  primaryLight: '#60A5FA',
  primarySoft: 'rgba(37, 99, 235, 0.12)',
  secondary: '#7C3AED',
  accent: '#F97316',
  success: '#16A34A',
  successSoft: 'rgba(22, 163, 74, 0.12)',
  danger: '#DC2626',
  dangerSoft: 'rgba(220, 38, 38, 0.12)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
  info: '#0EA5E9',
  infoSoft: 'rgba(14, 165, 233, 0.12)',
  text: '#0F172A',
  textSecondary: '#334155',
  textMuted: '#64748B',
  textOnPrimary: '#FFFFFF',
  background: '#F6F8FC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5FA',
  surfaceElevated: '#EEF2FF',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  overlay: 'rgba(15, 23, 42, 0.45)',
};

export const gradients = {
  primary: ['#2563EB', '#7C3AED'],
  accent: ['#F97316', '#FB923C'],
  subtle: ['rgba(255,255,255,0.95)', 'rgba(248,250,252,0.85)'],
};

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
};

export const radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
};

export const typography = {
  fontFamily: 'System',
  display: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '700',
    color: colors.text,
  },
  heading: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700',
    color: colors.text,
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600',
    color: colors.text,
  },
  subtitle: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
    color: colors.text,
  },
  bodySmall: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
    color: colors.textSecondary,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: colors.textMuted,
  },
  overline: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
};

export const elevation = {
  subtle: {
    shadowColor: 'rgba(15, 23, 42, 0.12)',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 2,
  },
  medium: {
    shadowColor: 'rgba(15, 23, 42, 0.16)',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 4,
  },
  strong: {
    shadowColor: 'rgba(15, 23, 42, 0.2)',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 8,
  },
};

export const feedback = {
  focusRing: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  focusOutline: {
    borderWidth: 1,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
};

const theme = {
  colors,
  gradients,
  spacing,
  radii,
  typography,
  elevation,
  feedback,
};

export default theme;
