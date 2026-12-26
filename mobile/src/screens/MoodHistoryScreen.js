import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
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
import { formatLongDate } from '@/utils/dateUtils';

export default function MoodHistoryScreen() {
  const router = useRouter();
  const { moodRecords, moodsLoading, moodsError, refreshMoodData, removeMoodByDate, theme } =
    useApp();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshMoodData();
    setRefreshing(false);
  }, [refreshMoodData]);

  const handleDelete = (item) => {
    Alert.alert(
      'Delete Mood Record',
      `Remove your recorded mood (${item.moodLabel}) for ${formatLongDate(item.dateKey)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeMoodByDate(item.dateKey);
            } catch (err) {
              Alert.alert('Error', err?.message || 'Unable to delete mood record.');
            }
          },
        },
      ]
    );
  };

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

        <View style={styles.headerCenter}>
          <Text style={[styles.title, { color: theme.text }]}>Mood History</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {moodRecords.length} {moodRecords.length === 1 ? 'record' : 'records'}
          </Text>
        </View>

        <View style={styles.spacer} />
      </View>

      {moodsError ? (
        <View style={styles.errorWrap}>
          <View style={[styles.errorBanner, { backgroundColor: theme.errorSoft }]}>
            <AppIcon
              name={{ android: 'warning', web: 'warning', ios: 'exclamationmark.triangle.fill' }}
              size={16}
              color={theme.error}
            />
            <Text style={[styles.errorText, { color: theme.error }]}>{moodsError}</Text>
            <Pressable onPress={onRefresh} hitSlop={8}>
              <Text style={[styles.retryText, { color: theme.error }]}>Retry</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {moodsLoading && moodRecords.length === 0 ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator
            size="large"
            color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
          />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Loading mood history…
          </Text>
        </View>
      ) : (
        <FlatList
          data={moodRecords}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
              colors={[BRAND.deepAubergine, BRAND.marigold]}
            />
          }
          renderItem={({ item }) => {
            const meta = getMoodById(item.mood);
            return (
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                  Shadows.card,
                ]}>
                <View
                  style={[
                    styles.emojiBadge,
                    { backgroundColor: theme.isDark ? meta.darkBg : meta.bg },
                  ]}>
                  <Text style={styles.emoji}>{meta.emoji}</Text>
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.cardTop}>
                    <Text style={[styles.moodName, { color: theme.text }]}>
                      {meta.label}
                    </Text>
                    <Text style={[styles.dateText, { color: theme.textSecondary }]}>
                      {formatLongDate(item.dateKey)}
                    </Text>
                  </View>

                  {item.note ? (
                    <Text style={[styles.noteText, { color: theme.textBody }]}>
                      {item.note}
                    </Text>
                  ) : (
                    <Text style={[styles.noNoteText, { color: theme.textSecondary }]}>
                      No note added
                    </Text>
                  )}
                </View>

                <Pressable
                  onPress={() => handleDelete(item)}
                  hitSlop={8}
                  style={[styles.deleteBtn, { backgroundColor: theme.errorSoft }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete mood for ${item.dateKey}`}>
                  <AppIcon
                    name={{ android: 'delete', web: 'delete', ios: 'trash' }}
                    size={16}
                    color={theme.error}
                  />
                </Pressable>
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon={{ android: 'mood', web: 'mood', ios: 'face.smiling' }}
              title="No mood records yet"
              message="Record how you feel on the Home dashboard to start tracking your daily mood patterns."
              actionLabel="Go to Home"
              onAction={() => router.replace('/(tabs)')}
            />
          }
        />
      )}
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
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  headerCenter: {
    alignItems: 'center',
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  spacer: { width: 40 },
  errorWrap: {
    paddingHorizontal: Spacing.base,
    marginBottom: Spacing.sm,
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
  listContent: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.base,
  },
  emojiBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 24,
  },
  cardBody: {
    flex: 1,
    gap: 4,
  },
  cardTop: {
    gap: 2,
  },
  moodName: {
    fontSize: 16,
    fontWeight: '700',
  },
  dateText: {
    fontSize: 12,
    fontWeight: '500',
  },
  noteText: {
    fontSize: 13,
    lineHeight: 19,
  },
  noNoteText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  deleteBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
