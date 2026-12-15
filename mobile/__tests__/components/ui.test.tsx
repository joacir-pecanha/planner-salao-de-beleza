import { StyleSheet, Text } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { AuraButton, AuraCard, StatusBadge } from '@/components/ui';
import { SECONDARY_STACK_ROUTES, TAB_ROUTES } from '@/navigation/routes';
import {
  colors,
  radii,
  statusBadgeTokens,
  touchTargets,
  type AppointmentBadgeStatus,
} from '@/theme/tokens';

describe('Aura Planner UI base components & navigation contract', () => {
  describe('AuraCard', () => {
    it('renders elevated card with 16px radius, #FFFFFF background and #D3C1D2 border', async () => {
      const { getByTestId } = await render(
        <AuraCard testID="aura-card">
          <Text>Atendimento</Text>
        </AuraCard>
      );

      const card = getByTestId('aura-card');
      const flattened = StyleSheet.flatten(card.props.style);

      expect(flattened.borderRadius).toBe(radii.lg);
      expect(flattened.borderWidth).toBe(1);
      expect(flattened.borderColor).toBe(colors.light.outlineVariant);
      expect(flattened.backgroundColor).toBe(colors.light.surfaceContainerLowest);
    });

    it('renders tonal (#FDF0FD) and block (#FFECED) variants and handles interactive press', async () => {
      const onPress = jest.fn();
      const { getByTestId, getByRole } = await render(
        <>
          <AuraCard testID="tonal-card" variant="tonal">
            <Text>Resumo</Text>
          </AuraCard>
          <AuraCard
            testID="block-card"
            variant="block"
            onPress={onPress}
            accessibilityLabel="Bloqueio de almoço"
          >
            <Text>Almoço</Text>
          </AuraCard>
        </>
      );

      const tonalStyle = StyleSheet.flatten(
        getByTestId('tonal-card').props.style
      );
      expect(tonalStyle.backgroundColor).toBe(colors.light.surfaceContainerLow);

      const interactiveButton = getByRole('button', {
        name: 'Bloqueio de almoço',
      });
      await fireEvent.press(interactiveButton);
      expect(onPress).toHaveBeenCalledTimes(1);
    });
  });

  describe('StatusBadge', () => {
    const statuses: AppointmentBadgeStatus[] = [
      'SCHEDULED',
      'CONFIRMED',
      'COMPLETED',
      'NO_SHOW',
      'CANCELLED',
      'BLOCK',
    ];

    it.each(statuses)(
      'renders semantic status badge for %s',
      async (status) => {
        const expected = statusBadgeTokens[status];
        const { getByTestId, getByText } = await render(
          <StatusBadge testID={`badge-${status}`} status={status} />
        );

        const badge = getByTestId(`badge-${status}`);
        const badgeStyle = StyleSheet.flatten(badge.props.style);
        const textElement = getByText(expected.label);
        const textStyle = StyleSheet.flatten(textElement.props.style);

        expect(badge.props.accessibilityRole).toBe('text');
        expect(badge.props.accessibilityLabel).toBe(`Status: ${expected.label}`);
        expect(badgeStyle.backgroundColor).toBe(expected.backgroundColor);
        expect(badgeStyle.borderRadius).toBe(radii.full);
        expect(textStyle.color).toBe(expected.textColor);
      }
    );

    it('supports mono tabular-nums mode for schedules and currency', async () => {
      const { getByText } = await render(
        <StatusBadge label="09:30 · R$ 180,00" mono />
      );

      const textElement = getByText('09:30 · R$ 180,00');
      const textStyle = StyleSheet.flatten(textElement.props.style);

      expect(textStyle.fontVariant).toEqual(['tabular-nums']);
    });
  });

  describe('AuraButton', () => {
    it('enforces minimum 44dp touch target, accessibility props and triggers onPress', async () => {
      const onPress = jest.fn();
      const { getByRole, getByText } = await render(
        <AuraButton
          label="Agendar atendimento"
          variant="primary"
          onPress={onPress}
        />
      );

      const button = getByRole('button', { name: 'Agendar atendimento' });
      const style = StyleSheet.flatten(button.props.style);

      expect(style.minHeight).toBeGreaterThanOrEqual(
        touchTargets.buttonMinHeight
      );
      expect(style.backgroundColor).toBe(colors.light.primary);
      expect(
        StyleSheet.flatten(getByText('Agendar atendimento').props.style).color
      ).toBe(colors.light.onPrimary);

      await fireEvent.press(button);
      expect(onPress).toHaveBeenCalledTimes(1);
    });

    it('renders chip selected/unselected states and prevents press when disabled', async () => {
      const onPress = jest.fn();
      const { getByRole } = await render(
        <>
          <AuraButton
            label="Cabelo"
            variant="chip"
            selected
            onPress={onPress}
          />
          <AuraButton
            label="Salvar bloqueio"
            variant="secondary"
            disabled
            onPress={onPress}
          />
        </>
      );

      const selectedChip = getByRole('button', { name: 'Cabelo' });
      expect(selectedChip.props.accessibilityState).toMatchObject({
        selected: true,
        disabled: false,
      });

      const disabledBtn = getByRole('button', { name: 'Salvar bloqueio' });
      expect(disabledBtn.props.accessibilityState).toMatchObject({
        disabled: true,
      });

      await fireEvent.press(disabledBtn);
      expect(onPress).not.toHaveBeenCalled();
    });
  });

  describe('Navigation structure (RF-01, RF-03)', () => {
    it('defines exactly 3 Portuguese bottom tabs: Agenda, Adicionar, Perfil', () => {
      expect(TAB_ROUTES).toHaveLength(3);
      expect(TAB_ROUTES.map((t) => t.title)).toEqual([
        'Agenda',
        'Adicionar',
        'Perfil',
      ]);
    });

    it('registers all 6 required secondary Stack routes', () => {
      expect(SECONDARY_STACK_ROUTES.map((r) => r.name)).toEqual([
        'appointment/[id]',
        'services/index',
        'services/[id]',
        'clients/index',
        'clients/[id]',
        'profile/edit',
      ]);
    });
  });
});
