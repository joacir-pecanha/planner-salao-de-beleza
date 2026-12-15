jest.mock('expo-crypto', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const nodeCrypto = require('node:crypto') as { randomUUID: () => string };
  return {
    randomUUID: () => nodeCrypto.randomUUID(),
  };
});

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => {
    throw new Error(
      'expo-sqlite native module should not be opened directly when setDatabaseInstance is used in tests.'
    );
  }),
}));

const mockRouterPush = jest.fn();
const mockRouterBack = jest.fn();
let mockSearchParams: { id?: string } = {};

jest.mock('expo-router', () => {
  const React = require('react') as typeof import('react');
  return {
    Stack: {
      Screen: () => null,
    },
    router: {
      push: (...args: unknown[]) => mockRouterPush(...args),
      back: (...args: unknown[]) => mockRouterBack(...args),
    },
    useLocalSearchParams: () => mockSearchParams,
    __esModule: true,
    default: React.Fragment,
  };
});

jest.mock('react-native-safe-area-context', () => {
  const React = require('react') as typeof import('react');
  const { View } = require('react-native') as typeof import('react-native');
  return {
    SafeAreaView: ({ children, ...rest }: { children: React.ReactNode }) =>
      React.createElement(View, rest, children),
  };
});

jest.mock('@expo/vector-icons/MaterialIcons', () => {
  const React = require('react') as typeof import('react');
  const { Text } = require('react-native') as typeof import('react-native');
  return function MockMaterialIcons({ name }: { name: string }) {
    return React.createElement(Text, null, name);
  };
});

import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import ServicesCatalogScreen from '@/app/services/index';
import ServiceFormScreen from '@/app/services/[id]';
import {
  closeDatabase,
  initDatabase,
  servicesRepository,
  setDatabaseInstance,
} from '@/infrastructure/database';
import { fontFamilies } from '@/theme/tokens';
import { NodeSQLiteTestAdapter } from '../../database/sqliteTestAdapter';

declare function require(moduleId: string): unknown;

