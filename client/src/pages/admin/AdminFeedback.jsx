import { useCallback, useEffect, useState } from 'react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import AdminLayout from './AdminLayout';
import Pagination from '../../components/Pagination';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminFeedback() {
  const { addToast } = useToast();
  const [feedbackList, setFeedbackList] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [responses, setResponses] = useState({});

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 10 });
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/feedback?${params.toString()}`);
      setFeedbackList(res.data.feedback || []);
      setPagination(res.data.pagination);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  const handleUpdate = async (id, status) => {
    try {
      await api.put(`/feedback/${id}`, {
        status,
        adminResponse: responses[id] || '',
      });
      addToast('Feedback updated', 'success');
      loadFeedback();
    } catch (err) {
      addToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Feedback & Support Queue</h1>
            <p className="text-sm text-slate-600">Review user suggestions, bug reports, and support requests.</p>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-field w-44"
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : feedbackList.length === 0 ? (
          <div className="card p-8 text-center text-slate-500">No feedback entries found.</div>
        ) : (
          <div className="space-y-4">
            {feedbackList.map((fb) => (
              <article key={fb._id} className="card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700 mr-2">
                      {fb.category}
                    </span>
                    <span className="text-xs text-slate-500">
                      From: <strong>{fb.user?.name}</strong> ({fb.user?.role}) • Rating: {fb.rating}/5
                    </span>
                  </div>
                  <span className="text-xs font-semibold capitalize px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                    {fb.status.replace('_', ' ')}
                  </span>
                </div>
                <h2 className="font-bold text-slate-900">{fb.subject}</h2>
                <p className="text-sm text-slate-600">{fb.message}</p>

                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100">
                  <input
                    type="text"
                    placeholder="Write admin response..."
                    value={responses[fb._id] ?? fb.adminResponse ?? ''}
                    onChange={(e) => setResponses({ ...responses, [fb._id]: e.target.value })}
                    className="input-field flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdate(fb._id, 'in_progress')}
                    className="btn-secondary text-xs"
                  >
                    Mark In Progress
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdate(fb._id, 'resolved')}
                    className="btn-primary text-xs"
                  >
                    Resolve
                  </button>
                </div>
              </article>
            ))}
            <Pagination pagination={pagination} onPageChange={setPage} />
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
