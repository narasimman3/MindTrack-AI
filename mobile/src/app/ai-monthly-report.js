import React from 'react';

import ProtectedRoute from '@/components/ProtectedRoute';
import MonthlyReportScreen from '@/screens/MonthlyReportScreen';

export default function MonthlyReportRoute() {
  return (
    <ProtectedRoute>
      <MonthlyReportScreen />
    </ProtectedRoute>
  );
}
