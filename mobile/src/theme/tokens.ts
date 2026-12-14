import { Platform, type TextStyle } from 'react-native';

/**
 * Design System tokens for Aura Planner (specs/01-design-system.md).
 * All hex values, typography scales, spacing, radii and status semantics
 * follow the beauty & aesthetics studio specification.
 */

export const colors = {
  pantone: {
    orchid: '#AC4FC6',
    mauve: '#B87BA1',
    potpourri: '#DEC4C6',
  },
  pastel: {
    lavender: '#FCD7FF',
    lavenderSoft: '#FFEBFE',
    rose: '#FFD8ED',
    roseSoft: '#FFECF4',
    blush: '#F7DCDE',
    blushSoft: '#FFECED',
  },
  semantic: {
    success: '#2E7D5B',
    onSuccess: '#FFFFFF',
    successContainer: '#D9F2E6',
    onSuccessContainer: '#134730',
    warning: '#A15C07',
    onWarning: '#FFFFFF',
    warningContainer: '#FDE8CC',
    onWarningContainer: '#5C3302',
    error: '#BA1A1A',
    onError: '#FFFFFF',
    errorContainer: '#FFDAD6',
    onErrorContainer: '#93000A',
  },
  light: {
    primary: '#8D31A8',
    onPrimary: '#FFFFFF',
    primaryContainer: '#A94CC3',
    onPrimaryContainer: '#FFFBFF',
    secondary: '#834D70',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#FFBAE4',
    onSecondaryContainer: '#7C4669',
    tertiary: '#6B5759',
    onTertiary: '#FFFFFF',
    error: '#BA1A1A',
    onError: '#FFFFFF',
    errorContainer: '#FFDAD6',
    onErrorContainer: '#93000A',
    background: '#FFF7FC',
    surface: '#FFF7FC',
    onBackground: '#201922',
    onSurface: '#201922',
    ink: '#201922',
    surfaceContainerLowest: '#FFFFFF',
    surfaceContainerLow: '#FDF0FD',
    surfaceContainer: '#F7EAF7',
    surfaceContainerHigh: '#F1E4F1',
    surfaceContainerHighest: '#EBDFEC',
    surfaceVariant: '#EFDDEE',
    onSurfaceVariant: '#4F4350',
    outline: '#817381',
    outlineVariant: '#D3C1D2',
    inverseSurface: '#352E38',
  },
  dark: {
    primary: '#F2AFFF',
    onPrimary: '#55006C',
    primaryContainer: '#C96AE2',
    onPrimaryContainer: '#0F0016',
    secondary: '#F6B2DB',
    onSecondary: '#4E1F40',
    secondaryContainer: '#683557',
    onSecondaryContainer: '#E3A1C9',
    tertiary: '#DAC0C2',
    onTertiary: '#3D2C2E',
    error: '#FFB4AB',
    errorContainer: '#93000A',
    background: '#17111A',
    surface: '#17111A',
    onBackground: '#EBDFEC',
    onSurface: '#EBDFEC',
    surfaceContainerLowest: '#120C15',
    surfaceContainerLow: '#201922',
    surfaceContainer: '#241D26',
    surfaceContainerHigh: '#2E2831',
    surfaceContainerHighest: '#3A323C',
    surfaceVariant: '#4F4350',
    onSurfaceVariant: '#D3C1D2',
    outline: '#9B8C9B',
  },
} as const;

export type AppointmentBadgeStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'NO_SHOW'
  | 'CANCELLED'
  | 'BLOCK';

export interface StatusBadgeToken {
  label: string;
  backgroundColor: string;
  textColor: string;
  borderColor: string;
}

export const statusBadgeTokens: Record<AppointmentBadgeStatus, StatusBadgeToken> = {
  SCHEDULED: {
    label: 'Agendado',
    backgroundColor: colors.pastel.lavenderSoft,
    textColor: colors.light.primary,
    borderColor: 'transparent',
  },
  CONFIRMED: {
    label: 'Confirmado',
    backgroundColor: colors.semantic.successContainer,
    textColor: colors.semantic.onSuccessContainer,
    borderColor: 'transparent',
  },
  COMPLETED: {
    label: 'Concluído',
    backgroundColor: colors.light.surfaceContainerHigh,
    textColor: colors.light.onSurfaceVariant,
    borderColor: 'transparent',
  },
  NO_SHOW: {
    label: 'Não compareceu',
    backgroundColor: colors.semantic.warningContainer,
    textColor: colors.semantic.onWarningContainer,
    borderColor: 'transparent',
  },
  CANCELLED: {
    label: 'Cancelado',
    backgroundColor: colors.semantic.errorContainer,
    textColor: colors.semantic.onErrorContainer,
    borderColor: 'transparent',
  },
  BLOCK: {
    label: 'Bloqueio de horário',
    backgroundColor: colors.pastel.blushSoft,
    textColor: colors.light.tertiary,
    borderColor: colors.light.outlineVariant,
  },
};

