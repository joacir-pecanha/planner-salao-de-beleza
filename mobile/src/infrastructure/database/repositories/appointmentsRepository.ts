import { getDatabase } from '../db';
import type {
  AppointmentRecord,
  AppointmentServiceRecord,
  AppointmentServiceSnapshotInput,
  AppointmentStatus,
  AppointmentWithServices,
  AuraSQLiteDatabase,
  ClientAppointmentStats,
  CreateAppointmentDTO,
  MonthlyDayCount,
  ProfilePreferencesRecord,
  SQLiteBoolean,
  SyncOperation,
  SyncTarget,
  UpdateAppointmentDTO,
} from '../types';
import {
  assertNonNegativeInteger,
  assertPositiveInteger,
  buildSanitizedSyncPayload,
  generateUuid,
  nowUtcIso,
  toSQLiteBoolean,
} from '../utils';
import { enqueueWithDb } from './syncQueueRepository';

async function resolveSyncTargets(
  db: AuraSQLiteDatabase,
  explicitTargets?: SyncTarget[]
): Promise<SyncTarget[]> {
  if (explicitTargets !== undefined) {
    return Array.from(new Set(explicitTargets));
  }

  const prefs = await db.getFirstAsync<
    Pick<
      ProfilePreferencesRecord,
      'google_sync_enabled' | 'device_calendar_sync_enabled'
    >
  >(
    'SELECT google_sync_enabled, device_calendar_sync_enabled FROM profile_preferences WHERE id = 1 LIMIT 1;'
  );

  const targets: SyncTarget[] = [];
  if (prefs?.google_sync_enabled === 1) {
    targets.push('GOOGLE_CALENDAR');
  }
  if (prefs?.device_calendar_sync_enabled === 1) {
    targets.push('DEVICE_CALENDAR');
  }
  return targets;
}

function validateServiceSnapshots(
  services: AppointmentServiceSnapshotInput[]
): void {
  for (const service of services) {
    if (!service.service_name_snapshot.trim()) {
      throw new Error('service_name_snapshot é obrigatório no snapshot.');
    }
    assertPositiveInteger(
      service.duration_minutes_snapshot,
      'duration_minutes_snapshot'
    );
    assertNonNegativeInteger(
      service.price_cents_snapshot,
      'price_cents_snapshot'
    );
  }
}

async function insertServiceSnapshots(
  db: AuraSQLiteDatabase,
  appointmentId: string,
  services: AppointmentServiceSnapshotInput[]
): Promise<AppointmentServiceRecord[]> {
  const inserted: AppointmentServiceRecord[] = [];
  for (const service of services) {
    const snapshotId = generateUuid();
    const serviceName = service.service_name_snapshot.trim();
    const serviceId = service.service_id ?? null;

    await db.runAsync(
      `INSERT INTO appointment_services (
        id,
        appointment_id,
        service_id,
        service_name_snapshot,
        duration_minutes_snapshot,
        price_cents_snapshot
      ) VALUES (?, ?, ?, ?, ?, ?);`,
      [
        snapshotId,
        appointmentId,
        serviceId,
        serviceName,
        service.duration_minutes_snapshot,
        service.price_cents_snapshot,
      ]
    );

    inserted.push({
      id: snapshotId,
      appointment_id: appointmentId,
      service_id: serviceId,
      service_name_snapshot: serviceName,
      duration_minutes_snapshot: service.duration_minutes_snapshot,
      price_cents_snapshot: service.price_cents_snapshot,
    });
  }
  return inserted;
}

async function attachServicesToAppointments(
  db: AuraSQLiteDatabase,
  appointments: AppointmentRecord[]
): Promise<AppointmentWithServices[]> {
  if (appointments.length === 0) {
    return [];
  }

  const placeholders = appointments.map(() => '?').join(', ');
  const ids = appointments.map((item) => item.id);
  const serviceRows = await db.getAllAsync<AppointmentServiceRecord>(
    `SELECT * FROM appointment_services
     WHERE appointment_id IN (${placeholders})
     ORDER BY rowid ASC;`,
    ids
  );

  const byAppointmentId = new Map<string, AppointmentServiceRecord[]>();
  for (const row of serviceRows) {
    const list = byAppointmentId.get(row.appointment_id);
    if (list) {
      list.push(row);
    } else {
      byAppointmentId.set(row.appointment_id, [row]);
    }
  }

  return appointments.map((appointment) => ({
    ...appointment,
    services: byAppointmentId.get(appointment.id) ?? [],
  }));
}

