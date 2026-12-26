const { pool } = require('../config/database');

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const DEFAULT_SETTINGS = {
  journal_reminder_enabled: false,
  journal_reminder_time: '20:30',
  mood_reminder_enabled: false,
  mood_reminder_time: '14:00',
  reminder_days: [1, 2, 3, 4, 5, 6, 7], // 1 = Sun ... 7 = Sat (matches Expo weekday convention)
  timezone: 'UTC',
};

function parseReminderDays(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : DEFAULT_SETTINGS.reminder_days;
    } catch {
      return DEFAULT_SETTINGS.reminder_days;
    }
  }
  return DEFAULT_SETTINGS.reminder_days;
}

function isValidTimeZone(tz) {
  if (typeof tz !== 'string' || !tz.trim() || tz.trim().length > 64) return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz.trim() });
    return true;
  } catch {
    return false;
  }
}

function formatSettingsRow(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    journal_reminder_enabled: Boolean(row.journal_reminder_enabled),
    journal_reminder_time: row.journal_reminder_time,
    mood_reminder_enabled: Boolean(row.mood_reminder_enabled),
    mood_reminder_time: row.mood_reminder_time,
    reminder_days: parseReminderDays(row.reminder_days),
    timezone: row.timezone,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function validateSettingsPayload(body) {
  const journalEnabled = Boolean(body?.journal_reminder_enabled);
  const moodEnabled = Boolean(body?.mood_reminder_enabled);

  const journalTime =
    typeof body?.journal_reminder_time === 'string'
      ? body.journal_reminder_time.trim()
      : DEFAULT_SETTINGS.journal_reminder_time;
  const moodTime =
    typeof body?.mood_reminder_time === 'string'
      ? body.mood_reminder_time.trim()
      : DEFAULT_SETTINGS.mood_reminder_time;

  if (!TIME_REGEX.test(journalTime)) {
    return { error: 'Invalid journal reminder time. Please use HH:MM (24-hour format).' };
  }
  if (!TIME_REGEX.test(moodTime)) {
    return { error: 'Invalid mood reminder time. Please use HH:MM (24-hour format).' };
  }

  let days = body?.reminder_days;
  if (days === undefined) {
    days = DEFAULT_SETTINGS.reminder_days;
  }
  if (!Array.isArray(days)) {
    return { error: 'Reminder days must be an array of weekdays (1=Sun to 7=Sat).' };
  }

  const normalizedDays = [...new Set(days.map((d) => Number(d)))]
    .filter((d) => Number.isInteger(d) && d >= 1 && d <= 7)
    .sort((a, b) => a - b);

  if (normalizedDays.length !== new Set(days).size) {
    return { error: 'Reminder days must contain valid weekday numbers from 1 (Sun) to 7 (Sat).' };
  }

  if ((journalEnabled || moodEnabled) && normalizedDays.length === 0) {
    return { error: 'Select at least one day when a reminder is enabled.' };
  }

  const rawTimezone =
    typeof body?.timezone === 'string' && body.timezone.trim()
      ? body.timezone.trim()
      : 'UTC';
  if (!isValidTimeZone(rawTimezone)) {
    return { error: 'Invalid timezone identifier.' };
  }

  return {
    journal_reminder_enabled: journalEnabled ? 1 : 0,
    journal_reminder_time: journalTime,
    mood_reminder_enabled: moodEnabled ? 1 : 0,
    mood_reminder_time: moodTime,
    reminder_days: normalizedDays,
    timezone: rawTimezone,
  };
}

// GET /api/reminders/settings
async function getReminderSettings(req, res) {
  try {
    const userId = req.user.id;
    const [rows] = await pool.execute(
      `SELECT id, user_id, journal_reminder_enabled, journal_reminder_time,
              mood_reminder_enabled, mood_reminder_time, reminder_days, timezone,
              created_at, updated_at
       FROM reminder_settings
       WHERE user_id = ?
       LIMIT 1`,
      [userId]
    );

    if (rows.length === 0) {
      return res.status(200).json({
        success: true,
        isDefault: true,
        settings: {
          ...DEFAULT_SETTINGS,
          user_id: userId,
        },
      });
    }

    return res.status(200).json({
      success: true,
      isDefault: false,
      settings: formatSettingsRow(rows[0]),
    });
  } catch (err) {
    console.error('Get reminder settings error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to load reminder settings right now.',
    });
  }
}

// PUT /api/reminders/settings
async function updateReminderSettings(req, res) {
  try {
    const userId = req.user.id;
    const validation = validateSettingsPayload(req.body);
    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const daysJson = JSON.stringify(validation.reminder_days);

    await pool.execute(
      `INSERT INTO reminder_settings (
         user_id, journal_reminder_enabled, journal_reminder_time,
         mood_reminder_enabled, mood_reminder_time, reminder_days, timezone
       ) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         journal_reminder_enabled = VALUES(journal_reminder_enabled),
         journal_reminder_time = VALUES(journal_reminder_time),
         mood_reminder_enabled = VALUES(mood_reminder_enabled),
         mood_reminder_time = VALUES(mood_reminder_time),
         reminder_days = VALUES(reminder_days),
         timezone = VALUES(timezone),
         updated_at = CURRENT_TIMESTAMP`,
      [
        userId,
        validation.journal_reminder_enabled,
        validation.journal_reminder_time,
        validation.mood_reminder_enabled,
        validation.mood_reminder_time,
        daysJson,
        validation.timezone,
      ]
    );

    const [rows] = await pool.execute(
      `SELECT id, user_id, journal_reminder_enabled, journal_reminder_time,
              mood_reminder_enabled, mood_reminder_time, reminder_days, timezone,
              created_at, updated_at
       FROM reminder_settings
       WHERE user_id = ?
       LIMIT 1`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Reminder settings saved successfully.',
      settings: formatSettingsRow(rows[0]),
    });
  } catch (err) {
    console.error('Update reminder settings error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to save reminder settings right now.',
    });
  }
}

module.exports = {
  getReminderSettings,
  updateReminderSettings,
};
