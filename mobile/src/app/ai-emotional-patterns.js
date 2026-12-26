import React from 'react';

import ProtectedRoute from '@/components/ProtectedRoute';
import EmotionalPatternsScreen from '@/screens/EmotionalPatternsScreen';

export default function EmotionalPatternsRoute() {
  return (
    <ProtectedRoute>
      <EmotionalPatternsScreen />
    </ProtectedRoute>
  );
}
