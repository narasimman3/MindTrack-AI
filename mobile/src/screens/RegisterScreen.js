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
import { validateRegister } from '@/utils/validation';

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useApp();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async () => {
    setApiError('');
    setSuccessMsg('');

    const nextErrors = validateRegister({ fullName, email, password, confirmPassword });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await register({ fullName, email, password });
      setSuccessMsg('Account created! Redirecting to your dashboard…');
      setTimeout(() => {
        router.replace('/(tabs)');
      }, 350);
    } catch (err) {
      setApiError(err?.message || 'Unable to create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const clearError = (field) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: null }));
    if (apiError) setApiError('');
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
            <BrandLogo size={54} variant="light" />
            <Text style={styles.title}>Create your space</Text>
            <Text style={styles.subtitle}>
              Begin tracking your daily thoughts and emotional wellbeing.
            </Text>
          </View>

          <View style={[styles.card, Shadows.soft]}>
            {apiError ? (
              <View style={styles.errorBanner}>
                <AppIcon
                  name={{ android: 'warning', web: 'warning', ios: 'exclamationmark.triangle.fill' }}
                  size={17}
                  color="#B3261E"
                />
                <Text style={styles.errorBannerText}>{apiError}</Text>
              </View>
            ) : null}

            {successMsg ? (
              <View style={styles.successBanner}>
                <AppIcon
                  name={{ android: 'check_circle', web: 'check_circle', ios: 'checkmark.circle.fill' }}
                  size={17}
                  color="#2E7D5B"
                />
                <Text style={styles.successBannerText}>{successMsg}</Text>
              </View>
            ) : null}

            <CustomInput
              label="Full name"
              value={fullName}
              onChangeText={(text) => {
                setFullName(text);
                clearError('fullName');
              }}
              placeholder="e.g. Aanya Verma"
              autoCapitalize="words"
              leftIcon={{ android: 'person', web: 'person', ios: 'person' }}
              error={errors.fullName}
            />

            <CustomInput
              label="Email address"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                clearError('email');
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
                clearError('password');
              }}
              placeholder="At least 6 characters"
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

            <CustomInput
              label="Confirm password"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                clearError('confirmPassword');
              }}
              placeholder="Re-enter your password"
              secureTextEntry={!showConfirm}
              autoCapitalize="none"
              leftIcon={{ android: 'verified_user', web: 'verified_user', ios: 'checkmark.shield' }}
              rightIcon={
                showConfirm
                  ? { android: 'visibility_off', web: 'visibility_off', ios: 'eye.slash' }
                  : { android: 'visibility', web: 'visibility', ios: 'eye' }
              }
              onRightPress={() => setShowConfirm((prev) => !prev)}
              error={errors.confirmPassword}
            />

            <CustomButton
              title="Create Account"
              variant="primary"
              loading={submitting}
              onPress={handleRegister}
              style={styles.submitBtn}
            />
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Already have an account?</Text>
            <Pressable onPress={() => router.push('/login')}>
              <Text style={styles.footerLink}>Login</Text>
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
    gap: Spacing.base,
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
    gap: 6,
  },
  title: {
    color: BRAND.deepAubergine,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginTop: 4,
  },
  subtitle: {
    color: BRAND.mutedGrey,
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    backgroundColor: BRAND.white,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.md + 2,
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
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(46, 125, 91, 0.12)',
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  successBannerText: {
    flex: 1,
    color: '#2E7D5B',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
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
    paddingTop: Spacing.sm,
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
