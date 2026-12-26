import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import CustomButton from '@/components/CustomButton';
import { BRAND } from '@/constants/colors';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';

export default function AIConsentModal({ visible, onCancel, onConfirm }) {
  const { theme } = useApp();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.floating,
          ]}>
          <View style={styles.header}>
            <View style={[styles.iconWrap, { backgroundColor: theme.accentSoft }]}>
              <AppIcon
                name={{ android: 'auto_awesome', web: 'auto_awesome', ios: 'sparkles' }}
                size={24}
                color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
              />
            </View>
            <Pressable onPress={onCancel} hitSlop={8}>
              <AppIcon
                name={{ android: 'close', web: 'close', ios: 'xmark' }}
                size={20}
                color={theme.textSecondary}
              />
            </Pressable>
          </View>

          <Text style={[styles.title, { color: theme.text }]}>
            Before Using Gemini AI
          </Text>
          <Text style={[styles.body, { color: theme.textBody }]}>
            To generate personalised reflections and suggestions, this journal entry's{' '}
            <Text style={styles.bold}>title, content, and recorded mood</Text> will be sent securely through our backend to Google Gemini AI (an external AI service).
          </Text>

          <View style={[styles.bulletBox, { backgroundColor: theme.surfaceMuted }]}>
            <View style={styles.bulletRow}>
              <AppIcon
                name={{ android: 'shield', web: 'shield', ios: 'lock.shield.fill' }}
                size={15}
                color={theme.success}
              />
              <Text style={[styles.bulletText, { color: theme.textSecondary }]}>
                Your password, email, and JWT token are never shared with Gemini.
              </Text>
            </View>
            <View style={styles.bulletRow}>
              <AppIcon
                name={{ android: 'info', web: 'info', ios: 'info.circle' }}
                size={15}
                color={theme.accent}
              />
              <Text style={[styles.bulletText, { color: theme.textSecondary }]}>
                AI reflections are supportive and non-clinical — they do not diagnose or replace professional advice.
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <CustomButton
              title="Not Now"
              variant="outline"
              size="md"
              onPress={onCancel}
              style={styles.btn}
            />
            <CustomButton
              title="Allow & Continue"
              variant="primary"
              size="md"
              onPress={onConfirm}
              style={styles.btn}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(27, 7, 24, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: Radius.xl + 2,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
  },
  bold: {
    fontWeight: '700',
  },
  bulletBox: {
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm + 2,
    marginTop: Spacing.xs,
  },
  btn: {
    flex: 1,
  },
});
