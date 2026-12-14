import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useAuraTypography } from '@/theme/FontContext';
import { colors, radii, spacing, touchTargets } from '@/theme/tokens';

export type AuraButtonVariant = 'primary' | 'secondary' | 'chip' | 'destructive';

export interface AuraButtonProps {
  label: string;
  onPress?: () => void;
  variant?: AuraButtonVariant;
  selected?: boolean;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

export function AuraButton({
  label,
  onPress,
  variant = 'primary',
  selected = false,
  disabled = false,
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  style,
  textStyle,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: AuraButtonProps): React.ReactElement {
  const labelTypography = useAuraTypography('labelLg');
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) {
          setReduceMotion(Boolean(enabled));
        }
      })
      .catch(() => undefined);

    return () => {
      mounted = false;
    };
  }, []);

  const isDisabled = disabled || loading;

  const getContainerVariantStyle = (pressed: boolean): ViewStyle => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: pressed
            ? colors.light.primaryContainer
            : colors.light.primary,
          borderColor: colors.light.primary,
          borderWidth: 1,
          borderRadius: radii.md,
        };
      case 'secondary':
        return {
          backgroundColor: pressed
            ? colors.pastel.rose
            : colors.pastel.roseSoft,
          borderColor: colors.light.outlineVariant,
          borderWidth: 1,
          borderRadius: radii.md,
        };
      case 'chip':
        return {
          backgroundColor: selected
            ? colors.pastel.lavenderSoft
            : pressed
              ? colors.light.surfaceContainerLow
              : colors.light.surfaceContainerLowest,
          borderColor: selected
            ? colors.light.primary
            : colors.light.outlineVariant,
          borderWidth: 1,
          borderRadius: radii.full,
        };
      case 'destructive':
        return {
          backgroundColor: colors.semantic.errorContainer,
          borderColor: colors.semantic.errorContainer,
          borderWidth: 1,
          borderRadius: radii.md,
        };
    }
  };

  const getTextColor = (): string => {
    switch (variant) {
      case 'primary':
        return colors.light.onPrimary;
      case 'secondary':
        return colors.light.primary;
      case 'chip':
        return selected ? colors.light.primary : colors.light.onSurfaceVariant;
      case 'destructive':
        return colors.semantic.onErrorContainer;
    }
  };

  const textColor = getTextColor();

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{
        disabled: isDisabled,
        selected: variant === 'chip' ? selected : undefined,
        busy: loading,
      }}
      style={({ pressed }) => [
        styles.base,
        variant === 'chip' ? styles.chipPadding : styles.buttonPadding,
        fullWidth && styles.fullWidth,
        getContainerVariantStyle(pressed && !isDisabled),
        pressed && !isDisabled && !reduceMotion && styles.pressedScale,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <View style={styles.content}>
          {leftIcon ? <View style={styles.iconLeft}>{leftIcon}</View> : null}
          <Text
            numberOfLines={1}
            style={[labelTypography, { color: textColor }, textStyle]}
          >
            {label}
          </Text>
          {rightIcon ? <View style={styles.iconRight}>{rightIcon}</View> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touchTargets.buttonMinHeight,
    minWidth: touchTargets.buttonMinHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPadding: {
    paddingHorizontal: spacing.gutterMd,
    paddingVertical: spacing.gutterSm + 2,
  },
  chipPadding: {
    paddingHorizontal: spacing.gutterMd,
    paddingVertical: spacing.gutterSm,
  },
  fullWidth: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconLeft: {
    marginRight: spacing.gutterSm,
  },
  iconRight: {
    marginLeft: spacing.gutterSm,
  },
  pressedScale: {
    transform: [{ scale: 0.98 }],
  },
  disabled: {
    opacity: 0.55,
  },
});
