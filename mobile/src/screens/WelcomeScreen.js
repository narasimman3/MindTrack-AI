import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AppIcon from '@/components/AppIcon';
import BrandLogo from '@/components/BrandLogo';
import CustomButton from '@/components/CustomButton';
import { BRAND } from '@/constants/colors';
import { Radius, Shadows, Spacing } from '@/constants/spacing';

const FEATURES = [
  {
    icon: { android: 'menu_book', web: 'menu_book', ios: 'book.closed.fill' },
    title: 'Personal Daily Diary',
    description: 'Capture honest thoughts in a calm, distraction-free writing space.',
  },
  {
    icon: { android: 'mood', web: 'mood', ios: 'face.smiling.inverse' },
    title: 'Effortless Mood Tracking',
    description: 'Log how you feel in one tap and view rhythms across weeks and months.',
  },
  {
    icon: { android: 'auto_awesome', web: 'auto_awesome', ios: 'sparkles' },
    title: 'Thoughtful AI Reflections',
    description: 'Preview gentle emotional summaries and habit prompts built for clarity.',
  },
];

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Hero Card */}
        <View style={[styles.heroCard, Shadows.floating]}>
          <View style={styles.heroGlow} />
          <View style={styles.brandRow}>
            <BrandLogo size={64} variant="dark" />
            <View>
              <View style={styles.wordmarkRow}>
                <Text style={styles.wordmark}>MindTrack</Text>
                <View style={styles.aiPill}>
                  <Text style={styles.aiPillText}>AI</Text>
                </View>
              </View>
              <Text style={styles.heroEyebrow}>Personal Journal & Mood Companion</Text>
            </View>
          </View>

          <Text style={styles.tagline}>
            Understand Your Day.{'\n'}Understand Yourself.
          </Text>

          <Text style={styles.intro}>
            A quiet, elegant space to reflect on your moments, track emotional patterns, and grow with mindful awareness.
          </Text>
        </View>

        {/* Highlights */}
        <View style={styles.featuresWrap}>
          {FEATURES.map((item) => (
            <View key={item.title} style={[styles.featureCard, Shadows.card]}>
              <View style={styles.featureIconWrap}>
                <AppIcon name={item.icon} size={22} color={BRAND.deepAubergine} />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{item.title}</Text>
                <Text style={styles.featureDesc}>{item.description}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <CustomButton
            title="Get Started"
            variant="primary"
            iconRight={{ android: 'arrow_forward', web: 'arrow_forward', ios: 'arrow.right' }}
            onPress={() => router.push('/register')}
          />
          <CustomButton
            title="I already have an account · Login"
            variant="secondary"
            onPress={() => router.push('/login')}
          />
          <Text style={styles.demoNote}>
            Journal, Mood & Gemini AI · Phase 5
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: BRAND.iceSilver,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.xl,
    justifyContent: 'space-between',
    gap: Spacing.lg,
  },
  heroCard: {
    backgroundColor: BRAND.deepAubergine,
    borderRadius: Radius.xl + 4,
    padding: Spacing.xl,
    gap: Spacing.base,
    overflow: 'hidden',
  },
  heroGlow: {
    position: 'absolute',
    top: -60,
    right: -60,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(234, 170, 0, 0.14)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  wordmark: {
    color: BRAND.white,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  aiPill: {
    backgroundColor: BRAND.marigold,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  aiPillText: {
    color: BRAND.deepAubergine,
    fontSize: 11,
    fontWeight: '800',
  },
  heroEyebrow: {
    color: 'rgba(221, 227, 232, 0.78)',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  tagline: {
    color: BRAND.white,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
    lineHeight: 35,
    marginTop: Spacing.xs,
  },
  intro: {
    color: 'rgba(221, 227, 232, 0.88)',
    fontSize: 14,
    lineHeight: 22,
  },
  featuresWrap: {
    gap: Spacing.md,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BRAND.white,
    borderRadius: Radius.lg,
    padding: Spacing.base,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(58, 15, 52, 0.08)',
  },
  featureIconWrap: {
    width: 46,
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(234, 170, 0, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    flex: 1,
    gap: 2,
  },
  featureTitle: {
    color: BRAND.deepAubergine,
    fontSize: 15,
    fontWeight: '700',
  },
  featureDesc: {
    color: BRAND.mutedGrey,
    fontSize: 13,
    lineHeight: 19,
  },
  actions: {
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  demoNote: {
    textAlign: 'center',
    color: BRAND.mutedGrey,
    fontSize: 12,
    fontWeight: '500',
  },
});
