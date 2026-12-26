import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useState } from 'react';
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
import { BRAND } from '@/constants/colors';
import { getMoodById } from '@/constants/moods';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';
import {
  fetchMonthlySqlReport,
  fetchWeeklySqlReport,
} from '@/services/calendarReportsService';
import { formatMonthYear, getWeekdayLabel } from '@/utils/dateUtils';

export default function ReportsDashboardScreen() {
  const router = useRouter();
  const { theme } = useApp();
  const now = new Date();

  const [tab, setTab] = useState('weekly'); // 'weekly' | 'monthly'
  const [month, setMonth] = useState(now.getMonth() + 1); // 1-12
  const [year, setYear] = useState(now.getFullYear());

  const [weeklyData, setWeeklyData] = useState(null);
  const [monthlyData, setMonthlyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadReports = useCallback(
    async (targetMonth, targetYear, isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const [wk, mo] = await Promise.all([
          fetchWeeklySqlReport(),
          fetchMonthlySqlReport({ month: targetMonth, year: targetYear }),
        ]);
        setWeeklyData(wk);
        setMonthlyData(mo);
      } catch (err) {
        setError(err?.message || 'Unable to load reports right now.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useFocusEffect(
    useCallback(() => {
      loadReports(month, year, false);
    }, [loadReports, month, year])
  );

  const changeMonth = (delta) => {
    let nextMonth = month + delta;
    let nextYear = year;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setMonth(nextMonth);
    setYear(nextYear);
  };

  const active = tab === 'monthly' ? monthlyData : weeklyData;
  const topMoodMeta = active?.mostFrequentMood ? getMoodById(active.mostFrequentMood) : null;

  const maxDailyCount = Math.max(
    1,
    ...((weeklyData?.dailyActivity || []).map((d) => d.journalCount))
  );
  const maxWeekCount = Math.max(
    1,
    ...((monthlyData?.weeklyBreakdown || []).map((w) => w.journalCount + w.moodCount))
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.statusBarStyle} />

      <View style={styles.topBar}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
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
          <Text style={[styles.title, { color: theme.text }]}>Reports Dashboard</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Live activity from your account
          </Text>
        </View>

        <Pressable
          onPress={() => loadReports(month, year, true)}
          style={[styles.iconBtn, { backgroundColor: theme.accentSoft, borderColor: 'transparent' }]}
          accessibilityRole="button"
          accessibilityLabel="Refresh reports">
          <AppIcon
            name={{ android: 'refresh', web: 'refresh', ios: 'arrow.clockwise' }}
            size={20}
            color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
          />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadReports(month, year, true)}
            tintColor={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
            colors={[BRAND.deepAubergine, BRAND.marigold]}
          />
        }>
        {/* Weekly / Monthly Switcher */}
        <View
          style={[
            styles.segmentWrap,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.card,
          ]}>
          <Pressable
            onPress={() => setTab('weekly')}
            style={[
              styles.segmentBtn,
              tab === 'weekly' && {
                backgroundColor: theme.isDark ? BRAND.marigold : BRAND.deepAubergine,
              },
            ]}>
            <Text
              style={[
                styles.segmentText,
                {
                  color:
                    tab === 'weekly'
                      ? theme.isDark
                        ? BRAND.deepAubergine
                        : BRAND.white
                      : theme.textSecondary,
                },
              ]}>
              Weekly Report
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('monthly')}
            style={[
              styles.segmentBtn,
              tab === 'monthly' && {
                backgroundColor: theme.isDark ? BRAND.marigold : BRAND.deepAubergine,
              },
            ]}>
            <Text
              style={[
                styles.segmentText,
                {
                  color:
                    tab === 'monthly'
                      ? theme.isDark
                        ? BRAND.deepAubergine
                        : BRAND.white
                      : theme.textSecondary,
                },
              ]}>
              Monthly Report
            </Text>
          </Pressable>
        </View>

        {/* Month Selector when viewing Monthly */}
        {tab === 'monthly' ? (
          <View
            style={[
              styles.monthBar,
              { backgroundColor: theme.surface, borderColor: theme.border },
              Shadows.card,
            ]}>
            <Pressable
              onPress={() => changeMonth(-1)}
              style={[styles.navBtn, { backgroundColor: theme.surfaceMuted }]}>
              <AppIcon
                name={{ android: 'chevron_left', web: 'chevron_left', ios: 'chevron.left' }}
                size={20}
                color={theme.text}
              />
            </Pressable>
            <Text style={[styles.monthText, { color: theme.text }]}>
              {formatMonthYear(year, month - 1)}
            </Text>
            <Pressable
              onPress={() => changeMonth(1)}
              style={[styles.navBtn, { backgroundColor: theme.surfaceMuted }]}>
              <AppIcon
                name={{ android: 'chevron_right', web: 'chevron_right', ios: 'chevron.right' }}
                size={20}
                color={theme.text}
              />
            </Pressable>
          </View>
        ) : null}

        {error ? (
          <View style={[styles.errorBanner, { backgroundColor: theme.errorSoft }]}>
            <AppIcon
              name={{ android: 'warning', web: 'warning', ios: 'exclamationmark.triangle.fill' }}
              size={16}
              color={theme.error}
            />
            <Text style={[styles.errorText, { color: theme.error }]}>{error}</Text>
            <Pressable onPress={() => loadReports(month, year, false)} hitSlop={8}>
              <Text style={[styles.retryText, { color: theme.error }]}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {loading && !active ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator
              size="large"
              color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
            />
            <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
              Calculating your reports…
            </Text>
          </View>
        ) : active && !active.hasData ? (
          <EmptyState
            icon={{ android: 'bar_chart', web: 'bar_chart', ios: 'chart.bar' }}
            title={`No ${tab} records yet`}
            message="Write a journal entry or record your daily mood to populate this report."
            actionLabel="Write Journal"
            onAction={() => router.push('/create-journal')}
          />
        ) : active ? (
          <>
            {/* Key Metric Cards */}
            <View style={styles.kpiGrid}>
              <View
                style={[
                  styles.kpiCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                  Shadows.card,
                ]}>
                <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
                  Total Journals
                </Text>
                <Text style={[styles.kpiValue, { color: theme.text }]}>
                  {active.totalJournals}
                </Text>
                <Text style={[styles.kpiHint, { color: theme.textSecondary }]}>
                  {active.journalDays} writing {active.journalDays === 1 ? 'day' : 'days'}
                </Text>
              </View>

              <View
                style={[
                  styles.kpiCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                  Shadows.card,
                ]}>
                <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
                  Writing Frequency
                </Text>
                <Text style={[styles.kpiValue, { color: theme.text }]}>
                  {active.writingFrequencyPct}%
                </Text>
                <Text style={[styles.kpiHint, { color: theme.textSecondary }]}>
                  {active.activeDays} active {active.activeDays === 1 ? 'day' : 'days'}
                </Text>
              </View>

              <View
                style={[
                  styles.kpiCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                  Shadows.card,
                ]}>
                <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
                  Most Frequent Mood
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.kpiValueSmall, { color: theme.text }]}>
                  {topMoodMeta ? `${topMoodMeta.emoji} ${topMoodMeta.label}` : '—'}
                </Text>
                <Text style={[styles.kpiHint, { color: theme.textSecondary }]}>
                  {active.totalMoods} mood {active.totalMoods === 1 ? 'log' : 'logs'}
                </Text>
              </View>

              <View
                style={[
                  styles.kpiCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                  Shadows.card,
                ]}>
                <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>
                  Avg Mood Score
                </Text>
                <Text style={[styles.kpiValue, { color: theme.text }]}>
                  {active.averageMoodScore ?? '—'}
                  {active.averageMoodScore ? (
                    <Text style={[styles.outOf, { color: theme.textSecondary }]}>/5</Text>
                  ) : null}
                </Text>
                <Text style={[styles.kpiHint, { color: theme.textSecondary }]}>
                  From logged moods
                </Text>
              </View>
            </View>

            {/* Monthly Progress Summary vs Previous Month */}
            {tab === 'monthly' && active.progressSummary ? (
              <View
                style={[
                  styles.progressCard,
                  { backgroundColor: BRAND.deepAubergine },
                  Shadows.soft,
                ]}>
                <Text style={styles.progressEyebrow}>MONTHLY PROGRESS SUMMARY</Text>
                <Text style={styles.progressMain}>
                  {active.progressSummary.journalDelta > 0
                    ? `+${active.progressSummary.journalDelta} more journal ${active.progressSummary.journalDelta === 1 ? 'entry' : 'entries'} than last month`
                    : active.progressSummary.journalDelta < 0
                      ? `${active.progressSummary.journalDelta} journal entries compared to last month`
                      : `Same journal volume as last month (${active.totalJournals})`}
                </Text>
                <Text style={styles.progressSub}>
                  Previous month: {active.progressSummary.previousMonthJournals} entries · Selected month: {active.totalJournals} entries
                </Text>
              </View>
            ) : null}

            {/* Daily Activity (Weekly) OR Weekly Breakdown (Monthly) */}
            {tab === 'weekly' ? (
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                  Shadows.card,
                ]}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  Daily Activity (Last 7 Days)
                </Text>
                <View style={styles.barRow}>
                  {(active.dailyActivity || []).map((day) => {
                    const heightPct = day.journalCount
                      ? Math.max(22, (day.journalCount / maxDailyCount) * 100)
                      : 8;
                    const moodMeta = day.mood ? getMoodById(day.mood) : null;
                    return (
                      <View key={day.date} style={styles.barCol}>
                        <Text style={[styles.barCount, { color: theme.text }]}>
                          {day.journalCount || ''}
                        </Text>
                        <View style={[styles.barTrack, { backgroundColor: theme.surfaceMuted }]}>
                          <View
                            style={[
                              styles.barFill,
                              {
                                height: `${heightPct}%`,
                                backgroundColor: day.journalCount
                                  ? theme.isDark
                                    ? BRAND.marigold
                                    : BRAND.deepAubergine
                                  : theme.divider,
                              },
                            ]}
                          />
                        </View>
                        <Text style={styles.barEmoji}>{moodMeta ? moodMeta.emoji : '·'}</Text>
                        <Text style={[styles.barLabel, { color: theme.textSecondary }]}>
                          {getWeekdayLabel(day.date).slice(0, 1)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ) : (
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                  Shadows.card,
                ]}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  Weekly Activity Breakdown
                </Text>
                <View style={styles.barRow}>
                  {(active.weeklyBreakdown || []).map((wk) => {
                    const total = wk.journalCount + wk.moodCount;
                    const heightPct = total ? Math.max(20, (total / maxWeekCount) * 100) : 8;
                    return (
                      <View key={wk.label} style={styles.barCol}>
                        <Text style={[styles.barCount, { color: theme.text }]}>
                          {total || ''}
                        </Text>
                        <View style={[styles.barTrack, { backgroundColor: theme.surfaceMuted }]}>
                          <View
                            style={[
                              styles.barFill,
                              {
                                height: `${heightPct}%`,
                                backgroundColor: total ? BRAND.marigold : theme.divider,
                              },
                            ]}
                          />
                        </View>
                        <Text style={[styles.barLabel, { color: theme.text }]}>{wk.label}</Text>
                        <Text style={[styles.barSubLabel, { color: theme.textSecondary }]}>
                          {wk.rangeLabel}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Mood Distribution */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Mood Distribution
              </Text>
              <View style={styles.distList}>
                {(active.moodDistribution || []).map((item) => {
                  const meta = getMoodById(item.mood);
                  return (
                    <View key={item.mood} style={styles.distRow}>
                      <Text style={[styles.distLabel, { color: theme.text }]}>
                        {meta.emoji} {meta.label}
                      </Text>
                      <View style={[styles.distTrack, { backgroundColor: theme.surfaceMuted }]}>
                        <View
                          style={[
                            styles.distFill,
                            {
                              width: `${Math.max(item.count > 0 ? 6 : 0, item.percentage)}%`,
                              backgroundColor: meta.color,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.distPct, { color: theme.textSecondary }]}>
                        {item.count} ({item.percentage}%)
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </>
        ) : null}

        {/* Existing Phase 5 & 6 Gemini AI Reports Hub (Zero Duplicate Generation) */}
        <View style={styles.aiSection}>
          <Text style={[styles.aiSectionTitle, { color: theme.text }]}>
            Gemini AI Reports & Insights
          </Text>
          <Text style={[styles.aiSectionSub, { color: theme.textSecondary }]}>
            Open existing on-demand AI reports (generated with your consent & cached automatically).
          </Text>

          <View style={styles.aiGrid}>
            <Pressable
              onPress={() => router.push('/ai-weekly-report')}
              style={[
                styles.aiLinkCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <AppIcon
                name={{ android: 'auto_awesome', web: 'auto_awesome', ios: 'sparkles' }}
                size={18}
                color={BRAND.marigold}
              />
              <Text style={[styles.aiLinkTitle, { color: theme.text }]}>Weekly AI Summary</Text>
              <Text style={[styles.aiLinkSub, { color: theme.textSecondary }]}>
                Themes & reflection
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/ai-monthly-report')}
              style={[
                styles.aiLinkCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <AppIcon
                name={{ android: 'calendar_month', web: 'calendar_month', ios: 'calendar' }}
                size={18}
                color={BRAND.marigold}
              />
              <Text style={[styles.aiLinkTitle, { color: theme.text }]}>Monthly AI Report</Text>
              <Text style={[styles.aiLinkSub, { color: theme.textSecondary }]}>
                Progress & next month
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/ai-emotional-patterns')}
              style={[
                styles.aiLinkCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <AppIcon
                name={{ android: 'insights', web: 'insights', ios: 'chart.bar.fill' }}
                size={18}
                color={BRAND.marigold}
              />
              <Text style={[styles.aiLinkTitle, { color: theme.text }]}>Patterns & Topics</Text>
              <Text style={[styles.aiLinkSub, { color: theme.textSecondary }]}>
                Emotions & correlation
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/ai-personal-growth')}
              style={[
                styles.aiLinkCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <AppIcon
                name={{ android: 'trending_up', web: 'trending_up', ios: 'chart.line.uptrend.xyaxis' }}
                size={18}
                color={BRAND.marigold}
              />
              <Text style={[styles.aiLinkTitle, { color: theme.text }]}>Personal Growth</Text>
              <Text style={[styles.aiLinkSub, { color: theme.textSecondary }]}>
                Goals & suggestions
              </Text>
            </Pressable>
          </View>
        </View>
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
  subtitle: { fontSize: 12, fontWeight: '500' },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xxl,
    gap: Spacing.base,
  },
  segmentWrap: {
    flexDirection: 'row',
    borderRadius: Radius.pill,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: Radius.pill,
  },
  segmentText: { fontSize: 13, fontWeight: '700' },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.sm,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthText: { fontSize: 16, fontWeight: '700' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  errorText: { flex: 1, fontSize: 12, fontWeight: '500' },
  retryText: { fontSize: 12, fontWeight: '700', textDecorationLine: 'underline' },
  loadingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: Spacing.sm,
  },
  loadingText: { fontSize: 13, fontWeight: '500' },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm + 2,
  },
  kpiCard: {
    width: '48.2%',
    flexGrow: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.base,
    gap: 4,
  },
  kpiLabel: { fontSize: 11, fontWeight: '600' },
  kpiValue: { fontSize: 26, fontWeight: '700', letterSpacing: -0.5 },
  kpiValueSmall: { fontSize: 17, fontWeight: '700', marginVertical: 4 },
  outOf: { fontSize: 15, fontWeight: '600' },
  kpiHint: { fontSize: 11, fontWeight: '500' },
  progressCard: {
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: 6,
  },
  progressEyebrow: {
    color: BRAND.marigold,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  progressMain: {
    color: BRAND.white,
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 23,
  },
  progressSub: {
    color: 'rgba(221, 227, 232, 0.82)',
    fontSize: 12,
  },
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  barRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  barCount: { fontSize: 11, fontWeight: '700', height: 15 },
  barTrack: {
    width: '100%',
    maxWidth: 26,
    height: 76,
    borderRadius: Radius.pill,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', borderRadius: Radius.pill },
  barEmoji: { fontSize: 13 },
  barLabel: { fontSize: 11, fontWeight: '700' },
  barSubLabel: { fontSize: 9 },
  distList: { gap: 10 },
  distRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  distLabel: { width: 92, fontSize: 12, fontWeight: '600' },
  distTrack: {
    flex: 1,
    height: 9,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  distFill: { height: '100%', borderRadius: Radius.pill },
  distPct: { width: 54, textAlign: 'right', fontSize: 11, fontWeight: '700' },
  aiSection: { gap: Spacing.sm + 2, marginTop: Spacing.xs },
  aiSectionTitle: { fontSize: 18, fontWeight: '700' },
  aiSectionSub: { fontSize: 12, lineHeight: 18 },
  aiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm + 2,
  },
  aiLinkCard: {
    width: '48.2%',
    flexGrow: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.base,
    gap: 6,
  },
  aiLinkTitle: { fontSize: 14, fontWeight: '700' },
  aiLinkSub: { fontSize: 11 },
});
