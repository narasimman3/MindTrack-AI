import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
import EmptyState from '@/components/EmptyState';
import JournalCard from '@/components/JournalCard';
import { BRAND } from '@/constants/colors';
import { MOODS } from '@/constants/moods';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';

export default function JournalScreen() {
  const router = useRouter();
  const {
    entries,
    journalsLoading,
    journalsError,
    refreshJournals,
    searchJournalEntries,
    theme,
  } = useApp();

  const [query, setQuery] = useState('');
  const [moodFilter, setMoodFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);

  // Debounced backend search via GET /api/journals/search?q=keyword
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResults(null);
      setSearching(false);
      setSearchError(null);
      return;
    }

    let cancelled = false;
    setSearching(true);
    setSearchError(null);

    const timer = setTimeout(async () => {
      try {
        const matches = await searchJournalEntries(trimmed);
        if (!cancelled) {
          setSearchResults(matches);
        }
      } catch (err) {
        if (!cancelled) {
          setSearchError(err?.message || 'Unable to search journals right now.');
          setSearchResults([]);
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, searchJournalEntries]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshJournals();
    if (query.trim()) {
      try {
        const matches = await searchJournalEntries(query.trim());
        setSearchResults(matches);
        setSearchError(null);
      } catch (err) {
        setSearchError(err?.message || 'Unable to refresh search results.');
      }
    }
    setRefreshing(false);
  }, [query, refreshJournals, searchJournalEntries]);

  const baseList = query.trim() ? searchResults || [] : entries;

  const displayedEntries = useMemo(() => {
    if (moodFilter === 'all') return baseList;
    return baseList.filter((entry) => entry.mood === moodFilter);
  }, [baseList, moodFilter]);

  const hasFilter = query.trim().length > 0 || moodFilter !== 'all';
  const activeError = query.trim() ? searchError : journalsError;
  const isInitialLoading =
    (journalsLoading && entries.length === 0 && !query.trim()) || (searching && !searchResults);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.statusBarStyle} />

      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: theme.text }]}>My Journal</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {entries.length} {entries.length === 1 ? 'reflection' : 'reflections'} saved to your account
          </Text>
        </View>

        <Pressable
          onPress={() => router.push('/create-journal')}
          accessibilityRole="button"
          accessibilityLabel="Add Journal"
          style={({ pressed }) => [
            styles.addBtn,
            { backgroundColor: BRAND.marigold, opacity: pressed ? 0.86 : 1 },
            Shadows.card,
          ]}>
          <AppIcon
            name={{ android: 'add', web: 'add', ios: 'plus' }}
            size={20}
            color={BRAND.deepAubergine}
          />
          <Text style={styles.addBtnText}>Add</Text>
        </Pressable>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.card,
          ]}>
          <AppIcon
            name={{ android: 'search', web: 'search', ios: 'magnifyingglass' }}
            size={20}
            color={theme.textSecondary}
          />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search journal title or content…"
            placeholderTextColor={theme.textSecondary}
            style={[styles.searchInput, { color: theme.textBody }]}
            returnKeyType="search"
          />
          {searching ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <AppIcon
                name={{ android: 'close', web: 'close', ios: 'xmark.circle.fill' }}
                size={18}
                color={theme.textSecondary}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Mood Filter Chips */}
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}>
          <Pressable
            onPress={() => setMoodFilter('all')}
            style={[
              styles.filterChip,
              {
                backgroundColor:
                  moodFilter === 'all'
                    ? theme.isDark
                      ? BRAND.marigold
                      : BRAND.deepAubergine
                    : theme.surface,
                borderColor: moodFilter === 'all' ? 'transparent' : theme.border,
              },
            ]}>
            <Text
              style={[
                styles.filterText,
                {
                  color:
                    moodFilter === 'all'
                      ? theme.isDark
                        ? BRAND.deepAubergine
                        : BRAND.white
                      : theme.text,
                },
              ]}>
              All
            </Text>
          </Pressable>

          {MOODS.map((mood) => {
            const active = moodFilter === mood.id;
            return (
              <Pressable
                key={mood.id}
                onPress={() => setMoodFilter(active ? 'all' : mood.id)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active
                      ? theme.isDark
                        ? BRAND.marigold
                        : BRAND.deepAubergine
                      : theme.surface,
                    borderColor: active ? 'transparent' : theme.border,
                  },
                ]}>
                <AppIcon
                  name={mood.icon}
                  size={14}
                  color={
                    active
                      ? theme.isDark
                        ? BRAND.deepAubergine
                        : BRAND.marigold
                      : mood.color
                  }
                />
                <Text
                  style={[
                    styles.filterText,
                    {
                      color: active
                        ? theme.isDark
                          ? BRAND.deepAubergine
                          : BRAND.white
                        : theme.text,
                    },
                  ]}>
                  {mood.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Error Banner */}
      {activeError ? (
        <View style={styles.errorWrap}>
          <View style={[styles.errorBanner, { backgroundColor: theme.errorSoft }]}>
            <AppIcon
              name={{ android: 'warning', web: 'warning', ios: 'exclamationmark.triangle.fill' }}
              size={17}
              color={theme.error}
            />
            <Text style={[styles.errorText, { color: theme.error }]}>{activeError}</Text>
            <Pressable onPress={onRefresh} hitSlop={8}>
              <Text style={[styles.retryText, { color: theme.error }]}>Retry</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* Entries List / Loading */}
      {isInitialLoading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator
            size="large"
            color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
          />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            {searching ? 'Searching your journal…' : 'Loading your journals…'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={displayedEntries}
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
          renderItem={({ item }) => (
            <JournalCard
              entry={item}
              onPress={() => router.push(`/journal/${item.id}`)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={
                hasFilter
                  ? { android: 'search', web: 'search', ios: 'magnifyingglass' }
                  : { android: 'menu_book', web: 'menu_book', ios: 'book.closed' }
              }
              title={hasFilter ? 'No matching entries' : 'Your journal is empty'}
              message={
                hasFilter
                  ? 'Try clearing your search or choosing a different mood filter.'
                  : 'Begin your story by writing your first daily reflection.'
              }
              actionLabel={hasFilter ? 'Clear Filters' : 'Add Journal'}
              onAction={() => {
                if (hasFilter) {
                  setQuery('');
                  setMoodFilter('all');
                } else {
                  router.push('/create-journal');
                }
              }}
            />
          }
        />
      )}

      {/* Floating Action Button */}
      <Pressable
        onPress={() => router.push('/create-journal')}
        accessibilityRole="button"
        accessibilityLabel="Write new journal entry"
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: BRAND.deepAubergine,
            transform: [{ scale: pressed ? 0.94 : 1 }],
          },
          Shadows.floating,
        ]}>
        <AppIcon
          name={{ android: 'edit', web: 'edit', ios: 'pencil' }}
          size={24}
          color={BRAND.marigold}
        />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.pill,
  },
  addBtnText: {
    color: BRAND.deepAubergine,
    fontSize: 14,
    fontWeight: '700',
  },
  searchWrap: {
    paddingHorizontal: Spacing.base,
    marginBottom: Spacing.md,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md + 2,
    height: 48,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  filterRow: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.md,
    gap: Spacing.sm,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
  },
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
    paddingBottom: 80,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '500',
  },
  listContent: {
    paddingHorizontal: Spacing.base,
    paddingBottom: 100,
    gap: Spacing.md,
  },
  fab: {
    position: 'absolute',
    right: Spacing.lg,
    bottom: Spacing.lg,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: BRAND.marigold,
  },
});
