import React from 'react';

import ProtectedRoute from '@/components/ProtectedRoute';
import CreateJournalScreen from '@/screens/CreateJournalScreen';

export default function CreateJournalRoute() {
  return (
    <ProtectedRoute>
      <CreateJournalScreen />
    </ProtectedRoute>
  );
}
