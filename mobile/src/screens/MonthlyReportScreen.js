import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import AIConsentModal from '@/components/AIConsentModal';
import AppIcon from '@/components/AppIcon';
import CustomButton from '@/components/CustomButton';
import EmptyState from '@/components/EmptyState';
import InsightCard from '@/components/InsightCard';
import {
  AIStatusNotice,
  BulletSectionCard,
  ChipSectionCard,
  ReportShell,
} from '@/components/ReportShell';
import { BRAND } from '@/constants/colors';
import { getMoodById } from '@/constants/moods';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { fetchMonthlyReport } from '@/services/aiService';
import { useApp } from '@/services/AppContext';
import { formatMonthYear } from '@/utils/dateUtils';

export default function MonthlyReportScreen() {
  const { aiConsentGranted, setAiConsentGranted, theme } = useApp();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1); // 1-12
  const [year, setYear] = useState(now.getFullYear());

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [consentVisible, setConsentVisible] = useState(!aiConsentGranted);

  const loadReport = useCallback(
    async (targetMonth, targetYear, refresh = false) => {
      setError('');
      setLoading(true);
      try {
        const res = await fetchMonthlyReport({
          month: targetMonth,
          year: targetYear,
          refresh,
        });
        setData(res);
      } catch (err) {
        setError(err?.message || 'Unable to load monthly report.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (aiConsentGranted) {
      loadReport(month, year, false);
    }
  }, [aiConsentGranted, loadReport, month, year]);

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

  const topMoodMeta = data?.moodStatistics?.mostFrequentMood
    ? getMoodById(data.moodStatistics.mostFrequentMood)
    : null;

  return (
    <ReportShell
      title="Monthly AI Report"
      subtitle={formatMonthYear(year, month - 1)}
      onRefresh={() => (aiConsentGranted ? loadReport(month, year, true) : setConsentVisible(true))}
      refreshing={loading}
      cached={Boolean(data?.cached)}
      aiStatus={data?.aiStatus}>
      {/* Month Selector */}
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

      {!aiConsentGranted ? (
        <EmptyState
          icon={{ android: 'auto_awesome', web: 'auto_awesome', ios: 'sparkles' }}
          title="Consent required for monthly report"
          message="Allow sending your selected month's journal entries to Google Gemini AI to generate this report."
          actionLabel="Review & Continue"
          onAction={() => setConsentVisible(true)}
        />
      ) : loading && !data ? (
        <View style={styles.centerState}>
          <ActivityIndicator
            size="large"
            color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
          />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Generating your monthly report…
          </Text>
        </View>
      ) : error ? (
        <View style={styles.errorWrap}>
          <AIStatusNotice aiStatus="unavailable" aiError={error} />
          <CustomButton title="Retry" onPress={() => loadReport(month, year, true)} size="md" />
        </View>
      ) : data ? (
        <>
          <AIStatusNotice
            aiStatus={data.aiStatus}
            aiError={data.aiError}
            message={data.message}
          />

          <View style={styles.statsRow}>
            <View
              style={[
                styles.statCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Journals</Text>
              <Text style={[styles.statVal, { color: theme.text }]}>{data.journalCount}</Text>
            </View>
            <View
              style={[
                styles.statCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Moods</Text>
              <Text style={[styles.statVal, { color: theme.text }]}>
                {data.moodStatistics?.totalRecords || 0}
              </Text>
            </View>
            <View
              style={[
                styles.statCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Avg Score</Text>
              <Text style={[styles.statVal, { color: theme.text }]}>
                {data.moodStatistics?.averageScore ?? '—'}
              </Text>
            </View>
          </View>

          {topMoodMeta ? (
            <View
              style={[
                styles.topMoodBanner,
                { backgroundColor: theme.isDark ? topMoodMeta.darkBg : topMoodMeta.bg },
              ]}>
              <Text style={styles.topMoodEmoji}>{topMoodMeta.emoji}</Text>
              <Text style={[styles.topMoodText, { color: theme.text }]}>
                Most recorded mood: {topMoodMeta.label}
              </Text>
            </View>
          ) : null}

          {data.report?.summary ? (
            <InsightCard
              title="Monthly Summary"
              summary={data.report.summary}
              tag="Gemini AI Report"
              variant="brand"
            />
          ) : null}

          <ChipSectionCard title="Recurring Topics" chips={data.report?.recurringTopics} />

          <BulletSectionCard
            title="Notable Experiences"
            items={data.report?.notableExperiences}
            icon={{ android: 'star', web: 'star', ios: 'star.fill' }}
          />

          <BulletSectionCard
            title="Personal Progress Observations"
            items={data.report?.progressObservations}
            icon={{ android: 'trending_up', web: 'trending_up', ios: 'chart.line.uptrend.xyaxis' }}
            accentColor={theme.success}
          />

          <BulletSectionCard
            title="Positive Achievements"
            items={data.report?.achievements}
            icon={{ android: 'check_circle', web: 'check_circle', ios: 'checkmark.circle.fill' }}
            accentColor={BRAND.marigold}
          />

          <BulletSectionCard
            title="Areas to Reflect On"
            items={data.report?.areasToReflectOn}
            icon={{ android: 'psychology', web: 'psychology', ios: 'sparkles' }}
          />

          <BulletSectionCard
            title="Suggestions for Next Month"
            items={data.report?.recommendations}
            icon={{ android: 'lightbulb', web: 'lightbulb', ios: 'lightbulb.fill' }}
            accentColor={BRAND.marigold}
          />

          <Text style={[styles.disclaimer, { color: theme.textSecondary }]}>
            {data.disclaimer}
          </Text>
        </>
      ) : null}

      <AIConsentModal
        visible={consentVisible}
        onCancel={() => setConsentVisible(false)}
        onConfirm={() => {
          setAiConsentGranted(true);
          setConsentVisible(false);
        }}
      />
    </ReportShell>
  );
}

const styles = StyleSheet.create({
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
  monthText: {
    fontSize: 16,
    fontWeight: '700',
  },
  centerState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    gap: Spacing.sm,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '500',
  },
  errorWrap: {
    gap: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    alignItems: 'center',
    gap: 4,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  statVal: {
    fontSize: 22,
    fontWeight: '700',
  },
  topMoodBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  topMoodEmoji: { fontSize: 20 },
  topMoodText: { fontSize: 14, fontWeight: '700' },
  disclaimer: {
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 16,
  },
});
