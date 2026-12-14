import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuraButton, AuraCard, StatusBadge } from '@/components/ui';
import { useAuraTypography } from '@/theme/FontContext';
import { colors, spacing } from '@/theme/tokens';

type BookingMode = 'APPOINTMENT' | 'BLOCK';

export default function AddAppointmentScreen(): React.ReactElement {
  const [mode, setMode] = useState<BookingMode>('APPOINTMENT');
  const headlineStyle = useAuraTypography('headlineMd');
  const titleStyle = useAuraTypography('titleMd');
  const bodyStyle = useAuraTypography('bodyMd');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[headlineStyle, styles.title]}>Novo registro</Text>

        <View style={styles.modeRow}>
          <AuraButton
            label="Atendimento"
            variant="chip"
            selected={mode === 'APPOINTMENT'}
            onPress={() => setMode('APPOINTMENT')}
          />
          <AuraButton
            label="Bloquear horário"
            variant="chip"
            selected={mode === 'BLOCK'}
            onPress={() => setMode('BLOCK')}
          />
        </View>

        <AuraCard variant={mode === 'BLOCK' ? 'block' : 'elevated'}>
          <View style={styles.cardHeader}>
            <Text style={[titleStyle, styles.title]}>
              {mode === 'APPOINTMENT'
                ? 'Atendimento do estúdio'
                : 'Bloqueio de horário'}
            </Text>
            <StatusBadge
              status={mode === 'BLOCK' ? 'BLOCK' : 'SCHEDULED'}
            />
          </View>
          <Text style={[bodyStyle, styles.subtitle]}>
            {mode === 'APPOINTMENT'
              ? 'Selecione cliente, procedimentos do catálogo, horário e local (No estúdio ou A domicílio).'
              : 'Reserve horários de almoço, folga ou manutenção sem exigir cliente.'}
          </Text>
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
  modeRow: {
    flexDirection: 'row',
    gap: spacing.gutterSm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.gutterSm,
    gap: spacing.gutterSm,
  },
  subtitle: {
    color: colors.light.onSurfaceVariant,
  },
});
