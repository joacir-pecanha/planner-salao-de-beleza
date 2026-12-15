import * as Crypto from 'expo-crypto';
import type {
  AppointmentRecord,
  SQLiteBoolean,
  SanitizedAppointmentSyncPayload,
} from './types';

export function generateUuid(): string {
  return Crypto.randomUUID();
}

export function nowUtcIso(): string {
  return new Date().toISOString();
}

export function normalizePhone(phone?: string | null): string | null {
  if (!phone) {
    return null;
  }
  const digits = phone.replace(/\D/g, '');
  return digits.length > 0 ? digits : null;
}

export function assertNonNegativeInteger(value: number, fieldName: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${fieldName} deve ser um inteiro não negativo (recebido: ${value}).`);
  }
}

export function assertPositiveInteger(value: number, fieldName: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${fieldName} deve ser um inteiro positivo maior que zero (recebido: ${value}).`);
  }
}

export function toSQLiteBoolean(value: boolean | SQLiteBoolean): SQLiteBoolean {
  return value === true || value === 1 ? 1 : 0;
}

/**
 * Serializes appointment fields for external calendar sync without exposing
 * financial values (`total_price_cents`, `price_cents_snapshot`) or
 * client clinical notes (`technical_notes`).
 */
export function buildSanitizedSyncPayload(
  appointment: AppointmentRecord
): string {
  const payload: SanitizedAppointmentSyncPayload = {
    id: appointment.id,
    client_name_snapshot: appointment.client_name_snapshot,
    is_block: appointment.is_block,
    service_summary: appointment.service_summary,
    duration_minutes: appointment.duration_minutes,
    date_iso: appointment.date_iso,
    start_time: appointment.start_time,
    location_type: appointment.location_type,
    location_detail: appointment.location_detail,
    notes: appointment.notes,
    status: appointment.status,
    google_event_id: appointment.google_event_id,
    native_event_id: appointment.native_event_id,
    updated_at: appointment.updated_at,
    deleted_at: appointment.deleted_at,
  };

  return JSON.stringify(payload);
}
