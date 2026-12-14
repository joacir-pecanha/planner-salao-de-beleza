import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type AccessibilityRole,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, radii, spacing, touchTargets } from '@/theme/tokens';

export type AuraCardVariant = 'elevated' | 'tonal' | 'block';

export interface AuraCardProps {
  children: React.ReactNode;
  variant?: AuraCardVariant;
  onPress?: () => void;
  disabled?: boolean;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

const VARIANT_BACKGROUND: Record<AuraCardVariant, string> = {
  elevated: colors.light.surfaceContainerLowest,
  tonal: colors.light.surfaceContainerLow,
  block: colors.pastel.blushSoft,
};

export function AuraCard({
  children,
  variant = 'elevated',
  onPress,
  disabled = false,
  padded = true,
  style,
  accessibilityRole,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: AuraCardProps): React.ReactElement {
  const baseStyle: ViewStyle = {
    backgroundColor: VARIANT_BACKGROUND[variant],
  };

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        onPress={onPress}
        disabled={disabled}
        accessibilityRole={accessibilityRole ?? 'button'}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          styles.card,
          styles.interactive,
          baseStyle,
          padded && styles.padded,
          pressed && !disabled && styles.pressed,
          disabled && styles.disabled,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View
      testID={testID}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      style={[styles.card, baseStyle, padded && styles.padded, style]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.light.outlineVariant,
  },
  interactive: {
    minHeight: touchTargets.buttonMinHeight,
  },
  padded: {
    padding: spacing.gutterMd,
  },
  pressed: {
    opacity: 0.92,
    backgroundColor: colors.light.surfaceContainerLow,
  },
  disabled: {
    opacity: 0.55,
  },
});
