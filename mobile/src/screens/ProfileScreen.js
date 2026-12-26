import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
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
import { getInitials } from '@/utils/dateUtils';
import { validateProfile } from '@/utils/validation';

function SettingRow({ icon, label, description, right, theme, onPress, isLast = false }) {
  const rowStyle = [
    styles.settingRow,
    !isLast && { borderBottomWidth: 1, borderBottomColor: theme.divider },
  ];

  const content = (
    <>
      <View style={[styles.settingIcon, { backgroundColor: theme.surfaceMuted }]}>
        <AppIcon
          name={icon}
          size={19}
          color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
        />
      </View>
      <View style={styles.settingText}>
        <Text style={[styles.settingLabel, { color: theme.text }]}>{label}</Text>
        {description ? (
          <Text style={[styles.settingDesc, { color: theme.textSecondary }]}>
            {description}
          </Text>
        ) : null}
      </View>
      {right}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [...rowStyle, pressed && { opacity: 0.7 }]}>
        {content}
      </Pressable>
    );
  }

  return <View style={rowStyle}>{content}</View>;
}

export default function ProfileScreen() {
  const router = useRouter();
  const {
    user,
    stats,
    theme,
    themeMode,
    setThemeMode,
    reminderSettings,
    privacy,
    togglePrivacy,
    updateProfile,
    logout,
  } = useApp();

  const [editVisible, setEditVisible] = useState(false);
  const [aboutVisible, setAboutVisible] = useState(false);

  const [draftName, setDraftName] = useState(user.name);
  const [draftEmail, setDraftEmail] = useState(user.email);
  const [draftBio, setDraftBio] = useState(user.bio);
  const [editErrors, setEditErrors] = useState({});

  const openEditModal = () => {
    setDraftName(user.name);
    setDraftEmail(user.email);
    setDraftBio(user.bio);
    setEditErrors({});
    setEditVisible(true);
  };

  const handleSaveProfile = () => {
    const errs = validateProfile({ name: draftName, email: draftEmail });
    setEditErrors(errs);
    if (Object.keys(errs).length > 0) return;

    updateProfile({ name: draftName, email: draftEmail, bio: draftBio });
    setEditVisible(false);
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Sign out on this device by clearing your saved authentication token?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/welcome');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.statusBarStyle} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Text style={[styles.screenTitle, { color: theme.text }]}>Profile</Text>

        {/* User Profile Hero Card */}
        <View style={[styles.profileCard, Shadows.soft]}>
          <View style={styles.profileTop}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials(user.name)}</Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.userName}>{user.name}</Text>
              <Text style={styles.userEmail}>{user.email}</Text>
              <Text style={styles.joinedText}>{user.joinedLabel}</Text>
            </View>
          </View>

          {user.bio ? <Text style={styles.userBio}>{user.bio}</Text> : null}

          <View style={styles.profileStatsRow}>
            <View style={styles.profileStat}>
              <Text style={styles.profileStatVal}>{stats.totalEntries}</Text>
              <Text style={styles.profileStatLabel}>Entries</Text>
            </View>
            <View style={styles.profileStatDivider} />
            <View style={styles.profileStat}>
              <Text style={styles.profileStatVal}>{stats.streak}d</Text>
              <Text style={styles.profileStatLabel}>Streak</Text>
            </View>
            <View style={styles.profileStatDivider} />
            <View style={styles.profileStat}>
              <Text style={styles.profileStatVal}>{stats.positiveRatio}%</Text>
              <Text style={styles.profileStatLabel}>Positive</Text>
            </View>
          </View>

          <CustomButton
            title="Edit Profile"
            variant="primary"
            size="md"
            icon={{ android: 'edit', web: 'edit', ios: 'pencil' }}
            onPress={openEditModal}
          />
        </View>

        {/* Appearance / Theme Settings */}
        <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
          Appearance
        </Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.card,
          ]}>
          <SettingRow
            icon={{ android: 'palette', web: 'palette', ios: 'paintpalette.fill' }}
            label="Theme Preview"
            description={
              themeMode === 'dark' ? 'Aubergine Night (Dark)' : 'Ice Silver (Brand Light)'
            }
            theme={theme}
            isLast
            right={
              <View style={styles.themePills}>
                <Pressable
                  onPress={() => setThemeMode('light')}
                  style={[
                    styles.themePill,
                    {
                      backgroundColor:
                        themeMode === 'light' ? BRAND.deepAubergine : theme.surfaceMuted,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.themePillText,
                      {
                        color: themeMode === 'light' ? BRAND.white : theme.textSecondary,
                      },
                    ]}>
                    Light
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setThemeMode('dark')}
                  style={[
                    styles.themePill,
                    {
                      backgroundColor:
                        themeMode === 'dark' ? BRAND.marigold : theme.surfaceMuted,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.themePillText,
                      {
                        color:
                          themeMode === 'dark' ? BRAND.deepAubergine : theme.textSecondary,
                      },
                    ]}>
                    Dark
                  </Text>
                </Pressable>
              </View>
            }
          />
        </View>

        {/* Notification Settings */}
        <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
          Notifications & Reminders
        </Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.card,
          ]}>
          <SettingRow
            icon={{ android: 'notifications_active', web: 'notifications_active', ios: 'bell.badge.fill' }}
            label="Manage Daily Reminders"
            description={
              reminderSettings?.journal_reminder_enabled || reminderSettings?.mood_reminder_enabled
                ? `${reminderSettings.journal_reminder_enabled ? `Journal ${reminderSettings.journal_reminder_time}` : 'Journal off'} · ${reminderSettings.mood_reminder_enabled ? `Mood ${reminderSettings.mood_reminder_time}` : 'Mood off'}`
                : 'Configure journal & mood reminders (currently off)'
            }
            theme={theme}
            isLast
            onPress={() => router.push('/notification-settings')}
            right={
              <AppIcon
                name={{ android: 'chevron_right', web: 'chevron_right', ios: 'chevron.right' }}
                size={20}
                color={theme.textSecondary}
              />
            }
          />
        </View>

        {/* Privacy Settings */}
        <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
          Privacy & Data
        </Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.card,
          ]}>
          <SettingRow
            icon={{ android: 'shield', web: 'shield', ios: 'lock.shield.fill' }}
            label="Passcode Lock Preview"
            description="UI toggle for future app lock feature"
            theme={theme}
            right={
              <Switch
                value={privacy.appLockPreview}
                onValueChange={() => togglePrivacy('appLockPreview')}
                trackColor={{ false: theme.divider, true: BRAND.marigold }}
                thumbColor={BRAND.white}
              />
            }
          />
          <SettingRow
            icon={{ android: 'verified_user', web: 'verified_user', ios: 'checkmark.shield.fill' }}
            label="Secure JWT Authentication"
            description="Token stored securely on device via SecureStore"
            theme={theme}
            isLast
            right={
              <View style={[styles.onBadge, { backgroundColor: theme.successSoft }]}>
                <Text style={[styles.onBadgeText, { color: theme.success }]}>Active</Text>
              </View>
            }
          />
        </View>

        {/* About */}
        <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
          About
        </Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
            Shadows.card,
          ]}>
          <SettingRow
            icon={{ android: 'info', web: 'info', ios: 'info.circle.fill' }}
            label="About MindTrack AI"
            description="Version 1.0.0 · Phase 1 UI Preview"
            theme={theme}
            isLast
            onPress={() => setAboutVisible(true)}
            right={
              <AppIcon
                name={{ android: 'chevron_right', web: 'chevron_right', ios: 'chevron.right' }}
                size={20}
                color={theme.textSecondary}
              />
            }
          />
        </View>

        {/* Logout */}
        <CustomButton
          title="Logout"
          variant="danger"
          icon={{ android: 'logout', web: 'logout', ios: 'rectangle.portrait.and.arrow.right' }}
          onPress={handleLogout}
          style={styles.logoutBtn}
        />
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setEditVisible(false)}>
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.surface },
              Shadows.floating,
            ]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Edit Profile</Text>
              <Pressable onPress={() => setEditVisible(false)} hitSlop={8}>
                <AppIcon
                  name={{ android: 'close', web: 'close', ios: 'xmark' }}
                  size={22}
                  color={theme.textSecondary}
                />
              </Pressable>
            </View>

            <CustomInput
              label="Full name"
              value={draftName}
              onChangeText={(t) => {
                setDraftName(t);
                if (editErrors.name) setEditErrors((p) => ({ ...p, name: null }));
              }}
              placeholder="Your name"
              error={editErrors.name}
            />

            <CustomInput
              label="Email address"
              value={draftEmail}
              onChangeText={(t) => {
                setDraftEmail(t);
                if (editErrors.email) setEditErrors((p) => ({ ...p, email: null }));
              }}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              error={editErrors.email}
            />

            <CustomInput
              label="Personal bio"
              value={draftBio}
              onChangeText={setDraftBio}
              placeholder="A short note about your journaling goal…"
              maxLength={120}
            />

            <View style={styles.modalActions}>
              <CustomButton
                title="Cancel"
                variant="outline"
                size="md"
                onPress={() => setEditVisible(false)}
                style={styles.modalBtn}
              />
              <CustomButton
                title="Save Changes"
                variant="primary"
                size="md"
                onPress={handleSaveProfile}
                style={styles.modalBtn}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* About MindTrack AI Modal */}
      <Modal
        visible={aboutVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setAboutVisible(false)}>
        <View style={styles.modalOverlayCenter}>
          <View
            style={[
              styles.aboutCard,
              { backgroundColor: theme.surface },
              Shadows.floating,
            ]}>
            <BrandLogo size={68} variant="light" />
            <Text style={[styles.aboutTitle, { color: theme.text }]}>MindTrack AI</Text>
            <Text style={[styles.aboutTagline, { color: BRAND.marigold }]}>
              Understand Your Day. Understand Yourself.
            </Text>
            <Text style={[styles.aboutBody, { color: theme.textSecondary }]}>
              MindTrack AI is a personal diary and mood-tracking companion powered by Node.js, Express, MySQL, JWT auth, and optional Google Gemini AI reflections with explicit user consent. AI outputs are supportive and non-clinical.
            </Text>
            <View style={[styles.aboutMeta, { backgroundColor: theme.surfaceMuted }]}>
              <Text style={[styles.aboutMetaText, { color: theme.text }]}>
                Version 1.0.0 · Phase 5 Gemini AI Ready
              </Text>
            </View>
            <CustomButton
              title="Close"
              variant="secondary"
              size="md"
              onPress={() => setAboutVisible(false)}
              style={{ alignSelf: 'stretch', marginTop: Spacing.xs }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  profileCard: {
    backgroundColor: BRAND.deepAubergine,
    borderRadius: Radius.xl + 2,
    padding: Spacing.lg,
    gap: Spacing.base,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: BRAND.marigold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: BRAND.deepAubergine,
    fontSize: 22,
    fontWeight: '800',
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  userName: {
    color: BRAND.white,
    fontSize: 20,
    fontWeight: '700',
  },
  userEmail: {
    color: 'rgba(221, 227, 232, 0.85)',
    fontSize: 13,
  },
  joinedText: {
    color: BRAND.marigold,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  userBio: {
    color: 'rgba(221, 227, 232, 0.90)',
    fontSize: 13,
    lineHeight: 19,
  },
  profileStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
  },
  profileStat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  profileStatVal: {
    color: BRAND.white,
    fontSize: 18,
    fontWeight: '700',
  },
  profileStatLabel: {
    color: 'rgba(221, 227, 232, 0.72)',
    fontSize: 11,
    fontWeight: '600',
  },
  profileStatDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginTop: Spacing.xs,
    marginLeft: 4,
  },
  groupCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md + 2,
    gap: Spacing.md,
  },
  settingIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingText: {
    flex: 1,
    gap: 2,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  settingDesc: {
    fontSize: 12,
  },
  themePills: {
    flexDirection: 'row',
    gap: 6,
  },
  themePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  themePillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  onBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  onBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  logoutBtn: {
    marginTop: Spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(27, 7, 24, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: Radius.xl + 4,
    borderTopRightRadius: Radius.xl + 4,
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.base,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  modalBtn: {
    flex: 1,
  },
  modalOverlayCenter: {
    flex: 1,
    backgroundColor: 'rgba(27, 7, 24, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  aboutCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: Radius.xl + 2,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  aboutTitle: {
    fontSize: 22,
    fontWeight: '700',
  },
  aboutTagline: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  aboutBody: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  aboutMeta: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
  },
  aboutMetaText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
