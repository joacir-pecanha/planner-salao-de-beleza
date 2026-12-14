import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuraButton, AuraCard, StatusBadge } from '@/components/ui';
import { useAuraTypography } from '@/theme/FontContext';
import { colors, spacing } from '@/theme/tokens';

export default function ClientsListScreen(): React.ReactElement {
  const titleStyle = useAuraTypography('titleMd');
  const bodyStyle = useAuraTypography('bodyMd');

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AuraCard variant="elevated" style={styles.card}>
        <StatusBadge label="Ficha técnica" variant="rose" />
        <Text style={[titleStyle, styles.title]}>Clientes do estúdio</Text>
        <Text style={[bodyStyle, styles.subtitle]}>
          Consulte clientes, telefones e observações técnicas offline.
        </Text>
        <AuraButton
          label="Abrir ficha de exemplo"
          variant="secondary"
          onPress={() => router.push('/clients/preview')}
        />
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
