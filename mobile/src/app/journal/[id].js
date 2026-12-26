import React from 'react';

import ProtectedRoute from '@/components/ProtectedRoute';
import JournalDetailScreen from '@/screens/JournalDetailScreen';

export default function JournalDetailRoute() {
  return (
    <ProtectedRoute>
      <JournalDetailScreen />
    </ProtectedRoute>
  );
}
