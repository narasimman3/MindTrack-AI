import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BRAND } from '@/constants/colors';
import { MOODS } from '@/constants/moods';
import { Radius, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';

export default function MoodSelector({ selectedMood, onSelect, compact = false }) {
  const { theme } = useApp();

  return (
    <View style={[styles.grid, compact && styles.gridCompact]}>
      {MOODS.map((mood) => {
        const active = selectedMood === mood.id;
        return (
          <Pressable
            key={mood.id}
            onPress={() => onSelect(mood.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`Mood ${mood.label}`}
            style={({ pressed }) => [
              styles.chip,
              compact && styles.chipCompact,
              {
                backgroundColor: active
                  ? theme.isDark
                    ? BRAND.marigold
                    : BRAND.deepAubergine
                  : theme.surface,
                borderColor: active
                  ? theme.isDark
                    ? BRAND.marigold
                    : BRAND.deepAubergine
                  : theme.border,
                transform: [{ scale: pressed ? 0.96 : 1 }],
              },
            ]}>
            <View
              style={[
                styles.iconBadge,
                compact && styles.iconBadgeCompact,
                {
                  backgroundColor: active
                    ? theme.isDark
                      ? 'rgba(58, 15, 52, 0.14)'
                      : 'rgba(234, 170, 0, 0.22)'
                    : theme.isDark
                      ? mood.darkBg
                      : mood.bg,
                },
              ]}>
              <Text style={[styles.emoji, compact && styles.emojiCompact]}>
                {mood.emoji}
              </Text>
            </View>
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                compact && styles.labelCompact,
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
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  gridCompact: {
    gap: Spacing.sm,
  },
  chip: {
    width: '31.5%',
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xs,
    borderRadius: Radius.md,
    borderWidth: 1.2,
    gap: 6,
  },
  chipCompact: {
    paddingVertical: Spacing.sm + 2,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeCompact: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  emoji: {
    fontSize: 21,
  },
  emojiCompact: {
    fontSize: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  labelCompact: {
    fontSize: 12,
  },
});
