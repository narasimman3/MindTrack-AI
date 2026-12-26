import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AppIcon from '@/components/AppIcon';
import { BRAND } from '@/constants/colors';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';

export function ReportShell({
  title,
  subtitle,
  onRefresh,
  refreshing = false,
  cached = false,
  aiStatus = null,
  children,
}) {
  const router = useRouter();
  const { theme } = useApp();

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.statusBarStyle} />

      <View style={styles.topBar}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/insights'))}
          style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
          accessibilityRole="button"
          accessibilityLabel="Back">
          <AppIcon
            name={{ android: 'arrow_back', web: 'arrow_back', ios: 'arrow.left' }}
            size={20}
            color={theme.text}
          />
        </Pressable>

        <View style={styles.center}>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: theme.textSecondary }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        {onRefresh ? (
          <Pressable
            onPress={onRefresh}
            disabled={refreshing}
            style={[styles.iconBtn, { backgroundColor: theme.accentSoft, borderColor: 'transparent' }]}
            accessibilityRole="button"
            accessibilityLabel="Refresh report">
            {refreshing ? (
              <ActivityIndicator
                size="small"
                color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
              />
            ) : (
              <AppIcon
                name={{ android: 'refresh', web: 'refresh', ios: 'arrow.clockwise' }}
                size={20}
                color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
              />
            )}
          </Pressable>
        ) : (
          <View style={styles.spacer} />
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {aiStatus === 'available' ? (
          <View style={styles.statusRow}>
            <View style={[styles.statusPill, { backgroundColor: theme.accentSoft }]}>
              <AppIcon
                name={{ android: 'auto_awesome', web: 'auto_awesome', ios: 'sparkles' }}
                size={12}
                color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
                ]}>
                {cached ? 'Gemini AI · Cached Report' : 'Gemini AI · Fresh Analysis'}
              </Text>
            </View>
          </View>
        ) : null}

        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function BulletSectionCard({ title, items, icon, accentColor }) {
  const { theme } = useApp();
  if (!items || items.length === 0) return null;

  return (
    <View
      style={[
        styles.sectionCard,
        { backgroundColor: theme.surface, borderColor: theme.border },
        Shadows.card,
      ]}>
      <View style={styles.sectionHeader}>
        {icon ? (
          <View style={[styles.sectionIcon, { backgroundColor: theme.accentSoft }]}>
            <AppIcon
              name={icon}
              size={16}
              color={accentColor || (theme.isDark ? BRAND.marigold : BRAND.deepAubergine)}
            />
          </View>
        ) : null}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
      </View>

      <View style={styles.bulletList}>
        {items.map((item, idx) => (
          <View key={`${title}-${idx}`} style={styles.bulletRow}>
            <View style={[styles.dot, { backgroundColor: accentColor || BRAND.marigold }]} />
            <Text style={[styles.bulletText, { color: theme.textBody }]}>{item}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function ChipSectionCard({ title, chips }) {
  const { theme } = useApp();
  if (!chips || chips.length === 0) return null;

  return (
    <View
      style={[
        styles.sectionCard,
        { backgroundColor: theme.surface, borderColor: theme.border },
        Shadows.card,
      ]}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
      <View style={styles.chipsWrap}>
        {chips.map((chip, idx) => (
          <View
            key={`${chip}-${idx}`}
            style={[styles.chip, { backgroundColor: theme.primarySoft, borderColor: theme.border }]}>
            <Text
              style={[
                styles.chipText,
                { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
              ]}>
              {chip}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function AIStatusNotice({ aiStatus, aiError, message }) {
  const { theme } = useApp();
  if (aiStatus === 'unavailable' && aiError) {
    return (
      <View style={[styles.noticeBox, { backgroundColor: theme.errorSoft }]}>
        <AppIcon
          name={{ android: 'warning', web: 'warning', ios: 'exclamationmark.triangle.fill' }}
          size={16}
          color={theme.error}
        />
        <Text style={[styles.noticeText, { color: theme.error }]}>
          AI commentary unavailable: {aiError} (Quantitative stats below are live from MySQL.)
        </Text>
      </View>
    );
  }
  if (aiStatus === 'insufficient_data' && message) {
    return (
      <View style={[styles.noticeBox, { backgroundColor: theme.accentSoft }]}>
        <AppIcon
          name={{ android: 'info', web: 'info', ios: 'info.circle' }}
          size={16}
          color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
        />
        <Text
          style={[
            styles.noticeText,
            { color: theme.isDark ? BRAND.marigold : BRAND.deepAubergine },
          ]}>
          {message}
        </Text>
      </View>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm + 2,
    gap: Spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  spacer: { width: 40 },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xxl,
    gap: Spacing.base,
  },
  statusRow: {
    flexDirection: 'row',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  sectionCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  sectionIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  bulletList: {
    gap: 8,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginTop: 7,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },
});
