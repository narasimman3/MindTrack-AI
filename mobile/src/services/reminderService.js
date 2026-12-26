import api from '@/services/api';

export async function fetchReminderSettings() {
  const response = await api.get('/reminders/settings');
  return response.data;
}

export async function saveReminderSettings(settings) {
  const response = await api.put('/reminders/settings', {
    journal_reminder_enabled: Boolean(settings.journal_reminder_enabled),
    journal_reminder_time: settings.journal_reminder_time,
    mood_reminder_enabled: Boolean(settings.mood_reminder_enabled),
    mood_reminder_time: settings.mood_reminder_time,
    reminder_days: settings.reminder_days,
    timezone: settings.timezone,
  });
  return response.data;
}
