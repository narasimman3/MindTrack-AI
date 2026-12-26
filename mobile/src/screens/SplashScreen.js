import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import BrandLogo from '@/components/BrandLogo';
import { BRAND } from '@/constants/colors';
import { Radius, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';

export default function SplashScreenView() {
  const router = useRouter();
  const { isAuthenticated, isAuthLoading } = useApp();
  const [minTimeDone, setMinTimeDone] = useState(false);

  const logoScale = useSharedValue(0.82);
  const logoOpacity = useSharedValue(0);
  const ringScale = useSharedValue(0.95);
  const ringOpacity = useSharedValue(0.35);
  const progress = useSharedValue(0);

  useEffect(() => {
    logoOpacity.value = withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) });
    logoScale.value = withTiming(1, { duration: 750, easing: Easing.out(Easing.back(1.2)) });

    ringScale.value = withRepeat(
      withSequence(
        withTiming(1.18, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.95, { duration: 1200, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
    ringOpacity.value = withRepeat(
      withSequence(
        withTiming(0.12, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.38, { duration: 1200, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    progress.value = withTiming(1, { duration: 1850, easing: Easing.inOut(Easing.cubic) });

    const timer = setTimeout(() => {
      setMinTimeDone(true);
    }, 1950);

    return () => clearTimeout(timer);
  }, [logoOpacity, logoScale, progress, ringOpacity, ringScale]);

  useEffect(() => {
    if (!minTimeDone || isAuthLoading) return;
    if (isAuthenticated) {
      router.replace('/(tabs)');
    } else {
      router.replace('/welcome');
    }
  }, [isAuthenticated, isAuthLoading, minTimeDone, router]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Subtle ambient background geometry */}
      <View style={styles.ambientTop} />
      <View style={styles.ambientBottom} />

      <View style={styles.center}>
        <View style={styles.logoStage}>
          <Animated.View style={[styles.pulseRingOuter, ringStyle]} />
          <View style={styles.pulseRingInner} />
          <Animated.View style={logoStyle}>
            <BrandLogo size={104} variant="dark" />
          </Animated.View>
        </View>

        <Animated.View style={[styles.textBlock, logoStyle]}>
          <View style={styles.wordmarkRow}>
            <Text style={styles.brandPrimary}>MindTrack</Text>
            <View style={styles.aiBadge}>
              <Text style={styles.aiBadgeText}>AI</Text>
            </View>
          </View>
          <Text style={styles.tagline}>Understand Your Day. Understand Yourself.</Text>
        </Animated.View>
      </View>

      <View style={styles.footer}>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressBar, progressStyle]} />
        </View>
        <Text style={styles.footerHint}>Preparing your private journal space…</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BRAND.deepAubergine,
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxxl + 16,
  },
  ambientTop: {
    position: 'absolute',
    top: -120,
    right: -90,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(234, 170, 0, 0.08)',
  },
  ambientBottom: {
    position: 'absolute',
    bottom: -140,
    left: -100,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(221, 227, 232, 0.06)',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xl,
  },
  logoStage: {
    width: 190,
    height: 190,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRingOuter: {
    position: 'absolute',
    width: 184,
    height: 184,
    borderRadius: 92,
    borderWidth: 1.5,
    borderColor: BRAND.marigold,
  },
  pulseRingInner: {
    position: 'absolute',
    width: 142,
    height: 142,
    borderRadius: 71,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  textBlock: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  brandPrimary: {
    color: BRAND.white,
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  aiBadge: {
    backgroundColor: BRAND.marigold,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  aiBadgeText: {
    color: BRAND.deepAubergine,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  tagline: {
    color: 'rgba(221, 227, 232, 0.86)',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  footer: {
    alignItems: 'center',
    gap: Spacing.md,
  },
  progressTrack: {
    width: '68%',
    height: 4,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: Radius.pill,
    backgroundColor: BRAND.marigold,
  },
  footerHint: {
    color: 'rgba(221, 227, 232, 0.65)',
    fontSize: 12,
    fontWeight: '500',
  },
});
