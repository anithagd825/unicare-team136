import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Lock,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldAlert,
  Star,
  Users,
} from 'lucide-react';
import { caseApi } from '../../api/caseApi';
import { userApi } from '../../api/userApi';
import { useAuth } from '../../context/AuthContext';
import {
  ASSIGNABLE_TEAMS,
  ROLE_LABELS,
  TEAM_LABELS,
} from '../../constants/unicare';
import StatusBadge from '../../components/common/StatusBadge';
import PriorityBadge from '../../components/common/PriorityBadge';
import CaseTimeline from '../../components/cases/CaseTimeline';
import CaseActionPanel from '../../components/cases/CaseActionPanel';

export default function CaseDetailPage() {
  const { id } = useParams();
  const { user, isStaff } = useAuth();

  const [supportCase, setSupportCase] = useState(null);
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [activeTab, setActiveTab] = useState('timeline'); // 'timeline' | 'internal'
  const [publicMessage, setPublicMessage] = useState('');
  const [internalMessage, setInternalMessage] = useState('');
  const [mentionedTeams, setMentionedTeams] = useState([]);

  // Student feedback state
  const [rating, setRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');

  const loadCase = useCallback(async () => {
    try {
      const data = await caseApi.getCaseById(id);
      setSupportCase(data.case);
      setComments(data.comments || []);
      setActivities(data.activities || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load support case');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCase();
    if (isStaff) {
      userApi
        .getStaffDirectory()
        .then((d) => setStaffList(d.staff || []))
        .catch(() => {});
    }
  }, [loadCase, isStaff]);

  const handlePostComment = async (visibility) => {
    const message = visibility === 'internal' ? internalMessage : publicMessage;
    if (!message.trim()) return;
    setBusy(true);
    try {
      await caseApi.addComment(id, {
        visibility,
        message,
        mentionedTeams: visibility === 'internal' ? mentionedTeams : [],
      });
      if (visibility === 'internal') {
        setInternalMessage('');
        setMentionedTeams([]);
      } else {
        setPublicMessage('');
      }
      await loadCase();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to post message');
    } finally {
      setBusy(false);
    }
  };

  const handleAssign = async (payload) => {
    setBusy(true);
    try {
      await caseApi.assignCase(id, payload);
      await loadCase();
    } catch (err) {
      setError(err.response?.data?.message || 'Assignment update failed');
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (payload) => {
    setBusy(true);
    try {
      await caseApi.updateStatus(id, payload);
      await loadCase();
    } catch (err) {
      setError(err.response?.data?.message || 'Status update failed');
    } finally {
      setBusy(false);
    }
  };

  const handlePriorityChange = async (priority) => {
    setBusy(true);
    try {
      await caseApi.updatePriority(id, { priority });
      await loadCase();
    } catch (err) {
      setError(err.response?.data?.message || 'Priority update failed');
    } finally {
      setBusy(false);
    }
  };

  const handleScheduleFollowUp = async (payload) => {
    setBusy(true);
    try {
      await caseApi.scheduleFollowUp(id, payload);
      await loadCase();
    } catch (err) {
      setError(err.response?.data?.message || 'Follow-up update failed');
    } finally {
      setBusy(false);
    }
  };

  const handleStudentFeedback = async (action) => {
    setBusy(true);
    try {
      await caseApi.submitFeedback(id, {
        action,
        rating,
        feedback: feedbackText,
      });
      setFeedbackText('');
      await loadCase();
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-sm text-slate-400">
        Loading case workspace...
      </div>
    );
  }

  if (error && !supportCase) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-4">
        <ShieldAlert className="h-10 w-10 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-navy-900">Access Notice</h2>
        <p className="text-sm text-slate-600">{error}</p>
        <Link
          to="/cases"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 text-white text-sm font-semibold"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Cases
        </Link>
      </div>
    );
  }

  const internalComments = comments.filter((c) => c.visibility === 'internal');
  const isStudentOwner =
    user?.role === 'student' &&
    supportCase?.student?._id === user?._id;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/cases"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy-900 mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Case Queue
        </Link>

        {/* Case Header Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-navy-900 text-white text-xs font-bold tracking-wide">
                  {supportCase.caseId}
                </span>
                <PriorityBadge priority={supportCase.priority} />
                <StatusBadge status={supportCase.status} />
                {supportCase.isConfidential && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                    <Lock className="h-3 w-3" /> Confidential Case
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-navy-900">
                {supportCase.title}
              </h1>
              <p className="text-xs text-slate-500">
                Raised by{' '}
                <strong className="text-slate-700">
                  {supportCase.student?.name}
                </strong>{' '}
                ({supportCase.student?.studentId || supportCase.department}) •{' '}
                {supportCase.category} •{' '}
                {new Date(supportCase.createdAt).toLocaleString()}
              </p>
            </div>

            <div className="text-right text-xs text-slate-500 space-y-1">
              <p>
                Primary Team:{' '}
                <strong className="text-navy-900">
                  {TEAM_LABELS[supportCase.assignedTeam]}
                </strong>
              </p>
              <p>
                Handler:{' '}
                <strong className="text-navy-900">
                  {supportCase.assignedTo?.name || 'Unassigned'}
                </strong>
              </p>
              {supportCase.slaDueDate && (
                <p>
                  SLA Target:{' '}
                  <span className="font-medium text-slate-700">
                    {new Date(supportCase.slaDueDate).toLocaleDateString()}
                  </span>
                </p>
              )}
            </div>
          </div>

          {supportCase.involvedTeams?.length > 1 && (
            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                <Users className="h-3.5 w-3.5" /> Joined-Up Teams:
              </span>
              {supportCase.involvedTeams.map((t) => (
                <span
                  key={t}
                  className="px-2.5 py-0.5 rounded-md bg-navy-50 text-navy-800 border border-navy-100 text-xs font-medium"
                >
                  {TEAM_LABELS[t] || t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Case Content & Communication */}
        <div className={isStaff ? 'lg:col-span-2 space-y-6' : 'lg:col-span-3 space-y-6'}>
          {/* Description & Follow-up / Resolution Callouts */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Issue Description
            </h2>
            <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
              {supportCase.description}
            </p>

            {supportCase.followUpDate && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5">
                <CalendarClock className="h-4.5 w-4.5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-900">
                  <p className="font-bold">
                    Follow-Up Scheduled:{' '}
                    {new Date(supportCase.followUpDate).toLocaleDateString()}
                  </p>
                  {supportCase.followUpNote && (
                    <p className="mt-0.5">{supportCase.followUpNote}</p>
                  )}
                </div>
              </div>
            )}

            {supportCase.resolutionSummary && (
              <div className="p-4 rounded-xl bg-navy-50 border border-navy-200 space-y-1">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-navy-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Resolution Summary
                </p>
                <p className="text-sm text-slate-800">
                  {supportCase.resolutionSummary}
                </p>
              </div>
            )}
          </div>

          {/* Student Closure / Feedback / Reopen Box */}
          {isStudentOwner && ['Resolved', 'Closed'].includes(supportCase.status) && (
            <div className="bg-white rounded-2xl border border-emerald-200 p-5 sm:p-6 shadow-xs space-y-4">
              {supportCase.status === 'Resolved' ? (
                <>
                  <h3 className="text-base font-bold text-navy-900">
                    Your case has been marked Resolved
                  </h3>
                  <p className="text-xs text-slate-600">
                    Please confirm if your issue is solved and share quick feedback,
                    or reopen the case if further help is needed.
                  </p>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-600">
                      Rating:
                    </span>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className={`p-1 rounded ${
                          star <= rating ? 'text-amber-500' : 'text-slate-300'
                        }`}
                      >
                        <Star className="h-5 w-5 fill-current" />
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={2}
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Optional feedback or reason for reopening..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStudentFeedback('close')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Confirm & Close Case
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStudentFeedback('reopen')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Reopen Case
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-navy-900">
                      Case Closed
                    </p>
                    {supportCase.studentRating && (
                      <p className="text-xs text-slate-600 mt-0.5">
                        Your Rating: {supportCase.studentRating}/5{' '}
                        {supportCase.studentFeedback &&
                          `— "${supportCase.studentFeedback}"`}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleStudentFeedback('reopen')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reopen
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Shared History & Internal Communication Tabs */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="flex border-b border-slate-200 bg-slate-50/70">
              <button
                type="button"
                onClick={() => setActiveTab('timeline')}
                className={`flex-1 sm:flex-none px-5 py-3.5 text-xs sm:text-sm font-semibold border-b-2 transition ${
                  activeTab === 'timeline'
                    ? 'border-emerald-600 text-navy-900 bg-white'
                    : 'border-transparent text-slate-500 hover:text-navy-800'
                }`}
              >
                Shared Case History & Replies
              </button>

              {isStaff && (
                <button
                  type="button"
                  onClick={() => setActiveTab('internal')}
                  className={`flex-1 sm:flex-none px-5 py-3.5 text-xs sm:text-sm font-semibold border-b-2 inline-flex items-center justify-center gap-2 transition ${
                    activeTab === 'internal'
                      ? 'border-amber-500 text-navy-900 bg-white'
                      : 'border-transparent text-slate-500 hover:text-navy-800'
                  }`}
                >
                  <Lock className="h-3.5 w-3.5 text-amber-600" />
                  Internal Team Notes ({internalComments.length})
                </button>
              )}
            </div>

            {activeTab === 'timeline' ? (
              <div className="p-5 sm:p-6 space-y-6">
                <CaseTimeline activities={activities} comments={comments} />

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-navy-900 uppercase tracking-wider">
                    <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                    Post Public Reply (Visible to Student & Support Teams)
                  </label>
                  <textarea
                    rows={3}
                    value={publicMessage}
                    onChange={(e) => setPublicMessage(e.target.value)}
                    placeholder="Write an update or reply..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={busy || !publicMessage.trim()}
                      onClick={() => handlePostComment('public')}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send Public Reply
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-5 sm:p-6 space-y-5">
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                  <Lock className="h-4 w-4 text-amber-700 shrink-0" />
                  <span>
                    <strong>Staff-Only Channel:</strong> Internal notes and
                    team mentions are strictly hidden from students.
                  </span>
                </div>

                {internalComments.length === 0 ? (
                  <p className="text-sm text-slate-400 py-2">
                    No internal team notes yet. Use this space to coordinate
                    across departments.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {internalComments.map((note) => (
                      <div
                        key={note._id}
                        className="p-4 rounded-xl bg-amber-50/40 border border-amber-200/80 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-navy-900">
                              {note.author?.name}
                            </span>
                            <span className="text-[11px] px-2 py-0.5 rounded-md bg-navy-900 text-white font-medium">
                              {ROLE_LABELS[note.authorRole] || note.authorRole}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {new Date(note.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm text-slate-800 whitespace-pre-line">
                          {note.message}
                        </p>
                        {note.mentionedTeams?.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {note.mentionedTeams.map((t) => (
                              <span
                                key={t}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-900"
                              >
                                @{TEAM_LABELS[t] || t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider">
                    Add Internal Team Note
                  </label>
                  <textarea
                    rows={3}
                    value={internalMessage}
                    onChange={(e) => setInternalMessage(e.target.value)}
                    placeholder="Coordinate internally with other college support teams..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 bg-amber-50/20 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />

                  <div>
                    <p className="text-xs font-medium text-slate-600 mb-1.5">
                      Tag / Loop In Teams (automatically notifies & grants
                      shared access):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {ASSIGNABLE_TEAMS.map((t) => {
                        const active = mentionedTeams.includes(t);
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() =>
                              setMentionedTeams((prev) =>
                                prev.includes(t)
                                  ? prev.filter((x) => x !== t)
                                  : [...prev, t]
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                              active
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-amber-400'
                            }`}
                          >
                            @{TEAM_LABELS[t]?.split(' ')[0]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={busy || !internalMessage.trim()}
                      onClick={() => handlePostComment('internal')}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold transition disabled:opacity-50"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Save Internal Note
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Staff Controls Sidebar */}
        {isStaff && (
          <div>
            <CaseActionPanel
              supportCase={supportCase}
              staffList={staffList}
              onAssign={handleAssign}
              onStatusChange={handleStatusChange}
              onPriorityChange={handlePriorityChange}
              onScheduleFollowUp={handleScheduleFollowUp}
              busy={busy}
            />
          </div>
        )}
      </div>
    </div>
  );
}
