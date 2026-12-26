import React from 'react';

import ProtectedRoute from '@/components/ProtectedRoute';
import WeeklyReportScreen from '@/screens/WeeklyReportScreen';

export default function WeeklyReportRoute() {
  return (
    <ProtectedRoute>
      <WeeklyReportScreen />
    </ProtectedRoute>
  );
}
