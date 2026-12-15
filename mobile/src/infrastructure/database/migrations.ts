import type {
  AuraSQLiteDatabase,
  MigrationRunResult,
  ProfilePreferencesRecord,
} from './types';

export const LATEST_SCHEMA_VERSION = 1;

export const DEFAULT_PROFILE_PREFERENCES: Omit<ProfilePreferencesRecord, 'updated_at'> = {
  id: 1,
  studio_name: 'Meu Estúdio',
  professional_name: 'Profissional',
  specialty: 'Beleza e Estética',
  contact_email: null,
  avatar_uri: null,
  initials: 'ME',
  workday_start: '08:30',
  workday_end: '18:00',
  active_days: '2,3,4,5,6',
  default_duration_minutes: 50,
  auto_reminder_enabled: 1,
  reminder_minutes_before: 15,
  morning_summary_enabled: 1,
  morning_summary_time: '07:30',
  google_sync_enabled: 0,
  device_calendar_sync_enabled: 0,
  last_google_sync_at: null,
};

interface MigrationStep {
  version: number;
  up: (db: AuraSQLiteDatabase) => Promise<void>;
}

const V1_SCHEMA_DDL = `
CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  technical_notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  price_cents INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY NOT NULL,
  client_id TEXT REFERENCES clients(id),
  client_name_snapshot TEXT NOT NULL,
  is_block INTEGER NOT NULL DEFAULT 0,
  service_summary TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  total_price_cents INTEGER NOT NULL DEFAULT 0,
  date_iso TEXT NOT NULL,
  start_time TEXT NOT NULL,
  location_type TEXT NOT NULL DEFAULT 'STUDIO',
  location_detail TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'SCHEDULED',
  origin TEXT NOT NULL DEFAULT 'LOCAL',
  google_event_id TEXT,
  native_event_id TEXT,
  local_notification_id TEXT,
  sync_status TEXT NOT NULL DEFAULT 'PENDING',
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS appointment_services (
  id TEXT PRIMARY KEY NOT NULL,
  appointment_id TEXT NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  service_id TEXT REFERENCES services(id),
  service_name_snapshot TEXT NOT NULL,
  duration_minutes_snapshot INTEGER NOT NULL,
  price_cents_snapshot INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS profile_preferences (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  studio_name TEXT NOT NULL,
  professional_name TEXT NOT NULL,
  specialty TEXT,
  contact_email TEXT,
  avatar_uri TEXT,
  initials TEXT NOT NULL,
  workday_start TEXT NOT NULL DEFAULT '08:30',
  workday_end TEXT NOT NULL DEFAULT '18:00',
  active_days TEXT NOT NULL DEFAULT '2,3,4,5,6',
  default_duration_minutes INTEGER NOT NULL DEFAULT 50,
  auto_reminder_enabled INTEGER NOT NULL DEFAULT 1,
  reminder_minutes_before INTEGER NOT NULL DEFAULT 15,
  morning_summary_enabled INTEGER NOT NULL DEFAULT 1,
  morning_summary_time TEXT NOT NULL DEFAULT '07:30',
  google_sync_enabled INTEGER NOT NULL DEFAULT 0,
  device_calendar_sync_enabled INTEGER NOT NULL DEFAULT 0,
  last_google_sync_at TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  target TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_clients_full_name
  ON clients(full_name);

CREATE INDEX IF NOT EXISTS idx_clients_phone
  ON clients(phone);

CREATE INDEX IF NOT EXISTS idx_clients_deleted_at
  ON clients(deleted_at);

CREATE INDEX IF NOT EXISTS idx_services_active_category
  ON services(active, category, name);

CREATE INDEX IF NOT EXISTS idx_appointments_date_start
  ON appointments(date_iso, start_time);

CREATE INDEX IF NOT EXISTS idx_appointments_client_id
  ON appointments(client_id);

CREATE INDEX IF NOT EXISTS idx_appointments_status
  ON appointments(status);

CREATE INDEX IF NOT EXISTS idx_appointments_sync_status
  ON appointments(sync_status);

CREATE INDEX IF NOT EXISTS idx_appointment_services_appointment_id
  ON appointment_services(appointment_id);

CREATE INDEX IF NOT EXISTS idx_sync_queue_fifo
  ON sync_queue(created_at ASC, id ASC);

CREATE INDEX IF NOT EXISTS idx_sync_queue_entity
  ON sync_queue(entity_type, entity_id, target);
`;