describe('TASK-003: Telas do Catálogo de Serviços (index.tsx & [id].tsx)', () => {
  let adapter: NodeSQLiteTestAdapter;

  beforeEach(async () => {
    mockRouterPush.mockReset();
    mockRouterBack.mockReset();
    mockSearchParams = {};
    adapter = new NodeSQLiteTestAdapter(':memory:');
    setDatabaseInstance(adapter);
    await initDatabase();
  });

  afterEach(async () => {
    await closeDatabase();
    setDatabaseInstance(null);
  });

  describe('ServicesCatalogScreen (app/services/index.tsx)', () => {
    it('renders empty state with "+ Cadastrar primeiro serviço" CTA when catalog has no services (EX-02)', async () => {
      const { getByTestId } = await render(<ServicesCatalogScreen />);

      await waitFor(() => {
        expect(getByTestId('services-empty-initial')).toBeTruthy();
      });

      const cta = getByTestId('empty-register-first-service');
      await fireEvent.press(cta);

      expect(mockRouterPush).toHaveBeenCalledWith({
        pathname: '/services/[id]',
        params: { id: 'new' },
      });
    });

    it('lists active services with Spline Sans Mono tabular-nums metrics, filters by category/search and expands/reactivates archived services', async () => {
      const s1 = await servicesRepository.create({
        name: 'Design de Sobrancelhas com Henna',
        category: 'Sobrancelhas',
        duration_minutes: 45,
        price_cents: 6500,
      });
      const s2 = await servicesRepository.create({
        name: 'Mechas Loiras',
        category: 'Cabelo',
        duration_minutes: 240,
        price_cents: 48000,
      });
      const sArchived = await servicesRepository.create({
        name: 'Escova Progressiva',
        category: 'Cabelo',
        duration_minutes: 180,
        price_cents: 29000,
        active: false,
      });

      const { getByTestId, getByText, queryByTestId } = await render(
        <ServicesCatalogScreen />
      );

      await waitFor(() => {
        expect(getByTestId(`service-card-${s1.id}`)).toBeTruthy();
        expect(getByTestId(`service-card-${s2.id}`)).toBeTruthy();
      });

      // Verify Spline Sans Mono + tabular-nums typography (RT-01)
      const metricsText = getByTestId(`service-metrics-${s1.id}`);
      const metricsStyle = StyleSheet.flatten(metricsText.props.style);
      expect(metricsStyle.fontFamily).toBe(fontFamilies.monoMedium);
      expect(metricsStyle.fontVariant).toEqual(['tabular-nums']);
      expect(getByText('45 min · R$ 65,00')).toBeTruthy();
      expect(getByText('240 min · R$ 480,00')).toBeTruthy();

      // Category chip filter
      await fireEvent.press(getByTestId('category-chip-Cabelo'));
      await waitFor(() => {
        expect(queryByTestId(`service-card-${s1.id}`)).toBeNull();
        expect(getByTestId(`service-card-${s2.id}`)).toBeTruthy();
      });

      // Search producing empty filtered state + clear filters
      await fireEvent.changeText(
        getByTestId('services-search-input'),
        'inexistente'
      );
      await waitFor(() => {
        expect(getByTestId('services-empty-filtered')).toBeTruthy();
      });

      await fireEvent.press(getByTestId('clear-services-filters'));
      await waitFor(() => {
        expect(getByTestId(`service-card-${s1.id}`)).toBeTruthy();
        expect(getByTestId(`service-card-${s2.id}`)).toBeTruthy();
      });

      // Archived section starts collapsed and expands on press
      expect(
        queryByTestId(`archived-service-card-${sArchived.id}`)
      ).toBeNull();

      await fireEvent.press(getByTestId('toggle-archived-services'));
      await waitFor(() => {
        expect(
          getByTestId(`archived-service-card-${sArchived.id}`)
        ).toBeTruthy();
      });

      // Reactivate directly from collapsible section
      await fireEvent.press(getByTestId(`reactivate-service-${sArchived.id}`));
      await waitFor(() => {
        expect(getByTestId(`service-card-${sArchived.id}`)).toBeTruthy();
      });
    });
  });

  describe('ServiceFormScreen (app/services/[id].tsx)', () => {
    it('prevents saving invalid inputs with inline accessible errors and saves valid procedure to SQLite (CA-01, EX-01)', async () => {
      mockSearchParams = { id: 'new' };
      const { getByTestId } = await render(<ServiceFormScreen />);

      await fireEvent.changeText(getByTestId('service-name-input'), '   ');
      await fireEvent.changeText(getByTestId('service-duration-input'), '0');
      await fireEvent.changeText(getByTestId('service-price-input'), '-45,00');
      await fireEvent.press(getByTestId('save-service-button'));

      await waitFor(() => {
        expect(getByTestId('service-name-error').props.accessibilityRole).toBe(
          'alert'
        );
        expect(
          getByTestId('service-duration-error').props.accessibilityRole
        ).toBe('alert');
        expect(getByTestId('service-price-error').props.accessibilityRole).toBe(
          'alert'
        );
      });

      expect(await servicesRepository.countActive()).toBe(0);
      expect(mockRouterBack).not.toHaveBeenCalled();

      // Fill valid values using duration preset 240 min
      await fireEvent.changeText(
        getByTestId('service-name-input'),
        'Mechas Loiras'
      );
      await fireEvent.press(getByTestId('form-category-Cabelo'));
      await fireEvent.press(getByTestId('duration-preset-240'));
      await fireEvent.changeText(getByTestId('service-price-input'), '480,00');
      await fireEvent.press(getByTestId('save-service-button'));

      await waitFor(() => {
        expect(mockRouterBack).toHaveBeenCalledTimes(1);
      });

      const saved = await servicesRepository.list({ activeOnly: true });
      expect(saved).toHaveLength(1);
      expect(saved[0]).toMatchObject({
        name: 'Mechas Loiras',
        category: 'Cabelo',
        duration_minutes: 240,
        price_cents: 48000,
        active: 1,
      });
    });

    it('loads existing service in edit mode, updates price and supports archive/reactivate flow (RF-03)', async () => {
      const existing = await servicesRepository.create({
        name: 'Limpeza de Pele',
        category: 'Estética',
        duration_minutes: 60,
        price_cents: 15000,
      });
      mockSearchParams = { id: existing.id };

      const { getByTestId } = await render(<ServiceFormScreen />);

      await waitFor(() => {
        expect(getByTestId('service-name-input').props.value).toBe(
          'Limpeza de Pele'
        );
        expect(getByTestId('service-duration-input').props.value).toBe('60');
        expect(getByTestId('service-price-input').props.value).toBe('150,00');
      });

      await fireEvent.changeText(getByTestId('service-price-input'), '175,50');
      await fireEvent.press(getByTestId('save-service-button'));

      await waitFor(() => {
        expect(mockRouterBack).toHaveBeenCalledTimes(1);
      });

      const updated = await servicesRepository.findById(existing.id);
      expect(updated?.price_cents).toBe(17550);

      // Archive service
      await fireEvent.press(getByTestId('archive-service-button'));
      await waitFor(() => {
        expect(mockRouterBack).toHaveBeenCalledTimes(2);
      });

      const archived = await servicesRepository.findById(existing.id);
      expect(archived?.active).toBe(0);
    });
  });
});
