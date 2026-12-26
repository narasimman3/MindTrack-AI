import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AppIcon from '@/components/AppIcon';
import CustomButton from '@/components/CustomButton';
import { BRAND } from '@/constants/colors';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';
import {
  getDeviceTimezone,
  getPermissionStatus,
  getScheduledReminderCount,
  requestNotificationPermission,
  sendTestNotification,
} from '@/services/notificationService';

const WEEKDAYS = [
  { id: 1, short: 'S', label: 'Sun' },
  { id: 2, short: 'M', label: 'Mon' },
  { id: 3, short: 'T', label: 'Tue' },
  { id: 4, short: 'W', label: 'Wed' },
  { id: 5, short: 'T', label: 'Thu' },
  { id: 6, short: 'F', label: 'Fri' },
  { id: 7, short: 'S', label: 'Sat' },
];

function formatDisplayTime(hhmm) {
  const [h, m] = (hhmm || '20:30').split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
}

function stepTime(hhmm, deltaMinutes) {
  const [h, m] = (hhmm || '20:30').split(':').map(Number);
  const total = (h * 60 + m + deltaMinutes + 1440) % 1440;
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

function TimeStepper({ label, value, onChange, disabled, theme }) {
  return (
    <View style={[styles.stepperRow, disabled && styles.disabledRow]}>
      <Text style={[styles.stepperLabel, { color: theme.textSecondary }]}>{label}</Text>
      <View style={styles.stepperControls}>
        <Pressable
          disabled={disabled}
          onPress={() => onChange(stepTime(value, -30))}
          style={[styles.stepBtn, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.stepBtnText, { color: theme.text }]}>−</Text>
        </Pressable>
        <View style={[styles.timePill, { backgroundColor: theme.accentSoft }]}>
          <Text
            style={[
              styles.timePillText,
              { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
            ]}>
            {formatDisplayTime(value)}
          </Text>
        </View>
        <Pressable
          disabled={disabled}
          onPress={() => onChange(stepTime(value, 30))}
          style={[styles.stepBtn, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.stepBtnText, { color: theme.text }]}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const { reminderSettings, saveReminders, refreshReminders, theme } = useApp();

  const [journalEnabled, setJournalEnabled] = useState(
    Boolean(reminderSettings?.journal_reminder_enabled)
  );
  const [journalTime, setJournalTime] = useState(
    reminderSettings?.journal_reminder_time || '20:30'
  );
  const [moodEnabled, setMoodEnabled] = useState(
    Boolean(reminderSettings?.mood_reminder_enabled)
  );
  const [moodTime, setMoodTime] = useState(reminderSettings?.mood_reminder_time || '14:00');
  const [days, setDays] = useState(reminderSettings?.reminder_days || [1, 2, 3, 4, 5, 6, 7]);

  const [permStatus, setPermStatus] = useState('checking');
  const [scheduledCount, setScheduledCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'error'|'info', text }

  const refreshDeviceState = useCallback(async () => {
    const perm = await getPermissionStatus();
    setPermStatus(perm.status);
    const count = await getScheduledReminderCount();
    setScheduledCount(count);
  }, []);

  useEffect(() => {
    refreshReminders().catch(() => {});
    refreshDeviceState();
  }, [refreshDeviceState, refreshReminders]);

  useEffect(() => {
    if (!reminderSettings) return;
    setJournalEnabled(Boolean(reminderSettings.journal_reminder_enabled));
    setJournalTime(reminderSettings.journal_reminder_time || '20:30');
    setMoodEnabled(Boolean(reminderSettings.mood_reminder_enabled));
    setMoodTime(reminderSettings.mood_reminder_time || '14:00');
    setDays(
      Array.isArray(reminderSettings.reminder_days)
        ? reminderSettings.reminder_days
        : [1, 2, 3, 4, 5, 6, 7]
    );
  }, [reminderSettings]);

  const allEnabled = journalEnabled && moodEnabled;
  const anyEnabled = journalEnabled || moodEnabled;

  const toggleAll = (value) => {
    setJournalEnabled(value);
    setMoodEnabled(value);
    setFeedback(null);
  };

  const toggleDay = (dayId) => {
    setFeedback(null);
    setDays((prev) =>
      prev.includes(dayId)
        ? prev.filter((d) => d !== dayId)
        : [...prev, dayId].sort((a, b) => a - b)
    );
  };

  const handleRequestPermission = async () => {
    const result = await requestNotificationPermission();
    setPermStatus(result.status);
    if (result.granted) {
      setFeedback({ type: 'success', text: 'Notification permission granted!' });
    } else if (result.status === 'denied' && Platform.OS !== 'web') {
      setFeedback({
        type: 'error',
        text: 'Permission denied. Enable notifications in Android Settings to receive reminders.',
      });
    } else if (result.status === 'unsupported') {
      setFeedback({
        type: 'info',
        text: 'Local reminders are supported on Android and iOS devices (not web browsers).',
      });
    }
  };

  const handleSave = async () => {
    setFeedback(null);
    if ((journalEnabled || moodEnabled) && days.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Select at least one day of the week for your reminders.',
      });
      return;
    }

    setSaving(true);
    try {
      // Request permission proactively if turning reminders ON
      if ((journalEnabled || moodEnabled) && Platform.OS !== 'web') {
        const perm = await requestNotificationPermission();
        setPermStatus(perm.status);
        if (!perm.granted) {
          setFeedback({
            type: 'error',
            text: 'Settings will be saved, but device notifications are blocked until permission is granted.',
          });
        }
      }

      const result = await saveReminders({
        journal_reminder_enabled: journalEnabled,
        journal_reminder_time: journalTime,
        mood_reminder_enabled: moodEnabled,
        mood_reminder_time: moodTime,
        reminder_days: days,
        timezone: getDeviceTimezone(),
      });

      await refreshDeviceState();

      if (!journalEnabled && !moodEnabled) {
        setFeedback({
          type: 'success',
          text: 'All reminders disabled and cleared from this device.',
        });
      } else if (result.scheduleResult?.permissionStatus === 'granted') {
        setFeedback({
          type: 'success',
          text: `Saved! ${result.scheduleResult.scheduledCount} local reminder schedule(s) active.`,
        });
      } else if (result.scheduleResult?.permissionStatus === 'unsupported') {
        setFeedback({
          type: 'info',
          text: 'Settings saved to your account. Open on Android to activate local device reminders.',
        });
      } else {
        setFeedback({
          type: 'error',
          text: 'Saved to your account, but notification permission is required on this device.',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Unable to save reminder settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTestNotification = async () => {
    setFeedback(null);
    setTesting(true);
    try {
      await sendTestNotification();
      await refreshDeviceState();
      setFeedback({
        type: 'success',
        text: 'Test notification scheduled! It will appear in ~2 seconds.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Unable to send test notification.',
      });
    } finally {
      setTesting(false);
    }
  };

  const permBadge = {
    granted: { label: 'Granted', color: theme.success, bg: theme.successSoft },
    denied: { label: 'Denied', color: theme.error, bg: theme.errorSoft },
    undetermined: { label: 'Not Asked', color: BRAND.marigold, bg: theme.accentSoft },
    unsupported: { label: 'Mobile Only', color: theme.textSecondary, bg: theme.surfaceMuted },
    checking: { label: 'Checking…', color: theme.textSecondary, bg: theme.surfaceMuted },
  }[permStatus] || { label: permStatus, color: theme.textSecondary, bg: theme.surfaceMuted };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.statusBarStyle} />

      <View style={styles.topBar}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'))}
          style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
          accessibilityRole="button"
          accessibilityLabel="Back">
          <AppIcon
            name={{ android: 'arrow_back', web: 'arrow_back', ios: 'arrow.left' }}
            size={20}
            color={theme.text}
          />
        </Pressable>

        <View style={styles.center}>
          <Text style={[styles.title, { color: theme.text }]}>Notification Settings</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Synced to your account · {getDeviceTimezone()}
          </Text>
        </View>

        <View style={styles.spacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Permission Status Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.card,
          ]}>
          <View style={styles.rowBetween}>
            <View style={styles.rowLeft}>
              <View style={[styles.circleIcon, { backgroundColor: theme.accentSoft }]}>
                <AppIcon
                  name={{ android: 'notifications_active', web: 'notifications_active', ios: 'bell.badge.fill' }}
                  size={20}
                  color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
                />
              </View>
              <View>
                <Text style={[styles.cardTitle, { color: theme.text }]}>Permission Status</Text>
                <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                  {scheduledCount} scheduled {scheduledCount === 1 ? 'reminder' : 'reminders'} on device
                </Text>
              </View>
            </View>
            <View style={[styles.badge, { backgroundColor: permBadge.bg }]}>
              <Text style={[styles.badgeText, { color: permBadge.color }]}>
                {permBadge.label}
              </Text>
            </View>
          </View>

          {permStatus !== 'granted' && permStatus !== 'unsupported' ? (
            <CustomButton
              title={permStatus === 'denied' ? 'Open Device Settings' : 'Enable Notifications'}
              variant="outline"
              size="md"
              onPress={() => {
                if (permStatus === 'denied') Linking.openSettings();
                else handleRequestPermission();
              }}
            />
          ) : null}
        </View>

        {/* Master Toggle */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.card,
          ]}>
          <View style={styles.rowBetween}>
            <View style={styles.textFlex}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                All Reminders
              </Text>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                Quickly enable or disable both journal and mood reminders
              </Text>
            </View>
            <Switch
              value={allEnabled}
              onValueChange={toggleAll}
              trackColor={{ false: theme.divider, true: BRAND.marigold }}
              thumbColor={BRAND.white}
            />
          </View>
        </View>

        {/* Daily Journal Reminder */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.card,
          ]}>
          <View style={styles.rowBetween}>
            <View style={styles.textFlex}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Daily Journal Reminder
              </Text>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                "Take a moment for yourself. How was your day?"
              </Text>
            </View>
            <Switch
              value={journalEnabled}
              onValueChange={(v) => {
                setJournalEnabled(v);
                setFeedback(null);
              }}
              trackColor={{ false: theme.divider, true: BRAND.marigold }}
              thumbColor={BRAND.white}
            />
          </View>

          <TimeStepper
            label="Reminder time"
            value={journalTime}
            onChange={(t) => {
              setJournalTime(t);
              setFeedback(null);
            }}
            disabled={!journalEnabled}
            theme={theme}
          />
        </View>

        {/* Mood Tracking Reminder */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.card,
          ]}>
          <View style={styles.rowBetween}>
            <View style={styles.textFlex}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Mood Check-In Reminder
              </Text>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                "How are you feeling today? Take a moment to check in."
              </Text>
            </View>
            <Switch
              value={moodEnabled}
              onValueChange={(v) => {
                setMoodEnabled(v);
                setFeedback(null);
              }}
              trackColor={{ false: theme.divider, true: BRAND.marigold }}
              thumbColor={BRAND.white}
            />
          </View>

          <TimeStepper
            label="Reminder time"
            value={moodTime}
            onChange={(t) => {
              setMoodTime(t);
              setFeedback(null);
            }}
            disabled={!moodEnabled}
            theme={theme}
          />
        </View>

        {/* Days of Week Picker */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.card,
          ]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Active Days</Text>
            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              {days.length === 7 ? 'Every day' : `${days.length} selected`}
            </Text>
          </View>

          <View style={styles.daysRow}>
            {WEEKDAYS.map((day) => {
              const selected = days.includes(day.id);
              return (
                <Pressable
                  key={day.id}
                  onPress={() => toggleDay(day.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={day.label}
                  style={[
                    styles.dayCircle,
                    {
                      backgroundColor: selected
                        ? theme.isDark
                          ? BRAND.marigold
                          : BRAND.deepAubergine
                        : theme.surfaceMuted,
                      opacity: anyEnabled ? 1 : 0.65,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.dayText,
                      {
                        color: selected
                          ? theme.isDark
                            ? BRAND.deepAubergine
                            : BRAND.white
                          : theme.textSecondary,
                      },
                    ]}>
                    {day.short}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Feedback Banner */}
        {feedback ? (
          <View
            style={[
              styles.feedbackBox,
              {
                backgroundColor:
                  feedback.type === 'success'
                    ? theme.successSoft
                    : feedback.type === 'error'
                      ? theme.errorSoft
                      : theme.accentSoft,
              },
            ]}>
            <AppIcon
              name={
                feedback.type === 'success'
                  ? { android: 'check_circle', web: 'check_circle', ios: 'checkmark.circle.fill' }
                  : { android: 'info', web: 'info', ios: 'info.circle.fill' }
              }
              size={16}
              color={
                feedback.type === 'success'
                  ? theme.success
                  : feedback.type === 'error'
                    ? theme.error
                    : theme.text
              }
            />
            <Text
              style={[
                styles.feedbackText,
                {
                  color:
                    feedback.type === 'success'
                      ? theme.success
                      : feedback.type === 'error'
                        ? theme.error
                        : theme.text,
                },
              ]}>
              {feedback.text}
            </Text>
          </View>
        ) : null}

        {/* Actions */}
        <CustomButton
          title="Save Reminder Settings"
          variant="primary"
          loading={saving}
          icon={{ android: 'check_circle', web: 'check_circle', ios: 'checkmark.circle.fill' }}
          onPress={handleSave}
        />

        <CustomButton
          title="Send Test Notification"
          variant="secondary"
          loading={testing}
          icon={{ android: 'notifications_active', web: 'notifications_active', ios: 'bell.fill' }}
          onPress={handleTestNotification}
        />

        <Text style={[styles.noteText, { color: theme.textSecondary }]}>
          Privacy: Notifications never contain journal text or personal account details. Note that Android battery optimization settings may delay exact delivery times on some devices.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm + 2,
    gap: Spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  center: { flex: 1, alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '700' },
  subtitle: { fontSize: 11, fontWeight: '500' },
  spacer: { width: 40 },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  textFlex: { flex: 1, gap: 2 },
  circleIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  cardSub: { fontSize: 12, lineHeight: 17 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  disabledRow: { opacity: 0.45 },
  stepperLabel: { fontSize: 13, fontWeight: '600' },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { fontSize: 18, fontWeight: '700' },
  timePill: {
    minWidth: 92,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    alignItems: 'center',
  },
  timePillText: { fontSize: 13, fontWeight: '700' },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  dayCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: { fontSize: 13, fontWeight: '700' },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  feedbackText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  noteText: {
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 16,
    paddingHorizontal: Spacing.xs,
  },
});
