import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AppIcon from '@/components/AppIcon';
import BrandLogo from '@/components/BrandLogo';
import CustomButton from '@/components/CustomButton';
import CustomInput from '@/components/CustomInput';
import { BRAND } from '@/constants/colors';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';
import { validateLogin } from '@/utils/validation';

export default function LoginScreen() {
  const router = useRouter();
  const { login, authMessage, clearAuthMessage } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const displayedError = apiError || authMessage || '';

  const handleLogin = async () => {
    setApiError('');
    if (authMessage) clearAuthMessage();

    const nextErrors = validateLogin({ email, password });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await login({ email, password });
      router.replace('/(tabs)');
    } catch (err) {
      setApiError(err?.message || 'Unable to log in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Go back">
            <AppIcon
              name={{ android: 'arrow_back', web: 'arrow_back', ios: 'arrow.left' }}
              size={22}
              color={BRAND.deepAubergine}
            />
          </Pressable>

          <View style={styles.header}>
            <BrandLogo size={58} variant="light" />
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>
              Sign in to continue your reflections and mood insights.
            </Text>
          </View>

          <View style={[styles.card, Shadows.soft]}>
            {displayedError ? (
              <View style={styles.errorBanner}>
                <AppIcon
                  name={{ android: 'warning', web: 'warning', ios: 'exclamationmark.triangle.fill' }}
                  size={17}
                  color="#B3261E"
                />
                <Text style={styles.errorBannerText}>{displayedError}</Text>
              </View>
            ) : null}

            <CustomInput
              label="Email address"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) setErrors((prev) => ({ ...prev, email: null }));
                if (apiError) setApiError('');
              }}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              leftIcon={{ android: 'mail', web: 'mail', ios: 'envelope' }}
              error={errors.email}
            />

            <CustomInput
              label="Password"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors((prev) => ({ ...prev, password: null }));
                if (apiError) setApiError('');
              }}
              placeholder="Enter your password"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              leftIcon={{ android: 'lock', web: 'lock', ios: 'lock' }}
              rightIcon={
                showPassword
                  ? { android: 'visibility_off', web: 'visibility_off', ios: 'eye.slash' }
                  : { android: 'visibility', web: 'visibility', ios: 'eye' }
              }
              onRightPress={() => setShowPassword((prev) => !prev)}
              error={errors.password}
            />

            <CustomButton
              title="Login"
              variant="primary"
              loading={submitting}
              onPress={handleLogin}
              style={styles.submitBtn}
            />
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>New to MindTrack AI?</Text>
            <Pressable onPress={() => router.push('/register')}>
              <Text style={styles.footerLink}>Create an account</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: BRAND.iceSilver,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: BRAND.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(58, 15, 52, 0.10)',
  },
  header: {
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  title: {
    color: BRAND.deepAubergine,
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.6,
    marginTop: Spacing.xs,
  },
  subtitle: {
    color: BRAND.mutedGrey,
    fontSize: 15,
    lineHeight: 22,
  },
  card: {
    backgroundColor: BRAND.white,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.base,
    borderWidth: 1,
    borderColor: 'rgba(58, 15, 52, 0.08)',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: 'rgba(179, 38, 30, 0.10)',
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  errorBannerText: {
    flex: 1,
    color: '#B3261E',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  submitBtn: {
    marginTop: Spacing.xs,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 'auto',
    paddingTop: Spacing.md,
  },
  footerText: {
    color: BRAND.mutedGrey,
    fontSize: 14,
  },
  footerLink: {
    color: BRAND.deepAubergine,
    fontSize: 14,
    fontWeight: '700',
  },
});
