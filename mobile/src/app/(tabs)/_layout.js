import { Tabs } from 'expo-router/js-tabs';
import React from 'react';

import ProtectedRoute from '@/components/ProtectedRoute';
import CustomTabBar from '@/navigation/CustomTabBar';

export default function TabsLayout() {
  return (
    <ProtectedRoute>
      <Tabs
        tabBar={(props) => <CustomTabBar {...props} />}
        screenOptions={{
          headerShown: false,
        }}>
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="journal" options={{ title: 'Journal' }} />
        <Tabs.Screen name="insights" options={{ title: 'Insights' }} />
        <Tabs.Screen name="calendar" options={{ title: 'Calendar' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      </Tabs>
    </ProtectedRoute>
  );
}
