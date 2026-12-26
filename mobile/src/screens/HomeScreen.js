import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AppIcon from '@/components/AppIcon';
import CustomButton from '@/components/CustomButton';
import DashboardHeader from '@/components/DashboardHeader';
import EmptyState from '@/components/EmptyState';
import InsightCard from '@/components/InsightCard';
import JournalCard from '@/components/JournalCard';
import MoodSelector from '@/components/MoodSelector';
import MoodSummary from '@/components/MoodSummary';
import { BRAND } from '@/constants/colors';
import { getMoodById } from '@/constants/moods';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';
import { SAMPLE_AI_REFLECTIONS } from '@/services/mockData';

export default function HomeScreen() {
  const router = useRouter();
  const {
    user,
    todayMood,
    setTodayMood,
    todayMoodRecord,
    saveTodayMood,
    refreshMoodData,
    stats,
    journalsLoading,
    journalsError,
    refreshJournals,
    theme,
  } = useApp();

  const [refreshing, setRefreshing] = useState(false);
  const [moodNote, setMoodNote] = useState(todayMoodRecord?.note || '');
  const [savingMood, setSavingMood] = useState(false);
  const [moodFeedback, setMoodFeedback] = useState(null); // { type: 'success'|'error', text }

  useEffect(() => {
    if (todayMoodRecord) {
      setMoodNote(todayMoodRecord.note || '');
    }
  }, [todayMoodRecord]);

  const selectedMood = getMoodById(todayMood);
  const recordedMoodMeta = todayMoodRecord ? getMoodById(todayMoodRecord.mood) : null;
  const dominantMood = getMoodById(stats.dominantMood);
  const topInsight = SAMPLE_AI_REFLECTIONS[0];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refreshJournals(), refreshMoodData()]);
    setRefreshing(false);
  }, [refreshJournals, refreshMoodData]);

  const handleSaveMood = async () => {
    setMoodFeedback(null);
    setSavingMood(true);
    try {
      const wasUpdate = Boolean(todayMoodRecord);
      await saveTodayMood({ mood: todayMood, note: moodNote });
      setMoodFeedback({
        type: 'success',
        text: wasUpdate ? "Today's mood updated!" : "Today's mood saved!",
      });
    } catch (err) {
      setMoodFeedback({
        type: 'error',
        text: err?.message || 'Unable to save mood right now.',
      });
    } finally {
      setSavingMood(false);
    }
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.statusBarStyle} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
            colors={[BRAND.deepAubergine, BRAND.marigold]}
          />
        }>
        <DashboardHeader
          userName={user.name}
          onProfilePress={() => router.navigate('/(tabs)/profile')}
        />

        {/* Today's Mood Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.card,
          ]}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderText}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                How are you feeling today?
              </Text>
              <Text style={[styles.cardSubtitle, { color: theme.textSecondary }]}>
                {selectedMood.shortTip}
              </Text>
            </View>
            <Pressable
              onPress={() => router.push('/mood-history')}
              hitSlop={8}>
              <Text
                style={[
                  styles.historyLink,
                  { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
                ]}>
                History →
              </Text>
            </Pressable>
          </View>

          {/* Recorded Mood Status / Prompt */}
          {recordedMoodMeta ? (
            <View
              style={[
                styles.recordedBanner,
                { backgroundColor: theme.isDark ? recordedMoodMeta.darkBg : recordedMoodMeta.bg },
              ]}>
              <Text style={styles.recordedEmoji}>{recordedMoodMeta.emoji}</Text>
              <View style={styles.recordedTextWrap}>
                <Text style={[styles.recordedTitle, { color: theme.text }]}>
                  Today: {recordedMoodMeta.label}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.recordedSub, { color: theme.textSecondary }]}>
                  {todayMoodRecord.note ? todayMoodRecord.note : 'Saved for today · tap below to update'}
                </Text>
              </View>
            </View>
          ) : (
            <View style={[styles.promptBanner, { backgroundColor: theme.surfaceMuted }]}>
              <AppIcon
                name={{ android: 'mood', web: 'mood', ios: 'face.smiling' }}
                size={16}
                color={theme.textSecondary}
              />
              <Text style={[styles.promptBannerText, { color: theme.textSecondary }]}>
                No mood recorded yet today. Pick one and tap Save Mood.
              </Text>
            </View>
          )}

          <MoodSelector
            selectedMood={todayMood}
            onSelect={(id) => {
              setTodayMood(id);
              if (moodFeedback) setMoodFeedback(null);
            }}
            compact
          />

          <TextInput
            value={moodNote}
            onChangeText={(text) => {
              setMoodNote(text);
              if (moodFeedback) setMoodFeedback(null);
            }}
            placeholder="Optional short note about your mood…"
            placeholderTextColor={theme.textSecondary}
            maxLength={500}
            style={[
              styles.noteInput,
              {
                backgroundColor: theme.surfaceMuted,
                borderColor: theme.border,
                color: theme.textBody,
              },
            ]}
          />

          {moodFeedback ? (
            <View
              style={[
                styles.feedbackRow,
                {
                  backgroundColor:
                    moodFeedback.type === 'success' ? theme.successSoft : theme.errorSoft,
                },
              ]}>
              <AppIcon
                name={
                  moodFeedback.type === 'success'
                    ? { android: 'check_circle', web: 'check_circle', ios: 'checkmark.circle.fill' }
                    : { android: 'warning', web: 'warning', ios: 'exclamationmark.triangle.fill' }
                }
                size={15}
                color={moodFeedback.type === 'success' ? theme.success : theme.error}
              />
              <Text
                style={[
                  styles.feedbackText,
                  {
                    color: moodFeedback.type === 'success' ? theme.success : theme.error,
                  },
                ]}>
                {moodFeedback.text}
              </Text>
            </View>
          ) : null}

          <View style={styles.ctaRow}>
            <CustomButton
              title={todayMoodRecord ? 'Update Mood' : 'Save Mood'}
              variant="secondary"
              size="md"
              loading={savingMood}
              icon={{ android: 'check_circle', web: 'check_circle', ios: 'checkmark.circle.fill' }}
              onPress={handleSaveMood}
              style={styles.ctaHalf}
            />
            <CustomButton
              title="Write Journal"
              variant="primary"
              size="md"
              icon={{ android: 'edit_note', web: 'edit_note', ios: 'square.and.pencil' }}
              onPress={() =>
                router.push({ pathname: '/create-journal', params: { mood: todayMood } })
              }
              style={styles.ctaHalf}
            />
          </View>
        </View>

        {/* Mood Statistics Row */}
        <View style={styles.statsRow}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
              Shadows.card,
            ]}>
            <View style={[styles.statIcon, { backgroundColor: theme.accentSoft }]}>
              <AppIcon
                name={{ android: 'menu_book', web: 'menu_book', ios: 'book.fill' }}
                size={16}
                color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
              />
            </View>
            <Text style={[styles.statValue, { color: theme.text }]}>
              {stats.totalEntries}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Journals</Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
              Shadows.card,
            ]}>
            <View style={[styles.statIcon, { backgroundColor: theme.accentSoft }]}>
              <AppIcon
                name={{ android: 'local_fire_department', web: 'local_fire_department', ios: 'flame.fill' }}
                size={16}
                color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
              />
            </View>
            <Text style={[styles.statValue, { color: theme.text }]}>
              {stats.streak}d
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Streak</Text>
          </View>

          <Pressable
            onPress={() => router.push('/mood-history')}
            style={[
              styles.statCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
              Shadows.card,
            ]}>
            <View
              style={[
                styles.statIcon,
                { backgroundColor: theme.isDark ? dominantMood.darkBg : dominantMood.bg },
              ]}>
              <Text style={styles.statEmoji}>{dominantMood.emoji}</Text>
            </View>
            <Text
              numberOfLines={1}
              style={[styles.statValueSmall, { color: theme.text }]}>
              {dominantMood.label}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Top Mood</Text>
          </Pressable>
        </View>

        {/* Weekly Mood Summary */}
        <MoodSummary
          weekly={stats.weekly}
          title="Weekly Mood Summary"
          subtitle={`${stats.positiveRatio}% positive`}
        />

        {/* Sample AI Insights Preview */}
        <InsightCard
          title={topInsight.title}
          summary={topInsight.summary}
          tag="Sample AI Preview"
          variant="brand"
          ctaLabel="Explore mood analytics →"
          onPress={() => router.navigate('/(tabs)/insights')}
        />

        {/* Recent Journal Entries (Latest 3 from Backend) */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Recent Entries
          </Text>
          <Pressable onPress={() => router.navigate('/(tabs)/journal')}>
            <Text
              style={[
                styles.seeAll,
                { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
              ]}>
              See all
            </Text>
          </Pressable>
        </View>

        {journalsError ? (
          <View style={[styles.errorBanner, { backgroundColor: theme.errorSoft }]}>
            <AppIcon
              name={{ android: 'warning', web: 'warning', ios: 'exclamationmark.triangle.fill' }}
              size={16}
              color={theme.error}
            />
            <Text style={[styles.errorText, { color: theme.error }]}>{journalsError}</Text>
            <Pressable onPress={onRefresh} hitSlop={8}>
              <Text style={[styles.retryText, { color: theme.error }]}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {journalsLoading && stats.recentEntries.length === 0 ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator
              size="small"
              color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
            />
            <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
              Loading your recent journals…
            </Text>
          </View>
        ) : stats.recentEntries.length === 0 ? (
          <EmptyState
            title="No entries yet"
            message="Tap Write Journal to save your first reflection to your account."
            actionLabel="Create Entry"
            onAction={() => router.push('/create-journal')}
          />
        ) : (
          <View style={styles.entriesList}>
            {stats.recentEntries.map((entry) => (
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
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl,
    gap: Spacing.base,
  },
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  cardHeaderText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    fontSize: 13,
    marginTop: 2,
    lineHeight: 18,
  },
  historyLink: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  recordedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
  },
  recordedEmoji: {
    fontSize: 22,
  },
  recordedTextWrap: {
    flex: 1,
    gap: 1,
  },
  recordedTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  recordedSub: {
    fontSize: 12,
  },
  promptBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 1,
  },
  promptBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
  },
  noteInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    fontSize: 14,
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  feedbackText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  ctaRow: {
    flexDirection: 'row',
    gap: Spacing.sm + 2,
  },
  ctaHalf: {
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm + 2,
  },
  statCard: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    gap: 5,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statEmoji: {
    fontSize: 17,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  statValueSmall: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 3,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  seeAll: {
    fontSize: 13,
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
  loadingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xl,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '500',
  },
  entriesList: {
    gap: Spacing.md,
  },
});
