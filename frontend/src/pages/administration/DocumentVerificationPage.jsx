import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileCheck2, CheckCircle2, XCircle, Download } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import { formatDateTime } from '../../utils/formatters';

export default function DocumentVerificationPage() {
  const toast = useToast();
  const [docs, setDocs] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/documents/verification', { params: filter ? { verificationStatus: filter } : {} })
      .then((res) => setDocs(res.data.documents || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [filter]);

  const handleVerify = async (id, verificationStatus) => {
    try {
      await api.patch(`/documents/${id}/verify`, { verificationStatus });
      toast.success(`Document marked ${verificationStatus}.`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed.');
    }
  };

  const handleDownload = async (doc) => {
    try {
      const resp = await api.get(`/documents/${doc._id}/download`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([resp.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalName;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Download failed.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading submitted documents..." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 flex items-center gap-2">
            <FileCheck2 className="w-6 h-6 text-emerald-600" />
            Document Verification Queue
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Verify student certificates, fee receipts, and supporting records.
          </p>
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">All Documents</option>
          <option value="pending">Pending Verification</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {docs.length === 0 ? (
        <EmptyState
          title="No documents in this queue"
          description="Uploaded student supporting documents will appear here for administrative verification."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 shadow-sm">
          {docs.map((doc) => (
            <div key={doc._id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <Link to={`/cases/${doc.case?._id}`} className="font-mono font-bold text-navy-900 hover:underline">
                    {doc.case?.caseId}
                  </Link>
                  <span
                    className={`px-2 py-0.5 rounded font-semibold uppercase ${
                      doc.verificationStatus === 'verified'
                        ? 'bg-emerald-50 text-emerald-700'
                        : doc.verificationStatus === 'rejected'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {doc.verificationStatus}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-1">{doc.originalName}</p>
                <p className="text-xs text-slate-500">
                  Student: {doc.case?.student?.name || doc.uploadedBy?.name} • Uploaded {formatDateTime(doc.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownload(doc)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" /> View
                </button>
                {doc.verificationStatus !== 'verified' && (
                  <button
                    onClick={() => handleVerify(doc._id, 'verified')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verify
                  </button>
                )}
                {doc.verificationStatus !== 'rejected' && (
                  <button
                    onClick={() => handleVerify(doc._id, 'rejected')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
