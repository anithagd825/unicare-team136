import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  GitMerge,
  Link2,
  FileUp,
  Download,
  Send,
  CalendarClock,
  CheckCircle2,
  UserCheck,
  Building2,
  Star,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CASE_STATUSES, PRIORITIES, formatDateTime, formatDate } from '../../utils/formatters';
import { StatusBadge, PriorityBadge, ConfidentialBadge } from '../../components/Badges';
import CaseTimeline from '../../components/CaseTimeline';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function CaseDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Reference lists for staff actions
  const [departments, setDepartments] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [unifiedStudent, setUnifiedStudent] = useState(null);

  // Interactive form states
  const [aiSummary, setAiSummary] = useState(null);
  const [summarizing, setSummarizing] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [commentVisibility, setCommentVisibility] = useState('public_student');
  const [isFollowUpQuestion, setIsFollowUpQuestion] = useState(false);

  const [statusUpdate, setStatusUpdate] = useState('');
  const [priorityUpdate, setPriorityUpdate] = useState('');
  const [resolutionText, setResolutionText] = useState('');
  const [escalationReason, setEscalationReason] = useState('');

  const [assignStaffId, setAssignStaffId] = useState('');
  const [collabDeptId, setCollabDeptId] = useState('');
  const [collabInstructions, setCollabInstructions] = useState('');
  const [linkTargetId, setLinkTargetId] = useState('');
  const [linkNote, setLinkNote] = useState('');

  const [followUpTopic, setFollowUpTopic] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpMode, setFollowUpMode] = useState('portal_response');

  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');

  const isStaff = user?.role !== 'STUDENT';
  const isHodOrPrincipal = ['HOD', 'PRINCIPAL', 'COUNSELLOR'].includes(user?.role);

  const fetchCaseDetails = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/cases/${id}`);
      setData(res.data);
      setStatusUpdate(res.data.case.status);
      setPriorityUpdate(res.data.case.priority);
      setResolutionText(res.data.case.resolutionDetails || '');

      if (res.data.case.student?._id) {
        try {
          const uniRes = await api.get(`/students/${res.data.case.student._id}/unified`);
          setUnifiedStudent(uniRes.data);
        } catch {
          // ignore if unavailable
        }
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load case details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCaseDetails();
    if (isStaff) {
      api.get('/departments').then((r) => setDepartments(r.data.departments || [])).catch(() => {});
      api.get('/users/staff').then((r) => setStaffList(r.data.staff || [])).catch(() => {});
    }
  }, [id]);

  const handleGenerateSummary = async () => {
    setSummarizing(true);
    try {
      const res = await api.get(`/ai/summarize/${id}`);
      setAiSummary(res.data);
      toast.success('AI case summary generated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate summary.');
    } finally {
      setSummarizing(false);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      await api.post(`/cases/${id}/comments`, {
        content: commentText,
        visibility: user.role === 'STUDENT' ? 'public_student' : commentVisibility,
        isFollowUpQuestion,
      });
      setCommentText('');
      setIsFollowUpQuestion(false);
      toast.success('Update posted.');
      fetchCaseDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not post comment.');
    }
  };

  const handleUpdateCase = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/cases/${id}`, {
        status: statusUpdate,
        priority: priorityUpdate,
        resolutionDetails: resolutionText,
        escalationReason,
      });
      toast.success('Case updated and stakeholders notified.');
      fetchCaseDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update case.');
    }
  };

  const handleAssignStaff = async (e) => {
    e.preventDefault();
    if (!assignStaffId) return;
    try {
      await api.post(`/cases/${id}/assign`, { staffId: assignStaffId });
      toast.success('Staff assigned to case.');
      fetchCaseDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assignment failed.');
    }
  };

  const handleApproveResolution = async () => {
    try {
      await api.post(`/cases/${id}/approve-resolution`, { resolutionDetails: resolutionText });
      toast.success('Department resolution approved!');
      fetchCaseDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Approval failed.');
    }
  };

  const handleRequestCollaboration = async (e) => {
    e.preventDefault();
    if (!collabDeptId) return;
    try {
      await api.post(`/cases/${id}/collaborate`, {
        departmentId: collabDeptId,
        instructions: collabInstructions,
      });
      setCollabInstructions('');
      toast.success('Cross-department collaboration requested.');
      fetchCaseDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Collaboration request failed.');
    }
  };

  const handleLinkCase = async (e) => {
    e.preventDefault();
    if (!linkTargetId) return;
    try {
      await api.post(`/cases/${id}/related`, {
        targetCaseId: linkTargetId,
        relationshipType: 'cross_department_dependency',
        note: linkNote,
      });
      setLinkNote('');
      setLinkTargetId('');
      toast.success('Related case linked across departments.');
      fetchCaseDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not link case.');
    }
  };

  const handleScheduleFollowUp = async (e) => {
    e.preventDefault();
    try {
      await api.post('/follow-ups', {
        caseId: id,
        topic: followUpTopic,
        scheduledFor: followUpDate,
        mode: followUpMode,
      });
      setFollowUpTopic('');
      setFollowUpDate('');
      toast.success('Follow-up scheduled.');
      fetchCaseDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule follow-up.');
    }
  };

  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (!files || !files.length) return;
    const formData = new FormData();
    for (const f of files) formData.append('files', f);
    try {
      await api.post(`/documents/case/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Supporting document(s) uploaded.');
      fetchCaseDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    }
  };

  const handleDownloadDoc = async (doc) => {
    try {
      const resp = await api.get(`/documents/${doc._id}/download`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([resp.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalName;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download document.');
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/cases/${id}/feedback`, {
        rating,
        comments: feedbackComment,
      });
      toast.success('Feedback recorded. Thank you!');
      fetchCaseDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit feedback.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading connected case details..." />;
  if (errorMsg) {
    return (
      <div className="bg-white rounded-xl border border-red-200 p-8 text-center max-w-lg mx-auto mt-10">
        <ShieldAlert className="w-10 h-10 text-red-600 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-900">Access Restricted or Not Found</h2>
        <p className="text-sm text-slate-600 mt-1">{errorMsg}</p>
        <Link to={-1} className="inline-block mt-4 px-4 py-2 bg-navy-900 text-white text-sm rounded-lg">
          Go Back
        </Link>
      </div>
    );
  }

  const { case: c, comments, history, assignments, documents, followUps, feedback, relatedCases } = data;
  const linkableStudentCases = (unifiedStudent?.cases || []).filter(
    (sc) => sc._id !== c._id && !sc.isConfidential
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to={-1} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy-900 mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-sm font-bold px-2.5 py-1 rounded bg-navy-900 text-white">
              {c.caseId}
            </span>
            <StatusBadge status={c.status} />
            <PriorityBadge priority={c.priority} />
            {c.isConfidential && <ConfidentialBadge />}
          </div>
          <h1 className="text-2xl font-bold text-navy-900 mt-2">{c.title}</h1>
          <p className="text-xs text-slate-500 mt-1">
            Category: <strong>{c.category}</strong> • Primary Team:{' '}
            <strong>{c.primaryDepartment?.name}</strong> • Submitted {formatDateTime(c.createdAt)}
            {c.dueDate && ` • SLA Due ${formatDate(c.dueDate)}`}
          </p>
        </div>

        <button
          onClick={handleGenerateSummary}
          disabled={summarizing}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg shadow-sm self-start"
        >
          <Sparkles className="w-4 h-4" />
          {summarizing ? 'Summarizing...' : 'AI Case Summary'}
        </button>
      </div>

      {/* AI Summary Panel */}
      {aiSummary && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-emerald-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> AI Case Summary
            </h3>
            <span className="text-[11px] text-emerald-700 font-mono">{aiSummary.provider}</span>
          </div>
          <p className="text-sm text-emerald-950"><strong>Problem:</strong> {aiSummary.mainProblem}</p>
          <p className="text-sm text-emerald-950"><strong>Progress:</strong> {aiSummary.currentProgress}</p>
          <p className="text-sm text-emerald-950">
            <strong>Departments Involved:</strong> {(aiSummary.departmentsInvolved || []).join(', ') || 'None'}
          </p>
          <div className="text-xs text-emerald-900">
            <strong>Pending Actions:</strong> {(aiSummary.pendingActions || []).join(' • ')}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">Case Description</h2>
            <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">{c.description}</p>
            {c.resolutionDetails && (
              <div className="mt-4 p-4 rounded-lg bg-emerald-50 border border-emerald-200">
                <p className="text-xs font-bold uppercase text-emerald-800">Resolution Details</p>
                <p className="text-sm text-emerald-950 mt-1">{c.resolutionDetails}</p>
              </div>
            )}
          </div>

          {/* Comments & Discussions */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-navy-900">Case Discussion & Updates</h2>
            <div className="space-y-3">
              {comments.length === 0 ? (
                <p className="text-sm text-slate-500">No comments yet.</p>
              ) : (
                comments.map((cm) => (
                  <div
                    key={cm._id}
                    className={`p-3.5 rounded-lg border text-sm ${
                      cm.visibility === 'internal_team'
                        ? 'bg-amber-50/70 border-amber-200'
                        : cm.visibility === 'counsellor_confidential'
                        ? 'bg-indigo-50 border-indigo-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-900">
                        {cm.author?.name} ({cm.authorRole})
                      </span>
                      <div className="flex items-center gap-2">
                        {cm.visibility === 'internal_team' && (
                          <span className="px-2 py-0.5 rounded bg-amber-200/70 text-amber-900 font-semibold text-[10px]">
                            INTERNAL TEAM ONLY
                          </span>
                        )}
                        {cm.visibility === 'counsellor_confidential' && (
                          <span className="px-2 py-0.5 rounded bg-indigo-200 text-indigo-900 font-semibold text-[10px] inline-flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" /> COUNSELLOR CONFIDENTIAL
                          </span>
                        )}
                        <span className="text-slate-500">{formatDateTime(cm.createdAt)}</span>
                      </div>
                    </div>
                    <p className="text-slate-800 whitespace-pre-line">{cm.content}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handlePostComment} className="pt-3 border-t border-slate-200 space-y-3">
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={
                  user.role === 'STUDENT'
                    ? 'Reply to the support team or share requested information...'
                    : 'Write a student-visible update or internal coordination note...'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                {isStaff ? (
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <select
                      value={commentVisibility}
                      onChange={(e) => setCommentVisibility(e.target.value)}
                      className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="public_student">Visible to Student & Team</option>
                      <option value="internal_team">Internal Staff Only</option>
                      {user.role === 'COUNSELLOR' && (
                        <option value="counsellor_confidential">Confidential Counsellor Note</option>
                      )}
                    </select>
                    {commentVisibility === 'public_student' && (
                      <label className="inline-flex items-center gap-1.5 text-slate-700">
                        <input
                          type="checkbox"
                          checked={isFollowUpQuestion}
                          onChange={(e) => setIsFollowUpQuestion(e.target.checked)}
                        />
                        Mark as follow-up question (sets Waiting for Student)
                      </label>
                    )}
                  </div>
                ) : (
                  <span className="text-xs text-slate-500">Your reply notifies your assigned team.</span>
                )}
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold rounded-lg"
                >
                  <Send className="w-3.5 h-3.5" /> Post Update
                </button>
              </div>
            </form>
          </div>

          {/* Documents */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-navy-900">Supporting Documents</h2>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-navy-900 text-xs font-semibold rounded-lg cursor-pointer">
                <FileUp className="w-3.5 h-3.5" /> Upload File
                <input type="file" multiple className="hidden" onChange={handleFileUpload} />
              </label>
            </div>
            {documents.length === 0 ? (
              <p className="text-sm text-slate-500">No documents uploaded yet.</p>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div key={doc._id} className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-slate-50">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{doc.originalName}</p>
                      <p className="text-xs text-slate-500">
                        Verification: <strong className="uppercase">{doc.verificationStatus}</strong> • Uploaded by {doc.uploadedBy?.name}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDownloadDoc(doc)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-navy-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-base font-bold text-navy-900 mb-4">Connected Case History Timeline</h2>
            <CaseTimeline history={history} />
          </div>

          {/* Student Feedback Form after resolution */}
          {user.role === 'STUDENT' && ['Resolved', 'Closed'].includes(c.status) && (
            <div className="bg-white rounded-xl border border-emerald-200 p-6 shadow-sm">
              <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
                <Star className="w-5 h-5 text-emerald-600" />
                {feedback ? 'Your Submitted Feedback' : 'Rate Your Support Experience'}
              </h2>
              {feedback ? (
                <div className="mt-3 text-sm text-slate-700">
                  <p>Rating: <strong>{feedback.rating} / 5</strong></p>
                  {feedback.comments && <p className="mt-1 italic">"{feedback.comments}"</p>}
                </div>
              ) : (
                <form onSubmit={handleFeedbackSubmit} className="mt-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-700">Overall Rating:</span>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                          rating === n
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {n} ★
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={2}
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                    placeholder="Share feedback on resolution speed and team helpfulness..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <button type="submit" className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg">
                    Submit Feedback
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar: Joined-Up Coordination & Staff Controls */}
        <div className="space-y-6">
          {/* Student & Ownership Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-navy-900">Unified Case Ownership</h3>
            <div className="text-xs space-y-1.5 text-slate-700">
              <p><strong>Student:</strong> {c.student?.name} ({c.student?.email})</p>
              {c.studentProfile?.studentId && (
                <p><strong>Student ID:</strong> {c.studentProfile.studentId} • {c.studentProfile.program}</p>
              )}
              <p><strong>Primary Dept:</strong> {c.primaryDepartment?.name}</p>
              <p><strong>Assigned Staff:</strong> {c.assignedStaff?.name || 'Unassigned'}</p>
              {c.secondaryDepartments?.length > 0 && (
                <p>
                  <strong>Collaborating Teams:</strong>{' '}
                  {c.secondaryDepartments.map((d) => d.name).join(', ')}
                </p>
              )}
            </div>
          </div>

          {/* Related Cases & Unified Student Cases */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-emerald-600" /> Related & Linked Cases
            </h3>
            {relatedCases.length === 0 ? (
              <p className="text-xs text-slate-500">No linked cases yet.</p>
            ) : (
              <div className="space-y-2">
                {relatedCases.map((rel) => (
                  <Link
                    key={rel._id}
                    to={`/cases/${rel.linkedCase._id}`}
                    className="block p-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-navy-900">{rel.linkedCase.caseId}</span>
                      <StatusBadge status={rel.linkedCase.status} />
                    </div>
                    <p className="text-xs font-medium text-slate-800 mt-1">{rel.linkedCase.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {rel.linkedCase.primaryDepartment?.name} • {rel.relationshipType}
                    </p>
                  </Link>
                ))}
              </div>
            )}

            {isStaff && !c.isConfidential && linkableStudentCases.length > 0 && (
              <form onSubmit={handleLinkCase} className="pt-3 border-t border-slate-200 space-y-2">
                <p className="text-xs font-semibold text-slate-700">Link Another Case of This Student</p>
                <select
                  value={linkTargetId}
                  onChange={(e) => setLinkTargetId(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Select student case...</option>
                  {linkableStudentCases.map((sc) => (
                    <option key={sc._id} value={sc._id}>
                      {sc.caseId} — {sc.title.slice(0, 32)}
                    </option>
                  ))}
                </select>
                <input
                  value={linkNote}
                  onChange={(e) => setLinkNote(e.target.value)}
                  placeholder="Coordination note..."
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
                <button type="submit" className="w-full py-1.5 bg-navy-900 text-white text-xs font-semibold rounded-lg">
                  Link Related Case
                </button>
              </form>
            )}
          </div>

          {/* Staff Workflow Controls */}
          {isStaff && (
            <>
              <form onSubmit={handleUpdateCase} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-navy-900">Update Status & Resolution</h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                  <select
                    value={statusUpdate}
                    onChange={(e) => setStatusUpdate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {CASE_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Priority</label>
                  <select
                    value={priorityUpdate}
                    onChange={(e) => setPriorityUpdate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                {statusUpdate === 'Escalated' && (
                  <div>
                    <label className="block text-xs font-semibold text-red-700 mb-1">Escalation Reason</label>
                    <input
                      value={escalationReason}
                      onChange={(e) => setEscalationReason(e.target.value)}
                      placeholder="Why is this escalated?"
                      className="w-full px-2.5 py-1.5 text-xs border border-red-300 rounded-lg"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Resolution Notes</label>
                  <textarea
                    rows={2}
                    value={resolutionText}
                    onChange={(e) => setResolutionText(e.target.value)}
                    placeholder="Record actions & resolution details..."
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="flex-1 py-2 bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold rounded-lg">
                    Save Changes
                  </button>
                  {isHodOrPrincipal && (
                    <button
                      type="button"
                      onClick={handleApproveResolution}
                      className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                  )}
                </div>
              </form>

              {/* Assign Staff */}
              {['HOD', 'PRINCIPAL', 'ADMINISTRATION', 'COUNSELLOR'].includes(user.role) && (
                <form onSubmit={handleAssignStaff} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                  <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-600" /> Assign Case Owner
                  </h3>
                  <select
                    value={assignStaffId}
                    onChange={(e) => setAssignStaffId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">Select staff member...</option>
                    {staffList.map((st) => (
                      <option key={st._id} value={st._id}>
                        {st.name} ({st.role} - {st.department?.code || 'Central'})
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="w-full py-2 bg-navy-900 text-white text-xs font-semibold rounded-lg">
                    Assign Staff
                  </button>
                </form>
              )}

              {/* Cross-Dept Referral */}
              {!c.isConfidential && (
                <form onSubmit={handleRequestCollaboration} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                  <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
                    <GitMerge className="w-4 h-4 text-emerald-600" /> Request Department Assistance
                  </h3>
                  <select
                    value={collabDeptId}
                    onChange={(e) => setCollabDeptId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">Select collaborating department...</option>
                    {departments
                      .filter((d) => !d.isConfidentialUnit && d._id !== c.primaryDepartment?._id)
                      .map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.name} ({d.code})
                        </option>
                      ))}
                  </select>
                  <textarea
                    rows={2}
                    value={collabInstructions}
                    onChange={(e) => setCollabInstructions(e.target.value)}
                    placeholder="What assistance is needed from this department?"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <button type="submit" className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg">
                    Send Referral Request
                  </button>
                  {assignments.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 space-y-1.5">
                      <p className="text-[11px] font-semibold text-slate-500">Department Assignments:</p>
                      {assignments.map((a) => (
                        <div key={a._id} className="text-xs flex items-center justify-between text-slate-700">
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="w-3 h-3" /> {a.department?.name} ({a.roleInCase})
                          </span>
                          <span className="capitalize font-medium">{a.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </form>
              )}

              {/* Schedule Follow-Up */}
              <form onSubmit={handleScheduleFollowUp} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
                  <CalendarClock className="w-4 h-4 text-emerald-600" /> Schedule Follow-Up
                </h3>
                <input
                  required
                  value={followUpTopic}
                  onChange={(e) => setFollowUpTopic(e.target.value)}
                  placeholder="Follow-up topic..."
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
                <input
                  required
                  type="datetime-local"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
                <select
                  value={followUpMode}
                  onChange={(e) => setFollowUpMode(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="portal_response">Portal Response</option>
                  <option value="in_person">In-Person Meeting</option>
                  <option value="online">Online Call</option>
                  <option value="phone">Phone Call</option>
                </select>
                <button type="submit" className="w-full py-2 bg-navy-900 text-white text-xs font-semibold rounded-lg">
                  Schedule Follow-Up
                </button>
              </form>
            </>
          )}

          {/* Follow-ups list */}
          {followUps.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2">
              <h3 className="text-sm font-bold text-navy-900">Scheduled Follow-Ups</h3>
              {followUps.map((f) => (
                <div key={f._id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <p className="font-semibold text-slate-900">{f.topic}</p>
                  <p className="text-slate-500 mt-0.5">
                    {formatDateTime(f.scheduledFor)} • {f.mode} • <strong>{f.status}</strong>
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
