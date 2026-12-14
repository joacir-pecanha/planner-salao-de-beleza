import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuraButton, AuraCard, StatusBadge } from '@/components/ui';
import { useAuraTypography } from '@/theme/FontContext';
import { colors, spacing } from '@/theme/tokens';

export default function ProfileScreen(): React.ReactElement {
  const headlineStyle = useAuraTypography('headlineMd');
  const titleStyle = useAuraTypography('titleMd');
  const bodyStyle = useAuraTypography('bodyMd');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[headlineStyle, styles.title]}>Perfil do estúdio</Text>

        <AuraCard variant="tonal">
          <View style={styles.studioHeader}>
            <View>
              <Text style={[titleStyle, styles.title]}>Aura Studio</Text>
              <Text style={[bodyStyle, styles.subtitle]}>
                Cabelo, Unhas e Estética
              </Text>
            </View>
            <StatusBadge status="CONFIRMED" label="Ativo" />
          </View>
          <AuraButton
            label="Configurações do perfil"
            variant="secondary"
            fullWidth
            onPress={() => router.push('/profile/edit')}
          />
        </AuraCard>

        <AuraCard variant="elevated" style={styles.managementCard}>
          <Text style={[titleStyle, styles.title]}>Gestão do estúdio</Text>
          <AuraButton
            label="Catálogo de serviços"
            variant="secondary"
            fullWidth
            onPress={() => router.push('/services')}
          />
          <AuraButton
            label="Clientes"
            variant="secondary"
            fullWidth
            onPress={() => router.push('/clients')}
          />
        </AuraCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.light.background,
  },
  container: {
    padding: spacing.pageMargin,
    gap: spacing.gutterMd,
  },
  title: {
    color: colors.light.ink,
  },
  subtitle: {
    color: colors.light.onSurfaceVariant,
  },
  studioHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.gutterMd,
  },
  managementCard: {
    gap: spacing.gutterSm,
  },
});
