import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import AIConsentModal from '@/components/AIConsentModal';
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
import { fetchWeeklyReport } from '@/services/aiService';
import { useApp } from '@/services/AppContext';

export default function WeeklyReportScreen() {
  const { aiConsentGranted, setAiConsentGranted, theme } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [consentVisible, setConsentVisible] = useState(!aiConsentGranted);

  const loadReport = useCallback(async (refresh = false) => {
    setError('');
    setLoading(true);
    try {
      const res = await fetchWeeklyReport({ refresh });
      setData(res);
    } catch (err) {
      setError(err?.message || 'Unable to load weekly report.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (aiConsentGranted && !data && !loading) {
      loadReport(false);
    }
  }, [aiConsentGranted, data, loadReport, loading]);

  const handleConfirmConsent = () => {
    setAiConsentGranted(true);
    setConsentVisible(false);
    loadReport(false);
  };

  const topMoodMeta = data?.moodOverview?.mostFrequentMood
    ? getMoodById(data.moodOverview.mostFrequentMood)
    : null;

  return (
    <ReportShell
      title="Weekly AI Report"
      subtitle={data ? `${data.startDate} to ${data.endDate}` : 'Previous 7 days'}
      onRefresh={() => (aiConsentGranted ? loadReport(true) : setConsentVisible(true))}
      refreshing={loading}
      cached={Boolean(data?.cached)}
      aiStatus={data?.aiStatus}>
      {!aiConsentGranted ? (
        <EmptyState
          icon={{ android: 'auto_awesome', web: 'auto_awesome', ios: 'sparkles' }}
          title="Consent required for AI analysis"
          message="MindTrack AI asks permission before sending your last 7 days of journal entries to Google Gemini AI."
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
            Preparing your weekly reflection…
          </Text>
        </View>
      ) : error ? (
        <View style={styles.errorWrap}>
          <AIStatusNotice aiStatus="unavailable" aiError={error} />
          <CustomButton title="Retry" onPress={() => loadReport(true)} size="md" />
        </View>
      ) : data ? (
        <>
          <AIStatusNotice
            aiStatus={data.aiStatus}
            aiError={data.aiError}
            message={data.message}
          />

          {/* Real SQL Metrics */}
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
                {data.moodOverview?.totalRecords || 0}
              </Text>
            </View>
            <View
              style={[
                styles.statCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Top Mood</Text>
              <Text style={[styles.statValSmall, { color: theme.text }]} numberOfLines={1}>
                {topMoodMeta ? `${topMoodMeta.emoji} ${topMoodMeta.label}` : '—'}
              </Text>
            </View>
          </View>

          {data.report?.summary ? (
            <InsightCard
              title="Weekly Overview"
              summary={data.report.summary}
              tag="Gemini AI Summary"
              variant="surface"
            />
          ) : null}

          <ChipSectionCard title="Main Topics Discussed" chips={data.report?.mainThemes} />

          <BulletSectionCard
            title="Positive Moments"
            items={data.report?.positiveMoments}
            icon={{ android: 'wb_sunny', web: 'wb_sunny', ios: 'sun.max.fill' }}
            accentColor={theme.success}
          />

          <BulletSectionCard
            title="Challenges Mentioned"
            items={data.report?.challengesMentioned}
            icon={{ android: 'cloud', web: 'cloud', ios: 'cloud.fill' }}
            accentColor={theme.textSecondary}
          />

          {data.report?.reflection ? (
            <InsightCard
              title="Personal Reflection"
              summary={data.report.reflection}
              tag="Weekly AI Reflection"
              variant="brand"
            />
          ) : null}

          <BulletSectionCard
            title="Encouraging Suggestions"
            items={data.report?.suggestions}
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
        onConfirm={handleConfirmConsent}
      />
    </ReportShell>
  );
}

const styles = StyleSheet.create({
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
  statValSmall: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  disclaimer: {
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 16,
  },
});
