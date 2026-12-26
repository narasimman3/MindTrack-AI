import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AppIcon from '@/components/AppIcon';
import { BRAND } from '@/constants/colors';
import { Radius, Shadows, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';

const TAB_CONFIG = {
  index: {
    label: 'Home',
    icon: { android: 'home', web: 'home', ios: 'house.fill' },
  },
  journal: {
    label: 'Journal',
    icon: { android: 'menu_book', web: 'menu_book', ios: 'book.fill' },
  },
  insights: {
    label: 'Insights',
    icon: { android: 'insights', web: 'insights', ios: 'sparkles' },
  },
  calendar: {
    label: 'Calendar',
    icon: { android: 'calendar_month', web: 'calendar_month', ios: 'calendar' },
  },
  profile: {
    label: 'Profile',
    icon: { android: 'person', web: 'person', ios: 'person.fill' },
  },
};

export default function CustomTabBar({ state, emitter, navigateToTab, insets: tabBarInsets }) {
  const { theme } = useApp();
  const safeInsets = useSafeAreaInsets();
  const insets = tabBarInsets || safeInsets;
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'android' ? 10 : 8);

  return (
    <View
      style={[
        styles.outer,
        {
          backgroundColor: theme.tabBarBg,
          borderTopColor: theme.border,
          paddingBottom: bottomPad,
        },
        Shadows.floating,
      ]}>
      <View style={styles.row}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const cfg = TAB_CONFIG[route.name] || {
            label: route.name,
            icon: { android: 'home', web: 'home', ios: 'circle' },
          };

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          const activeIconColor = theme.isDark ? BRAND.deepAubergine : BRAND.marigold;
          const inactiveColor = theme.textSecondary;
          const activeLabelColor = theme.isDark ? BRAND.marigold : BRAND.deepAubergine;

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={cfg.label}
              style={styles.tabItem}>
              <View
                style={[
                  styles.iconPill,
                  isFocused && {
                    backgroundColor: theme.isDark ? BRAND.marigold : BRAND.deepAubergine,
                  },
                ]}>
                <AppIcon
                  name={cfg.icon}
                  size={21}
                  color={isFocused ? activeIconColor : inactiveColor}
                />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.label,
                  {
                    color: isFocused ? activeLabelColor : inactiveColor,
                    fontWeight: isFocused ? '700' : '500',
                  },
                ]}>
                {cfg.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderTopWidth: 1,
    paddingTop: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 2,
  },
  iconPill: {
    minWidth: 48,
    height: 32,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
    letterSpacing: 0.1,
  },
});
