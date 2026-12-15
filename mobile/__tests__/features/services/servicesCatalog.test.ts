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

import * as SQLite from 'expo-sqlite';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import {
  DATABASE_OPEN_TIMEOUT_MS,
  SERVICE_CATEGORIES,
  appointmentsRepository,
  clientsRepository,
  closeDatabase,
  initDatabase,
  servicesRepository,
  setDatabaseInstance,
} from '@/infrastructure/database';
import {
  SERVICE_DURATION_PRESETS,
  SERVICE_FILTER_ALL,
  validateServiceData,
  validateServiceForm,
} from '@/domain/services/serviceSchema';
import {
  MAX_PRICE_CENTS,
  formatCentsToBrl,
  formatCentsToInput,
  formatDurationMinutes,
  maskBrlDigitsToInput,
  parseBrlToCents,
  parseSignedBrlToCents,
  sanitizePriceInput,
} from '@/domain/utils/currency';
import { useServicesCatalog } from '@/features/services/useServicesCatalog';
import { NodeSQLiteTestAdapter } from '../../database/sqliteTestAdapter';

declare function require(moduleId: string): unknown;

describe('TASK-003: Catálogo de Serviços Offline (Currency, Schema, Hook & Snapshots)', () => {
  describe('currency.ts — Conversão segura R$ <-> centavos inteiros', () => {
    it('formats integer cents into BRL display strings and editable inputs deterministically', () => {
      expect(formatCentsToBrl(0)).toBe('R$ 0,00');
      expect(formatCentsToBrl(5)).toBe('R$ 0,05');
      expect(formatCentsToBrl(6500)).toBe('R$ 65,00');
      expect(formatCentsToBrl(14550)).toBe('R$ 145,50');
      expect(formatCentsToBrl(48000)).toBe('R$ 480,00');
      expect(formatCentsToBrl(123456)).toBe('R$ 1.234,56');
      expect(formatCentsToBrl(-550)).toBe('-R$ 5,50');

      expect(formatCentsToInput(0)).toBe('0,00');
      expect(formatCentsToInput(14550)).toBe('145,50');
      expect(formatCentsToInput(123456)).toBe('1.234,56');

      expect(() => formatCentsToBrl(12.34)).toThrow(RangeError);
      expect(() => formatCentsToInput(Number.NaN)).toThrow(RangeError);
    });

    it('parses BRL inputs without floating-point drift and rejects invalid or negative values in parseBrlToCents', () => {
      expect(parseBrlToCents('0')).toBe(0);
      expect(parseBrlToCents('0,00')).toBe(0);
      expect(parseBrlToCents('65')).toBe(6500);
      expect(parseBrlToCents('65,00')).toBe(6500);
      expect(parseBrlToCents('R$ 145,50')).toBe(14550);
      expect(parseBrlToCents('1.234,56')).toBe(123456);
      expect(parseBrlToCents('480,5')).toBe(48050);
      expect(parseBrlToCents('480.50')).toBe(48050);
      expect(parseBrlToCents('1.200')).toBe(120000);
      expect(parseBrlToCents('19,99')).toBe(1999);

      expect(parseBrlToCents('')).toBeNull();
      expect(parseBrlToCents('abc')).toBeNull();
      expect(parseBrlToCents('10,123')).toBeNull();
      expect(parseBrlToCents('-10,00')).toBeNull();
      expect(parseBrlToCents('R$ -5,50')).toBeNull();

      expect(parseSignedBrlToCents('-10,00')).toBe(-1000);
      expect(parseSignedBrlToCents('R$ -5,50')).toBe(-550);
      expect(parseSignedBrlToCents('-0,00')).toBe(0);
    });

    it('applies centavos mask, input sanitization and duration formatting', () => {
      expect(maskBrlDigitsToInput('')).toEqual({ formatted: '0,00', cents: 0 });
      expect(maskBrlDigitsToInput('5')).toEqual({ formatted: '0,05', cents: 5 });
      expect(maskBrlDigitsToInput('6500')).toEqual({
        formatted: '65,00',
        cents: 6500,
      });
      expect(maskBrlDigitsToInput('999999999999')).toEqual({
        formatted: formatCentsToInput(MAX_PRICE_CENTS),
        cents: MAX_PRICE_CENTS,
      });

      expect(sanitizePriceInput(' R$ -120,50abc ')).toBe('-120,50');
      expect(sanitizePriceInput('480,00')).toBe('480,00');
      expect(formatDurationMinutes(45)).toBe('45 min');
      expect(formatDurationMinutes(240)).toBe('240 min');
    });
  });

  describe('serviceSchema.ts — Validações de domínio e formulário', () => {
    it('exposes expected categories and duration presets from Spec 06 / TASK-003', () => {
      expect(SERVICE_CATEGORIES).toEqual([
        'Cabelo',
        'Estética',
        'Unhas',
        'Sobrancelhas',
        'Depilação',
        'Outros',
      ]);
      expect(SERVICE_DURATION_PRESETS).toEqual([30, 45, 60, 90, 120, 180, 240]);
    });

    it('rejects empty name, duration <= 0, negative price and invalid category with accessible errors (EX-01)', () => {
      const invalidEmpty = validateServiceForm({
        name: '   ',
        category: 'Invalida',
        durationText: '0',
        priceText: '-50,00',
      });

      expect(invalidEmpty.valid).toBe(false);
      if (!invalidEmpty.valid) {
        expect(invalidEmpty.errors.name).toBeTruthy();
        expect(invalidEmpty.errors.category).toBeTruthy();
        expect(invalidEmpty.errors.duration_minutes).toBeTruthy();
        expect(invalidEmpty.errors.price_cents).toBeTruthy();
      }

      const shortNameDecimalDuration = validateServiceForm({
        name: 'A',
        category: 'Cabelo',
        durationText: '45.5',
        priceText: '',
      });
      expect(shortNameDecimalDuration.valid).toBe(false);
      if (!shortNameDecimalDuration.valid) {
        expect(shortNameDecimalDuration.errors.name).toContain('2 caracteres');
        expect(shortNameDecimalDuration.errors.duration_minutes).toBeTruthy();
        expect(shortNameDecimalDuration.errors.price_cents).toBeTruthy();
      }

      const invalidData = validateServiceData({
        name: 'Corte',
        category: 'Cabelo',
        duration_minutes: -15,
        price_cents: -1,
      });
      expect(invalidData.valid).toBe(false);
    });

    it('accepts valid payloads including free services (0,00) and custom durations > 0', () => {
      const freeConsultation = validateServiceForm({
        name: '  Avaliação Capilar  ',
        category: 'Cabelo',
        durationText: '50',
        priceText: '0,00',
      });

      expect(freeConsultation).toEqual({
        valid: true,
        data: {
          name: 'Avaliação Capilar',
          category: 'Cabelo',
          duration_minutes: 50,
          price_cents: 0,
        },
        errors: {},
      });

      const longProcedure = validateServiceForm({
        name: 'Mechas Loiras',
        category: 'Cabelo',
        durationText: '240',
        priceText: '480,00',
      });

      expect(longProcedure).toEqual({
        valid: true,
        data: {
          name: 'Mechas Loiras',
          category: 'Cabelo',
          duration_minutes: 240,
          price_cents: 48000,
        },
        errors: {},
      });
    });
  });

  describe('useServicesCatalog + SQLite — CRUD offline, filtros, arquivamento e snapshots', () => {
    let adapter: NodeSQLiteTestAdapter;

    beforeEach(async () => {
      adapter = new NodeSQLiteTestAdapter(':memory:');
      setDatabaseInstance(adapter);
      await initDatabase();
    });

    afterEach(async () => {
      await closeDatabase();
      setDatabaseInstance(null);
    });

    it('creates, lists ordered by category/name, filters by category+search, archives and reactivates offline (CA-01, RF-01, RF-03)', async () => {
      const { result } = await renderHook(() => useServicesCatalog());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isCatalogEmpty).toBe(true);
      expect(result.current.activeServices).toEqual([]);

      await act(async () => {
        await result.current.createService({
          name: 'Mechas Loiras',
          category: 'Cabelo',
          duration_minutes: 240,
          price_cents: 48000,
        });
        await result.current.createService({
          name: 'Corte Feminino',
          category: 'Cabelo',
          duration_minutes: 60,
          price_cents: 10000,
        });
        await result.current.createService({
          name: 'Design de Sobrancelhas com Henna',
          category: 'Sobrancelhas',
          duration_minutes: 45,
          price_cents: 6500,
        });
      });

      await waitFor(() => {
        expect(result.current.activeServices).toHaveLength(3);
      });

      expect(result.current.isCatalogEmpty).toBe(false);
      expect(result.current.activeServices.map((s) => s.name)).toEqual([
        'Corte Feminino',
        'Mechas Loiras',
        'Design de Sobrancelhas com Henna',
      ]);

      const mechas = result.current.activeServices.find(
        (s) => s.name === 'Mechas Loiras'
      );
      expect(mechas?.price_cents).toBe(48000);
      expect(mechas?.duration_minutes).toBe(240);
      expect(mechas?.active).toBe(1);

      // Filter by category
      await act(async () => {
        result.current.setSelectedCategory('Sobrancelhas');
      });

      await waitFor(() => {
        expect(result.current.activeServices.map((s) => s.name)).toEqual([
          'Design de Sobrancelhas com Henna',
        ]);
      });

      // Combined search + category
      await act(async () => {
        result.current.setSelectedCategory('Cabelo');
        result.current.setSearchQuery('mechas');
      });

      await waitFor(() => {
        expect(result.current.activeServices.map((s) => s.name)).toEqual([
          'Mechas Loiras',
        ]);
      });

      // Clear filters restores all active services
      await act(async () => {
        result.current.clearFilters();
      });

      await waitFor(() => {
        expect(result.current.selectedCategory).toBe(SERVICE_FILTER_ALL);
        expect(result.current.searchQuery).toBe('');
        expect(result.current.activeServices).toHaveLength(3);
      });

      // Archive and reactivate
      const corte = result.current.activeServices.find(
        (s) => s.name === 'Corte Feminino'
      );
      expect(corte).toBeDefined();

      await act(async () => {
        await result.current.archiveService(corte!.id);
      });

      await waitFor(() => {
        expect(result.current.activeServices).toHaveLength(2);
        expect(result.current.archivedServices).toHaveLength(1);
      });
      expect(result.current.archivedServices[0].name).toBe('Corte Feminino');
      expect(result.current.archivedServices[0].active).toBe(0);

      await act(async () => {
        await result.current.reactivateService(corte!.id);
      });

      await waitFor(() => {
        expect(result.current.activeServices).toHaveLength(3);
        expect(result.current.archivedServices).toHaveLength(0);
      });
    });

    it('preserves historical appointment_services snapshots when catalog price/duration or active status changes (CA-02, RT-02)', async () => {
      const client = await clientsRepository.create({
        full_name: 'Clara Mendes',
        phone: '11988887777',
      });

      const { result } = await renderHook(() => useServicesCatalog());
      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      let serviceId = '';
      await act(async () => {
        const created = await result.current.createService({
          name: 'Corte Feminino',
          category: 'Cabelo',
          duration_minutes: 60,
          price_cents: 10000,
        });
        serviceId = created.id;
      });

      const appointment = await appointmentsRepository.create({
        client_id: client.id,
        client_name_snapshot: client.full_name,
        date_iso: '2026-12-14',
        start_time: '10:00',
        status: 'COMPLETED',
        services: [
          {
            service_id: serviceId,
            service_name_snapshot: 'Corte Feminino',
            duration_minutes_snapshot: 60,
            price_cents_snapshot: 10000,
          },
        ],
      });

      // Update price and duration in catalog, then archive service
      await act(async () => {
        await result.current.updateService(serviceId, {
          name: 'Corte Feminino Visagismo',
          category: 'Cabelo',
          duration_minutes: 75,
          price_cents: 12000,
        });
        await result.current.archiveService(serviceId);
      });

      const updatedCatalogService = await servicesRepository.findById(serviceId);
      expect(updatedCatalogService).toMatchObject({
        name: 'Corte Feminino Visagismo',
        duration_minutes: 75,
        price_cents: 12000,
        active: 0,
      });

      const preservedAppointment = await appointmentsRepository.findById(
        appointment.id
      );
      expect(preservedAppointment?.total_price_cents).toBe(10000);
      expect(preservedAppointment?.duration_minutes).toBe(60);
      expect(preservedAppointment?.services).toHaveLength(1);
      expect(preservedAppointment?.services[0]).toMatchObject({
        service_id: serviceId,
        service_name_snapshot: 'Corte Feminino',
        duration_minutes_snapshot: 60,
        price_cents_snapshot: 10000,
      });
    });

    it('stops loading and exposes error when database initialization fails or times out', async () => {
      await closeDatabase();
      setDatabaseInstance(null);

      const { result } = await renderHook(() => useServicesCatalog());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });
      expect(result.current.error).toContain('expo-sqlite');

      jest.useFakeTimers();
      try {
        const openMock = SQLite.openDatabaseAsync as jest.Mock;
        openMock.mockImplementationOnce(
          () => new Promise(() => undefined)
        );
        setDatabaseInstance(null);

        const pendingInit = initDatabase();
        const assertion = expect(pendingInit).rejects.toThrow(
          /Tempo limite ao abrir o banco local SQLite/
        );
        await jest.advanceTimersByTimeAsync(DATABASE_OPEN_TIMEOUT_MS);
        await assertion;
      } finally {
        jest.useRealTimers();
        setDatabaseInstance(null);
      }
    });
  });
});
