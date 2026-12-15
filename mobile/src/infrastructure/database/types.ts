import type {
  SQLiteBindParams,
  SQLiteBindValue,
  SQLiteRunResult,
  SQLiteVariadicBindParams,
} from 'expo-sqlite';

export type {
  SQLiteBindParams,
  SQLiteBindValue,
  SQLiteRunResult,
  SQLiteVariadicBindParams,
};

export type SQLiteBoolean = 0 | 1;

export const APPOINTMENT_STATUSES = [
  'SCHEDULED',
  'CONFIRMED',
  'COMPLETED',
  'NO_SHOW',
  'CANCELLED',
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_ORIGINS = ['LOCAL', 'GOOGLE', 'MERGED'] as const;
export type AppointmentOrigin = (typeof APPOINTMENT_ORIGINS)[number];

export const LOCATION_TYPES = ['STUDIO', 'HOME_SERVICE'] as const;
export type LocationType = (typeof LOCATION_TYPES)[number];

export const SERVICE_CATEGORIES = [
  'Cabelo',
  'Estética',
  'Unhas',
  'Sobrancelhas',
  'Depilação',
  'Outros',
] as const;
export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export const SYNC_STATUSES = ['SYNCED', 'PENDING', 'ERROR'] as const;
export type SyncStatus = (typeof SYNC_STATUSES)[number];

export const SYNC_ENTITY_TYPES = ['APPOINTMENT'] as const;
export type SyncEntityType = (typeof SYNC_ENTITY_TYPES)[number];

export const SYNC_OPERATIONS = ['CREATE', 'UPDATE', 'DELETE'] as const;
export type SyncOperation = (typeof SYNC_OPERATIONS)[number];

export const SYNC_TARGETS = ['GOOGLE_CALENDAR', 'DEVICE_CALENDAR'] as const;
export type SyncTarget = (typeof SYNC_TARGETS)[number];

/**
 * 4.1 Tabela `clients`
 */
export interface ClientRecord {
  id: string;
  full_name: string;
  phone: string | null;
  technical_notes: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

/**
 * 4.2 Tabela `services`
 */
export interface ServiceRecord {
  id: string;
  name: string;
  category: ServiceCategory;
  duration_minutes: number;
  price_cents: number;
  active: SQLiteBoolean;
  created_at: string;
  updated_at: string;
}

/**
 * 4.3 Tabela `appointments`
 */
export interface AppointmentRecord {
  id: string;
  client_id: string | null;
  client_name_snapshot: string;
  is_block: SQLiteBoolean;
  service_summary: string;
  duration_minutes: number;
  total_price_cents: number;
  date_iso: string;
  start_time: string;
  location_type: LocationType;
  location_detail: string | null;
  notes: string | null;
  status: AppointmentStatus;
  origin: AppointmentOrigin;
  google_event_id: string | null;
  native_event_id: string | null;
  local_notification_id: string | null;
  sync_status: SyncStatus;
  updated_at: string;
  deleted_at: string | null;
}

/**
 * 4.4 Tabela `appointment_services`
 */
export interface AppointmentServiceRecord {
  id: string;
  appointment_id: string;
  service_id: string | null;
  service_name_snapshot: string;
  duration_minutes_snapshot: number;
  price_cents_snapshot: number;
}

/**
 * 4.5 Tabela `profile_preferences`
 */
export interface ProfilePreferencesRecord {
  id: 1;
  studio_name: string;
  professional_name: string;
  specialty: string | null;
  contact_email: string | null;
  avatar_uri: string | null;
  initials: string;
  workday_start: string;
  workday_end: string;
  active_days: string;
  default_duration_minutes: number;
  auto_reminder_enabled: SQLiteBoolean;
  reminder_minutes_before: number;
  morning_summary_enabled: SQLiteBoolean;
  morning_summary_time: string;
  google_sync_enabled: SQLiteBoolean;
  device_calendar_sync_enabled: SQLiteBoolean;
  last_google_sync_at: string | null;
  updated_at: string;
}

/**
 * 4.6 Tabela `sync_queue`
 */
export interface SyncQueueRecord {
  id: number;
  entity_type: SyncEntityType;
  entity_id: string;
  operation: SyncOperation;
  target: SyncTarget;
  payload_json: string;
  attempts: number;
  last_error: string | null;
  created_at: string;
}

/**
 * Aggregate appointment with its immutable service snapshots.
 */
export interface AppointmentWithServices extends AppointmentRecord {
  services: AppointmentServiceRecord[];
}

/**
 * Monthly calendar day summary (Feature 01).
 */
export interface MonthlyDayCount {
  date_iso: string;
  active_appointments: number;
  block_count: number;
  google_count: number;
}

/**
 * Client appointment attendance summary (Feature 07).
 */
export interface ClientAppointmentStats {
  completed_count: number;
  no_show_count: number;
  total_count: number;
}

export interface CreateClientDTO {
  id?: string;
  full_name: string;
  phone?: string | null;
  technical_notes?: string | null;
}

export interface UpdateClientDTO {
  full_name?: string;
  phone?: string | null;
  technical_notes?: string | null;
}

export interface CreateServiceDTO {
  id?: string;
  name: string;
  category: ServiceCategory;
  duration_minutes: number;
  price_cents: number;
  active?: boolean | SQLiteBoolean;
}

export interface UpdateServiceDTO {
  name?: string;
  category?: ServiceCategory;
  duration_minutes?: number;
  price_cents?: number;
  active?: boolean | SQLiteBoolean;
}

export interface AppointmentServiceSnapshotInput {
  service_id?: string | null;
  service_name_snapshot: string;
  duration_minutes_snapshot: number;
  price_cents_snapshot: number;
}

export interface CreateAppointmentDTO {
  id?: string;
  client_id?: string | null;
  client_name_snapshot: string;
  is_block?: boolean | SQLiteBoolean;
  service_summary?: string;
  duration_minutes?: number;
  total_price_cents?: number;
  date_iso: string;
  start_time: string;
  location_type?: LocationType;
  location_detail?: string | null;
  notes?: string | null;
  status?: AppointmentStatus;
  origin?: AppointmentOrigin;
  google_event_id?: string | null;
  native_event_id?: string | null;
  local_notification_id?: string | null;
  sync_status?: SyncStatus;
  services?: AppointmentServiceSnapshotInput[];
  enqueueSyncTargets?: SyncTarget[];
}

export interface UpdateAppointmentDTO {
  client_id?: string | null;
  client_name_snapshot?: string;
  is_block?: boolean | SQLiteBoolean;
  service_summary?: string;
  duration_minutes?: number;
  total_price_cents?: number;
  date_iso?: string;
  start_time?: string;
  location_type?: LocationType;
  location_detail?: string | null;
  notes?: string | null;
  status?: AppointmentStatus;
  origin?: AppointmentOrigin;
  google_event_id?: string | null;
  native_event_id?: string | null;
  local_notification_id?: string | null;
  sync_status?: SyncStatus;
  services?: AppointmentServiceSnapshotInput[];
  enqueueSyncTargets?: SyncTarget[];
}

export interface UpdateProfilePreferencesDTO {
  studio_name?: string;
  professional_name?: string;
  specialty?: string | null;
  contact_email?: string | null;
  avatar_uri?: string | null;
  initials?: string;
  workday_start?: string;
  workday_end?: string;
  active_days?: string;
  default_duration_minutes?: number;
  auto_reminder_enabled?: boolean | SQLiteBoolean;
  reminder_minutes_before?: number;
  morning_summary_enabled?: boolean | SQLiteBoolean;
  morning_summary_time?: string;
  google_sync_enabled?: boolean | SQLiteBoolean;
  device_calendar_sync_enabled?: boolean | SQLiteBoolean;
  last_google_sync_at?: string | null;
}

export interface EnqueueSyncItemDTO {
  entity_type: SyncEntityType;
  entity_id: string;
  operation: SyncOperation;
  target: SyncTarget;
  payload_json: string;
  created_at?: string;
}

/**
 * Sanitized appointment payload for external calendars (Feature 05).
 * Strictly omits financial values (`total_price_cents`, `price_cents_snapshot`)
 * and sensitive client data (`technical_notes`).
 */
export interface SanitizedAppointmentSyncPayload {
  id: string;
  client_name_snapshot: string;
  is_block: SQLiteBoolean;
  service_summary: string;
  duration_minutes: number;
  date_iso: string;
  start_time: string;
  location_type: LocationType;
  location_detail: string | null;
  notes: string | null;
  status: AppointmentStatus;
  google_event_id: string | null;
  native_event_id: string | null;
  updated_at: string;
  deleted_at: string | null;
}

export interface MigrationRunResult {
  previousVersion: number;
  currentVersion: number;
  appliedVersions: number[];
}

/**
 * Structural contract matching `expo-sqlite`'s `SQLiteDatabase` async API
 * so real Expo databases and deterministic test adapters can be injected seamlessly.
 */
export interface AuraSQLiteDatabase {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params: SQLiteBindParams): Promise<SQLiteRunResult>;
  runAsync(source: string, ...params: SQLiteVariadicBindParams): Promise<SQLiteRunResult>;
  getFirstAsync<T>(source: string, params: SQLiteBindParams): Promise<T | null>;
  getFirstAsync<T>(source: string, ...params: SQLiteVariadicBindParams): Promise<T | null>;
  getAllAsync<T>(source: string, params: SQLiteBindParams): Promise<T[]>;
  getAllAsync<T>(source: string, ...params: SQLiteVariadicBindParams): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
  closeAsync(): Promise<void>;
}
