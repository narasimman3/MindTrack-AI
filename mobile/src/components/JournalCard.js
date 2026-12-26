import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { getMoodById } from '@/constants/moods';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';
import { formatRelativeDate } from '@/utils/dateUtils';

export default function JournalCard({ entry, onPress, compact = false }) {
  const { theme } = useApp();
  const mood = getMoodById(entry.mood);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open journal entry ${entry.title}`}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          transform: [{ scale: pressed ? 0.988 : 1 }],
        },
        Shadows.card,
      ]}>
      {/* Left accent bar reflecting mood */}
      <View style={[styles.accentBar, { backgroundColor: mood.color }]} />

      <View style={styles.body}>
        <View style={styles.topRow}>
          <View
            style={[
              styles.moodPill,
              { backgroundColor: theme.isDark ? mood.darkBg : mood.bg },
            ]}>
            <AppIcon name={mood.icon} size={14} color={mood.color} />
            <Text style={[styles.moodText, { color: mood.color }]}>{mood.label}</Text>
          </View>

          <Text style={[styles.dateText, { color: theme.textSecondary }]}>
            {formatRelativeDate(entry.dateKey)}
            {entry.timeLabel ? ` · ${entry.timeLabel}` : ''}
          </Text>
        </View>

        <Text
          numberOfLines={1}
          style={[styles.title, { color: theme.text }]}>
          {entry.title}
        </Text>

        {!compact ? (
          <Text
            numberOfLines={2}
            style={[styles.preview, { color: theme.textSecondary }]}>
            {entry.content}
          </Text>
        ) : null}

        <View style={styles.footerRow}>
          <View style={styles.sampleHint}>
            <AppIcon
              name={{ android: 'auto_awesome', web: 'auto_awesome', ios: 'sparkles' }}
              size={12}
              color={theme.accent}
            />
            <Text style={[styles.sampleHintText, { color: theme.textSecondary }]}>
              Tap to read & view sample note
            </Text>
          </View>
          <AppIcon
            name={{ android: 'chevron_right', web: 'chevron_right', ios: 'chevron.right' }}
            size={18}
            color={theme.textSecondary}
          />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  accentBar: {
    width: 4,
  },
  body: {
    flex: 1,
    padding: Spacing.base,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  moodPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  moodText: {
    fontSize: 12,
    fontWeight: '700',
  },
  dateText: {
    fontSize: 12,
    fontWeight: '500',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  preview: {
    fontSize: 14,
    lineHeight: 20,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  sampleHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  sampleHintText: {
    fontSize: 11,
    fontWeight: '500',
  },
});
