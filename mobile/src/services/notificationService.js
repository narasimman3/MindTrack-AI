import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export const REMINDER_CHANNEL_ID = 'mindtrack-reminders';
const JOURNAL_TAG = 'mindtrack-journal';
const MOOD_TAG = 'mindtrack-mood';

// Configure foreground notification display (SDK 58 non-deprecated properties)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export function getDeviceTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export async function ensureNotificationChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: 'Journal & Mood Reminders',
    description: 'Daily MindTrack AI reminders for journaling and mood check-ins',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 200, 120, 200],
    lightColor: '#EAAA00',
    sound: 'default',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

export async function getPermissionStatus() {
  if (Platform.OS === 'web') {
    return { status: 'unsupported', granted: false, canAskAgain: false };
  }
  const current = await Notifications.getPermissionsAsync();
  return {
    status: current.status,
    granted: current.status === 'granted',
    canAskAgain: current.canAskAgain,
  };
}

export async function requestNotificationPermission() {
  if (Platform.OS === 'web') {
    return { status: 'unsupported', granted: false, canAskAgain: false };
  }
  await ensureNotificationChannel();
  const existing = await Notifications.getPermissionsAsync();
  if (existing.status === 'granted') {
    return { status: 'granted', granted: true, canAskAgain: existing.canAskAgain };
  }
  const requested = await Notifications.requestPermissionsAsync();
  return {
    status: requested.status,
    granted: requested.status === 'granted',
    canAskAgain: requested.canAskAgain,
  };
}

function parseTime(hhmm, fallbackHour, fallbackMinute) {
  if (typeof hhmm !== 'string') return { hour: fallbackHour, minute: fallbackMinute };
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return { hour: fallbackHour, minute: fallbackMinute };
  return {
    hour: Number.parseInt(match[1], 10),
    minute: Number.parseInt(match[2], 10),
  };
}

// Cancel only MindTrack AI scheduled reminders (prevents duplicates)
export async function cancelAllReminders() {
  if (Platform.OS === 'web') return;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const mine = scheduled.filter((item) => {
      const tag = item?.content?.data?.reminderType;
      return tag === JOURNAL_TAG || tag === MOOD_TAG;
    });
    await Promise.all(
      mine.map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier))
    );
  } catch {
    // Fallback safe clear if inspection fails
  }
}

export async function getScheduledReminderCount() {
  if (Platform.OS === 'web') return 0;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return scheduled.filter((item) => {
      const tag = item?.content?.data?.reminderType;
      return tag === JOURNAL_TAG || tag === MOOD_TAG;
    }).length;
  } catch {
    return 0;
  }
}

async function scheduleSingleReminder({ tag, title, body, timeStr, days }) {
  const { hour, minute } = parseTime(timeStr, 20, 30);
  const validDays = [...new Set(days || [])].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b);

  if (validDays.length === 0) return 0;

  // Use DAILY trigger when all 7 weekdays are active; otherwise one WEEKLY trigger per selected day
  if (validDays.length === 7) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        data: { reminderType: tag },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        channelId: Platform.OS === 'android' ? REMINDER_CHANNEL_ID : undefined,
        hour,
        minute,
      },
    });
    return 1;
  }

  for (const weekday of validDays) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        data: { reminderType: tag },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        channelId: Platform.OS === 'android' ? REMINDER_CHANNEL_ID : undefined,
        weekday,
        hour,
        minute,
      },
    });
  }
  return validDays.length;
}

/**
 * Sync device local notification schedules to match backend reminder_settings.
 * Cancels all existing MindTrack reminders first to prevent duplicates.
 */
export async function syncReminderSchedules(settings) {
  if (Platform.OS === 'web') {
    return { scheduledCount: 0, permissionStatus: 'unsupported' };
  }

  await cancelAllReminders();

  const wantsAny = Boolean(
    settings?.journal_reminder_enabled || settings?.mood_reminder_enabled
  );
  if (!wantsAny) {
    return { scheduledCount: 0, permissionStatus: 'not_needed' };
  }

  const perm = await getPermissionStatus();
  if (!perm.granted) {
    return { scheduledCount: 0, permissionStatus: perm.status };
  }

  await ensureNotificationChannel();

  let count = 0;
  const days = Array.isArray(settings.reminder_days) ? settings.reminder_days : [1, 2, 3, 4, 5, 6, 7];

  if (settings.journal_reminder_enabled) {
    count += await scheduleSingleReminder({
      tag: JOURNAL_TAG,
      title: 'MindTrack AI · Daily Journal',
      body: 'Take a moment for yourself. How was your day?',
      timeStr: settings.journal_reminder_time,
      days,
    });
  }

  if (settings.mood_reminder_enabled) {
    count += await scheduleSingleReminder({
      tag: MOOD_TAG,
      title: 'MindTrack AI · Mood Check-In',
      body: 'How are you feeling today? Take a moment to check in.',
      timeStr: settings.mood_reminder_time,
      days,
    });
  }

  return { scheduledCount: count, permissionStatus: 'granted' };
}

export async function sendTestNotification() {
  if (Platform.OS === 'web') {
    throw new Error('Test notifications require an Android or iOS device.');
  }

  const perm = await requestNotificationPermission();
  if (!perm.granted) {
    throw new Error(
      'Notification permission is denied. Please enable notifications in Android system settings.'
    );
  }

  await ensureNotificationChannel();

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'MindTrack AI · Test Reminder',
      body: 'Take a moment for yourself. Your reminders are active!',
      sound: 'default',
      data: { reminderType: 'mindtrack-test' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
      channelId: Platform.OS === 'android' ? REMINDER_CHANNEL_ID : undefined,
      repeats: false,
    },
  });
}
