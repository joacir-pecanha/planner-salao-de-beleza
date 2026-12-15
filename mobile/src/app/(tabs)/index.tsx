import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuraButton, AuraCard, StatusBadge } from '@/components/ui';
import { useAuraTypography } from '@/theme/FontContext';
import { colors, dayAbbreviations, spacing } from '@/theme/tokens';

export default function AgendaScreen(): React.ReactElement {
  const headlineStyle = useAuraTypography('headlineLg');
  const titleStyle = useAuraTypography('titleMd');
  const bodyStyle = useAuraTypography('bodyMd');
  const labelStyle = useAuraTypography('labelSm');
  const monoStyle = useAuraTypography('monoMd');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={[headlineStyle, styles.brandTitle]}>Aura</Text>
            <Text style={[bodyStyle, styles.subtitle]}>Planner do estúdio</Text>
          </View>
          <StatusBadge label="Hoje, 14 Dez" mono />
        </View>

        <AuraCard variant="tonal" style={styles.calendarPreviewCard}>
          <Text style={[titleStyle, styles.cardTitle]}>Dezembro 2026</Text>
          <Text style={[bodyStyle, styles.mutedText]}>
            Toque em um dia para consultar a agenda offline do estúdio.
          </Text>
          <View style={styles.weekRow}>
            {dayAbbreviations.map((day) => (
              <Text key={day} style={[labelStyle, styles.weekDayLabel]}>
                {day}
              </Text>
            ))}
          </View>
        </AuraCard>

        <View style={styles.sectionHeader}>
          <Text style={[titleStyle, styles.cardTitle]}>Timeline do dia</Text>
          <Text style={[monoStyle, styles.summaryText]}>R$ 180,00</Text>
        </View>

        <AuraCard
          variant="elevated"
          onPress={() => router.push('/appointment/preview')}
          accessibilityLabel="Abrir detalhes do atendimento de exemplo"
        >
          <View style={styles.cardTopRow}>
            <Text style={[monoStyle, styles.timeText]}>09:00 · 90 min</Text>
            <StatusBadge status="SCHEDULED" />
          </View>
          <Text style={[titleStyle, styles.clientName]}>Clara Mendes</Text>
          <Text style={[bodyStyle, styles.mutedText]}>
            Corte Feminino + Escova Modelada · No estúdio
          </Text>
          <View style={styles.cardFooter}>
            <Text style={[monoStyle, styles.priceText]}>R$ 180,00</Text>
          </View>
        </AuraCard>

        <AuraButton
          label="Novo atendimento"
          variant="primary"
          fullWidth
          onPress={() => router.push('/(tabs)/add')}
          style={styles.ctaButton}
        />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandTitle: {
    color: colors.light.ink,
  },
  subtitle: {
    color: colors.light.onSurfaceVariant,
  },
  calendarPreviewCard: {
    gap: spacing.gutterSm,
  },
  cardTitle: {
    color: colors.light.ink,
  },
  mutedText: {
    color: colors.light.onSurfaceVariant,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.gutterXs,
  },
  weekDayLabel: {
    color: colors.light.onSurfaceVariant,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.gutterXs,
  },
  summaryText: {
    color: colors.light.primary,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.gutterSm,
  },
  timeText: {
    color: colors.light.primary,
  },
  clientName: {
    color: colors.light.ink,
    marginBottom: spacing.gutterXs,
  },
  cardFooter: {
    marginTop: spacing.gutterSm,
    alignItems: 'flex-end',
  },
  priceText: {
    color: colors.light.ink,
  },
  ctaButton: {
    marginTop: spacing.gutterXs,
  },
});
