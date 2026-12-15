import { getDatabase } from '../db';
import { seedDefaultProfilePreferences } from '../migrations';
import type {
  ProfilePreferencesRecord,
  UpdateProfilePreferencesDTO,
} from '../types';
import {
  assertNonNegativeInteger,
  assertPositiveInteger,
  nowUtcIso,
  toSQLiteBoolean,
} from '../utils';

export const profileRepository = {
  async get(): Promise<ProfilePreferencesRecord> {
    const db = await getDatabase();
    let row = await db.getFirstAsync<ProfilePreferencesRecord>(
      'SELECT * FROM profile_preferences WHERE id = 1 LIMIT 1;'
    );

    if (!row) {
      await seedDefaultProfilePreferences(db);
      row = await db.getFirstAsync<ProfilePreferencesRecord>(
        'SELECT * FROM profile_preferences WHERE id = 1 LIMIT 1;'
      );
    }

    if (!row) {
      throw new Error('Falha ao inicializar profile_preferences (id = 1).');
    }

    return row;
  },

  async update(
    dto: UpdateProfilePreferencesDTO
  ): Promise<ProfilePreferencesRecord> {
    const existing = await profileRepository.get();

    const studioName =
      dto.studio_name !== undefined
        ? dto.studio_name.trim()
        : existing.studio_name;
    if (!studioName) {
      throw new Error('studio_name não pode ser vazio.');
    }

    const professionalName =
      dto.professional_name !== undefined
        ? dto.professional_name.trim()
        : existing.professional_name;
    if (!professionalName) {
      throw new Error('professional_name não pode ser vazio.');
    }

    const initials =
      dto.initials !== undefined ? dto.initials.trim() : existing.initials;
    if (!initials) {
      throw new Error('initials não pode ser vazio.');
    }

    const defaultDurationMinutes =
      dto.default_duration_minutes ?? existing.default_duration_minutes;
    assertPositiveInteger(defaultDurationMinutes, 'default_duration_minutes');

    const reminderMinutesBefore =
      dto.reminder_minutes_before ?? existing.reminder_minutes_before;
    assertNonNegativeInteger(reminderMinutesBefore, 'reminder_minutes_before');

    const updated: ProfilePreferencesRecord = {
      id: 1,
      studio_name: studioName,
      professional_name: professionalName,
      specialty:
        dto.specialty !== undefined
          ? dto.specialty?.trim() || null
          : existing.specialty,
      contact_email:
        dto.contact_email !== undefined
          ? dto.contact_email?.trim() || null
          : existing.contact_email,
      avatar_uri:
        dto.avatar_uri !== undefined ? dto.avatar_uri : existing.avatar_uri,
      initials,
      workday_start: dto.workday_start ?? existing.workday_start,
      workday_end: dto.workday_end ?? existing.workday_end,
      active_days: dto.active_days ?? existing.active_days,
      default_duration_minutes: defaultDurationMinutes,
      auto_reminder_enabled:
        dto.auto_reminder_enabled !== undefined
          ? toSQLiteBoolean(dto.auto_reminder_enabled)
          : existing.auto_reminder_enabled,
      reminder_minutes_before: reminderMinutesBefore,
      morning_summary_enabled:
        dto.morning_summary_enabled !== undefined
          ? toSQLiteBoolean(dto.morning_summary_enabled)
          : existing.morning_summary_enabled,
      morning_summary_time:
        dto.morning_summary_time ?? existing.morning_summary_time,
      google_sync_enabled:
        dto.google_sync_enabled !== undefined
          ? toSQLiteBoolean(dto.google_sync_enabled)
          : existing.google_sync_enabled,
      device_calendar_sync_enabled:
        dto.device_calendar_sync_enabled !== undefined
          ? toSQLiteBoolean(dto.device_calendar_sync_enabled)
          : existing.device_calendar_sync_enabled,
      last_google_sync_at:
        dto.last_google_sync_at !== undefined
          ? dto.last_google_sync_at
          : existing.last_google_sync_at,
      updated_at: nowUtcIso(),
    };

    const db = await getDatabase();
    await db.runAsync(
      `UPDATE profile_preferences
       SET studio_name = ?,
           professional_name = ?,
           specialty = ?,
           contact_email = ?,
           avatar_uri = ?,
           initials = ?,
           workday_start = ?,
           workday_end = ?,
           active_days = ?,
           default_duration_minutes = ?,
           auto_reminder_enabled = ?,
           reminder_minutes_before = ?,
           morning_summary_enabled = ?,
           morning_summary_time = ?,
           google_sync_enabled = ?,
           device_calendar_sync_enabled = ?,
           last_google_sync_at = ?,
           updated_at = ?
       WHERE id = 1;`,
      [
        updated.studio_name,
        updated.professional_name,
        updated.specialty,
        updated.contact_email,
        updated.avatar_uri,
        updated.initials,
        updated.workday_start,
        updated.workday_end,
        updated.active_days,
        updated.default_duration_minutes,
        updated.auto_reminder_enabled,
        updated.reminder_minutes_before,
        updated.morning_summary_enabled,
        updated.morning_summary_time,
        updated.google_sync_enabled,
        updated.device_calendar_sync_enabled,
        updated.last_google_sync_at,
        updated.updated_at,
      ]
    );

    return updated;
  },

  async updateLastGoogleSync(
    isoTimestamp = nowUtcIso()
  ): Promise<ProfilePreferencesRecord> {
    return profileRepository.update({
      last_google_sync_at: isoTimestamp,
    });
  },
};
