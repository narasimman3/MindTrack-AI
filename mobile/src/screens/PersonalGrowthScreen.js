import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import AIConsentModal from '@/components/AIConsentModal';
import CustomButton from '@/components/CustomButton';
import EmptyState from '@/components/EmptyState';
import InsightCard from '@/components/InsightCard';
import {
  AIStatusNotice,
  BulletSectionCard,
  ReportShell,
} from '@/components/ReportShell';
import { BRAND } from '@/constants/colors';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { fetchGrowthInsights } from '@/services/aiService';
import { useApp } from '@/services/AppContext';

export default function PersonalGrowthScreen() {
  const { aiConsentGranted, setAiConsentGranted, theme } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [consentVisible, setConsentVisible] = useState(!aiConsentGranted);

  const loadGrowth = useCallback(async (refresh = false) => {
    setError('');
    setLoading(true);
    try {
      const res = await fetchGrowthInsights({ refresh });
      setData(res);
    } catch (err) {
      setError(err?.message || 'Unable to load personal growth insights.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (aiConsentGranted && !data && !loading) {
      loadGrowth(false);
    }
  }, [aiConsentGranted, data, loadGrowth, loading]);

  return (
    <ReportShell
      title="Personal Growth"
      subtitle="Goals, habits & reflection questions"
      onRefresh={() => (aiConsentGranted ? loadGrowth(true) : setConsentVisible(true))}
      refreshing={loading}
      cached={Boolean(data?.cached)}
      aiStatus={data?.aiStatus}>
      {!aiConsentGranted ? (
        <EmptyState
          icon={{ android: 'trending_up', web: 'trending_up', ios: 'chart.line.uptrend.xyaxis' }}
          title="Consent required for growth insights"
          message="Allow sending your recent journal entries to Google Gemini AI to reflect on recurring goals, habits, and progress."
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
            Reviewing your journal history…
          </Text>
        </View>
      ) : error ? (
        <View style={styles.errorWrap}>
          <AIStatusNotice aiStatus="unavailable" aiError={error} />
          <CustomButton title="Retry" onPress={() => loadGrowth(true)} size="md" />
        </View>
      ) : data ? (
        <>
          <AIStatusNotice
            aiStatus={data.aiStatus}
            aiError={data.aiError}
            message={data.message}
          />

          <View
            style={[
              styles.metaBanner,
              { backgroundColor: theme.surface, borderColor: theme.border },
              Shadows.card,
            ]}>
            <Text style={[styles.metaVal, { color: theme.text }]}>
              {data.entriesAnalyzed || data.journalCount || 0}
            </Text>
            <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>
              recent journal entries reviewed for evidence-based reflections
            </Text>
          </View>

          <BulletSectionCard
            title="Repeated Goals"
            items={data.repeatedGoals}
            icon={{ android: 'star', web: 'star', ios: 'star.fill' }}
            accentColor={BRAND.marigold}
          />

          <BulletSectionCard
            title="Positive Habits Mentioned"
            items={data.positiveHabits}
            icon={{ android: 'self_improvement', web: 'self_improvement', ios: 'figure.mind.and.body' }}
            accentColor={theme.success}
          />

          <BulletSectionCard
            title="Progress Observations"
            items={data.progressObservations}
            icon={{ android: 'trending_up', web: 'trending_up', ios: 'chart.line.uptrend.xyaxis' }}
            accentColor={theme.success}
          />

          {data.reflectionQuestions?.length ? (
            <InsightCard
              title="Reflection Questions"
              summary={data.reflectionQuestions.map((q) => `• ${q}`).join('\n\n')}
              tag="Thoughtful Prompts"
              variant="brand"
              icon={{ android: 'psychology', web: 'psychology', ios: 'sparkles' }}
            />
          ) : null}

          {data.recommendations?.length ? (
            <View style={styles.recsWrap}>
              <Text style={[styles.recsTitle, { color: theme.text }]}>
                Personalised Recommendations
              </Text>
              {data.recommendations.map((rec, idx) => (
                <View
                  key={`rec-${idx}`}
                  style={[
                    styles.recCard,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                    Shadows.card,
                  ]}>
                  <View style={[styles.recNum, { backgroundColor: theme.accentSoft }]}>
                    <Text
                      style={[
                        styles.recNumText,
                        { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
                      ]}>
                      {idx + 1}
                    </Text>
                  </View>
                  <Text style={[styles.recText, { color: theme.textBody }]}>{rec}</Text>
                </View>
              ))}
            </View>
          ) : null}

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
  errorWrap: { gap: Spacing.md },
  metaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.base,
  },
  metaVal: {
    fontSize: 28,
    fontWeight: '700',
  },
  metaLabel: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  recsWrap: {
    gap: Spacing.sm + 2,
  },
  recsTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  recCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.base,
  },
  recNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recNumText: {
    fontSize: 13,
    fontWeight: '700',
  },
  recText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  disclaimer: {
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 16,
  },
});
