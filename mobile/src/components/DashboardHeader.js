import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BRAND } from '@/constants/colors';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';
import { formatLongDate, getGreeting, getInitials } from '@/utils/dateUtils';

export default function DashboardHeader({ userName, onProfilePress }) {
  const { theme } = useApp();
  const firstName = (userName || 'Friend').trim().split(/\s+/)[0];

  return (
    <View style={styles.container}>
      <View style={styles.textBlock}>
        <Text style={[styles.date, { color: theme.textSecondary }]}>
          {formatLongDate()}
        </Text>
        <Text style={[styles.greeting, { color: theme.text }]} numberOfLines={1}>
          {getGreeting()}, {firstName}
        </Text>
      </View>

      <Pressable
        onPress={onProfilePress}
        accessibilityRole="button"
        accessibilityLabel="Open profile"
        style={({ pressed }) => [
          styles.avatar,
          {
            backgroundColor: BRAND.deepAubergine,
            borderColor: BRAND.marigold,
            transform: [{ scale: pressed ? 0.94 : 1 }],
          },
          Shadows.card,
        ]}>
        <Text style={styles.initials}>{getInitials(userName)}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.sm,
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
  date: {
    fontSize: 13,
    fontWeight: '600',
  },
  greeting: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: Radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: BRAND.white,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
