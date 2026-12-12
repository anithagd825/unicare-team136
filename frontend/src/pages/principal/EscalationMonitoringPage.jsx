import React from 'react';
import CaseListView from '../../components/CaseListView';

export default function EscalationMonitoringPage() {
  return (
    <CaseListView
      title="Escalation Monitoring"
      subtitle="Urgent and SLA-breached cases escalated for Principal intervention."
      defaultFilters={{ status: 'Escalated' }}
    />
  );
}
