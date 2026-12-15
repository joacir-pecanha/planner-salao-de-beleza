import type {
  AuraSQLiteDatabase,
  SQLiteBindParams,
  SQLiteBindValue,
  SQLiteRunResult,
  SQLiteVariadicBindParams,
} from '@/infrastructure/database/types';

type NodeSQLiteBindPrimitive = string | number | null | Uint8Array;

interface NodeSQLiteRunResult {
  changes: number | bigint;
  lastInsertRowid: number | bigint;
}

interface NodeSQLiteStatement {
  run(...params: NodeSQLiteBindPrimitive[]): NodeSQLiteRunResult;
  get(...params: NodeSQLiteBindPrimitive[]): Record<string, unknown> | undefined;
  all(...params: NodeSQLiteBindPrimitive[]): Array<Record<string, unknown>>;
}

interface NodeSQLiteDatabase {
  exec(sql: string): void;
  prepare(sql: string): NodeSQLiteStatement;
  close(): void;
}

interface NodeSQLiteModule {
  DatabaseSync: new (location: string) => NodeSQLiteDatabase;
}

declare function require(moduleId: string): unknown;

function loadNodeSqlite(): NodeSQLiteModule {
  return require('node:sqlite') as NodeSQLiteModule;
}

function normalizeBindValue(value: SQLiteBindValue): NodeSQLiteBindPrimitive {
  if (typeof value === 'boolean') {
    return value ? 1 : 0;
  }
  if (value instanceof ArrayBuffer) {
    return new Uint8Array(value);
  }
  return value;
}

function normalizeParams(
  paramsOrFirst?: SQLiteBindParams | SQLiteBindValue,
  rest: SQLiteVariadicBindParams = []
): NodeSQLiteBindPrimitive[] {
  if (paramsOrFirst === undefined) {
    return [];
  }
  if (Array.isArray(paramsOrFirst)) {
    return paramsOrFirst.map(normalizeBindValue);
  }
  if (
    typeof paramsOrFirst === 'object' &&
    paramsOrFirst !== null &&
    !(paramsOrFirst instanceof Uint8Array) &&
    !(paramsOrFirst instanceof ArrayBuffer)
  ) {
    throw new Error(
      'Named object parameters are not supported by sqliteTestAdapter; pass array or variadic parameters.'
    );
  }
  return [paramsOrFirst, ...rest].map(normalizeBindValue);
}

function cloneRow<T>(row: Record<string, unknown>): T {
  return { ...row } as T;
}

/**
 * In-memory or file-backed SQLite adapter powered by Node's built-in `node:sqlite`
 * implementing `AuraSQLiteDatabase` for deterministic offline integration tests.
 */
export class NodeSQLiteTestAdapter implements AuraSQLiteDatabase {
  private readonly db: NodeSQLiteDatabase;
  private transactionDepth = 0;

  constructor(filename = ':memory:') {
    const { DatabaseSync } = loadNodeSqlite();
    this.db = new DatabaseSync(filename);
  }

  async execAsync(source: string): Promise<void> {
    this.db.exec(source);
  }

  async runAsync(
    source: string,
    paramsOrFirst?: SQLiteBindParams | SQLiteBindValue,
    ...rest: SQLiteVariadicBindParams
  ): Promise<SQLiteRunResult> {
    const bound = normalizeParams(paramsOrFirst, rest);
    const result = this.db.prepare(source).run(...bound);
    return {
      changes: Number(result.changes),
      lastInsertRowId: Number(result.lastInsertRowid),
    };
  }

  async getFirstAsync<T>(
    source: string,
    paramsOrFirst?: SQLiteBindParams | SQLiteBindValue,
    ...rest: SQLiteVariadicBindParams
  ): Promise<T | null> {
    const bound = normalizeParams(paramsOrFirst, rest);
    const row = this.db.prepare(source).get(...bound);
    return row === undefined ? null : cloneRow<T>(row);
  }

  async getAllAsync<T>(
    source: string,
    paramsOrFirst?: SQLiteBindParams | SQLiteBindValue,
    ...rest: SQLiteVariadicBindParams
  ): Promise<T[]> {
    const bound = normalizeParams(paramsOrFirst, rest);
    const rows = this.db.prepare(source).all(...bound);
    return rows.map((row) => cloneRow<T>(row));
  }

  async withTransactionAsync(task: () => Promise<void>): Promise<void> {
    const depth = this.transactionDepth;
    this.transactionDepth += 1;

    if (depth === 0) {
      this.db.exec('BEGIN;');
      try {
        await task();
        this.db.exec('COMMIT;');
      } catch (error) {
        this.db.exec('ROLLBACK;');
        throw error;
      } finally {
        this.transactionDepth -= 1;
      }
      return;
    }

    const savepointName = `sp_${depth}`;
    this.db.exec(`SAVEPOINT ${savepointName};`);
    try {
      await task();
      this.db.exec(`RELEASE SAVEPOINT ${savepointName};`);
    } catch (error) {
      this.db.exec(`ROLLBACK TO SAVEPOINT ${savepointName};`);
      this.db.exec(`RELEASE SAVEPOINT ${savepointName};`);
      throw error;
    } finally {
      this.transactionDepth -= 1;
    }
  }

  async closeAsync(): Promise<void> {
    this.db.close();
  }
}
