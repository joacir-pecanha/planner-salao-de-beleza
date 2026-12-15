import { getDatabase } from '../db';
import type {
  CreateServiceDTO,
  SQLiteBindValue,
  ServiceCategory,
  ServiceRecord,
  UpdateServiceDTO,
} from '../types';
import {
  assertNonNegativeInteger,
  assertPositiveInteger,
  generateUuid,
  nowUtcIso,
  toSQLiteBoolean,
} from '../utils';

export const servicesRepository = {
  async create(dto: CreateServiceDTO): Promise<ServiceRecord> {
    const name = dto.name.trim();
    if (!name) {
      throw new Error('name é obrigatório para cadastrar um serviço.');
    }
    assertPositiveInteger(dto.duration_minutes, 'duration_minutes');
    assertNonNegativeInteger(dto.price_cents, 'price_cents');

    const db = await getDatabase();
    const id = dto.id ?? generateUuid();
    const active = dto.active !== undefined ? toSQLiteBoolean(dto.active) : 1;
    const now = nowUtcIso();

    await db.runAsync(
      `INSERT INTO services (
        id,
        name,
        category,
        duration_minutes,
        price_cents,
        active,
        created_at,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        id,
        name,
        dto.category,
        dto.duration_minutes,
        dto.price_cents,
        active,
        now,
        now,
      ]
    );

    return {
      id,
      name,
      category: dto.category,
      duration_minutes: dto.duration_minutes,
      price_cents: dto.price_cents,
      active,
      created_at: now,
      updated_at: now,
    };
  },

  async findById(id: string): Promise<ServiceRecord | null> {
    const db = await getDatabase();
    return db.getFirstAsync<ServiceRecord>(
      'SELECT * FROM services WHERE id = ? LIMIT 1;',
      [id]
    );
  },

  async list(options?: {
    activeOnly?: boolean;
    category?: ServiceCategory;
    search?: string;
  }): Promise<ServiceRecord[]> {
    const db = await getDatabase();
    const conditions: string[] = [];
    const params: SQLiteBindValue[] = [];

    if (options?.activeOnly) {
      conditions.push('active = 1');
    }

    if (options?.category) {
      conditions.push('category = ?');
      params.push(options.category);
    }

    const rawSearch = options?.search?.trim() ?? '';
    if (rawSearch.length > 0) {
      conditions.push('name LIKE ? COLLATE NOCASE');
      params.push(`%${rawSearch}%`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    return db.getAllAsync<ServiceRecord>(
      `SELECT * FROM services ${whereClause} ORDER BY category ASC, name COLLATE NOCASE ASC;`,
      params
    );
  },

  async countActive(): Promise<number> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM services WHERE active = 1;'
    );
    return row?.count ?? 0;
  },

  /**
   * Updates catalog service metadata only. Historical snapshots already stored
   * in `appointment_services` remain untouched (CA-02).
   */
  async update(
    id: string,
    dto: UpdateServiceDTO
  ): Promise<ServiceRecord | null> {
    const db = await getDatabase();
    const existing = await db.getFirstAsync<ServiceRecord>(
      'SELECT * FROM services WHERE id = ? LIMIT 1;',
      [id]
    );
    if (!existing) {
      return null;
    }

    const name = dto.name !== undefined ? dto.name.trim() : existing.name;
    if (!name) {
      throw new Error('name não pode ser vazio.');
    }

    const category = dto.category ?? existing.category;
    const durationMinutes =
      dto.duration_minutes ?? existing.duration_minutes;
    assertPositiveInteger(durationMinutes, 'duration_minutes');

    const priceCents = dto.price_cents ?? existing.price_cents;
    assertNonNegativeInteger(priceCents, 'price_cents');

    const active =
      dto.active !== undefined ? toSQLiteBoolean(dto.active) : existing.active;
    const updatedAt = nowUtcIso();

    await db.runAsync(
      `UPDATE services
       SET name = ?,
           category = ?,
           duration_minutes = ?,
           price_cents = ?,
           active = ?,
           updated_at = ?
       WHERE id = ?;`,
      [name, category, durationMinutes, priceCents, active, updatedAt, id]
    );

    return {
      ...existing,
      name,
      category,
      duration_minutes: durationMinutes,
      price_cents: priceCents,
      active,
      updated_at: updatedAt,
    };
  },

  async archive(id: string): Promise<boolean> {
    const db = await getDatabase();
    const result = await db.runAsync(
      'UPDATE services SET active = 0, updated_at = ? WHERE id = ?;',
      [nowUtcIso(), id]
    );
    return result.changes > 0;
  },

  async reactivate(id: string): Promise<boolean> {
    const db = await getDatabase();
    const result = await db.runAsync(
      'UPDATE services SET active = 1, updated_at = ? WHERE id = ?;',
      [nowUtcIso(), id]
    );
    return result.changes > 0;
  },
};
