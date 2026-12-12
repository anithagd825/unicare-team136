import { useEffect, useState } from 'react';
import {
  UserCheck,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Users,
} from 'lucide-react';
import {
  ASSIGNABLE_TEAMS,
  CASE_PRIORITIES,
  CASE_STATUSES,
  ROLE_LABELS,
  TEAM_LABELS,
} from '../../constants/unicare';
import Modal from '../common/Modal';

export default function CaseActionPanel({
  supportCase,
  staffList = [],
  onAssign,
  onStatusChange,
  onPriorityChange,
  onScheduleFollowUp,
  busy,
}) {
  const [assignedTeam, setAssignedTeam] = useState(supportCase.assignedTeam);
  const [assignedTo, setAssignedTo] = useState(supportCase.assignedTo?._id || '');
  const [involvedTeams, setInvolvedTeams] = useState(
    supportCase.involvedTeams || [supportCase.assignedTeam]
  );

  const [followUpDate, setFollowUpDate] = useState(
    supportCase.followUpDate
      ? new Date(supportCase.followUpDate).toISOString().split('T')[0]
      : ''
  );
  const [followUpNote, setFollowUpNote] = useState(supportCase.followUpNote || '');

  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [targetCloseStatus, setTargetCloseStatus] = useState('Resolved');
  const [resolutionSummary, setResolutionSummary] = useState(
    supportCase.resolutionSummary || ''
  );

  const [escalateModalOpen, setEscalateModalOpen] = useState(false);
  const [escalationNote, setEscalationNote] = useState('');

  useEffect(() => {
    setAssignedTeam(supportCase.assignedTeam);
    setAssignedTo(supportCase.assignedTo?._id || '');
    setInvolvedTeams(supportCase.involvedTeams || [supportCase.assignedTeam]);
    setFollowUpDate(
      supportCase.followUpDate
        ? new Date(supportCase.followUpDate).toISOString().split('T')[0]
        : ''
    );
    setFollowUpNote(supportCase.followUpNote || '');
    setResolutionSummary(supportCase.resolutionSummary || '');
  }, [supportCase]);

  const toggleInvolvedTeam = (team) => {
    setInvolvedTeams((prev) =>
      prev.includes(team) ? prev.filter((t) => t !== team) : [...prev, team]
    );
  };

  const handleSaveAssignment = (e) => {
    e.preventDefault();
    onAssign({ assignedTeam, assignedTo: assignedTo || null, involvedTeams });
  };

  const handleSaveFollowUp = (e) => {
    e.preventDefault();
    onScheduleFollowUp({ followUpDate: followUpDate || null, followUpNote });
  };

  const handleConfirmResolve = (e) => {
    e.preventDefault();
    onStatusChange({ status: targetCloseStatus, resolutionSummary });
    setResolveModalOpen(false);
  };

  const handleConfirmEscalate = (e) => {
    e.preventDefault();
    onStatusChange({ status: 'Escalated', escalationNote });
    setEscalateModalOpen(false);
    setEscalationNote('');
  };

  return (
    <div className="space-y-5">
      {/* Status & Priority */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-navy-900 uppercase tracking-wider">
          Status & Priority
        </h3>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Case Status
          </label>
          <select
            disabled={busy}
            value={supportCase.status}
            onChange={(e) => {
              const next = e.target.value;
              if (next === 'Resolved' || next === 'Closed') {
                setTargetCloseStatus(next);
                setResolveModalOpen(true);
              } else if (next === 'Escalated') {
                setEscalateModalOpen(true);
              } else {
                onStatusChange({ status: next });
              }
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {CASE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Priority Level
          </label>
          <select
            disabled={busy}
            value={supportCase.priority}
            onChange={(e) => onPriorityChange(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {CASE_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            disabled={busy || supportCase.status === 'Escalated'}
            onClick={() => setEscalateModalOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition disabled:opacity-50"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Escalate
          </button>

          <button
            type="button"
            disabled={busy || ['Resolved', 'Closed'].includes(supportCase.status)}
            onClick={() => {
              setTargetCloseStatus('Resolved');
              setResolveModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Resolve
          </button>
        </div>
      </div>

      {/* Team & Owner Assignment */}
      <form
        onSubmit={handleSaveAssignment}
        className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2">
          <UserCheck className="h-4 w-4 text-navy-700" />
          <h3 className="text-sm font-bold text-navy-900 uppercase tracking-wider">
            Joined-Up Assignment
          </h3>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Primary Support Team
          </label>
          <select
            value={assignedTeam}
            onChange={(e) => setAssignedTeam(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {ASSIGNABLE_TEAMS.map((t) => (
              <option key={t} value={t}>
                {TEAM_LABELS[t]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Assigned Staff Handler
          </label>
          <select
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">-- Unassigned --</option>
            {staffList.map((member) => (
              <option key={member._id} value={member._id}>
                {member.name} ({ROLE_LABELS[member.role] || member.role})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-2">
            <Users className="h-3.5 w-3.5" />
            Collaborating Teams (Shared History)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {ASSIGNABLE_TEAMS.map((team) => {
              const active = involvedTeams.includes(team) || team === assignedTeam;
              return (
                <button
                  key={team}
                  type="button"
                  onClick={() => toggleInvolvedTeam(team)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                    active
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-navy-300'
                  }`}
                >
                  {TEAM_LABELS[team]?.split(' ')[0]}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full py-2 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold transition disabled:opacity-60"
        >
          Update Assignment
        </button>
      </form>

      {/* Follow-up Scheduling */}
      <form
        onSubmit={handleSaveFollowUp}
        className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3.5"
      >
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-emerald-600" />
          <h3 className="text-sm font-bold text-navy-900 uppercase tracking-wider">
            Follow-Up Reminder
          </h3>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Follow-up Date
          </label>
          <input
            type="date"
            value={followUpDate}
            onChange={(e) => setFollowUpDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Follow-up Note
          </label>
          <input
            type="text"
            value={followUpNote}
            onChange={(e) => setFollowUpNote(e.target.value)}
            placeholder="e.g., Check with scholarship cell"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full py-2 px-4 rounded-xl border border-navy-200 bg-navy-50 hover:bg-navy-100 text-navy-900 text-xs font-semibold transition disabled:opacity-60"
        >
          Save Follow-Up
        </button>
      </form>

      {/* Resolve / Close Modal */}
      <Modal
        open={resolveModalOpen}
        onClose={() => setResolveModalOpen(false)}
        title={`Mark Case ${targetCloseStatus}`}
      >
        <form onSubmit={handleConfirmResolve} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Resolution Summary *
            </label>
            <textarea
              required
              rows={4}
              value={resolutionSummary}
              onChange={(e) => setResolutionSummary(e.target.value)}
              placeholder="Summarize actions taken and final outcome for the student and audit record..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResolveModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
            >
              Confirm {targetCloseStatus}
            </button>
          </div>
        </form>
      </Modal>

      {/* Escalate Modal */}
      <Modal
        open={escalateModalOpen}
        onClose={() => setEscalateModalOpen(false)}
        title="Escalate Case to Leadership"
      >
        <form onSubmit={handleConfirmEscalate} className="space-y-4">
          <p className="text-sm text-slate-600">
            Escalating loops in Executive Leadership (Principal & Administration)
            and sends an immediate high-priority alert.
          </p>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Escalation Reason *
            </label>
            <textarea
              required
              rows={3}
              value={escalationNote}
              onChange={(e) => setEscalationNote(e.target.value)}
              placeholder="Explain why executive intervention is required..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEscalateModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold"
            >
              Confirm Escalation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
