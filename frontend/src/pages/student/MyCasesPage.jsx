import React from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle } from 'lucide-react';
import CaseListView from '../../components/CaseListView';

export default function MyCasesPage() {
  return (
    <CaseListView
      title="My Support Cases"
      subtitle="Track status updates, respond to department questions, and view resolutions."
      headerAction={
        <Link
          to="/student/cases/new"
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg"
        >
          <PlusCircle className="w-4 h-4" />
          New Case
        </Link>
      }
    />
  );
}
