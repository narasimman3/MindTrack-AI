import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { BRAND } from '@/constants/colors';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';

export default function InsightCard({
  title,
  summary,
  highlight,
  tag = 'Sample AI Insight',
  variant = 'brand', // 'brand' | 'surface'
  icon = { android: 'auto_awesome', web: 'auto_awesome', ios: 'sparkles' },
  onPress,
  ctaLabel,
}) {
  const { theme } = useApp();
  const isBrand = variant === 'brand';

  const bg = isBrand ? BRAND.deepAubergine : theme.surface;
  const titleColor = isBrand ? BRAND.white : theme.text;
  const bodyColor = isBrand ? 'rgba(221, 227, 232, 0.90)' : theme.textSecondary;
  const tagBg = isBrand ? 'rgba(234, 170, 0, 0.22)' : theme.accentSoft;
  const tagText = isBrand ? BRAND.marigold : theme.isDark ? BRAND.marigold : BRAND.deepAubergine;

  const baseStyle = [
    styles.card,
    {
      backgroundColor: bg,
      borderColor: isBrand ? 'rgba(234, 170, 0, 0.25)' : theme.border,
    },
    Shadows.soft,
  ];

  const innerContent = (
    <>
      <View style={styles.headerRow}>
        <View style={[styles.tagPill, { backgroundColor: tagBg }]}>
          <AppIcon name={icon} size={13} color={tagText} />
          <Text style={[styles.tagText, { color: tagText }]}>{tag}</Text>
        </View>
        {onPress ? (
          <AppIcon
            name={{ android: 'arrow_forward', web: 'arrow_forward', ios: 'arrow.right' }}
            size={18}
            color={isBrand ? BRAND.marigold : theme.textSecondary}
          />
        ) : null}
      </View>

      <Text style={[styles.title, { color: titleColor }]}>{title}</Text>
      <Text style={[styles.summary, { color: bodyColor }]}>{summary}</Text>

      {highlight ? (
        <View
          style={[
            styles.highlightBox,
            {
              backgroundColor: isBrand
                ? 'rgba(255, 255, 255, 0.08)'
                : theme.surfaceMuted,
            },
          ]}>
          <View style={[styles.highlightDot, { backgroundColor: BRAND.marigold }]} />
          <Text style={[styles.highlightText, { color: titleColor }]}>{highlight}</Text>
        </View>
      ) : null}

      {ctaLabel ? (
        <Text style={[styles.cta, { color: BRAND.marigold }]}>{ctaLabel}</Text>
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [...baseStyle, { opacity: pressed ? 0.94 : 1 }]}>
        {innerContent}
      </Pressable>
    );
  }

  return <View style={baseStyle}>{innerContent}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  summary: {
    fontSize: 14,
    lineHeight: 21,
  },
  highlightBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginTop: 2,
  },
  highlightDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginTop: 6,
  },
  highlightText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  cta: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
});