async function enqueueAppointmentSync(
  db: AuraSQLiteDatabase,
  appointment: AppointmentRecord,
  operation: SyncOperation,
  explicitTargets?: SyncTarget[]
): Promise<void> {
  const targets = await resolveSyncTargets(db, explicitTargets);
  if (targets.length === 0) {
    return;
  }

  const payloadJson = buildSanitizedSyncPayload(appointment);
  for (const target of targets) {
    await enqueueWithDb(db, {
      entity_type: 'APPOINTMENT',
      entity_id: appointment.id,
      operation,
      target,
      payload_json: payloadJson,
    });
  }
}

export const appointmentsRepository = {
  async create(dto: CreateAppointmentDTO): Promise<AppointmentWithServices> {
    const clientNameSnapshot = dto.client_name_snapshot.trim();
    if (!clientNameSnapshot) {
      throw new Error('client_name_snapshot é obrigatório.');
    }

    const servicesInput = dto.services ?? [];
    validateServiceSnapshots(servicesInput);

    const isBlock: SQLiteBoolean = toSQLiteBoolean(dto.is_block ?? 0);
    const computedDuration = servicesInput.reduce(
      (sum, item) => sum + item.duration_minutes_snapshot,
      0
    );
    const durationMinutes = dto.duration_minutes ?? computedDuration;
    assertPositiveInteger(durationMinutes, 'duration_minutes');

    const computedPriceCents = servicesInput.reduce(
      (sum, item) => sum + item.price_cents_snapshot,
      0
    );
    const totalPriceCents =
      isBlock === 1 ? 0 : (dto.total_price_cents ?? computedPriceCents);
    assertNonNegativeInteger(totalPriceCents, 'total_price_cents');

    const serviceSummary =
      dto.service_summary?.trim() ||
      (servicesInput.length > 0
        ? servicesInput
            .map((item) => item.service_name_snapshot.trim())
            .join(' + ')
        : clientNameSnapshot);

    const appointmentId = dto.id ?? generateUuid();
    const now = nowUtcIso();

    const record: AppointmentRecord = {
      id: appointmentId,
      client_id: isBlock === 1 ? null : (dto.client_id ?? null),
      client_name_snapshot: clientNameSnapshot,
      is_block: isBlock,
      service_summary: serviceSummary,
      duration_minutes: durationMinutes,
      total_price_cents: totalPriceCents,
      date_iso: dto.date_iso,
      start_time: dto.start_time,
      location_type: dto.location_type ?? 'STUDIO',
      location_detail: dto.location_detail?.trim() || null,
      notes: dto.notes?.trim() || null,
      status: dto.status ?? 'SCHEDULED',
      origin: dto.origin ?? 'LOCAL',
      google_event_id: dto.google_event_id ?? null,
      native_event_id: dto.native_event_id ?? null,
      local_notification_id: dto.local_notification_id ?? null,
      sync_status: dto.sync_status ?? 'PENDING',
      updated_at: now,
      deleted_at: null,
    };

    const db = await getDatabase();
    let insertedServices: AppointmentServiceRecord[] = [];

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO appointments (
          id,
          client_id,
          client_name_snapshot,
          is_block,
          service_summary,
          duration_minutes,
          total_price_cents,
          date_iso,
          start_time,
          location_type,
          location_detail,
          notes,
          status,
          origin,
          google_event_id,
          native_event_id,
          local_notification_id,
          sync_status,
          updated_at,
          deleted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL);`,
        [
          record.id,
          record.client_id,
          record.client_name_snapshot,
          record.is_block,
          record.service_summary,
          record.duration_minutes,
          record.total_price_cents,
          record.date_iso,
          record.start_time,
          record.location_type,
          record.location_detail,
          record.notes,
          record.status,
          record.origin,
          record.google_event_id,
          record.native_event_id,
          record.local_notification_id,
          record.sync_status,
          record.updated_at,
        ]
      );

      insertedServices = await insertServiceSnapshots(
        db,
        record.id,
        servicesInput
      );

      await enqueueAppointmentSync(
        db,
        record,
        'CREATE',
        dto.enqueueSyncTargets
      );
    });

    return {
      ...record,
      services: insertedServices,
    };
  },

  async findById(
    id: string,
    options?: { includeDeleted?: boolean }
  ): Promise<AppointmentWithServices | null> {
    const db = await getDatabase();
    const sql = options?.includeDeleted
      ? 'SELECT * FROM appointments WHERE id = ? LIMIT 1;'
      : 'SELECT * FROM appointments WHERE id = ? AND deleted_at IS NULL LIMIT 1;';
    const appointment = await db.getFirstAsync<AppointmentRecord>(sql, [id]);
    if (!appointment) {
      return null;
    }

    const services = await db.getAllAsync<AppointmentServiceRecord>(
      'SELECT * FROM appointment_services WHERE appointment_id = ? ORDER BY rowid ASC;',
      [appointment.id]
    );

    return {
      ...appointment,
      services,
    };
  },

  async listByDate(
    dateIso: string,
    options?: { includeDeleted?: boolean }
  ): Promise<AppointmentWithServices[]> {
    const db = await getDatabase();
    const sql = options?.includeDeleted
      ? 'SELECT * FROM appointments WHERE date_iso = ? ORDER BY start_time ASC, id ASC;'
      : 'SELECT * FROM appointments WHERE date_iso = ? AND deleted_at IS NULL ORDER BY start_time ASC, id ASC;';
    const rows = await db.getAllAsync<AppointmentRecord>(sql, [dateIso]);
    return attachServicesToAppointments(db, rows);
  },

  async listByDateRange(
    startDateIso: string,
    endDateIso: string,
    options?: { includeDeleted?: boolean }
  ): Promise<AppointmentRecord[]> {
    const db = await getDatabase();
    const sql = options?.includeDeleted
      ? 'SELECT * FROM appointments WHERE date_iso BETWEEN ? AND ? ORDER BY date_iso ASC, start_time ASC;'
      : 'SELECT * FROM appointments WHERE date_iso BETWEEN ? AND ? AND deleted_at IS NULL ORDER BY date_iso ASC, start_time ASC;';
    return db.getAllAsync<AppointmentRecord>(sql, [startDateIso, endDateIso]);
  },

  async getMonthlyCounts(
    startDateIso: string,
    endDateIso: string
  ): Promise<MonthlyDayCount[]> {
    const db = await getDatabase();
    return db.getAllAsync<MonthlyDayCount>(
      `SELECT date_iso,
              SUM(CASE WHEN is_block = 0 AND status NOT IN ('CANCELLED', 'NO_SHOW') THEN 1 ELSE 0 END) AS active_appointments,
              SUM(CASE WHEN is_block = 1 AND status != 'CANCELLED' THEN 1 ELSE 0 END) AS block_count,
              SUM(CASE WHEN origin IN ('GOOGLE', 'MERGED') AND status NOT IN ('CANCELLED', 'NO_SHOW') THEN 1 ELSE 0 END) AS google_count
       FROM appointments
       WHERE date_iso BETWEEN ? AND ? AND deleted_at IS NULL
       GROUP BY date_iso
       ORDER BY date_iso ASC;`,
      [startDateIso, endDateIso]
    );
  },

  async listByClientId(clientId: string): Promise<AppointmentWithServices[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<AppointmentRecord>(
      `SELECT * FROM appointments
       WHERE client_id = ? AND deleted_at IS NULL
       ORDER BY date_iso DESC, start_time DESC;`,
      [clientId]
    );
    return attachServicesToAppointments(db, rows);
  },

  async getClientStats(clientId: string): Promise<ClientAppointmentStats> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<ClientAppointmentStats>(
      `SELECT
         COALESCE(SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END), 0) AS completed_count,
         COALESCE(SUM(CASE WHEN status = 'NO_SHOW' THEN 1 ELSE 0 END), 0) AS no_show_count,
         COUNT(*) AS total_count
       FROM appointments
       WHERE client_id = ? AND deleted_at IS NULL;`,
      [clientId]
    );
    return (
      row ?? {
        completed_count: 0,
        no_show_count: 0,
        total_count: 0,
      }
    );
  },

  async update(
    id: string,
    dto: UpdateAppointmentDTO
  ): Promise<AppointmentWithServices | null> {
    if (dto.services !== undefined) {
      validateServiceSnapshots(dto.services);
    }

    const db = await getDatabase();
    let updatedResult: AppointmentWithServices | null = null;

    await db.withTransactionAsync(async () => {
      const existing = await db.getFirstAsync<AppointmentRecord>(
        'SELECT * FROM appointments WHERE id = ? AND deleted_at IS NULL LIMIT 1;',
        [id]
      );
      if (!existing) {
        return;
      }

      const clientNameSnapshot =
        dto.client_name_snapshot !== undefined
          ? dto.client_name_snapshot.trim()
          : existing.client_name_snapshot;
      if (!clientNameSnapshot) {
        throw new Error('client_name_snapshot não pode ser vazio.');
      }

      const isBlock: SQLiteBoolean =
        dto.is_block !== undefined
          ? toSQLiteBoolean(dto.is_block)
          : existing.is_block;

      const durationMinutes =
        dto.duration_minutes ?? existing.duration_minutes;
      assertPositiveInteger(durationMinutes, 'duration_minutes');

      const totalPriceCents =
        isBlock === 1
          ? 0
          : (dto.total_price_cents ?? existing.total_price_cents);
      assertNonNegativeInteger(totalPriceCents, 'total_price_cents');

      const serviceSummary =
        dto.service_summary !== undefined
          ? dto.service_summary.trim()
          : dto.services !== undefined && dto.services.length > 0
            ? dto.services
                .map((item) => item.service_name_snapshot.trim())
                .join(' + ')
            : existing.service_summary;

      const updatedRecord: AppointmentRecord = {
        ...existing,
        client_id:
          isBlock === 1
            ? null
            : dto.client_id !== undefined
              ? dto.client_id
              : existing.client_id,
        client_name_snapshot: clientNameSnapshot,
        is_block: isBlock,
        service_summary: serviceSummary,
        duration_minutes: durationMinutes,
        total_price_cents: totalPriceCents,
        date_iso: dto.date_iso ?? existing.date_iso,
        start_time: dto.start_time ?? existing.start_time,
        location_type: dto.location_type ?? existing.location_type,
        location_detail:
          dto.location_detail !== undefined
            ? dto.location_detail?.trim() || null
            : existing.location_detail,
        notes:
          dto.notes !== undefined
            ? dto.notes?.trim() || null
            : existing.notes,
        status: dto.status ?? existing.status,
        origin: dto.origin ?? existing.origin,
        google_event_id:
          dto.google_event_id !== undefined
            ? dto.google_event_id
            : existing.google_event_id,
        native_event_id:
          dto.native_event_id !== undefined
            ? dto.native_event_id
            : existing.native_event_id,
        local_notification_id:
          dto.local_notification_id !== undefined
            ? dto.local_notification_id
            : existing.local_notification_id,
        sync_status: dto.sync_status ?? 'PENDING',
        updated_at: nowUtcIso(),
      };

      await db.runAsync(
        `UPDATE appointments
         SET client_id = ?,
             client_name_snapshot = ?,
             is_block = ?,
             service_summary = ?,
             duration_minutes = ?,
             total_price_cents = ?,
             date_iso = ?,
             start_time = ?,
             location_type = ?,
             location_detail = ?,
             notes = ?,
             status = ?,
             origin = ?,
             google_event_id = ?,
             native_event_id = ?,
             local_notification_id = ?,
             sync_status = ?,
             updated_at = ?
         WHERE id = ?;`,
        [
          updatedRecord.client_id,
          updatedRecord.client_name_snapshot,
          updatedRecord.is_block,
          updatedRecord.service_summary,
          updatedRecord.duration_minutes,
          updatedRecord.total_price_cents,
          updatedRecord.date_iso,
          updatedRecord.start_time,
          updatedRecord.location_type,
          updatedRecord.location_detail,
          updatedRecord.notes,
          updatedRecord.status,
          updatedRecord.origin,
          updatedRecord.google_event_id,
          updatedRecord.native_event_id,
          updatedRecord.local_notification_id,
          updatedRecord.sync_status,
          updatedRecord.updated_at,
          id,
        ]
      );

      let services: AppointmentServiceRecord[];
      if (dto.services !== undefined) {
        await db.runAsync(
          'DELETE FROM appointment_services WHERE appointment_id = ?;',
          [id]
        );
        services = await insertServiceSnapshots(db, id, dto.services);
      } else {
        services = await db.getAllAsync<AppointmentServiceRecord>(
          'SELECT * FROM appointment_services WHERE appointment_id = ? ORDER BY rowid ASC;',
          [id]
        );
      }

      await enqueueAppointmentSync(
        db,
        updatedRecord,
        'UPDATE',
        dto.enqueueSyncTargets
      );

      updatedResult = {
        ...updatedRecord,
        services,
      };
    });

    return updatedResult;
  },

  async updateStatus(
    id: string,
    status: AppointmentStatus,
    options?: { enqueueSyncTargets?: SyncTarget[] }
  ): Promise<AppointmentWithServices | null> {
    const db = await getDatabase();
    let result: AppointmentWithServices | null = null;

    await db.withTransactionAsync(async () => {
      const existing = await db.getFirstAsync<AppointmentRecord>(
        'SELECT * FROM appointments WHERE id = ? AND deleted_at IS NULL LIMIT 1;',
        [id]
      );
      if (!existing) {
        return;
      }

      const updatedRecord: AppointmentRecord = {
        ...existing,
        status,
        sync_status: 'PENDING',
        updated_at: nowUtcIso(),
      };

      await db.runAsync(
        `UPDATE appointments
         SET status = ?,
             sync_status = ?,
             updated_at = ?
         WHERE id = ?;`,
        [
          updatedRecord.status,
          updatedRecord.sync_status,
          updatedRecord.updated_at,
          id,
        ]
      );

      const services = await db.getAllAsync<AppointmentServiceRecord>(
        'SELECT * FROM appointment_services WHERE appointment_id = ? ORDER BY rowid ASC;',
        [id]
      );

      const operation: SyncOperation =
        status === 'CANCELLED' || status === 'NO_SHOW' ? 'DELETE' : 'UPDATE';
      await enqueueAppointmentSync(
        db,
        updatedRecord,
        operation,
        options?.enqueueSyncTargets
      );

      result = {
        ...updatedRecord,
        services,
      };
    });

    return result;
  },

  async softDelete(
    id: string,
    options?: { enqueueSyncTargets?: SyncTarget[] }
  ): Promise<boolean> {
    const db = await getDatabase();
    let deleted = false;

    await db.withTransactionAsync(async () => {
      const existing = await db.getFirstAsync<AppointmentRecord>(
        'SELECT * FROM appointments WHERE id = ? AND deleted_at IS NULL LIMIT 1;',
        [id]
      );
      if (!existing) {
        return;
      }

      const now = nowUtcIso();
      const updatedRecord: AppointmentRecord = {
        ...existing,
        sync_status: 'PENDING',
        updated_at: now,
        deleted_at: now,
      };

      const res = await db.runAsync(
        `UPDATE appointments
         SET deleted_at = ?,
             updated_at = ?,
             sync_status = 'PENDING'
         WHERE id = ? AND deleted_at IS NULL;`,
        [now, now, id]
      );

      if (res.changes > 0) {
        deleted = true;
        await enqueueAppointmentSync(
          db,
          updatedRecord,
          'DELETE',
          options?.enqueueSyncTargets
        );
      }
    });

    return deleted;
  },

  async hardDelete(
    id: string,
    options?: { enqueueSyncTargets?: SyncTarget[] }
  ): Promise<boolean> {
    const db = await getDatabase();
    let deleted = false;

    await db.withTransactionAsync(async () => {
      const existing = await db.getFirstAsync<AppointmentRecord>(
        'SELECT * FROM appointments WHERE id = ? LIMIT 1;',
        [id]
      );
      if (!existing) {
        return;
      }

      const res = await db.runAsync(
        'DELETE FROM appointments WHERE id = ?;',
        [id]
      );

      if (res.changes > 0) {
        deleted = true;
        const deletedRecord: AppointmentRecord = {
          ...existing,
          deleted_at: existing.deleted_at ?? nowUtcIso(),
          updated_at: nowUtcIso(),
        };
        await enqueueAppointmentSync(
          db,
          deletedRecord,
          'DELETE',
          options?.enqueueSyncTargets
        );
      }
    });

    return deleted;
  },
};
