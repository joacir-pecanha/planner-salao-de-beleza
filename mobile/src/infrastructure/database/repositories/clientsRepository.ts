import { getDatabase } from '../db';
import type {
  ClientRecord,
  CreateClientDTO,
  SQLiteBindValue,
  UpdateClientDTO,
} from '../types';
import { generateUuid, normalizePhone, nowUtcIso } from '../utils';

export const clientsRepository = {
  async create(dto: CreateClientDTO): Promise<ClientRecord> {
    const fullName = dto.full_name.trim();
    if (!fullName) {
      throw new Error('full_name é obrigatório para cadastrar uma cliente.');
    }

    const db = await getDatabase();
    const id = dto.id ?? generateUuid();
    const phone = normalizePhone(dto.phone);
    const technicalNotes = dto.technical_notes?.trim() || null;
    const now = nowUtcIso();

    await db.runAsync(
      `INSERT INTO clients (
        id,
        full_name,
        phone,
        technical_notes,
        created_at,
        updated_at,
        deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, NULL);`,
      [id, fullName, phone, technicalNotes, now, now]
    );

    return {
      id,
      full_name: fullName,
      phone,
      technical_notes: technicalNotes,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    };
  },

  async findById(
    id: string,
    options?: { includeDeleted?: boolean }
  ): Promise<ClientRecord | null> {
    const db = await getDatabase();
    const sql = options?.includeDeleted
      ? 'SELECT * FROM clients WHERE id = ? LIMIT 1;'
      : 'SELECT * FROM clients WHERE id = ? AND deleted_at IS NULL LIMIT 1;';
    return db.getFirstAsync<ClientRecord>(sql, [id]);
  },

  async findByPhone(phone: string): Promise<ClientRecord | null> {
    const normalized = normalizePhone(phone);
    if (!normalized) {
      return null;
    }

    const db = await getDatabase();
    return db.getFirstAsync<ClientRecord>(
      'SELECT * FROM clients WHERE phone = ? AND deleted_at IS NULL LIMIT 1;',
      [normalized]
    );
  },

  async list(options?: {
    search?: string;
    includeDeleted?: boolean;
  }): Promise<ClientRecord[]> {
    const db = await getDatabase();
    const conditions: string[] = [];
    const params: SQLiteBindValue[] = [];

    if (!options?.includeDeleted) {
      conditions.push('deleted_at IS NULL');
    }

    const rawSearch = options?.search?.trim() ?? '';
    if (rawSearch.length > 0) {
      const digits = rawSearch.replace(/\D/g, '');
      if (digits.length > 0) {
        conditions.push('(full_name LIKE ? COLLATE NOCASE OR phone LIKE ?)');
        params.push(`%${rawSearch}%`, `%${digits}%`);
      } else {
        conditions.push('full_name LIKE ? COLLATE NOCASE');
        params.push(`%${rawSearch}%`);
      }
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    return db.getAllAsync<ClientRecord>(
      `SELECT * FROM clients ${whereClause} ORDER BY full_name COLLATE NOCASE ASC;`,
      params
    );
  },

  async countActive(): Promise<number> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM clients WHERE deleted_at IS NULL;'
    );
    return row?.count ?? 0;
  },

  async update(
    id: string,
    dto: UpdateClientDTO
  ): Promise<ClientRecord | null> {
    const db = await getDatabase();
    const existing = await db.getFirstAsync<ClientRecord>(
      'SELECT * FROM clients WHERE id = ? AND deleted_at IS NULL LIMIT 1;',
      [id]
    );
    if (!existing) {
      return null;
    }

    const fullName =
      dto.full_name !== undefined ? dto.full_name.trim() : existing.full_name;
    if (!fullName) {
      throw new Error('full_name não pode ser vazio.');
    }

    const phone =
      dto.phone !== undefined ? normalizePhone(dto.phone) : existing.phone;
    const technicalNotes =
      dto.technical_notes !== undefined
        ? dto.technical_notes?.trim() || null
        : existing.technical_notes;
    const updatedAt = nowUtcIso();

    await db.runAsync(
      `UPDATE clients
       SET full_name = ?,
           phone = ?,
           technical_notes = ?,
           updated_at = ?
       WHERE id = ?;`,
      [fullName, phone, technicalNotes, updatedAt, id]
    );

    return {
      ...existing,
      full_name: fullName,
      phone,
      technical_notes: technicalNotes,
      updated_at: updatedAt,
    };
  },

  async softDelete(id: string): Promise<boolean> {
    const db = await getDatabase();
    const now = nowUtcIso();
    const result = await db.runAsync(
      `UPDATE clients
       SET deleted_at = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL;`,
      [now, now, id]
    );
    return result.changes > 0;
  },

  async hardDelete(id: string): Promise<boolean> {
    const db = await getDatabase();
    const result = await db.runAsync('DELETE FROM clients WHERE id = ?;', [
      id,
    ]);
    return result.changes > 0;
  },
};