export const fontFamilies = {
  headingRegular: 'InstrumentSans_400Regular',
  headingMedium: 'InstrumentSans_500Medium',
  headingSemiBold: 'InstrumentSans_600SemiBold',
  headingBold: 'InstrumentSans_700Bold',
  body: 'Alata_400Regular',
  monoRegular: 'SplineSansMono_400Regular',
  monoMedium: 'SplineSansMono_500Medium',
} as const;

export type FontFamilyKey = keyof typeof fontFamilies;

const SYSTEM_SANS_FALLBACK = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default: 'sans-serif',
});

const SYSTEM_MONO_FALLBACK = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export const fontFallbacks: Record<FontFamilyKey, string> = {
  headingRegular: SYSTEM_SANS_FALLBACK,
  headingMedium: SYSTEM_SANS_FALLBACK,
  headingSemiBold: SYSTEM_SANS_FALLBACK,
  headingBold: SYSTEM_SANS_FALLBACK,
  body: SYSTEM_SANS_FALLBACK,
  monoRegular: SYSTEM_MONO_FALLBACK,
  monoMedium: SYSTEM_MONO_FALLBACK,
};

export function resolveFontFamily(
  familyKey: FontFamilyKey,
  useSystemFallback = false
): string {
  return useSystemFallback ? fontFallbacks[familyKey] : fontFamilies[familyKey];
}

export interface FontReadyInput {
  fontsLoaded: boolean;
  fontError: Error | null;
  timedOut: boolean;
}

export interface FontReadyState {
  isReady: boolean;
  usingFallback: boolean;
}

/**
 * Prevents the Splash Screen from hanging if font loading fails in headless/test
 * environments or times out (EX-01).
 */
export function resolveFontReadyState({
  fontsLoaded,
  fontError,
  timedOut,
}: FontReadyInput): FontReadyState {
  if (fontsLoaded && !fontError) {
    return { isReady: true, usingFallback: false };
  }
  if (fontError !== null || timedOut) {
    return { isReady: true, usingFallback: true };
  }
  return { isReady: false, usingFallback: false };
}

export const tabularNumsTextStyle: TextStyle = {
  fontFamily: fontFamilies.monoMedium,
  fontVariant: ['tabular-nums'],
};

export const typography = {
  displayLgMobile: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  headlineLg: {
    fontFamily: fontFamilies.headingSemiBold,
    fontSize: 28,
    fontWeight: '600',
    lineHeight: 34,
    letterSpacing: -0.25,
  },
  headlineMd: {
    fontFamily: fontFamilies.headingSemiBold,
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 28,
    letterSpacing: -0.15,
  },
  titleLg: {
    fontFamily: fontFamilies.headingSemiBold,
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
    letterSpacing: 0,
  },
  titleMd: {
    fontFamily: fontFamilies.headingSemiBold,
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    letterSpacing: 0,
  },
  bodyLg: {
    fontFamily: fontFamilies.body,
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
    letterSpacing: 0,
  },
  bodyMd: {
    fontFamily: fontFamilies.body,
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  labelLg: {
    fontFamily: fontFamilies.headingSemiBold,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  labelSm: {
    fontFamily: fontFamilies.headingMedium,
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
    letterSpacing: 0.2,
  },
  monoMd: {
    fontFamily: fontFamilies.monoMedium,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    letterSpacing: 0,
    fontVariant: ['tabular-nums'],
  },
} satisfies Record<string, TextStyle>;

export type TypographyToken = keyof typeof typography;

const TYPOGRAPHY_FONT_KEY: Record<TypographyToken, FontFamilyKey> = {
  displayLgMobile: 'headingBold',
  headlineLg: 'headingSemiBold',
  headlineMd: 'headingSemiBold',
  titleLg: 'headingSemiBold',
  titleMd: 'headingSemiBold',
  bodyLg: 'body',
  bodyMd: 'body',
  labelLg: 'headingSemiBold',
  labelSm: 'headingMedium',
  monoMd: 'monoMedium',
};

export function getTypographyStyle(
  token: TypographyToken,
  useSystemFallback = false
): TextStyle {
  const base = typography[token];
  if (!useSystemFallback) {
    return base;
  }
  return {
    ...base,
    fontFamily: resolveFontFamily(TYPOGRAPHY_FONT_KEY[token], true),
  };
}

export const spacing = {
  gutterXs: 4,
  gutterSm: 8,
  gutterMd: 16,
  gutterLg: 24,
  gutterXl: 32,
  pageMargin: 16,
  section: 40,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  default: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const motion = {
  stateChangeMs: 120,
  surfaceEnterMs: 220,
  surfaceExitMs: 150,
} as const;

export const touchTargets = {
  buttonMinHeight: 44,
  tabBarItemMinHeight: 48,
  tabBarItemMinWidth: 48,
} as const;

export const dayAbbreviations = [
  'Dom',
  'Seg',
  'Ter',
  'Qua',
  'Qui',
  'Sex',
  'Sáb',
] as const;

export const serviceCategories = [
  'Cabelo',
  'Estética',
  'Unhas',
  'Sobrancelhas',
  'Depilação',
  'Outros',
] as const;

export type ServiceCategory = (typeof serviceCategories)[number];
