import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { BRAND } from '@/constants/colors';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';

export default function CustomButton({
  title,
  onPress,
  variant = 'primary', // 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
  size = 'lg', // 'md' | 'lg'
  icon,
  iconRight,
  loading = false,
  disabled = false,
  style,
  textStyle,
}) {
  const { theme } = useApp();

  const palette = {
    primary: {
      bg: BRAND.marigold,
      text: BRAND.deepAubergine,
      border: BRAND.marigold,
      shadow: Shadows.card,
    },
    secondary: {
      bg: theme.isDark ? '#FFFFFF' : BRAND.deepAubergine,
      text: theme.isDark ? BRAND.deepAubergine : BRAND.white,
      border: theme.isDark ? '#FFFFFF' : BRAND.deepAubergine,
      shadow: Shadows.card,
    },
    outline: {
      bg: 'transparent',
      text: theme.text,
      border: theme.borderStrong,
      shadow: null,
    },
    ghost: {
      bg: theme.surfaceTint,
      text: theme.text,
      border: 'transparent',
      shadow: null,
    },
    danger: {
      bg: theme.errorSoft,
      text: theme.error,
      border: 'transparent',
      shadow: null,
    },
  }[variant];

  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.base,
        size === 'md' ? styles.md : styles.lg,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderWidth: variant === 'outline' ? 1.5 : 0,
          opacity: isDisabled ? 0.55 : pressed ? 0.86 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.985 : 1 }],
        },
        palette.shadow,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={palette.text} size="small" />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <AppIcon name={icon} size={size === 'md' ? 18 : 20} color={palette.text} />
          ) : null}
          <Text
            style={[
              styles.text,
              size === 'md' ? styles.textMd : styles.textLg,
              { color: palette.text },
              textStyle,
            ]}>
            {title}
          </Text>
          {iconRight ? (
            <AppIcon name={iconRight} size={size === 'md' ? 18 : 20} color={palette.text} />
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lg: {
    minHeight: 54,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  md: {
    minHeight: 44,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.sm,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  text: {
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  textLg: {
    fontSize: 16,
  },
  textMd: {
    fontSize: 14,
  },
});
