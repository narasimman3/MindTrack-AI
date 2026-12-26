import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AppProvider } from '@/services/AppContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  useEffect(() => {
    const timer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
    }, 80);
    return () => clearTimeout(timer);
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
          }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="welcome" />
          <Stack.Screen name="login" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="register" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen
            name="create-journal"
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
            }}
          />
          <Stack.Screen
            name="journal/[id]"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="mood-history"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="ai-weekly-report"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="ai-monthly-report"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="ai-emotional-patterns"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="ai-personal-growth"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="reports"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="notification-settings"
            options={{
              animation: 'slide_from_right',
            }}
          />
        </Stack>
      </AppProvider>
    </GestureHandlerRootView>
  );
}
