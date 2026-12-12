import React from 'react';
import CaseListView from '../../components/CaseListView';

export default function AssignedCasesPage() {
  return (
    <CaseListView
      title="My Assigned Cases"
      subtitle="Cases directly assigned to you for investigation and resolution."
      defaultFilters={{ assignedToMe: true }}
    />
  );
}
