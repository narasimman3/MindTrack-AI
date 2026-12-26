import React from 'react';

import ProtectedRoute from '@/components/ProtectedRoute';
import NotificationSettingsScreen from '@/screens/NotificationSettingsScreen';

export default function NotificationSettingsRoute() {
  return (
    <ProtectedRoute>
      <NotificationSettingsScreen />
    </ProtectedRoute>
  );
}
