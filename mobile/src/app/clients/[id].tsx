import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuraCard } from '@/components/ui';
import { useAuraTypography } from '@/theme/FontContext';
import { colors, spacing } from '@/theme/tokens';

export default function ClientProfileScreen(): React.ReactElement {
  const { id } = useLocalSearchParams<{ id: string }>();
  const titleStyle = useAuraTypography('titleMd');
  const bodyStyle = useAuraTypography('bodyMd');

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AuraCard variant="elevated" style={styles.card}>
        <Text style={[titleStyle, styles.title]}>Ficha da cliente</Text>
        <Text style={[bodyStyle, styles.subtitle]}>
          Cliente: {id ?? 'nova'}
        </Text>
      </AuraCard>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.light.background,
    padding: spacing.pageMargin,
  },
  card: {
    gap: spacing.gutterSm,
  },
  title: {
    color: colors.light.ink,
  },
  subtitle: {
    color: colors.light.onSurfaceVariant,
  },
});
