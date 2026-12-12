import React from 'react';
import CaseListView from '../../components/CaseListView';

export default function DepartmentCasesPage() {
  return (
    <CaseListView
      title="Department Cases"
      subtitle="Monitor all open, overdue, and resolved cases within your department."
    />
  );
}
