import React from 'react';

import ProtectedRoute from '@/components/ProtectedRoute';
import MoodHistoryScreen from '@/screens/MoodHistoryScreen';

export default function MoodHistoryRoute() {
  return (
    <ProtectedRoute>
      <MoodHistoryScreen />
    </ProtectedRoute>
  );
}
