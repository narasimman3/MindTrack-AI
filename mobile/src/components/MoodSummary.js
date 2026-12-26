import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BRAND } from '@/constants/colors';
import { getMoodById } from '@/constants/moods';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';
import { getWeekdayLabel } from '@/utils/dateUtils';

export default function MoodSummary({ weekly = [], title = 'Weekly Mood Summary', subtitle }) {
  const { theme } = useApp();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
        Shadows.card,
      ]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{subtitle}</Text>
        ) : null}
      </View>

      <View style={styles.chartRow}>
        {weekly.map((day) => {
          const heightPct = day.score ? Math.max(22, (day.score / 5) * 100) : 10;
          const mood = day.mood ? getMoodById(day.mood) : null;
          const barColor = day.color || theme.divider;

          return (
            <View key={day.dateKey} style={styles.dayCol}>
              <View style={[styles.track, { backgroundColor: theme.surfaceMuted }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      height: `${heightPct}%`,
                      backgroundColor: barColor,
                    },
                  ]}
                />
              </View>
              <View
                style={[
                  styles.dayLabelWrap,
                  day.isToday && {
                    backgroundColor: theme.isDark ? BRAND.marigold : BRAND.deepAubergine,
                  },
                ]}>
                <Text
                  style={[
                    styles.dayLabel,
                    {
                      color: day.isToday
                        ? theme.isDark
                          ? BRAND.deepAubergine
                          : BRAND.white
                        : theme.textSecondary,
                    },
                  ]}>
                  {getWeekdayLabel(day.dateKey).slice(0, 1)}
                </Text>
              </View>
              <Text
                numberOfLines={1}
                style={[styles.moodMicro, { color: theme.textSecondary }]}>
                {mood ? mood.label.slice(0, 4) : '—'}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.base,
    gap: Spacing.base,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 2,
  },
  dayCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  track: {
    width: '100%',
    maxWidth: 26,
    height: 76,
    borderRadius: Radius.pill,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  fill: {
    width: '100%',
    borderRadius: Radius.pill,
  },
  dayLabelWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  moodMicro: {
    fontSize: 9,
    fontWeight: '600',
  },
});
