import {
  colors,
  dayAbbreviations,
  fontFallbacks,
  fontFamilies,
  getTypographyStyle,
  radii,
  resolveFontFamily,
  resolveFontReadyState,
  serviceCategories,
  spacing,
  statusBadgeTokens,
  tabularNumsTextStyle,
  touchTargets,
  typography,
  type AppointmentBadgeStatus,
} from '@/theme/tokens';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const value = parseInt(clean, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function relativeLuminance(hex: string): number {
  const channels = hexToRgb(hex).map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.03928
      ? srgb / 12.92
      : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Aura Planner Design System tokens', () => {
  it('matches exact light, pantone, pastel, semantic and dark hex values from specs/01-design-system.md', () => {
    expect(colors.light.background).toBe('#FFF7FC');
    expect(colors.light.surface).toBe('#FFF7FC');
    expect(colors.light.primary).toBe('#8D31A8');
    expect(colors.light.onPrimary).toBe('#FFFFFF');
    expect(colors.light.primaryContainer).toBe('#A94CC3');
    expect(colors.light.surfaceContainerLowest).toBe('#FFFFFF');
    expect(colors.light.surfaceContainerLow).toBe('#FDF0FD');
    expect(colors.light.surfaceContainer).toBe('#F7EAF7');
    expect(colors.light.surfaceContainerHigh).toBe('#F1E4F1');
    expect(colors.light.surfaceContainerHighest).toBe('#EBDFEC');
    expect(colors.light.outlineVariant).toBe('#D3C1D2');
    expect(colors.light.outline).toBe('#817381');
    expect(colors.light.ink).toBe('#201922');
    expect(colors.light.onSurfaceVariant).toBe('#4F4350');

    expect(colors.pantone).toEqual({
      orchid: '#AC4FC6',
      mauve: '#B87BA1',
      potpourri: '#DEC4C6',
    });

    expect(colors.pastel).toEqual({
      lavender: '#FCD7FF',
      lavenderSoft: '#FFEBFE',
      rose: '#FFD8ED',
      roseSoft: '#FFECF4',
      blush: '#F7DCDE',
      blushSoft: '#FFECED',
    });

    expect(colors.semantic).toEqual({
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
    });

    expect(colors.dark.background).toBe('#17111A');
    expect(colors.dark.primary).toBe('#F2AFFF');
    expect(colors.dark.onSurface).toBe('#EBDFEC');
  });

  it('satisfies WCAG AA contrast (>= 4.5:1) for primary text and status surfaces', () => {
    const pairs: Array<[string, string]> = [
      [colors.light.ink, colors.light.background],
      [colors.light.ink, colors.light.surfaceContainerLowest],
      [colors.light.onSurfaceVariant, colors.light.surfaceContainerLow],
      [colors.light.onPrimary, colors.light.primary],
      [colors.light.primary, colors.pastel.lavenderSoft],
      [colors.semantic.onSuccessContainer, colors.semantic.successContainer],
      [colors.semantic.onWarningContainer, colors.semantic.warningContainer],
      [colors.semantic.onErrorContainer, colors.semantic.errorContainer],
    ];

    for (const [fg, bg] of pairs) {
      expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('configures Spline Sans Mono with tabular-nums for times and BRL values (RT-02)', () => {
    expect(typography.monoMd.fontFamily).toBe(fontFamilies.monoMedium);
    expect(typography.monoMd.fontVariant).toEqual(['tabular-nums']);
    expect(tabularNumsTextStyle.fontVariant).toEqual(['tabular-nums']);
    expect(typography.bodyLg.fontFamily).toBe(fontFamilies.body);
    expect(typography.headlineLg.fontFamily).toBe(fontFamilies.headingSemiBold);
  });

  it('enforces minimum accessible touch targets and layout geometry (RT-03)', () => {
    expect(touchTargets.buttonMinHeight).toBeGreaterThanOrEqual(44);
    expect(touchTargets.tabBarItemMinHeight).toBeGreaterThanOrEqual(48);
    expect(touchTargets.tabBarItemMinWidth).toBeGreaterThanOrEqual(48);
    expect(radii).toEqual({
      sm: 8,
      md: 12,
      default: 12,
      lg: 16,
      xl: 24,
      full: 9999,
    });
    expect(spacing.pageMargin).toBe(16);
  });

  it('maps all 6 appointment status badges with salon terminology and no legacy consultancy terms (CA-02, CA-04)', () => {
    const expectedStatuses: AppointmentBadgeStatus[] = [
      'SCHEDULED',
      'CONFIRMED',
      'COMPLETED',
      'NO_SHOW',
      'CANCELLED',
      'BLOCK',
    ];

    expect(Object.keys(statusBadgeTokens)).toEqual(expectedStatuses);
    expect(statusBadgeTokens.BLOCK.borderColor).toBe('#D3C1D2');

    const serialized = JSON.stringify({
      statusBadgeTokens,
      dayAbbreviations,
      serviceCategories,
    }).toLowerCase();

    expect(serialized).not.toContain('consultoria');
    expect(serialized).not.toContain('ticket');
    expect(serialized).not.toContain('online');
  });

  it('resolves safe system font fallbacks when font loading fails or times out (EX-01)', () => {
    expect(
      resolveFontReadyState({
        fontsLoaded: false,
        fontError: null,
        timedOut: false,
      })
    ).toEqual({ isReady: false, usingFallback: false });

    expect(
      resolveFontReadyState({
        fontsLoaded: true,
        fontError: null,
        timedOut: false,
      })
    ).toEqual({ isReady: true, usingFallback: false });

    expect(
      resolveFontReadyState({
        fontsLoaded: false,
        fontError: new Error('Headless font load failure'),
        timedOut: false,
      })
    ).toEqual({ isReady: true, usingFallback: true });

    expect(
      resolveFontReadyState({
        fontsLoaded: false,
        fontError: null,
        timedOut: true,
      })
    ).toEqual({ isReady: true, usingFallback: true });

    expect(resolveFontFamily('body', true)).toBe(fontFallbacks.body);
    expect(getTypographyStyle('monoMd', true).fontFamily).toBe(
      fontFallbacks.monoMedium
    );
    expect(getTypographyStyle('monoMd', true).fontVariant).toEqual([
      'tabular-nums',
    ]);
  });
});
