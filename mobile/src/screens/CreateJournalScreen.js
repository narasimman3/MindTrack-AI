import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AppIcon from '@/components/AppIcon';
import CustomButton from '@/components/CustomButton';
import CustomInput from '@/components/CustomInput';
import MoodSelector from '@/components/MoodSelector';
import { BRAND } from '@/constants/colors';
import { JOURNAL_PROMPTS } from '@/constants/moods';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';
import { countWords, formatLongDate, toDateKey } from '@/utils/dateUtils';
import { validateJournal } from '@/utils/validation';

export default function CreateJournalScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const {
    addJournalEntry,
    editJournalEntry,
    getEntryById,
    loadJournalById,
    todayMood,
    theme,
  } = useApp();

  const editingId = typeof params.id === 'string' && params.id ? params.id : null;
  const isEditing = Boolean(editingId);
  const existingCached = editingId ? getEntryById(editingId) : null;

  const initialMood =
    existingCached?.mood ||
    (typeof params.mood === 'string' && params.mood ? params.mood : todayMood);
  const entryDateKey =
    existingCached?.dateKey ||
    (typeof params.dateKey === 'string' && params.dateKey
      ? params.dateKey
      : toDateKey(new Date()));

  const [title, setTitle] = useState(existingCached?.title || '');
  const [content, setContent] = useState(existingCached?.content || '');
  const [mood, setMood] = useState(initialMood || 'calm');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(isEditing && !existingCached);
  const hydratedIdRef = useRef(null);

  // When editing, hydrate latest entry from backend once per editingId (prevents duplicate fetch loop)
  useEffect(() => {
    if (!editingId || hydratedIdRef.current === editingId) return;
    hydratedIdRef.current = editingId;
    let active = true;

    async function hydrate() {
      try {
        const fetched = await loadJournalById(editingId);
        if (active && fetched) {
          setTitle(fetched.title);
          setContent(fetched.content);
          setMood(fetched.mood);
        }
      } catch (err) {
        if (active && !getEntryById(editingId)) {
          setApiError(err?.message || 'Unable to load journal entry.');
        }
      } finally {
        if (active) setLoadingExisting(false);
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, [editingId, getEntryById, loadJournalById]);

  const words = countWords(content);

  const handleSave = async () => {
    setApiError('');
    setSuccessMsg('');

    const nextErrors = validateJournal({ title, content, mood });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      if (isEditing) {
        await editJournalEntry(editingId, { title, content, mood });
        setSuccessMsg('Journal updated successfully!');
      } else {
        await addJournalEntry({ title, content, mood });
        setSuccessMsg('Journal saved to your account!');
      }

      setTimeout(() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/(tabs)/journal');
        }
      }, 350);
    } catch (err) {
      setApiError(err?.message || 'Unable to save journal right now.');
    } finally {
      setSaving(false);
    }
  };

  const applyPrompt = (promptText) => {
    setContent((prev) => (prev.trim() ? `${prev.trim()}\n\n${promptText} ` : `${promptText} `));
    if (errors.content) setErrors((prev) => ({ ...prev, content: null }));
    if (apiError) setApiError('');
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.statusBarStyle} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* Top Bar */}
        <View style={[styles.topBar, { borderBottomColor: theme.border }]}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
            style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
            accessibilityRole="button"
            accessibilityLabel="Close">
            <AppIcon
              name={{ android: 'close', web: 'close', ios: 'xmark' }}
              size={20}
              color={theme.text}
            />
          </Pressable>

          <View style={styles.topCenter}>
            <Text style={[styles.topTitle, { color: theme.text }]}>
              {isEditing ? 'Edit Journal' : 'New Journal Entry'}
            </Text>
            <Text style={[styles.topDate, { color: theme.textSecondary }]}>
              {formatLongDate(entryDateKey)}
            </Text>
          </View>

          <View style={styles.topSpacer} />
        </View>

        {loadingExisting ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator
              size="large"
              color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
            />
            <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
              Loading journal entry…
            </Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {/* Date pill */}
            <View style={[styles.dateBanner, { backgroundColor: theme.accentSoft }]}>
              <AppIcon
                name={{ android: 'calendar_today', web: 'calendar_today', ios: 'calendar' }}
                size={15}
                color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
              />
              <Text
                style={[
                  styles.dateBannerText,
                  { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
                ]}>
                {formatLongDate(entryDateKey)}
              </Text>
            </View>

            {apiError ? (
              <View style={[styles.feedbackBanner, { backgroundColor: theme.errorSoft }]}>
                <AppIcon
                  name={{ android: 'warning', web: 'warning', ios: 'exclamationmark.triangle.fill' }}
                  size={17}
                  color={theme.error}
                />
                <Text style={[styles.feedbackText, { color: theme.error }]}>{apiError}</Text>
              </View>
            ) : null}

            {successMsg ? (
              <View style={[styles.feedbackBanner, { backgroundColor: theme.successSoft }]}>
                <AppIcon
                  name={{ android: 'check_circle', web: 'check_circle', ios: 'checkmark.circle.fill' }}
                  size={17}
                  color={theme.success}
                />
                <Text style={[styles.feedbackText, { color: theme.success }]}>{successMsg}</Text>
              </View>
            ) : null}

            {/* Title & Editor Card */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <CustomInput
                label="Journal Title"
                value={title}
                onChangeText={(text) => {
                  setTitle(text);
                  if (errors.title) setErrors((prev) => ({ ...prev, title: null }));
                  if (apiError) setApiError('');
                }}
                placeholder="Give today a headline…"
                maxLength={255}
                error={errors.title}
              />

              <CustomInput
                label="Your Thoughts"
                value={content}
                onChangeText={(text) => {
                  setContent(text);
                  if (errors.content) setErrors((prev) => ({ ...prev, content: null }));
                  if (apiError) setApiError('');
                }}
                placeholder="Write freely about your day, feelings, or small moments…"
                multiline
                numberOfLines={7}
                inputStyle={styles.editorInput}
                error={errors.content}
                helperText={`${words} ${words === 1 ? 'word' : 'words'} · ${content.length} characters`}
              />

              {!isEditing ? (
                <View style={styles.promptsSection}>
                  <Text style={[styles.promptsLabel, { color: theme.textSecondary }]}>
                    Need a spark? Tap a prompt:
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.promptsRow}>
                    {JOURNAL_PROMPTS.map((prompt) => (
                      <Pressable
                        key={prompt}
                        onPress={() => applyPrompt(prompt)}
                        style={[
                          styles.promptChip,
                          { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
                        ]}>
                        <AppIcon
                          name={{ android: 'auto_awesome', web: 'auto_awesome', ios: 'sparkles' }}
                          size={12}
                          color={BRAND.marigold}
                        />
                        <Text style={[styles.promptText, { color: theme.text }]}>{prompt}</Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              ) : null}
            </View>

            {/* Mood Selector */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
                Shadows.card,
              ]}>
              <Text style={[styles.moodHeading, { color: theme.text }]}>
                How did today feel?
              </Text>
              <MoodSelector
                selectedMood={mood}
                onSelect={(id) => {
                  setMood(id);
                  if (errors.mood) setErrors((prev) => ({ ...prev, mood: null }));
                }}
              />
              {errors.mood ? (
                <Text style={[styles.errorText, { color: theme.error }]}>{errors.mood}</Text>
              ) : null}
            </View>

            <CustomButton
              title={isEditing ? 'Update Journal' : 'Save Journal'}
              variant="primary"
              icon={{ android: 'check_circle', web: 'check_circle', ios: 'checkmark.circle.fill' }}
              loading={saving}
              onPress={handleSave}
              style={styles.saveBtn}
            />
            <Text style={[styles.sessionNote, { color: theme.textSecondary }]}>
              Synced securely to your MindTrack AI account.
            </Text>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 1,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  topCenter: {
    alignItems: 'center',
    gap: 1,
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  topDate: {
    fontSize: 12,
    fontWeight: '500',
  },
  topSpacer: {
    width: 40,
  },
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
  scrollContent: {
    padding: Spacing.base,
    paddingBottom: Spacing.xxl,
    gap: Spacing.base,
  },
  dateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
  },
  dateBannerText: {
    fontSize: 12,
    fontWeight: '700',
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
  },
  feedbackText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  editorInput: {
    minHeight: 160,
  },
  promptsSection: {
    gap: Spacing.sm,
    marginTop: 2,
  },
  promptsLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  promptsRow: {
    gap: Spacing.sm,
    paddingRight: Spacing.sm,
  },
  promptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  promptText: {
    fontSize: 12,
    fontWeight: '500',
  },
  moodHeading: {
    fontSize: 15,
    fontWeight: '700',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '500',
  },
  saveBtn: {
    marginTop: Spacing.xs,
  },
  sessionNote: {
    textAlign: 'center',
    fontSize: 12,
  },
});
