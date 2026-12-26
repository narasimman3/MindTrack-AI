import React from 'react';

import ProtectedRoute from '@/components/ProtectedRoute';
import ReportsDashboardScreen from '@/screens/ReportsDashboardScreen';

export default function ReportsRoute() {
  return (
    <ProtectedRoute>
      <ReportsDashboardScreen />
    </ProtectedRoute>
  );
}
