import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useMemo, useRef, useState } from 'react';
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

import AIConsentModal from '@/components/AIConsentModal';
import AppIcon from '@/components/AppIcon';
import CustomButton from '@/components/CustomButton';
import InsightCard from '@/components/InsightCard';
import MoodSummary from '@/components/MoodSummary';
import { BRAND } from '@/constants/colors';
import { getMoodById, MOODS } from '@/constants/moods';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import {
  analyzeJournalApi,
  generateReflectionApi,
  generateSuggestionsApi,
  generateSummaryApi,
} from '@/services/aiService';
import { useApp } from '@/services/AppContext';
import { getWeekdayLabel } from '@/utils/dateUtils';

export default function InsightsScreen() {
  const router = useRouter();
  const {
    entries,
    stats,
    weeklyMoodStats,
    monthlyMoodStats,
    refreshMoodData,
    aiConsentGranted,
    setAiConsentGranted,
    aiResultsByJournalId,
    saveJournalAIResult,
    theme,
  } = useApp();

  const [period, setPeriod] = useState('week'); // 'week' | 'month'
  const [refreshing, setRefreshing] = useState(false);

  const [aiAction, setAiAction] = useState(null); // 'analyze'|'summary'|'reflection'|'suggestions'|null
  const [aiError, setAiError] = useState('');
  const [consentVisible, setConsentVisible] = useState(false);
  const pendingActionRef = useRef(null);

  const latestJournal = stats.recentEntries[0] || entries[0] || null;
  const latestAI = latestJournal ? aiResultsByJournalId[latestJournal.id] || null : null;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshMoodData();
    setRefreshing(false);
  }, [refreshMoodData]);

  const executeAI = async (action) => {
    if (!latestJournal) return;
    setAiError('');
    setAiAction(action);
    try {
      if (action === 'analyze') {
        const res = await analyzeJournalApi(latestJournal.id);
        saveJournalAIResult(latestJournal.id, { ...res.data, disclaimer: res.disclaimer });
      } else if (action === 'summary') {
        const res = await generateSummaryApi(latestJournal.id);
        saveJournalAIResult(latestJournal.id, {
          summary: res.data?.summary,
          disclaimer: res.disclaimer,
        });
      } else if (action === 'reflection') {
        const res = await generateReflectionApi(latestJournal.id);
        saveJournalAIResult(latestJournal.id, {
          reflection: res.data?.reflection,
          disclaimer: res.disclaimer,
        });
      } else if (action === 'suggestions') {
        const res = await generateSuggestionsApi(latestJournal.id);
        saveJournalAIResult(latestJournal.id, {
          suggestions: res.data?.suggestions,
          disclaimer: res.disclaimer,
        });
      }
    } catch (err) {
      setAiError(err?.message || 'Unable to generate AI insight right now.');
    } finally {
      setAiAction(null);
    }
  };

  const requestAI = (action) => {
    if (!aiConsentGranted) {
      pendingActionRef.current = action;
      setConsentVisible(true);
      return;
    }
    executeAI(action);
  };

  const handleConsentConfirm = () => {
    setAiConsentGranted(true);
    setConsentVisible(false);
    const pending = pendingActionRef.current;
    pendingActionRef.current = null;
    if (pending) executeAI(pending);
  };

  const handleConsentCancel = () => {
    pendingActionRef.current = null;
    setConsentVisible(false);
  };

  const activeStats = period === 'month' ? monthlyMoodStats : weeklyMoodStats;
  const totalRecords = activeStats ? activeStats.totalRecords : stats.totalMoods;
  const topMoodId = activeStats?.mostFrequentMood || stats.dominantMood;
  const dominantMood = getMoodById(topMoodId);

  const distribution = useMemo(() => {
    if (activeStats?.distribution?.length) {
      return activeStats.distribution
        .map((item) => {
          const meta = getMoodById(item.mood);
          return { ...meta, count: item.count, pct: item.percentage };
        })
        .sort((a, b) => b.count - a.count);
    }
    const total = stats.totalMoods || stats.totalEntries || 1;
    return MOODS.map((mood) => {
      const count = stats.moodCounts[mood.id] || 0;
      return { ...mood, count, pct: Math.round((count / total) * 100) };
    }).sort((a, b) => b.count - a.count);
  }, [activeStats, stats.moodCounts, stats.totalEntries, stats.totalMoods]);

  const weeklyAverage = useMemo(() => {
    const scored = stats.weekly.filter((d) => d.score > 0);
    if (!scored.length) return '0.0';
    const sum = scored.reduce((acc, d) => acc + d.score, 0);
    return (sum / scored.length).toFixed(1);
  }, [stats.weekly]);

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
            onRefresh={onRefresh}
            tintColor={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
            colors={[BRAND.deepAubergine, BRAND.marigold]}
          />
        }>
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>AI Insights</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Mood analytics & Google Gemini reflections
            </Text>
          </View>
          <View style={styles.headerLinks}>
            <Pressable onPress={() => router.push('/reports')} hitSlop={8}>
              <Text
                style={[
                  styles.historyLink,
                  { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
                ]}>
                Reports →
              </Text>
            </Pressable>
            <Pressable onPress={() => router.push('/mood-history')} hitSlop={8}>
              <Text
                style={[
                  styles.historyLink,
                  { color: theme.textSecondary },
                ]}>
                History
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Advanced AI Analytics Navigation Hub (Phase 6) */}
        <View style={styles.hubSection}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Deep AI Analytics & Reports
          </Text>
          <View style={styles.hubGrid}>
            <Pressable
              onPress={() => router.push('/ai-weekly-report')}
              style={[
                styles.hubCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <View style={[styles.hubIcon, { backgroundColor: theme.accentSoft }]}>
                <AppIcon
                  name={{ android: 'calendar_today', web: 'calendar_today', ios: 'calendar' }}
                  size={20}
                  color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
                />
              </View>
              <Text style={[styles.hubTitle, { color: theme.text }]}>Weekly Report</Text>
              <Text style={[styles.hubSub, { color: theme.textSecondary }]}>
                7-day summary & themes
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/ai-monthly-report')}
              style={[
                styles.hubCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <View style={[styles.hubIcon, { backgroundColor: theme.accentSoft }]}>
                <AppIcon
                  name={{ android: 'calendar_month', web: 'calendar_month', ios: 'calendar' }}
                  size={20}
                  color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
                />
              </View>
              <Text style={[styles.hubTitle, { color: theme.text }]}>Monthly Report</Text>
              <Text style={[styles.hubSub, { color: theme.textSecondary }]}>
                Progress & next month
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/ai-emotional-patterns')}
              style={[
                styles.hubCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <View style={[styles.hubIcon, { backgroundColor: theme.accentSoft }]}>
                <AppIcon
                  name={{ android: 'insights', web: 'insights', ios: 'chart.bar.fill' }}
                  size={20}
                  color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
                />
              </View>
              <Text style={[styles.hubTitle, { color: theme.text }]}>Patterns & Topics</Text>
              <Text style={[styles.hubSub, { color: theme.textSecondary }]}>
                Moods & correlations
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/ai-personal-growth')}
              style={[
                styles.hubCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <View style={[styles.hubIcon, { backgroundColor: theme.accentSoft }]}>
                <AppIcon
                  name={{ android: 'trending_up', web: 'trending_up', ios: 'chart.line.uptrend.xyaxis' }}
                  size={20}
                  color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
                />
              </View>
              <Text style={[styles.hubTitle, { color: theme.text }]}>Personal Growth</Text>
              <Text style={[styles.hubSub, { color: theme.textSecondary }]}>
                Goals, habits & prompts
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Live Gemini AI Studio Card */}
        <View
          style={[
            styles.aiStudioCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.soft,
          ]}>
          <View style={styles.aiStudioHeader}>
            <View style={[styles.aiIconBox, { backgroundColor: theme.accentSoft }]}>
              <AppIcon
                name={{ android: 'auto_awesome', web: 'auto_awesome', ios: 'sparkles' }}
                size={20}
                color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
              />
            </View>
            <View style={styles.aiStudioText}>
              <Text style={[styles.aiStudioTitle, { color: theme.text }]}>
                Gemini AI Journal Analysis
              </Text>
              <Text style={[styles.aiStudioSub, { color: theme.textSecondary }]}>
                {latestJournal
                  ? `Latest entry: "${latestJournal.title}"`
                  : 'Write a journal entry first to unlock AI reflections.'}
              </Text>
            </View>
          </View>

          {latestJournal ? (
            <>
              <CustomButton
                title="Analyse Latest Journal"
                variant="primary"
                size="md"
                loading={aiAction === 'analyze'}
                disabled={Boolean(aiAction)}
                icon={{ android: 'psychology', web: 'psychology', ios: 'sparkles' }}
                onPress={() => requestAI('analyze')}
              />

              <View style={styles.quickAiRow}>
                <Pressable
                  disabled={Boolean(aiAction)}
                  onPress={() => requestAI('summary')}
                  style={[styles.quickChip, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}>
                  <Text style={[styles.quickChipText, { color: theme.text }]}>
                    {aiAction === 'summary' ? 'Loading…' : 'Summary'}
                  </Text>
                </Pressable>
                <Pressable
                  disabled={Boolean(aiAction)}
                  onPress={() => requestAI('reflection')}
                  style={[styles.quickChip, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}>
                  <Text style={[styles.quickChipText, { color: theme.text }]}>
                    {aiAction === 'reflection' ? 'Loading…' : 'Reflection'}
                  </Text>
                </Pressable>
                <Pressable
                  disabled={Boolean(aiAction)}
                  onPress={() => requestAI('suggestions')}
                  style={[styles.quickChip, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}>
                  <Text style={[styles.quickChipText, { color: theme.text }]}>
                    {aiAction === 'suggestions' ? 'Loading…' : 'Suggestions'}
                  </Text>
                </Pressable>
              </View>
            </>
          ) : (
            <CustomButton
              title="Write First Journal"
              variant="primary"
              size="md"
              onPress={() => router.push('/create-journal')}
            />
          )}

          {aiAction ? (
            <View style={[styles.aiLoadingRow, { backgroundColor: theme.surfaceMuted }]}>
              <ActivityIndicator
                size="small"
                color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
              />
              <Text style={[styles.aiLoadingText, { color: theme.textSecondary }]}>
                Generating with Gemini AI…
              </Text>
            </View>
          ) : null}

          {aiError ? (
            <View style={[styles.aiErrorRow, { backgroundColor: theme.errorSoft }]}>
              <AppIcon
                name={{ android: 'warning', web: 'warning', ios: 'exclamationmark.triangle.fill' }}
                size={16}
                color={theme.error}
              />
              <Text style={[styles.aiErrorText, { color: theme.error }]}>{aiError}</Text>
            </View>
          ) : null}
        </View>

        {/* Live Gemini Results */}
        {latestAI?.summary ? (
          <InsightCard
            title="Summary"
            summary={latestAI.summary}
            tag="Gemini AI Summary"
            variant="surface"
            icon={{ android: 'description', web: 'description', ios: 'doc.text' }}
          />
        ) : null}

        {latestAI?.emotionalTone || latestAI?.themes?.length ? (
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
              Shadows.card,
            ]}>
            {latestAI.emotionalTone ? (
              <View style={styles.toneRow}>
                <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>
                  EMOTIONAL TONE
                </Text>
                <View style={[styles.toneBadge, { backgroundColor: theme.accentSoft }]}>
                  <Text
                    style={[
                      styles.toneText,
                      { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
                    ]}>
                    {latestAI.emotionalTone}
                  </Text>
                </View>
              </View>
            ) : null}

            {latestAI.themes?.length ? (
              <View style={styles.themesRow}>
                {latestAI.themes.map((t) => (
                  <View
                    key={t}
                    style={[styles.themeChip, { backgroundColor: theme.primarySoft }]}>
                    <Text
                      style={[
                        styles.themeChipText,
                        { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
                      ]}>
                      {t}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {latestAI?.reflection ? (
          <InsightCard
            title="Personal Reflection"
            summary={latestAI.reflection}
            tag="Gemini AI Reflection"
            variant="brand"
          />
        ) : null}

        {latestAI?.suggestions?.length ? (
          <View style={styles.suggestionsList}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              AI Suggestions
            </Text>
            {latestAI.suggestions.map((sug, idx) => (
              <View
                key={`ai-sug-${idx}`}
                style={[
                  styles.suggestionCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                  Shadows.card,
                ]}>
                <View style={[styles.suggestionNum, { backgroundColor: theme.accentSoft }]}>
                  <Text
                    style={[
                      styles.suggestionNumText,
                      { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
                    ]}>
                    {idx + 1}
                  </Text>
                </View>
                <Text style={[styles.suggestionDesc, { color: theme.textBody }]}>{sug}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {latestAI ? (
          <Text style={[styles.disclaimerTiny, { color: theme.textSecondary }]}>
            {latestAI.disclaimer ||
              'Supportive non-clinical reflection from Google Gemini AI. Does not replace professional advice.'}
          </Text>
        ) : null}

        {/* Period Switcher (Weekly vs Monthly — SQL Aggregation) */}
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
              Weekly (7d)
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
              Monthly (30d)
            </Text>
          </Pressable>
        </View>

        {/* Summary Cards */}
        <View style={styles.summaryGrid}>
          <View
            style={[
              styles.summaryCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
              Shadows.card,
            ]}>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
              Mood Records
            </Text>
            <Text style={[styles.summaryValue, { color: theme.text }]}>
              {totalRecords}
            </Text>
            <Text style={[styles.summaryHint, { color: theme.success }]}>
              {period === 'month' ? 'Last 30 days' : 'Last 7 days'}
            </Text>
          </View>

          <View
            style={[
              styles.summaryCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
              Shadows.card,
            ]}>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
              Most Frequent
            </Text>
            <View style={styles.moodValueRow}>
              <Text style={styles.moodEmoji}>{totalRecords > 0 ? dominantMood.emoji : '—'}</Text>
              <Text
                numberOfLines={1}
                style={[styles.summaryValueSmall, { color: theme.text }]}>
                {totalRecords > 0 ? dominantMood.label : 'None'}
              </Text>
            </View>
            <Text style={[styles.summaryHint, { color: theme.textSecondary }]}>
              {period === 'month' ? 'Top monthly mood' : 'Top weekly mood'}
            </Text>
          </View>

          <View
            style={[
              styles.summaryCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
              Shadows.card,
            ]}>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
              Active Streak
            </Text>
            <Text style={[styles.summaryValue, { color: theme.text }]}>
              {stats.streak}d
            </Text>
            <Text style={[styles.summaryHint, { color: theme.textSecondary }]}>
              Consecutive check-ins
            </Text>
          </View>

          <View
            style={[
              styles.summaryCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
              Shadows.card,
            ]}>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
              Mood Score
            </Text>
            <Text style={[styles.summaryValue, { color: theme.text }]}>
              {weeklyAverage}
              <Text style={[styles.outOf, { color: theme.textSecondary }]}>/5</Text>
            </Text>
            <Text style={[styles.summaryHint, { color: theme.textSecondary }]}>
              7-day balance avg
            </Text>
          </View>
        </View>

        <MoodSummary
          weekly={stats.weekly}
          title="Weekly Mood Overview"
          subtitle="Last 7 days"
        />

        {/* Mood Distribution */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.card,
          ]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              {period === 'month' ? 'Monthly' : 'Weekly'} Mood Distribution
            </Text>
            <Text style={[styles.cardCaption, { color: theme.textSecondary }]}>
              {totalRecords} total
            </Text>
          </View>

          <View style={styles.distributionList}>
            {distribution.map((item) => (
              <View key={item.id} style={styles.distRow}>
                <View style={styles.distLabelCol}>
                  <View
                    style={[
                      styles.distIconWrap,
                      { backgroundColor: theme.isDark ? item.darkBg : item.bg },
                    ]}>
                    <Text style={styles.distEmoji}>{item.emoji}</Text>
                  </View>
                  <Text style={[styles.distLabel, { color: theme.text }]}>
                    {item.label}
                  </Text>
                </View>

                <View style={[styles.distTrack, { backgroundColor: theme.surfaceMuted }]}>
                  <View
                    style={[
                      styles.distFill,
                      {
                        width: `${Math.max(item.count > 0 ? 6 : 0, item.pct)}%`,
                        backgroundColor: item.color,
                      },
                    ]}
                  />
                </View>

                <Text style={[styles.distPct, { color: theme.textSecondary }]}>
                  {item.count} ({item.pct}%)
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Daily Mood Trends */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.card,
          ]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Daily Mood Trends
            </Text>
            <View style={[styles.trendBadge, { backgroundColor: theme.accentSoft }]}>
              <AppIcon
                name={{ android: 'trending_up', web: 'trending_up', ios: 'chart.line.uptrend.xyaxis' }}
                size={13}
                color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
              />
              <Text
                style={[
                  styles.trendBadgeText,
                  { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
                ]}>
                7-Day Trend
              </Text>
            </View>
          </View>

          <View style={styles.trendPointsRow}>
            {stats.weekly.map((day) => {
              const offset = day.score ? (5 - day.score) * 14 : 62;
              return (
                <View key={day.dateKey} style={styles.trendCol}>
                  <View style={styles.trendCanvas}>
                    <View
                      style={[
                        styles.trendStem,
                        { top: offset + 8, backgroundColor: theme.divider },
                      ]}
                    />
                    <View
                      style={[
                        styles.trendDot,
                        {
                          top: offset,
                          backgroundColor: day.color || theme.divider,
                          borderColor: theme.surface,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.trendScore, { color: theme.text }]}>
                    {day.score || '–'}
                  </Text>
                  <Text style={[styles.trendDay, { color: theme.textSecondary }]}>
                    {getWeekdayLabel(day.dateKey).slice(0, 3)}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <AIConsentModal
        visible={consentVisible}
        onCancel={handleConsentCancel}
        onConfirm={handleConsentConfirm}
      />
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
    fontSize: 13,
    fontWeight: '500',
  },
  historyLink: {
    fontSize: 13,
    fontWeight: '700',
  },
  headerLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  hubSection: {
    gap: Spacing.sm + 2,
  },
  hubGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm + 2,
  },
  hubCard: {
    width: '48.2%',
    flexGrow: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.base,
    gap: 6,
  },
  hubIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  hubTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  hubSub: {
    fontSize: 12,
  },
  aiStudioCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  aiStudioHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  aiIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiStudioText: {
    flex: 1,
    gap: 2,
  },
  aiStudioTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  aiStudioSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  quickAiRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  quickChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  aiLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm + 2,
    borderRadius: Radius.md,
  },
  aiLoadingText: {
    fontSize: 12,
    fontWeight: '500',
  },
  aiErrorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  aiErrorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  toneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  toneBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  toneText: {
    fontSize: 13,
    fontWeight: '700',
  },
  themesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  themeChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  themeChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  suggestionsList: {
    gap: Spacing.sm + 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  suggestionCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.base,
  },
  suggestionNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionNumText: {
    fontSize: 13,
    fontWeight: '700',
  },
  suggestionDesc: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  disclaimerTiny: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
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
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: Radius.pill,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm + 2,
  },
  summaryCard: {
    width: '48.2%',
    flexGrow: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.base,
    gap: 4,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  outOf: {
    fontSize: 15,
    fontWeight: '600',
  },
  moodValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginVertical: 3,
  },
  moodEmoji: {
    fontSize: 20,
  },
  summaryValueSmall: {
    fontSize: 18,
    fontWeight: '700',
    flexShrink: 1,
  },
  summaryHint: {
    fontSize: 11,
    fontWeight: '500',
  },
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  cardCaption: {
    fontSize: 12,
    fontWeight: '500',
  },
  distributionList: {
    gap: 12,
  },
  distRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
  },
  distLabelCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: 100,
  },
  distIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  distEmoji: {
    fontSize: 15,
  },
  distLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  distTrack: {
    flex: 1,
    height: 10,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  distFill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  distPct: {
    width: 56,
    textAlign: 'right',
    fontSize: 11,
    fontWeight: '700',
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  trendBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  trendPointsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
  },
  trendCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  trendCanvas: {
    height: 78,
    width: 24,
    alignItems: 'center',
    position: 'relative',
  },
  trendStem: {
    position: 'absolute',
    width: 2,
    bottom: 0,
    borderRadius: 1,
  },
  trendDot: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
  trendScore: {
    fontSize: 12,
    fontWeight: '700',
  },
  trendDay: {
    fontSize: 10,
    fontWeight: '600',
  },
});
