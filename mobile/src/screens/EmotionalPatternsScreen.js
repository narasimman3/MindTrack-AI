import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import AIConsentModal from '@/components/AIConsentModal';
import CustomButton from '@/components/CustomButton';
import EmptyState from '@/components/EmptyState';
import {
  AIStatusNotice,
  BulletSectionCard,
  ReportShell,
} from '@/components/ReportShell';
import { BRAND } from '@/constants/colors';
import { getMoodById } from '@/constants/moods';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import {
  fetchCorrelationAnalytics,
  fetchEmotionalPatterns,
  fetchTopicAnalysis,
} from '@/services/aiService';
import { useApp } from '@/services/AppContext';

export default function EmotionalPatternsScreen() {
  const { aiConsentGranted, setAiConsentGranted, theme } = useApp();
  const [period, setPeriod] = useState('month'); // 'week' | 'month'
  const [emotions, setEmotions] = useState(null);
  const [topics, setTopics] = useState(null);
  const [correlation, setCorrelation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [consentVisible, setConsentVisible] = useState(!aiConsentGranted);

  const loadAll = useCallback(async (targetPeriod, refresh = false) => {
    setError('');
    setLoading(true);
    try {
      const [emRes, topRes, corRes] = await Promise.all([
        fetchEmotionalPatterns({ period: targetPeriod, refresh }),
        fetchTopicAnalysis({ period: targetPeriod, refresh }),
        fetchCorrelationAnalytics({ period: targetPeriod, refresh }),
      ]);
      setEmotions(emRes);
      setTopics(topRes);
      setCorrelation(corRes);
    } catch (err) {
      setError(err?.message || 'Unable to load emotional pattern analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (aiConsentGranted) {
      loadAll(period, false);
    }
  }, [aiConsentGranted, loadAll, period]);

  const topMoodMeta = emotions?.mostFrequentMood
    ? getMoodById(emotions.mostFrequentMood)
    : null;

  const trendLabel = {
    improving: 'Trending upward',
    dipping: 'Slightly lower recently',
    steady: 'Holding steady',
    insufficient_data: 'Need 4+ records for trend',
  }[emotions?.trendDirection || 'insufficient_data'];

  return (
    <ReportShell
      title="Emotional Patterns"
      subtitle="Moods, recurring topics & correlation"
      onRefresh={() => (aiConsentGranted ? loadAll(period, true) : setConsentVisible(true))}
      refreshing={loading}
      cached={Boolean(emotions?.cached && topics?.cached && correlation?.cached)}
      aiStatus={emotions?.aiStatus}>
      {/* Period Switcher */}
      <View
        style={[
          styles.segmentWrap,
          { backgroundColor: theme.surface, borderColor: theme.border },
          Shadows.card,
        ]}>
        <Pressable
          onPress={() => setPeriod('week')}
          style={[
            styles.segmentBtn,
            period === 'week' && {
              backgroundColor: theme.isDark ? BRAND.marigold : BRAND.deepAubergine,
            },
          ]}>
          <Text
            style={[
              styles.segmentText,
              {
                color:
                  period === 'week'
                    ? theme.isDark
                      ? BRAND.deepAubergine
                      : BRAND.white
                    : theme.textSecondary,
              },
            ]}>
            7 Days
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setPeriod('month')}
          style={[
            styles.segmentBtn,
            period === 'month' && {
              backgroundColor: theme.isDark ? BRAND.marigold : BRAND.deepAubergine,
            },
          ]}>
          <Text
            style={[
              styles.segmentText,
              {
                color:
                  period === 'month'
                    ? theme.isDark
                      ? BRAND.deepAubergine
                      : BRAND.white
                    : theme.textSecondary,
              },
            ]}>
            30 Days
          </Text>
        </Pressable>
      </View>

      {!aiConsentGranted ? (
        <EmptyState
          icon={{ android: 'insights', web: 'insights', ios: 'chart.bar.fill' }}
          title="Consent required for pattern analysis"
          message="Allow sending your mood and journal summaries to Google Gemini AI to view emotional patterns, topics, and correlations."
          actionLabel="Review & Continue"
          onAction={() => setConsentVisible(true)}
        />
      ) : loading && !emotions ? (
        <View style={styles.centerState}>
          <ActivityIndicator
            size="large"
            color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
          />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Analysing emotional patterns & topics…
          </Text>
        </View>
      ) : error ? (
        <View style={styles.errorWrap}>
          <AIStatusNotice aiStatus="unavailable" aiError={error} />
          <CustomButton title="Retry" onPress={() => loadAll(period, true)} size="md" />
        </View>
      ) : emotions ? (
        <>
          <AIStatusNotice
            aiStatus={emotions.aiStatus}
            aiError={emotions.aiError}
            message={emotions.message}
          />

          {/* Trend Summary Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
              Shadows.card,
            ]}>
            <View style={styles.trendHeader}>
              <View>
                <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>
                  MOOD PATTERN ({period === 'month' ? '30D' : '7D'})
                </Text>
                <Text style={[styles.trendTitle, { color: theme.text }]}>{trendLabel}</Text>
              </View>
              <View style={styles.topMoodPill}>
                <Text style={styles.topMoodEmoji}>{topMoodMeta ? topMoodMeta.emoji : '—'}</Text>
                <Text style={[styles.topMoodName, { color: theme.text }]}>
                  {topMoodMeta ? topMoodMeta.label : 'None'}
                </Text>
              </View>
            </View>

            <View style={styles.distList}>
              {(emotions.distribution || []).map((item) => {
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

          {emotions.positivePeriods ? (
            <BulletSectionCard
              title="Positive Periods"
              items={[emotions.positivePeriods]}
              icon={{ android: 'wb_sunny', web: 'wb_sunny', ios: 'sun.max.fill' }}
              accentColor={theme.success}
            />
          ) : null}

          {emotions.challengingPeriods ? (
            <BulletSectionCard
              title="Challenging Periods"
              items={[emotions.challengingPeriods]}
              icon={{ android: 'cloud', web: 'cloud', ios: 'cloud.fill' }}
              accentColor={theme.textSecondary}
            />
          ) : null}

          <BulletSectionCard
            title="Pattern Observations"
            items={emotions.observations}
            icon={{ android: 'auto_awesome', web: 'auto_awesome', ios: 'sparkles' }}
            accentColor={BRAND.marigold}
          />

          {/* Recurring Topics */}
          {topics?.topics?.length ? (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Recurring Topics
              </Text>
              {topics.topics.map((t, idx) => (
                <View
                  key={`${t.topic}-${idx}`}
                  style={[
                    styles.topicRow,
                    idx < topics.topics.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: theme.divider,
                    },
                  ]}>
                  <View style={styles.topicTop}>
                    <Text style={[styles.topicName, { color: theme.text }]}>{t.topic}</Text>
                    <View style={[styles.freqBadge, { backgroundColor: theme.accentSoft }]}>
                      <Text
                        style={[
                          styles.freqText,
                          { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
                        ]}>
                        {t.frequency}x
                      </Text>
                    </View>
                  </View>
                  {t.explanation ? (
                    <Text style={[styles.topicDesc, { color: theme.textSecondary }]}>
                      {t.explanation}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          ) : topics?.aiStatus === 'insufficient_data' ? (
            <AIStatusNotice aiStatus="insufficient_data" message={topics.message} />
          ) : null}

          {/* Mood & Journal Correlation */}
          {correlation ? (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                Mood & Journal Correlation
              </Text>

              {Object.keys(correlation.journalCountByMood || {}).length > 0 ? (
                <View style={styles.corrGrid}>
                  {Object.entries(correlation.journalCountByMood).map(([moodName, count]) => {
                    const meta = getMoodById(moodName);
                    return (
                      <View
                        key={moodName}
                        style={[styles.corrChip, { backgroundColor: theme.surfaceMuted }]}>
                        <Text style={styles.corrEmoji}>
                          {moodName === 'Unrecorded' ? '📝' : meta.emoji}
                        </Text>
                        <Text style={[styles.corrText, { color: theme.text }]}>
                          {moodName}: {count}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              ) : null}

              {correlation.commonThemesByMood?.map((item, idx) => (
                <View key={`${item.mood}-${idx}`} style={styles.themeByMoodRow}>
                  <Text style={[styles.themeMoodLabel, { color: theme.text }]}>
                    {item.mood}:
                  </Text>
                  <Text style={[styles.themeMoodValues, { color: theme.textSecondary }]}>
                    {item.themes.join(', ')}
                  </Text>
                </View>
              ))}

              {correlation.observations?.map((obs, idx) => (
                <Text key={`cor-obs-${idx}`} style={[styles.corrObs, { color: theme.textBody }]}>
                  • {obs}
                </Text>
              ))}

              <Text style={[styles.causationNote, { color: theme.textSecondary }]}>
                {correlation.causationNote}
              </Text>
            </View>
          ) : null}

          <Text style={[styles.disclaimer, { color: theme.textSecondary }]}>
            {emotions.disclaimer}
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
    paddingVertical: 9,
    borderRadius: Radius.pill,
  },
  segmentText: {
    fontSize: 13,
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
  errorWrap: { gap: Spacing.md },
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  trendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  trendTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 2,
  },
  topMoodPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  topMoodEmoji: { fontSize: 18 },
  topMoodName: { fontSize: 14, fontWeight: '700' },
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
  topicRow: {
    paddingBottom: Spacing.sm + 2,
    gap: 4,
  },
  topicTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topicName: { fontSize: 14, fontWeight: '700' },
  freqBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  freqText: { fontSize: 11, fontWeight: '700' },
  topicDesc: { fontSize: 13, lineHeight: 18 },
  corrGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  corrChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  corrEmoji: { fontSize: 13 },
  corrText: { fontSize: 12, fontWeight: '600' },
  themeByMoodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  themeMoodLabel: { fontSize: 13, fontWeight: '700' },
  themeMoodValues: { fontSize: 13, flex: 1 },
  corrObs: { fontSize: 13, lineHeight: 19 },
  causationNote: {
    fontSize: 11,
    fontStyle: 'italic',
    lineHeight: 16,
  },
  disclaimer: {
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 16,
  },
});
