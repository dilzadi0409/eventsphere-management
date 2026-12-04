import { useEffect, useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import AdminLayout from './AdminLayout';
import Modal from '../../components/Modal';
import Pagination from '../../components/Pagination';
import LoadingSpinner from '../../components/LoadingSpinner';

const EMPTY_EXPO = {
  title: '',
  description: '',
  theme: '',
  location: '',
  startDate: '',
  endDate: '',
  status: 'upcoming',
  floorPlanRows: 3,
  floorPlanCols: 4,
  capacity: 1000,
};

export default function AdminExpos() {
  const { addToast } = useToast();
  const [expos, setExpos] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_EXPO);

  const loadExpos = async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await api.get(`/expos?page=${targetPage}&limit=8`);
      setExpos(res.data.expos || []);
      setPagination(res.data.pagination);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpos(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_EXPO);
    setModalOpen(true);
  };

  const openEdit = (expo) => {
    setEditingId(expo._id);
    setForm({
      title: expo.title,
      description: expo.description,
      theme: expo.theme || '',
      location: expo.location,
      startDate: expo.startDate ? expo.startDate.slice(0, 10) : '',
      endDate: expo.endDate ? expo.endDate.slice(0, 10) : '',
      status: expo.status || 'upcoming',
      floorPlanRows: expo.floorPlanRows || 3,
      floorPlanCols: expo.floorPlanCols || 4,
      capacity: expo.capacity || 1000,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        floorPlanRows: Number(form.floorPlanRows),
        floorPlanCols: Number(form.floorPlanCols),
        capacity: Number(form.capacity),
      };
      if (editingId) {
        await api.put(`/admin/expos/${editingId}`, payload);
        addToast('Expo updated!', 'success');
      } else {
        await api.post('/admin/expos', payload);
        addToast('Expo created!', 'success');
      }
      setModalOpen(false);
      loadExpos(1);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save expo', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expo and all its booths, sessions, and registrations?')) return;
    try {
      await api.delete(`/admin/expos/${id}`);
      addToast('Expo deleted', 'success');
      loadExpos(page);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete expo', 'error');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Expo Management</h1>
            <p className="text-sm text-slate-600">Create, update, and manage trade show events.</p>
          </div>
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus className="w-4 h-4" /> Create Expo
          </button>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : expos.length === 0 ? (
          <div className="card p-8 text-center text-slate-500">No expos yet. Create your first expo above.</div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Title & Theme</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expos.map((expo) => (
                  <tr key={expo._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{expo.title}</p>
                      <p className="text-xs text-slate-500">{expo.theme}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{expo.location}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {new Date(expo.startDate).toLocaleDateString()} – {new Date(expo.endDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 capitalize">
                        {expo.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => openEdit(expo)}
                        aria-label={`Edit ${expo.title}`}
                        className="btn-secondary px-2.5 py-1.5 text-xs"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(expo._id)}
                        aria-label={`Delete ${expo.title}`}
                        className="btn-danger px-2.5 py-1.5 text-xs"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-4 pb-4">
              <Pagination pagination={pagination} onPageChange={setPage} />
            </div>
          </div>
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Expo' : 'Create Expo'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="expo-title" className="block text-sm font-medium text-slate-700 mb-1">
              Title
            </label>
            <input
              id="expo-title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field"
              placeholder="Global AI Expo 2026"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="expo-theme" className="block text-sm font-medium text-slate-700 mb-1">
                Theme
              </label>
              <input
                id="expo-theme"
                value={form.theme}
                onChange={(e) => setForm({ ...form, theme: e.target.value })}
                className="input-field"
                placeholder="Future Tech"
              />
            </div>
            <div>
              <label htmlFor="expo-status" className="block text-sm font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                id="expo-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="input-field"
              >
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="expo-location" className="block text-sm font-medium text-slate-700 mb-1">
              Location
            </label>
            <input
              id="expo-location"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="input-field"
              placeholder="Convention Center, New York"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="expo-start" className="block text-sm font-medium text-slate-700 mb-1">
                Start Date
              </label>
              <input
                id="expo-start"
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="expo-end" className="block text-sm font-medium text-slate-700 mb-1">
                End Date
              </label>
              <input
                id="expo-end"
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="expo-rows" className="block text-xs font-medium text-slate-700 mb-1">
                Grid Rows
              </label>
              <input
                id="expo-rows"
                type="number"
                min={1}
                max={20}
                value={form.floorPlanRows}
                onChange={(e) => setForm({ ...form, floorPlanRows: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="expo-cols" className="block text-xs font-medium text-slate-700 mb-1">
                Grid Cols
              </label>
              <input
                id="expo-cols"
                type="number"
                min={1}
                max={20}
                value={form.floorPlanCols}
                onChange={(e) => setForm({ ...form, floorPlanCols: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="expo-cap" className="block text-xs font-medium text-slate-700 mb-1">
                Capacity
              </label>
              <input
                id="expo-cap"
                type="number"
                min={10}
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label htmlFor="expo-desc" className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              id="expo-desc"
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingId ? 'Save Changes' : 'Create Expo'}
            </button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
