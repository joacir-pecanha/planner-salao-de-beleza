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

import {
  DEFAULT_PROFILE_PREFERENCES,
  LATEST_SCHEMA_VERSION,
  appointmentsRepository,
  clientsRepository,
  closeDatabase,
  getDatabase,
  getSchemaVersion,
  initDatabase,
  profileRepository,
  runMigrations,
  servicesRepository,
  setDatabaseInstance,
  syncQueueRepository,
} from '@/infrastructure/database';
import { NodeSQLiteTestAdapter } from './sqliteTestAdapter';

interface NodeFsModule {
  mkdtempSync(prefix: string): string;
  rmSync(path: string, options?: { recursive?: boolean; force?: boolean }): void;
}

interface NodePathModule {
  join(...paths: string[]): string;
}

interface NodeOsModule {
  tmpdir(): string;
}

declare function require(moduleId: string): unknown;

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe('SQLite Persistence, Migrations & Offline Repositories (TASK-002)', () => {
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

  describe('Schema Migrations, Pragmas & Defaults (CA-01, RF-01, RF-03, EX-01, EX-03)', () => {
    it('creates all 6 Spec 00 tables, sets PRAGMA user_version = 1, enables foreign_keys and seeds profile_preferences', async () => {
      const db = await getDatabase();

      const tables = await db.getAllAsync<{ name: string }>(
        `SELECT name FROM sqlite_master
         WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
         ORDER BY name ASC;`
      );
      expect(tables.map((t) => t.name)).toEqual([
        'appointment_services',
        'appointments',
        'clients',
        'profile_preferences',
        'services',
        'sync_queue',
      ]);

      const version = await getSchemaVersion(db);
      expect(version).toBe(LATEST_SCHEMA_VERSION);
      expect(version).toBe(1);

      const fkPragma = await db.getFirstAsync<{ foreign_keys: number }>(
        'PRAGMA foreign_keys;'
      );
      expect(fkPragma?.foreign_keys).toBe(1);

      const profile = await profileRepository.get();
      expect(profile.id).toBe(1);
      expect(profile.workday_start).toBe('08:30');
      expect(profile.workday_end).toBe('18:00');
      expect(profile.default_duration_minutes).toBe(50);
      expect(profile.reminder_minutes_before).toBe(15);
      expect(profile.morning_summary_time).toBe('07:30');
      expect(profile.active_days).toBe(DEFAULT_PROFILE_PREFERENCES.active_days);
      expect(profile.auto_reminder_enabled).toBe(1);
      expect(profile.morning_summary_enabled).toBe(1);
      expect(profile.google_sync_enabled).toBe(0);
      expect(profile.device_calendar_sync_enabled).toBe(0);
    });

    it('runs migrations idempotently without overwriting existing user data (EX-01)', async () => {
      const db = await getDatabase();

      await profileRepository.update({
        studio_name: 'Clara Studio',
        professional_name: 'Clara Mendes',
        initials: 'CM',
        workday_start: '09:00',
        workday_end: '19:00',
      });
      const client = await clientsRepository.create({
        full_name: 'Beatriz Almeida',
        phone: '(11) 99876-5432',
      });

      const secondRun = await runMigrations(db);
      expect(secondRun).toEqual({
        previousVersion: 1,
        currentVersion: 1,
        appliedVersions: [],
      });

      const profile = await profileRepository.get();
      expect(profile.studio_name).toBe('Clara Studio');
      expect(profile.workday_start).toBe('09:00');

      const foundClient = await clientsRepository.findById(client.id);
      expect(foundClient?.full_name).toBe('Beatriz Almeida');
    });

    it('enables WAL journal mode on file-backed SQLite databases (EX-03)', async () => {
      await closeDatabase();

      const fs = require('node:fs') as NodeFsModule;
      const path = require('node:path') as NodePathModule;
      const os = require('node:os') as NodeOsModule;

      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aura-sqlite-'));
      const dbFilePath = path.join(tempDir, 'aura_planner_wal.db');
      const diskAdapter = new NodeSQLiteTestAdapter(dbFilePath);

      try {
        setDatabaseInstance(diskAdapter);
        const db = await initDatabase();

        const journalRow = await db.getFirstAsync<{ journal_mode: string }>(
          'PRAGMA journal_mode;'
        );
        expect(journalRow?.journal_mode.toLowerCase()).toBe('wal');

        const fkRow = await db.getFirstAsync<{ foreign_keys: number }>(
          'PRAGMA foreign_keys;'
        );
        expect(fkRow?.foreign_keys).toBe(1);
      } finally {
        await closeDatabase();
        setDatabaseInstance(null);
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    });

    it('enforces CHECK (id = 1) on profile_preferences', async () => {
      const db = await getDatabase();
      await expect(
        db.runAsync(
          `INSERT INTO profile_preferences (
            id, studio_name, professional_name, initials, updated_at
          ) VALUES (2, 'Outro', 'Outro', 'OO', ?);`,
          [new Date().toISOString()]
        )
      ).rejects.toThrow();
    });
  });

  describe('Foreign Keys, Cascading Deletes & Input Validation (RT-02, RT-03)', () => {
    it('generates valid UUID v4 IDs and rejects invalid monetary/duration integers', async () => {
      const service = await servicesRepository.create({
        name: 'Corte Feminino',
        category: 'Cabelo',
        duration_minutes: 60,
        price_cents: 12000,
      });
      expect(service.id).toMatch(UUID_V4_REGEX);

      await expect(
        servicesRepository.create({
          name: 'Inválido Float',
          category: 'Cabelo',
          duration_minutes: 30,
          price_cents: 99.5,
        })
      ).rejects.toThrow(/price_cents/);

      await expect(
        servicesRepository.create({
          name: 'Inválido Negativo',
          category: 'Cabelo',
          duration_minutes: 30,
          price_cents: -100,
        })
      ).rejects.toThrow(/price_cents/);

      await expect(
        servicesRepository.create({
          name: 'Inválido Duração',
          category: 'Cabelo',
          duration_minutes: 0,
          price_cents: 5000,
        })
      ).rejects.toThrow(/duration_minutes/);
    });

    it('enforces foreign keys and cascades appointment deletion to appointment_services', async () => {
      const db = await getDatabase();

      await expect(
        db.runAsync(
          `INSERT INTO appointment_services (
            id, appointment_id, service_id, service_name_snapshot, duration_minutes_snapshot, price_cents_snapshot
          ) VALUES (?, ?, NULL, 'Teste FK', 30, 5000);`,
          ['snap-orphan-1', 'non-existent-appointment']
        )
      ).rejects.toThrow();

      const client = await clientsRepository.create({
        full_name: 'Juliana Paes',
        phone: '(11) 98888-7777',
      });
      const service = await servicesRepository.create({
        name: 'Limpeza de Pele',
        category: 'Estética',
        duration_minutes: 60,
        price_cents: 15000,
      });

      const appointment = await appointmentsRepository.create({
        client_id: client.id,
        client_name_snapshot: client.full_name,
        date_iso: '2026-12-15',
        start_time: '10:00',
        services: [
          {
            service_id: service.id,
            service_name_snapshot: service.name,
            duration_minutes_snapshot: service.duration_minutes,
            price_cents_snapshot: service.price_cents,
          },
        ],
      });

      expect(appointment.services).toHaveLength(1);

      await expect(clientsRepository.hardDelete(client.id)).rejects.toThrow();

      const deleted = await appointmentsRepository.hardDelete(appointment.id);
      expect(deleted).toBe(true);

      const remainingSnapshots = await db.getAllAsync<{ id: string }>(
        'SELECT id FROM appointment_services WHERE appointment_id = ?;',
        [appointment.id]
      );
      expect(remainingSnapshots).toHaveLength(0);
    });
  });

  describe('Historical Snapshots & Transactional Rollback (CA-02, RF-02, EX-02)', () => {
    it('preserves appointment_services snapshots when catalog service price, duration or active status changes (CA-02)', async () => {
      const client = await clientsRepository.create({
        full_name: 'Beatriz Almeida',
        phone: '(11) 99999-1111',
        technical_notes: 'Sensibilidade a amônia',
      });

      const coloring = await servicesRepository.create({
        name: 'Coloração',
        category: 'Cabelo',
        duration_minutes: 120,
        price_cents: 22000,
      });
      const brushing = await servicesRepository.create({
        name: 'Escova Modelada',
        category: 'Cabelo',
        duration_minutes: 40,
        price_cents: 7000,
      });

      const appointment = await appointmentsRepository.create({
        client_id: client.id,
        client_name_snapshot: client.full_name,
        date_iso: '2026-12-15',
        start_time: '14:00',
        services: [
          {
            service_id: coloring.id,
            service_name_snapshot: coloring.name,
            duration_minutes_snapshot: coloring.duration_minutes,
            price_cents_snapshot: coloring.price_cents,
          },
          {
            service_id: brushing.id,
            service_name_snapshot: brushing.name,
            duration_minutes_snapshot: brushing.duration_minutes,
            price_cents_snapshot: brushing.price_cents,
          },
        ],
      });

      expect(appointment.duration_minutes).toBe(160);
      expect(appointment.total_price_cents).toBe(29000);
      expect(appointment.service_summary).toBe('Coloração + Escova Modelada');

      await servicesRepository.update(coloring.id, {
        name: 'Coloração Premium',
        duration_minutes: 150,
        price_cents: 32000,
      });
      await servicesRepository.archive(brushing.id);

      const catalogColoring = await servicesRepository.findById(coloring.id);
      expect(catalogColoring?.price_cents).toBe(32000);
      expect(catalogColoring?.duration_minutes).toBe(150);

      const persistedAppointment = await appointmentsRepository.findById(
        appointment.id
      );
      expect(persistedAppointment?.total_price_cents).toBe(29000);
      expect(persistedAppointment?.duration_minutes).toBe(160);
      expect(persistedAppointment?.services).toHaveLength(2);
      expect(persistedAppointment?.services[0]).toMatchObject({
        service_name_snapshot: 'Coloração',
        duration_minutes_snapshot: 120,
        price_cents_snapshot: 22000,
      });
      expect(persistedAppointment?.services[1]).toMatchObject({
        service_name_snapshot: 'Escova Modelada',
        duration_minutes_snapshot: 40,
        price_cents_snapshot: 7000,
      });
    });

    it('writes appointment + snapshots + sanitized sync_queue atomically and rolls back completely on partial failure (RF-02, EX-02)', async () => {
      await profileRepository.update({
        google_sync_enabled: 1,
        device_calendar_sync_enabled: 0,
      });

      const client = await clientsRepository.create({
        full_name: 'Clara Mendes',
        phone: '(11) 98765-4321',
        technical_notes: 'Alergia a formol - segredo clínico',
      });
      const service = await servicesRepository.create({
        name: 'Manicure Completa',
        category: 'Unhas',
        duration_minutes: 50,
        price_cents: 8500,
      });

      const created = await appointmentsRepository.create({
        client_id: client.id,
        client_name_snapshot: client.full_name,
        date_iso: '2026-12-16',
        start_time: '09:30',
        notes: 'Confirmado via WhatsApp',
        services: [
          {
            service_id: service.id,
            service_name_snapshot: service.name,
            duration_minutes_snapshot: service.duration_minutes,
            price_cents_snapshot: service.price_cents,
          },
        ],
      });

      const queueItems = await syncQueueRepository.listPending();
      expect(queueItems).toHaveLength(1);
      expect(queueItems[0].entity_id).toBe(created.id);
      expect(queueItems[0].operation).toBe('CREATE');
      expect(queueItems[0].target).toBe('GOOGLE_CALENDAR');

      const parsedPayload = JSON.parse(queueItems[0].payload_json) as Record<
        string,
        unknown
      >;
      expect(parsedPayload.total_price_cents).toBeUndefined();
      expect(parsedPayload.price_cents_snapshot).toBeUndefined();
      expect(parsedPayload.technical_notes).toBeUndefined();
      expect(queueItems[0].payload_json).not.toContain('8500');
      expect(queueItems[0].payload_json).not.toContain('Alergia a formol');

      // Force FK violation on the second service snapshot inside the transaction
      await expect(
        appointmentsRepository.create({
          client_id: client.id,
          client_name_snapshot: client.full_name,
          date_iso: '2026-12-17',
          start_time: '11:00',
          services: [
            {
              service_id: service.id,
              service_name_snapshot: service.name,
              duration_minutes_snapshot: 50,
              price_cents_snapshot: 8500,
            },
            {
              service_id: 'non-existent-service-id',
              service_name_snapshot: 'Serviço Quebrado',
              duration_minutes_snapshot: 30,
              price_cents_snapshot: 5000,
            },
          ],
        })
      ).rejects.toThrow();

      const dec17Appointments =
        await appointmentsRepository.listByDate('2026-12-17');
      expect(dec17Appointments).toHaveLength(0);

      const db = await getDatabase();
      const totalSnapshots = await db.getFirstAsync<{ count: number }>(
        'SELECT COUNT(*) AS count FROM appointment_services;'
      );
      expect(totalSnapshots?.count).toBe(1);

      // Queue still has only the 1 valid item from the earlier transaction
      expect(await syncQueueRepository.countPending()).toBe(1);
    });
  });

  describe('Outbox Queue FIFO Ordering & Attempts Tracking (CA-03)', () => {
    it('preserves strict FIFO ordering by created_at ASC and tracks retry attempts/errors', async () => {
      const second = await syncQueueRepository.enqueue({
        entity_type: 'APPOINTMENT',
        entity_id: 'appt-2',
        operation: 'UPDATE',
        target: 'GOOGLE_CALENDAR',
        payload_json: JSON.stringify({ id: 'appt-2' }),
        created_at: '2026-12-14T10:05:00.000Z',
      });
      const first = await syncQueueRepository.enqueue({
        entity_type: 'APPOINTMENT',
        entity_id: 'appt-1',
        operation: 'CREATE',
        target: 'GOOGLE_CALENDAR',
        payload_json: JSON.stringify({ id: 'appt-1' }),
        created_at: '2026-12-14T10:00:00.000Z',
      });
      const third = await syncQueueRepository.enqueue({
        entity_type: 'APPOINTMENT',
        entity_id: 'appt-3',
        operation: 'DELETE',
        target: 'GOOGLE_CALENDAR',
        payload_json: JSON.stringify({ id: 'appt-3' }),
        created_at: '2026-12-14T10:10:00.000Z',
      });

      const pending = await syncQueueRepository.listPending({
        target: 'GOOGLE_CALENDAR',
      });
      expect(pending.map((item) => item.id)).toEqual([
        first.id,
        second.id,
        third.id,
      ]);

      const failedOnce = await syncQueueRepository.recordFailure(
        first.id,
        'Network timeout'
      );
      expect(failedOnce?.attempts).toBe(1);
      expect(failedOnce?.last_error).toBe('Network timeout');

      const failedTwice = await syncQueueRepository.recordFailure(
        first.id,
        'HTTP 503'
      );
      expect(failedTwice?.attempts).toBe(2);
      expect(failedTwice?.last_error).toBe('HTTP 503');

      const eligible = await syncQueueRepository.listPending({
        target: 'GOOGLE_CALENDAR',
        maxAttempts: 2,
      });
      expect(eligible.map((item) => item.id)).toEqual([second.id, third.id]);

      expect(await syncQueueRepository.markProcessed(first.id)).toBe(true);
      const remaining = await syncQueueRepository.listPending();
      expect(remaining.map((item) => item.entity_id)).toEqual([
        'appt-2',
        'appt-3',
      ]);
    });
  });

  describe('Typed Repository Queries & Lifecycle Operations', () => {
    it('normalizes client phones, supports search by last digits and preserves appointment snapshots on soft delete', async () => {
      const c1 = await clientsRepository.create({
        full_name: 'Ana Beatriz',
        phone: '(11) 98888-7777',
        technical_notes: 'Prefere água morna',
      });
      await clientsRepository.create({
        full_name: 'Carla Dias',
        phone: '(21) 97777-6666',
      });

      expect(c1.phone).toBe('11988887777');
      expect((await clientsRepository.findByPhone('(11) 98888-7777'))?.id).toBe(
        c1.id
      );

      const byDigits = await clientsRepository.list({ search: '7777' });
      expect(byDigits).toHaveLength(2);

      const byName = await clientsRepository.list({ search: 'beatriz' });
      expect(byName.map((c) => c.full_name)).toEqual(['Ana Beatriz']);

      await appointmentsRepository.create({
        client_id: c1.id,
        client_name_snapshot: c1.full_name,
        date_iso: '2026-12-18',
        start_time: '15:00',
        duration_minutes: 50,
        total_price_cents: 9000,
      });

      expect(await clientsRepository.softDelete(c1.id)).toBe(true);
      expect(await clientsRepository.findById(c1.id)).toBeNull();
      expect(await clientsRepository.countActive()).toBe(1);

      const dec18 = await appointmentsRepository.listByDate('2026-12-18');
      expect(dec18).toHaveLength(1);
      expect(dec18[0].client_name_snapshot).toBe('Ana Beatriz');
    });

    it('supports services filtering, archiving, reactivation and appointment timeline/monthly aggregations', async () => {
      const s1 = await servicesRepository.create({
        name: 'Design de Sobrancelhas',
        category: 'Sobrancelhas',
        duration_minutes: 45,
        price_cents: 6500,
      });
      const s2 = await servicesRepository.create({
        name: 'Henna Sobrancelhas',
        category: 'Sobrancelhas',
        duration_minutes: 30,
        price_cents: 4500,
      });
      await servicesRepository.create({
        name: 'Manicure',
        category: 'Unhas',
        duration_minutes: 50,
        price_cents: 5500,
      });

      expect(await servicesRepository.countActive()).toBe(3);
      await servicesRepository.archive(s2.id);
      expect(await servicesRepository.countActive()).toBe(2);

      const activeBrows = await servicesRepository.list({
        activeOnly: true,
        category: 'Sobrancelhas',
      });
      expect(activeBrows.map((s) => s.id)).toEqual([s1.id]);

      await servicesRepository.reactivate(s2.id);
      expect(await servicesRepository.countActive()).toBe(3);

      const client = await clientsRepository.create({
        full_name: 'Fernanda Lima',
        phone: '11912345678',
      });

      await profileRepository.update({
        google_sync_enabled: 1,
      });

      const aMorning = await appointmentsRepository.create({
        client_id: client.id,
        client_name_snapshot: client.full_name,
        date_iso: '2026-12-14',
        start_time: '09:00',
        services: [
          {
            service_id: s1.id,
            service_name_snapshot: s1.name,
            duration_minutes_snapshot: s1.duration_minutes,
            price_cents_snapshot: s1.price_cents,
          },
        ],
      });

      const aBlock = await appointmentsRepository.create({
        client_name_snapshot: 'Almoço',
        is_block: true,
        date_iso: '2026-12-14',
        start_time: '12:00',
        duration_minutes: 60,
        total_price_cents: 9999, // must be forced to 0 for blocks
      });
      expect(aBlock.is_block).toBe(1);
      expect(aBlock.total_price_cents).toBe(0);

      const aNoShow = await appointmentsRepository.create({
        client_id: client.id,
        client_name_snapshot: client.full_name,
        date_iso: '2026-12-14',
        start_time: '15:00',
        duration_minutes: 30,
        total_price_cents: 4500,
      });

      await appointmentsRepository.updateStatus(aMorning.id, 'COMPLETED');
      await appointmentsRepository.updateStatus(aNoShow.id, 'NO_SHOW');

      const timeline = await appointmentsRepository.listByDate('2026-12-14');
      expect(timeline.map((item) => item.start_time)).toEqual([
        '09:00',
        '12:00',
        '15:00',
      ]);

      const monthly = await appointmentsRepository.getMonthlyCounts(
        '2026-12-01',
        '2026-12-31'
      );
      expect(monthly).toEqual([
        {
          date_iso: '2026-12-14',
          active_appointments: 1,
          block_count: 1,
          google_count: 0,
        },
      ]);

      const stats = await appointmentsRepository.getClientStats(client.id);
      expect(stats).toEqual({
        completed_count: 1,
        no_show_count: 1,
        total_count: 2,
      });

      const queueOps = (await syncQueueRepository.listPending()).map(
        (item) => `${item.entity_id}:${item.operation}`
      );
      expect(queueOps).toContain(`${aNoShow.id}:DELETE`);
      expect(queueOps).toContain(`${aMorning.id}:UPDATE`);
    });

    it('updates appointments atomically with new service snapshots, supports client history/range queries and soft-deletes', async () => {
      await profileRepository.update({
        google_sync_enabled: 1,
      });

      const client = await clientsRepository.create({
        full_name: 'Marina Silva',
        phone: '11955554444',
      });
      const s1 = await servicesRepository.create({
        name: 'Hidratação',
        category: 'Cabelo',
        duration_minutes: 45,
        price_cents: 9000,
      });
      const s2 = await servicesRepository.create({
        name: 'Escova',
        category: 'Cabelo',
        duration_minutes: 30,
        price_cents: 6000,
      });

      const appt = await appointmentsRepository.create({
        client_id: client.id,
        client_name_snapshot: client.full_name,
        date_iso: '2026-12-20',
        start_time: '10:00',
        services: [
          {
            service_id: s1.id,
            service_name_snapshot: s1.name,
            duration_minutes_snapshot: s1.duration_minutes,
            price_cents_snapshot: s1.price_cents,
          },
        ],
      });

      const rescheduled = await appointmentsRepository.update(appt.id, {
        date_iso: '2026-12-21',
        start_time: '14:30',
        location_type: 'HOME_SERVICE',
        location_detail: 'Rua das Flores, 120',
        duration_minutes: 75,
        total_price_cents: 15000,
        services: [
          {
            service_id: s1.id,
            service_name_snapshot: s1.name,
            duration_minutes_snapshot: s1.duration_minutes,
            price_cents_snapshot: s1.price_cents,
          },
          {
            service_id: s2.id,
            service_name_snapshot: s2.name,
            duration_minutes_snapshot: s2.duration_minutes,
            price_cents_snapshot: s2.price_cents,
          },
        ],
      });

      expect(rescheduled?.date_iso).toBe('2026-12-21');
      expect(rescheduled?.start_time).toBe('14:30');
      expect(rescheduled?.location_type).toBe('HOME_SERVICE');
      expect(rescheduled?.service_summary).toBe('Hidratação + Escova');
      expect(rescheduled?.services).toHaveLength(2);

      const history = await appointmentsRepository.listByClientId(client.id);
      expect(history).toHaveLength(1);
      expect(history[0].services).toHaveLength(2);

      const range = await appointmentsRepository.listByDateRange(
        '2026-12-20',
        '2026-12-22'
      );
      expect(range.map((r) => r.id)).toEqual([appt.id]);

      const syncedProfile = await profileRepository.updateLastGoogleSync(
        '2026-12-21T15:00:00.000Z'
      );
      expect(syncedProfile.last_google_sync_at).toBe('2026-12-21T15:00:00.000Z');

      expect(await appointmentsRepository.softDelete(appt.id)).toBe(true);
      expect(await appointmentsRepository.findById(appt.id)).toBeNull();
      expect(
        await appointmentsRepository.findById(appt.id, { includeDeleted: true })
      ).not.toBeNull();

      const ops = (await syncQueueRepository.listPending()).map(
        (item) => item.operation
      );
      expect(ops).toEqual(['CREATE', 'UPDATE', 'DELETE']);
    });
  });
});
