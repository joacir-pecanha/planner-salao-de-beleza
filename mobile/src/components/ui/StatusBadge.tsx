import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useAuraTypography } from '@/theme/FontContext';
import {
  colors,
  radii,
  spacing,
  statusBadgeTokens,
  type AppointmentBadgeStatus,
} from '@/theme/tokens';

export type StatusBadgeVariant = 'status' | 'category' | 'rose';

export interface StatusBadgeProps {
  status?: AppointmentBadgeStatus;
  label?: string;
  variant?: StatusBadgeVariant;
  mono?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  testID?: string;
}

export function StatusBadge({
  status,
  label,
  variant = status ? 'status' : 'category',
  mono = false,
  style,
  textStyle,
  accessibilityLabel,
  testID,
}: StatusBadgeProps): React.ReactElement {
  const labelTypography = useAuraTypography('labelSm');
  const monoTypography = useAuraTypography('monoMd');

  const statusToken = status ? statusBadgeTokens[status] : null;
  const resolvedLabel = label ?? statusToken?.label ?? '';

  const palette = statusToken
    ? {
        backgroundColor: statusToken.backgroundColor,
        color: statusToken.textColor,
        borderColor: statusToken.borderColor,
        hasBorder: statusToken.borderColor !== 'transparent',
      }
    : variant === 'rose'
      ? {
          backgroundColor: colors.pastel.roseSoft,
          color: colors.light.secondary,
          borderColor: 'transparent',
          hasBorder: false,
        }
      : {
          backgroundColor: colors.pastel.lavenderSoft,
          color: colors.light.primary,
          borderColor: 'transparent',
          hasBorder: false,
        };

  const resolvedAccessibilityLabel =
    accessibilityLabel ??
    (statusToken ? `Status: ${resolvedLabel}` : resolvedLabel);

  return (
    <View
      testID={testID}
      accessibilityRole="text"
      accessibilityLabel={resolvedAccessibilityLabel}
      style={[
        styles.badge,
        {
          backgroundColor: palette.backgroundColor,
          borderColor: palette.borderColor,
          borderWidth: palette.hasBorder ? 1 : 0,
        },
        style,
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          mono ? monoTypography : labelTypography,
          { color: palette.color },
          textStyle,
        ]}
      >
        {resolvedLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radii.full,
    paddingHorizontal: spacing.gutterSm + 2,
    paddingVertical: spacing.gutterXs,
  },
});
