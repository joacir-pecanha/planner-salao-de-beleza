import * as SQLite from 'expo-sqlite';
import { runMigrations } from './migrations';
import type { AuraSQLiteDatabase } from './types';

export const DATABASE_NAME = 'aura_planner.db';
export const DATABASE_OPEN_TIMEOUT_MS = 10_000;

let dbInstance: AuraSQLiteDatabase | null = null;
let isInitialized = false;
let initializationPromise: Promise<AuraSQLiteDatabase> | null = null;

async function openDatabaseWithTimeout(
  name: string,
  timeoutMs = DATABASE_OPEN_TIMEOUT_MS
): Promise<AuraSQLiteDatabase> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new Error(
          'Tempo limite ao abrir o banco local SQLite. Reinicie o servidor Expo com --clear ou feche outras abas usando o aplicativo.'
        )
      );
    }, timeoutMs);
  });

  try {
    return await Promise.race([
      SQLite.openDatabaseAsync(name),
      timeoutPromise,
    ]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

/**
 * Configures connection-level pragmas outside any transaction:
 * - WAL journal mode for crash resilience and non-blocking reads (EX-03)
 * - Foreign key enforcement for relational integrity and cascading deletes (RT-03)
 */
export async function configureConnection(
  db: AuraSQLiteDatabase
): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');
}

/**
 * Initializes the singleton SQLite database connection, applies pragmas,
 * and runs pending versioned schema migrations idempotently.
 */
export async function initDatabase(): Promise<AuraSQLiteDatabase> {
  if (dbInstance && isInitialized) {
    return dbInstance;
  }

  if (initializationPromise) {
    return initializationPromise;
  }

  initializationPromise = (async () => {
    const targetDb: AuraSQLiteDatabase =
      dbInstance ?? (await openDatabaseWithTimeout(DATABASE_NAME));

    await configureConnection(targetDb);
    await runMigrations(targetDb);

    dbInstance = targetDb;
    isInitialized = true;
    return targetDb;
  })();

  try {
    return await initializationPromise;
  } finally {
    initializationPromise = null;
  }
}

/**
 * Returns the initialized singleton SQLite database instance.
 */
export async function getDatabase(): Promise<AuraSQLiteDatabase> {
  return initDatabase();
}

/**
 * Injects a custom SQLite database instance (e.g., an in-memory adapter in tests)
 * for deterministic offline testing without touching device storage (RT-04).
 */
export function setDatabaseInstance(instance: AuraSQLiteDatabase | null): void {
  dbInstance = instance;
  isInitialized = false;
  initializationPromise = null;
}

/**
 * Closes the active database connection and resets singleton initialization state.
 */
export async function closeDatabase(): Promise<void> {
  const current = dbInstance;
  dbInstance = null;
  isInitialized = false;
  initializationPromise = null;

  if (current) {
    await current.closeAsync();
  }
}
