import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { BRAND } from '@/constants/colors';
import { useApp } from '@/services/AppContext';

export default function ProtectedRoute({ children }) {
  const router = useRouter();
  const { isAuthenticated, isAuthLoading, theme } = useApp();

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.replace('/welcome');
    }
  }, [isAuthenticated, isAuthLoading, router]);

  if (isAuthLoading || !isAuthenticated) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.background }]}>
        <ActivityIndicator
          size="large"
          color={theme.isDark ? BRAND.marigold : BRAND.deepAubergine}
        />
      </View>
    );
  }

  return children;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
