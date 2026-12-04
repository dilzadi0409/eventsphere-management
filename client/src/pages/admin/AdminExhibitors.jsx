import { useCallback, useEffect, useState } from 'react';
import { Check, FileText, X } from 'lucide-react';
import api, { resolveAssetUrl } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import AdminLayout from './AdminLayout';
import Pagination from '../../components/Pagination';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';

export default function AdminExhibitors() {
  const { addToast } = useToast();
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [reviewingApp, setReviewingApp] = useState(null);
  const [availableBooths, setAvailableBooths] = useState([]);
  const [selectedBoothId, setSelectedBoothId] = useState('');
  const [adminNotes, setAdminNotes] = useState('');

  const loadApplications = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 10 });
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/admin/applications?${params.toString()}`);
      setApplications(res.data.applications || []);
      setPagination(res.data.pagination);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const openApproveModal = async (app) => {
    setReviewingApp(app);
    setAdminNotes(app.adminNotes || '');
    setSelectedBoothId(app.assignedBooth?._id || '');
    try {
      const res = await api.get(`/expos/${app.expo._id}/booths`);
      const booths = (res.data.booths || []).filter(
        (b) => b.status === 'available' || b._id === app.assignedBooth?._id
      );
      setAvailableBooths(booths);
    } catch {
      setAvailableBooths([]);
    }
  };

  const handleReview = async (status) => {
    if (!reviewingApp) return;
    try {
      await api.put(`/admin/applications/${reviewingApp._id}/review`, {
        status,
        adminNotes,
        ...(status === 'approved' && selectedBoothId ? { boothId: selectedBoothId } : {}),
      });
      addToast(`Application ${status}!`, 'success');
      setReviewingApp(null);
      loadApplications();
    } catch (err) {
      addToast(err.response?.data?.message || 'Review failed', 'error');
    }
  };

  const handleQuickReject = async (appId) => {
    try {
      await api.put(`/admin/applications/${appId}/review`, {
        status: 'rejected',
        adminNotes: 'Application rejected by organizer.',
      });
      addToast('Application rejected', 'info');
      loadApplications();
    } catch (err) {
      addToast(err.response?.data?.message || 'Action failed', 'error');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Exhibitor Applications</h1>
            <p className="text-sm text-slate-600">Review registrations, inspect uploaded documents, and assign booths.</p>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter applications by status"
            className="input-field w-44"
          >
            <option value="">All Applications</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : applications.length === 0 ? (
          <div className="card p-8 text-center text-slate-500">No applications found.</div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <article key={app._id} className="card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">{app.companyName}</h2>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                        app.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : app.status === 'rejected'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {app.status}
                    </span>
                    <span className="text-xs text-slate-500">
                      Expo: <strong>{app.expo?.title}</strong>
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">{app.description}</p>
                  <p className="text-xs text-slate-500">
                    Category: {app.category} • Contact: {app.contactEmail} • Preferred Booth: {app.preferredBoothSize}
                    {app.assignedBooth && (
                      <span className="ml-2 text-indigo-700 font-semibold">
                        • Assigned Booth: {app.assignedBooth.boothNumber}
                      </span>
                    )}
                  </p>
                  {app.documents?.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {app.documents.map((doc) => (
                        <a
                          key={doc.filename}
                          href={resolveAssetUrl(doc.url)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline bg-indigo-50 px-2 py-0.5 rounded"
                        >
                          <FileText className="w-3 h-3" /> {doc.originalName}
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openApproveModal(app)}
                    className="btn-primary text-xs px-3 py-2"
                  >
                    <Check className="w-4 h-4" />
                    {app.status === 'approved' ? 'Manage Booth' : 'Approve & Assign'}
                  </button>
                  {app.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => handleQuickReject(app._id)}
                      className="btn-danger text-xs px-3 py-2"
                    >
                      <X className="w-4 h-4" /> Reject
                    </button>
                  )}
                </div>
              </article>
            ))}
            <Pagination pagination={pagination} onPageChange={setPage} />
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(reviewingApp)}
        onClose={() => setReviewingApp(null)}
        title={`Review: ${reviewingApp?.companyName || ''}`}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Assign Booth (optional)
            </label>
            <select
              value={selectedBoothId}
              onChange={(e) => setSelectedBoothId(e.target.value)}
              className="input-field"
            >
              <option value="">-- Let exhibitor choose later --</option>
              {availableBooths.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.boothNumber} ({b.size} — ${b.price})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Admin Notes</label>
            <textarea
              rows={3}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              className="input-field"
              placeholder="Optional feedback or instructions..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => handleReview('rejected')} className="btn-danger">
              Reject
            </button>
            <button type="button" onClick={() => handleReview('approved')} className="btn-primary">
              Approve Application
            </button>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  );
}
