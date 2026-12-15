import { getDatabase } from '../db';
import type {
  AuraSQLiteDatabase,
  EnqueueSyncItemDTO,
  SQLiteBindValue,
  SyncQueueRecord,
  SyncTarget,
} from '../types';
import { nowUtcIso } from '../utils';

/**
 * Inserts a sync item using an already-opened database connection so callers
 * can enlist it inside an atomic `withTransactionAsync` block.
 */
export async function enqueueWithDb(
  db: AuraSQLiteDatabase,
  dto: EnqueueSyncItemDTO
): Promise<SyncQueueRecord> {
  const createdAt = dto.created_at ?? nowUtcIso();
  const result = await db.runAsync(
    `INSERT INTO sync_queue (
      entity_type,
      entity_id,
      operation,
      target,
      payload_json,
      attempts,
      last_error,
      created_at
    ) VALUES (?, ?, ?, ?, ?, 0, NULL, ?);`,
    [
      dto.entity_type,
      dto.entity_id,
      dto.operation,
      dto.target,
      dto.payload_json,
      createdAt,
    ]
  );

  return {
    id: result.lastInsertRowId,
    entity_type: dto.entity_type,
    entity_id: dto.entity_id,
    operation: dto.operation,
    target: dto.target,
    payload_json: dto.payload_json,
    attempts: 0,
    last_error: null,
    created_at: createdAt,
  };
}

export const syncQueueRepository = {
  async enqueue(dto: EnqueueSyncItemDTO): Promise<SyncQueueRecord> {
    const db = await getDatabase();
    return enqueueWithDb(db, dto);
  },

  /**
   * Lists pending outbox items strictly in FIFO order (`created_at ASC, id ASC`).
   */
  async listPending(options?: {
    target?: SyncTarget;
    limit?: number;
    maxAttempts?: number;
  }): Promise<SyncQueueRecord[]> {
    const db = await getDatabase();
    const conditions: string[] = [];
    const params: SQLiteBindValue[] = [];

    if (options?.target) {
      conditions.push('target = ?');
      params.push(options.target);
    }

    if (options?.maxAttempts !== undefined) {
      conditions.push('attempts < ?');
      params.push(options.maxAttempts);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const limitClause = options?.limit !== undefined ? 'LIMIT ?' : '';
    if (options?.limit !== undefined) {
      params.push(options.limit);
    }

    return db.getAllAsync<SyncQueueRecord>(
      `SELECT * FROM sync_queue ${whereClause} ORDER BY created_at ASC, id ASC ${limitClause};`,
      params
    );
  },

  async findById(id: number): Promise<SyncQueueRecord | null> {
    const db = await getDatabase();
    return db.getFirstAsync<SyncQueueRecord>(
      'SELECT * FROM sync_queue WHERE id = ? LIMIT 1;',
      [id]
    );
  },

  async countPending(target?: SyncTarget): Promise<number> {
    const db = await getDatabase();
    const row = target
      ? await db.getFirstAsync<{ count: number }>(
          'SELECT COUNT(*) AS count FROM sync_queue WHERE target = ?;',
          [target]
        )
      : await db.getFirstAsync<{ count: number }>(
          'SELECT COUNT(*) AS count FROM sync_queue;'
        );
    return row?.count ?? 0;
  },

  async recordFailure(
    id: number,
    errorMessage: string
  ): Promise<SyncQueueRecord | null> {
    const db = await getDatabase();
    await db.runAsync(
      'UPDATE sync_queue SET attempts = attempts + 1, last_error = ? WHERE id = ?;',
      [errorMessage, id]
    );
    return db.getFirstAsync<SyncQueueRecord>(
      'SELECT * FROM sync_queue WHERE id = ? LIMIT 1;',
      [id]
    );
  },

  async markProcessed(id: number): Promise<boolean> {
    const db = await getDatabase();
    const result = await db.runAsync('DELETE FROM sync_queue WHERE id = ?;', [
      id,
    ]);
    return result.changes > 0;
  },

  async removeByEntity(
    entityId: string,
    target?: SyncTarget
  ): Promise<number> {
    const db = await getDatabase();
    const result = target
      ? await db.runAsync(
          'DELETE FROM sync_queue WHERE entity_id = ? AND target = ?;',
          [entityId, target]
        )
      : await db.runAsync('DELETE FROM sync_queue WHERE entity_id = ?;', [
          entityId,
        ]);
    return result.changes;
  },

  async clearAll(): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM sync_queue;');
  },
};
