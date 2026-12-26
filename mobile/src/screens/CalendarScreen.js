import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AppIcon from '@/components/AppIcon';
import EmptyState from '@/components/EmptyState';
import JournalCard from '@/components/JournalCard';
import { BRAND } from '@/constants/colors';
import { getMoodById } from '@/constants/moods';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';
import { fetchCalendarMonth } from '@/services/calendarReportsService';
import {
  formatLongDate,
  formatMonthYear,
  getMonthMatrix,
  toDateKey,
} from '@/utils/dateUtils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarScreen() {
  const router = useRouter();
  const { theme } = useApp();

  const today = new Date();
  const todayKey = toDateKey(today);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-indexed for JS Date
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const [calendarData, setCalendarData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadMonth = useCallback(async (year, monthZeroIndexed, isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await fetchCalendarMonth({
        month: monthZeroIndexed + 1,
        year,
      });
      setCalendarData(res);
    } catch (err) {
      setError(err?.message || 'Unable to load calendar data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Refresh from MySQL whenever the tab focuses or viewed month/year changes
  useFocusEffect(
    useCallback(() => {
      loadMonth(viewYear, viewMonth, false);
    }, [loadMonth, viewMonth, viewYear])
  );

  const matrix = useMemo(
    () => getMonthMatrix(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const daysMap = calendarData?.days || {};
  const selectedDay = daysMap[selectedDateKey] || { mood: null, journals: [] };
  const selectedMoodRecord = selectedDay.mood;
  const selectedMoodMeta = selectedMoodRecord ? getMoodById(selectedMoodRecord.mood) : null;
  const selectedEntries = selectedDay.journals || [];
  const totals = calendarData?.totals || { journals: 0, moods: 0, activeDays: 0 };

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const isSelectedToday = selectedDateKey === todayKey;

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.statusBarStyle} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadMonth(viewYear, viewMonth, true)}
            tintColor={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
            colors={[BRAND.deepAubergine, BRAND.marigold]}
          />
        }>
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>Calendar</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {totals.moods} moods · {totals.journals} journals · {totals.activeDays} active days
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/reports')}
            style={[styles.reportsPill, { backgroundColor: theme.accentSoft }]}
            accessibilityRole="button"
            accessibilityLabel="Open Reports">
            <AppIcon
              name={{ android: 'bar_chart', web: 'bar_chart', ios: 'chart.bar.fill' }}
              size={15}
              color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
            />
            <Text
              style={[
                styles.reportsPillText,
                { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
              ]}>
              Reports
            </Text>
          </Pressable>
        </View>

        {error ? (
          <View style={[styles.errorBanner, { backgroundColor: theme.errorSoft }]}>
            <AppIcon
              name={{ android: 'warning', web: 'warning', ios: 'exclamationmark.triangle.fill' }}
              size={16}
              color={theme.error}
            />
            <Text style={[styles.errorText, { color: theme.error }]}>{error}</Text>
            <Pressable onPress={() => loadMonth(viewYear, viewMonth, false)} hitSlop={8}>
              <Text style={[styles.retryText, { color: theme.error }]}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Calendar Card */}
        <View
          style={[
            styles.calendarCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.soft,
          ]}>
          {/* Month Switcher */}
          <View style={styles.monthBar}>
            <Pressable
              onPress={goPrevMonth}
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              style={[styles.navBtn, { backgroundColor: theme.surfaceMuted }]}>
              <AppIcon
                name={{ android: 'chevron_left', web: 'chevron_left', ios: 'chevron.left' }}
                size={22}
                color={theme.text}
              />
            </Pressable>

            <View style={styles.monthCenter}>
              <Text style={[styles.monthTitle, { color: theme.text }]}>
                {formatMonthYear(viewYear, viewMonth)}
              </Text>
              {loading ? (
                <ActivityIndicator
                  size="small"
                  color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
                />
              ) : null}
            </View>

            <Pressable
              onPress={goNextMonth}
              accessibilityRole="button"
              accessibilityLabel="Next month"
              style={[styles.navBtn, { backgroundColor: theme.surfaceMuted }]}>
              <AppIcon
                name={{ android: 'chevron_right', web: 'chevron_right', ios: 'chevron.right' }}
                size={22}
                color={theme.text}
              />
            </Pressable>
          </View>

          {/* Weekday Headers */}
          <View style={styles.weekdayRow}>
            {WEEKDAYS.map((day) => (
              <Text
                key={day}
                style={[styles.weekdayLabel, { color: theme.textSecondary }]}>
                {day}
              </Text>
            ))}
          </View>

          {/* Days Grid */}
          <View style={styles.grid}>
            {matrix.map((cell, index) => {
              if (!cell) {
                return <View key={`empty-${index}`} style={styles.dayCell} />;
              }

              const dayInfo = daysMap[cell.dateKey];
              const dayMood = dayInfo?.mood || null;
              const hasJournal = Boolean(dayInfo?.journals?.length);
              const hasActivity = Boolean(dayMood) || hasJournal;
              const isSelected = cell.dateKey === selectedDateKey;
              const isToday = cell.dateKey === todayKey;

              return (
                <Pressable
                  key={cell.dateKey}
                  onPress={() => setSelectedDateKey(cell.dateKey)}
                  style={styles.dayCell}
                  accessibilityRole="button"
                  accessibilityLabel={`${cell.day}${dayMood ? `, mood ${dayMood.moodLabel}` : ''}${hasJournal ? `, ${dayInfo.journals.length} journals` : ''}`}>
                  <View
                    style={[
                      styles.dayCircle,
                      hasActivity && !isSelected && {
                        backgroundColor: theme.isDark
                          ? 'rgba(234, 170, 0, 0.14)'
                          : 'rgba(58, 15, 52, 0.07)',
                      },
                      isToday && !isSelected && {
                        borderWidth: 1.8,
                        borderColor: BRAND.marigold,
                      },
                      isSelected && {
                        backgroundColor: theme.isDark ? BRAND.marigold : BRAND.deepAubergine,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.dayText,
                        {
                          color: isSelected
                            ? theme.isDark
                              ? BRAND.deepAubergine
                              : BRAND.white
                            : theme.text,
                          fontWeight: isSelected || isToday || hasActivity ? '700' : '500',
                        },
                      ]}>
                      {cell.day}
                    </Text>

                    {/* Distinct indicators: Circle = Mood, Bar = Journal */}
                    <View style={styles.indicatorsRow}>
                      {dayMood ? (
                        <View
                          style={[
                            styles.moodDot,
                            {
                              backgroundColor: isSelected
                                ? theme.isDark
                                  ? BRAND.deepAubergine
                                  : BRAND.marigold
                                : getMoodById(dayMood.mood).color,
                            },
                          ]}
                        />
                      ) : null}
                      {hasJournal ? (
                        <View
                          style={[
                            styles.journalBar,
                            {
                              backgroundColor: isSelected
                                ? theme.isDark
                                  ? BRAND.deepAubergine
                                  : BRAND.white
                                : theme.isDark
                                  ? BRAND.marigold
                                  : BRAND.deepAubergine,
                            },
                          ]}
                        />
                      ) : null}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Indicator Legend */}
          <View style={[styles.legendRow, { borderTopColor: theme.divider }]}>
            <View style={styles.legendItem}>
              <View style={[styles.moodDot, { backgroundColor: BRAND.marigold }]} />
              <Text style={[styles.legendText, { color: theme.textSecondary }]}>Mood</Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.journalBar,
                  { backgroundColor: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
                ]}
              />
              <Text style={[styles.legendText, { color: theme.textSecondary }]}>Journal</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.todaySample, { borderColor: BRAND.marigold }]} />
              <Text style={[styles.legendText, { color: theme.textSecondary }]}>Today</Text>
            </View>
          </View>
        </View>

        {/* Selected Date Header */}
        <View style={styles.selectedHeader}>
          <View style={styles.selectedTitleWrap}>
            <Text style={[styles.selectedTitle, { color: theme.text }]}>
              {formatLongDate(selectedDateKey)}
            </Text>
            <Text style={[styles.selectedSubtitle, { color: theme.textSecondary }]}>
              {selectedMoodMeta ? `Mood: ${selectedMoodMeta.label}` : 'No mood logged'} ·{' '}
              {selectedEntries.length === 0
                ? 'No journals'
                : `${selectedEntries.length} ${selectedEntries.length === 1 ? 'journal' : 'journals'}`}
            </Text>
          </View>

          <Pressable
            onPress={() => router.push('/create-journal')}
            style={[styles.quickAdd, { backgroundColor: BRAND.marigold }]}
            accessibilityRole="button"
            accessibilityLabel="Create journal entry">
            <AppIcon
              name={{ android: 'add', web: 'add', ios: 'plus' }}
              size={18}
              color={BRAND.deepAubergine}
            />
          </Pressable>
        </View>

        {/* Recorded Mood Card */}
        {selectedMoodMeta ? (
          <View
            style={[
              styles.moodDetailCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
              Shadows.card,
            ]}>
            <View
              style={[
                styles.moodEmojiBadge,
                { backgroundColor: theme.isDark ? selectedMoodMeta.darkBg : selectedMoodMeta.bg },
              ]}>
              <Text style={styles.moodEmoji}>{selectedMoodMeta.emoji}</Text>
            </View>
            <View style={styles.moodDetailText}>
              <Text style={[styles.moodDetailLabel, { color: theme.textSecondary }]}>
                RECORDED MOOD
              </Text>
              <Text style={[styles.moodDetailTitle, { color: theme.text }]}>
                {selectedMoodMeta.label}
              </Text>
              {selectedMoodRecord.note ? (
                <Text style={[styles.moodDetailNote, { color: theme.textBody }]}>
                  {selectedMoodRecord.note}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* Selected Date Journals */}
        {selectedEntries.length === 0 ? (
          <EmptyState
            icon={{ android: 'event_note', web: 'event_note', ios: 'calendar.badge.plus' }}
            title="No journals on this date"
            message={
              isSelectedToday
                ? 'Capture a reflection for today.'
                : 'New journal entries are saved under today’s date.'
            }
            actionLabel="Write Today's Journal"
            onAction={() => router.push('/create-journal')}
          />
        ) : (
          <View style={styles.entriesList}>
            {selectedEntries.map((entry) => (
              <JournalCard
                key={entry.id}
                entry={entry}
                onPress={() => router.push(`/journal/${entry.id}`)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl,
    gap: Spacing.base,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  reportsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.pill,
  },
  reportsPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.md,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
  },
  retryText: {
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  calendarCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  navBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  weekdayRow: {
    flexDirection: 'row',
  },
  weekdayLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  dayCircle: {
    width: 40,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dayText: {
    fontSize: 14,
  },
  indicatorsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    height: 6,
  },
  moodDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  journalBar: {
    width: 10,
    height: 4,
    borderRadius: 2,
  },
  todaySample: {
    width: 12,
    height: 12,
    borderRadius: 4,
    borderWidth: 1.8,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingTop: Spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '600',
  },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
    gap: Spacing.sm,
  },
  selectedTitleWrap: {
    flex: 1,
  },
  selectedTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  selectedSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  quickAdd: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodDetailCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.base,
  },
  moodEmojiBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodEmoji: {
    fontSize: 24,
  },
  moodDetailText: {
    flex: 1,
    gap: 2,
  },
  moodDetailLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  moodDetailTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  moodDetailNote: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
  },
  entriesList: {
    gap: Spacing.md,
  },
});
