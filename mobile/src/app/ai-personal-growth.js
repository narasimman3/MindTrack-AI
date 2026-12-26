import React from 'react';

import ProtectedRoute from '@/components/ProtectedRoute';
import PersonalGrowthScreen from '@/screens/PersonalGrowthScreen';

export default function PersonalGrowthRoute() {
  return (
    <ProtectedRoute>
      <PersonalGrowthScreen />
    </ProtectedRoute>
  );
}