export async function seedDefaultProfilePreferences(
  db: AuraSQLiteDatabase
): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT OR IGNORE INTO profile_preferences (
      id,
      studio_name,
      professional_name,
      specialty,
      contact_email,
      avatar_uri,
      initials,
      workday_start,
      workday_end,
      active_days,
      default_duration_minutes,
      auto_reminder_enabled,
      reminder_minutes_before,
      morning_summary_enabled,
      morning_summary_time,
      google_sync_enabled,
      device_calendar_sync_enabled,
      last_google_sync_at,
      updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      DEFAULT_PROFILE_PREFERENCES.id,
      DEFAULT_PROFILE_PREFERENCES.studio_name,
      DEFAULT_PROFILE_PREFERENCES.professional_name,
      DEFAULT_PROFILE_PREFERENCES.specialty,
      DEFAULT_PROFILE_PREFERENCES.contact_email,
      DEFAULT_PROFILE_PREFERENCES.avatar_uri,
      DEFAULT_PROFILE_PREFERENCES.initials,
      DEFAULT_PROFILE_PREFERENCES.workday_start,
      DEFAULT_PROFILE_PREFERENCES.workday_end,
      DEFAULT_PROFILE_PREFERENCES.active_days,
      DEFAULT_PROFILE_PREFERENCES.default_duration_minutes,
      DEFAULT_PROFILE_PREFERENCES.auto_reminder_enabled,
      DEFAULT_PROFILE_PREFERENCES.reminder_minutes_before,
      DEFAULT_PROFILE_PREFERENCES.morning_summary_enabled,
      DEFAULT_PROFILE_PREFERENCES.morning_summary_time,
      DEFAULT_PROFILE_PREFERENCES.google_sync_enabled,
      DEFAULT_PROFILE_PREFERENCES.device_calendar_sync_enabled,
      DEFAULT_PROFILE_PREFERENCES.last_google_sync_at,
      now,
    ]
  );
}

const MIGRATIONS: readonly MigrationStep[] = [
  {
    version: 1,
    up: async (db) => {
      await db.execAsync(V1_SCHEMA_DDL);
      await seedDefaultProfilePreferences(db);
    },
  },
];

export async function getSchemaVersion(db: AuraSQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version;'
  );
  return row?.user_version ?? 0;
}

/**
 * Applies pending schema migrations inside transactions controlled by `PRAGMA user_version`.
 * Safe to re-run on every app startup without losing existing user data (EX-01).
 */
export async function runMigrations(
  db: AuraSQLiteDatabase
): Promise<MigrationRunResult> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const previousVersion = await getSchemaVersion(db);

  if (previousVersion >= LATEST_SCHEMA_VERSION) {
    return {
      previousVersion,
      currentVersion: previousVersion,
      appliedVersions: [],
    };
  }

  let currentVersion = previousVersion;
  const appliedVersions: number[] = [];

  for (const migration of MIGRATIONS) {
    if (migration.version <= currentVersion) {
      continue;
    }

    await db.withTransactionAsync(async () => {
      await migration.up(db);
      await db.execAsync(`PRAGMA user_version = ${migration.version};`);
    });

    currentVersion = migration.version;
    appliedVersions.push(migration.version);
  }

  return {
    previousVersion,
    currentVersion,
    appliedVersions,
  };
}
