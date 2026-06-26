/**
 * OmniGuard Design System — Theme Tokens
 * 
 * Dark-first design with emergency red accent (#E53E3E).
 * All color values, typography scales, spacing, and elevation tokens.
 */

export const Colors = {
  dark: {
    // Backgrounds
    background: '#0F1419',
    surface: '#1A1F25',
    surfaceElevated: '#222830',
    surfaceOverlay: 'rgba(15, 20, 25, 0.85)',

    // Text
    text: '#FFFFFF',
    textSecondary: '#8B949E',
    textTertiary: '#6E7681',
    textInverse: '#0F1419',

    // Brand & Status
    primary: '#E53E3E',       // Emergency red
    primaryLight: '#FC5656',
    primaryDark: '#C53030',
    safe: '#22C55E',          // Safe green
    safeLight: '#4ADE80',
    safeDark: '#16A34A',
    warning: '#F59E0B',       // Warning amber
    warningLight: '#FBBF24',
    info: '#3B82F6',          // Info blue
    infoLight: '#60A5FA',

    // Risk levels
    riskLow: '#22C55E',
    riskMedium: '#F59E0B',
    riskHigh: '#EF4444',
    riskCritical: '#DC2626',

    // UI Elements
    border: '#30363D',
    borderFocus: '#E53E3E',
    divider: '#21262D',
    cardBackground: '#161B22',
    inputBackground: '#1A1F25',
    tabBar: '#161B22',
    tabBarActive: '#E53E3E',
    tabBarInactive: '#6E7681',

    // Overlays
    overlay: 'rgba(0, 0, 0, 0.6)',
    shimmer: '#2A2F35',
  },

  light: {
    background: '#FFFFFF',
    surface: '#F6F8FA',
    surfaceElevated: '#FFFFFF',
    surfaceOverlay: 'rgba(255, 255, 255, 0.85)',

    text: '#1F2937',
    textSecondary: '#6B7280',
    textTertiary: '#9CA3AF',
    textInverse: '#FFFFFF',

    primary: '#DC2626',
    primaryLight: '#EF4444',
    primaryDark: '#B91C1C',
    safe: '#16A34A',
    safeLight: '#22C55E',
    safeDark: '#15803D',
    warning: '#D97706',
    warningLight: '#F59E0B',
    info: '#2563EB',
    infoLight: '#3B82F6',

    riskLow: '#16A34A',
    riskMedium: '#D97706',
    riskHigh: '#DC2626',
    riskCritical: '#B91C1C',

    border: '#D1D5DB',
    borderFocus: '#DC2626',
    divider: '#E5E7EB',
    cardBackground: '#FFFFFF',
    inputBackground: '#F3F4F6',
    tabBar: '#FFFFFF',
    tabBarActive: '#DC2626',
    tabBarInactive: '#9CA3AF',

    overlay: 'rgba(0, 0, 0, 0.4)',
    shimmer: '#E5E7EB',
  },
} as const;

export const Typography = {
  sizes: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
  },
  weights: {
    normal: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extrabold: '800' as const,
  },
  lineHeights: {
    tight: 1.25,
    normal: 1.5,
    relaxed: 1.75,
  },
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
  '6xl': 64,
} as const;

export const BorderRadius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  '2xl': 28,
  full: 9999,
} as const;

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  }),
} as const;
