import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AIConsentModal from '@/components/AIConsentModal';
import AppIcon from '@/components/AppIcon';
import CustomButton from '@/components/CustomButton';
import EmptyState from '@/components/EmptyState';
import InsightCard from '@/components/InsightCard';
import { BRAND } from '@/constants/colors';
import { getMoodById } from '@/constants/moods';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { analyzeJournalApi, generateSummaryApi } from '@/services/aiService';
import { useApp } from '@/services/AppContext';
import { countWords, formatLongDate } from '@/utils/dateUtils';

export default function JournalDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const journalId = typeof id === 'string' ? id : '';

  const {
    getEntryById,
    loadJournalById,
    deleteJournalEntry,
    aiConsentGranted,
    setAiConsentGranted,
    aiResultsByJournalId,
    saveJournalAIResult,
    theme,
  } = useApp();

  const cached = getEntryById(journalId);
  const aiResult = aiResultsByJournalId[journalId] || null;
  const fetchedIdRef = useRef(null);

  const [entry, setEntry] = useState(cached);
  const [loading, setLoading] = useState(!cached);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Gemini AI states
  const [aiLoadingAction, setAiLoadingAction] = useState(null); // 'analyze' | 'summary' | null
  const [aiError, setAiError] = useState('');
  const [consentVisible, setConsentVisible] = useState(false);
  const pendingActionRef = useRef(null);

  useEffect(() => {
    const latest = getEntryById(journalId);
    if (latest) setEntry(latest);
  }, [getEntryById, journalId]);

  useEffect(() => {
    if (!journalId) {
      setLoading(false);
      return;
    }
    // Prevent duplicate re-fetching when context state updates on the same journalId
    if (fetchedIdRef.current === journalId) return;
    fetchedIdRef.current = journalId;

    let active = true;

    async function fetchDetail() {
      try {
        const fetched = await loadJournalById(journalId);
        if (active) {
          setEntry(fetched);
          setErrorMsg('');
        }
      } catch (err) {
        if (active && !getEntryById(journalId)) {
          setErrorMsg(err?.message || 'Unable to load journal entry.');
          setEntry(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchDetail();
    return () => {
      active = false;
    };
  }, [getEntryById, journalId, loadJournalById]);

  const executeAIAction = async (action) => {
    if (!entry) return;
    setAiError('');
    setAiLoadingAction(action);
    try {
      if (action === 'analyze') {
        const res = await analyzeJournalApi(entry.id);
        saveJournalAIResult(entry.id, {
          ...res.data,
          disclaimer: res.disclaimer,
        });
      } else if (action === 'summary') {
        const res = await generateSummaryApi(entry.id);
        saveJournalAIResult(entry.id, {
          summary: res.data?.summary,
          disclaimer: res.disclaimer,
        });
      }
    } catch (err) {
      setAiError(err?.message || 'Unable to generate AI insight right now.');
    } finally {
      setAiLoadingAction(null);
    }
  };

  const requestAIAction = (action) => {
    if (!aiConsentGranted) {
      pendingActionRef.current = action;
      setConsentVisible(true);
      return;
    }
    executeAIAction(action);
  };

  const handleConsentConfirm = () => {
    setAiConsentGranted(true);
    setConsentVisible(false);
    const pending = pendingActionRef.current;
    pendingActionRef.current = null;
    if (pending) executeAIAction(pending);
  };

  const handleConsentCancel = () => {
    pendingActionRef.current = null;
    setConsentVisible(false);
  };

  const handleEdit = () => {
    if (!entry) return;
    router.push({ pathname: '/create-journal', params: { id: entry.id } });
  };

  const handleDelete = () => {
    if (!entry) return;
    Alert.alert(
      'Delete Journal',
      'Are you sure you want to permanently delete this journal entry?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteJournalEntry(entry.id);
              Alert.alert('Deleted', 'Journal entry deleted successfully.');
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/(tabs)/journal');
              }
            } catch (err) {
              Alert.alert('Error', err?.message || 'Unable to delete journal entry.');
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator
            size="large"
            color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
          />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading entry…
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!entry) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.missingWrap}>
          <EmptyState
            title="Entry not found"
            message={
              errorMsg || 'This journal entry does not exist or may have been deleted.'
            }
            actionLabel="Back to Journal"
            onAction={() => router.replace('/(tabs)/journal')}
          />
        </View>
      </SafeAreaView>
    );
  }

  const mood = getMoodById(entry.mood);
  const words = countWords(entry.content);
  const wasEdited =
    entry.createdAt &&
    entry.updatedAt &&
    Math.abs(new Date(entry.updatedAt).getTime() - new Date(entry.createdAt).getTime()) > 2000;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.statusBarStyle} />

      {/* Top Navigation */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/journal'))}
          style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
          accessibilityRole="button"
          accessibilityLabel="Back">
          <AppIcon
            name={{ android: 'arrow_back', web: 'arrow_back', ios: 'arrow.left' }}
            size={20}
            color={theme.text}
          />
        </Pressable>

        <Text style={[styles.topLabel, { color: theme.textSecondary }]}>Journal Entry</Text>

        <View style={styles.topActions}>
          <Pressable
            onPress={handleEdit}
            style={[styles.iconBtn, { backgroundColor: theme.accentSoft, borderColor: 'transparent' }]}
            accessibilityRole="button"
            accessibilityLabel="Edit entry">
            <AppIcon
              name={{ android: 'edit', web: 'edit', ios: 'pencil' }}
              size={19}
              color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
            />
          </Pressable>

          <Pressable
            onPress={handleDelete}
            disabled={deleting}
            style={[styles.iconBtn, { backgroundColor: theme.errorSoft, borderColor: 'transparent' }]}
            accessibilityRole="button"
            accessibilityLabel="Delete entry">
            {deleting ? (
              <ActivityIndicator size="small" color={theme.error} />
            ) : (
              <AppIcon
                name={{ android: 'delete', web: 'delete', ios: 'trash' }}
                size={19}
                color={theme.error}
              />
            )}
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Entry Content Card */}
        <View
          style={[
            styles.entryCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.soft,
          ]}>
          <View style={styles.metaRow}>
            <View
              style={[
                styles.moodBadge,
                { backgroundColor: theme.isDark ? mood.darkBg : mood.bg },
              ]}>
              <Text style={styles.moodEmoji}>{mood.emoji}</Text>
              <Text style={[styles.moodText, { color: mood.color }]}>{mood.label}</Text>
            </View>
            <Text style={[styles.wordBadge, { color: theme.textSecondary }]}>
              {words} {words === 1 ? 'word' : 'words'}
            </Text>
          </View>

          <Text style={[styles.title, { color: theme.text }]}>{entry.title}</Text>

          <View style={styles.dateRow}>
            <AppIcon
              name={{ android: 'schedule', web: 'schedule', ios: 'clock' }}
              size={14}
              color={theme.textSecondary}
            />
            <Text style={[styles.dateText, { color: theme.textSecondary }]}>
              {formatLongDate(entry.dateKey)}
              {entry.timeLabel ? ` · ${entry.timeLabel}` : ''}
              {wasEdited ? ' · Edited' : ''}
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.divider }]} />

          <Text style={[styles.body, { color: theme.textBody }]}>{entry.content}</Text>
        </View>

        {/* Edit / Delete Actions */}
        <View style={styles.actionRow}>
          <CustomButton
            title="Edit"
            variant="outline"
            size="md"
            icon={{ android: 'edit', web: 'edit', ios: 'pencil' }}
            onPress={handleEdit}
            style={styles.actionBtn}
          />
          <CustomButton
            title="Delete"
            variant="danger"
            size="md"
            loading={deleting}
            icon={{ android: 'delete', web: 'delete', ios: 'trash' }}
            onPress={handleDelete}
            style={styles.actionBtn}
          />
        </View>

        {/* Gemini AI Actions Section */}
        <View
          style={[
            styles.aiPanel,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.card,
          ]}>
          <View style={styles.aiHeaderRow}>
            <View style={[styles.aiIconCircle, { backgroundColor: theme.accentSoft }]}>
              <AppIcon
                name={{ android: 'auto_awesome', web: 'auto_awesome', ios: 'sparkles' }}
                size={18}
                color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
              />
            </View>
            <View style={styles.aiHeaderText}>
              <Text style={[styles.aiTitle, { color: theme.text }]}>Gemini AI Reflection</Text>
              <Text style={[styles.aiSubtitle, { color: theme.textSecondary }]}>
                Tap below to analyse this entry (requires your consent)
              </Text>
            </View>
          </View>

          <View style={styles.actionRow}>
            <CustomButton
              title="Analyse Journal"
              variant="primary"
              size="md"
              loading={aiLoadingAction === 'analyze'}
              disabled={Boolean(aiLoadingAction)}
              icon={{ android: 'psychology', web: 'psychology', ios: 'sparkles' }}
              onPress={() => requestAIAction('analyze')}
              style={styles.actionBtn}
            />
            <CustomButton
              title="Summary"
              variant="secondary"
              size="md"
              loading={aiLoadingAction === 'summary'}
              disabled={Boolean(aiLoadingAction)}
              icon={{ android: 'description', web: 'description', ios: 'doc.text' }}
              onPress={() => requestAIAction('summary')}
              style={styles.actionBtn}
            />
          </View>

          {aiLoadingAction ? (
            <View style={[styles.aiLoadingBox, { backgroundColor: theme.surfaceMuted }]}>
              <ActivityIndicator
                size="small"
                color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
              />
              <Text style={[styles.aiLoadingText, { color: theme.textSecondary }]}>
                {aiLoadingAction === 'analyze'
                  ? 'Reflecting on your journal with Gemini AI…'
                  : 'Creating a concise summary…'}
              </Text>
            </View>
          ) : null}

          {aiError ? (
            <View style={[styles.aiErrorBox, { backgroundColor: theme.errorSoft }]}>
              <AppIcon
                name={{ android: 'warning', web: 'warning', ios: 'exclamationmark.triangle.fill' }}
                size={16}
                color={theme.error}
              />
              <Text style={[styles.aiErrorText, { color: theme.error }]}>{aiError}</Text>
            </View>
          ) : null}
        </View>

        {/* Rendered Gemini AI Output */}
        {aiResult?.summary ? (
          <InsightCard
            title="Journal Summary"
            summary={aiResult.summary}
            tag="Gemini AI Summary"
            variant="surface"
            icon={{ android: 'description', web: 'description', ios: 'doc.text' }}
          />
        ) : null}

        {aiResult?.emotionalTone || aiResult?.themes?.length ? (
          <View
            style={[
              styles.metaCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
              Shadows.card,
            ]}>
            {aiResult.emotionalTone ? (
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
                    {aiResult.emotionalTone}
                  </Text>
                </View>
              </View>
            ) : null}

            {aiResult.themes?.length ? (
              <View style={styles.themesWrap}>
                <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>
                  MAIN THEMES
                </Text>
                <View style={styles.themesRow}>
                  {aiResult.themes.map((themeItem) => (
                    <View
                      key={themeItem}
                      style={[
                        styles.themeChip,
                        { backgroundColor: theme.primarySoft, borderColor: theme.border },
                      ]}>
                      <Text
                        style={[
                          styles.themeChipText,
                          { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
                        ]}>
                        {themeItem}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {aiResult.positiveObservations?.length ? (
              <View style={styles.obsWrap}>
                <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>
                  POSITIVE OBSERVATIONS
                </Text>
                {aiResult.positiveObservations.map((obs, idx) => (
                  <View key={`obs-${idx}`} style={styles.obsRow}>
                    <AppIcon
                      name={{ android: 'check_circle', web: 'check_circle', ios: 'checkmark.circle.fill' }}
                      size={15}
                      color={theme.success}
                    />
                    <Text style={[styles.obsText, { color: theme.textBody }]}>{obs}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {aiResult?.reflection ? (
          <InsightCard
            title="Personal Reflection"
            summary={aiResult.reflection}
            tag="Gemini AI Reflection"
            variant="brand"
          />
        ) : null}

        {aiResult?.suggestions?.length ? (
          <View style={styles.suggestionsWrap}>
            <Text style={[styles.suggestionsHeading, { color: theme.text }]}>
              Gentle Suggestions
            </Text>
            {aiResult.suggestions.map((suggestion, idx) => (
              <View
                key={`sug-${idx}`}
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
                <Text style={[styles.suggestionText, { color: theme.textBody }]}>
                  {suggestion}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {aiResult ? (
          <Text style={[styles.disclaimer, { color: theme.textSecondary }]}>
            {aiResult.disclaimer ||
              'Generated by Google Gemini AI for supportive self-reflection only. Not medical or psychological advice.'}
          </Text>
        ) : null}

        <CustomButton
          title="Back to Journal History"
          variant="outline"
          icon={{ android: 'menu_book', web: 'menu_book', ios: 'book.closed' }}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/journal'))}
        />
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
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '500',
  },
  missingWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm + 2,
  },
  topActions: {
    flexDirection: 'row',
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
  topLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  scrollContent: {
    padding: Spacing.base,
    paddingBottom: Spacing.xxl,
    gap: Spacing.base,
  },
  entryCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  moodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  moodEmoji: {
    fontSize: 15,
  },
  moodText: {
    fontSize: 13,
    fontWeight: '700',
  },
  wordBadge: {
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.4,
    lineHeight: 31,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    marginVertical: 2,
  },
  body: {
    fontSize: 16,
    lineHeight: 26,
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.sm + 2,
  },
  actionBtn: {
    flex: 1,
  },
  aiPanel: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  aiHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  aiIconCircle: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiHeaderText: {
    flex: 1,
    gap: 2,
  },
  aiTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  aiSubtitle: {
    fontSize: 12,
    lineHeight: 17,
  },
  aiLoadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  aiLoadingText: {
    fontSize: 13,
    fontWeight: '500',
  },
  aiErrorBox: {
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
    lineHeight: 18,
  },
  metaCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  toneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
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
  themesWrap: {
    gap: 8,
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
    borderWidth: 1,
  },
  themeChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  obsWrap: {
    gap: 8,
  },
  obsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  obsText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  suggestionsWrap: {
    gap: Spacing.sm + 2,
  },
  suggestionsHeading: {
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
  suggestionText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  disclaimer: {
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 16,
    paddingHorizontal: Spacing.sm,
  },
});
