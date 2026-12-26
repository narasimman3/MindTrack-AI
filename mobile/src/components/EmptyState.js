import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import CustomButton from '@/components/CustomButton';
import { Radius, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';

export default function EmptyState({
  icon = { android: 'menu_book', web: 'menu_book', ios: 'book.closed' },
  title = 'Nothing here yet',
  message = 'Start writing to see your entries appear here.',
  actionLabel,
  onAction,
}) {
  const { theme } = useApp();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}>
      <View style={[styles.iconCircle, { backgroundColor: theme.accentSoft }]}>
        <AppIcon name={icon} size={28} color={theme.isDark ? '#EAAA00' : '#3A0F34'} />
      </View>
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.message, { color: theme.textSecondary }]}>{message}</Text>
      {actionLabel && onAction ? (
        <CustomButton
          title={actionLabel}
          onPress={onAction}
          size="md"
          style={styles.button}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 260,
  },
  button: {
    marginTop: Spacing.sm,
    minWidth: 160,
  },
});
