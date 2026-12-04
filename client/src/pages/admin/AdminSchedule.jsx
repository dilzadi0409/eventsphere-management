import { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import AdminLayout from './AdminLayout';
import Modal from '../../components/Modal';
import LoadingSpinner from '../../components/LoadingSpinner';

const EMPTY_SESSION = {
  title: '',
  topic: '',
  description: '',
  speakerName: '',
  speakerTitle: '',
  location: '',
  startTime: '',
  endTime: '',
  category: 'keynote',
  capacity: 100,
};

export default function AdminSchedule() {
  const { addToast } = useToast();
  const [expos, setExpos] = useState([]);
  const [selectedExpoId, setSelectedExpoId] = useState('');
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_SESSION);

  useEffect(() => {
    api
      .get('/expos?limit=50')
      .then((res) => {
        const list = res.data.expos || [];
        setExpos(list);
        if (list.length > 0) setSelectedExpoId(list[0]._id);
      })
      .finally(() => setLoading(false));
  }, []);

  const loadSessions = useCallback(async () => {
    if (!selectedExpoId) return;
    const res = await api.get(`/expos/${selectedExpoId}/sessions?limit=50`);
    setSessions(res.data.sessions || []);
  }, [selectedExpoId]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_SESSION);
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditingId(s._id);
    setForm({
      title: s.title,
      topic: s.topic,
      description: s.description || '',
      speakerName: s.speaker?.name || '',
      speakerTitle: s.speaker?.title || '',
      location: s.location,
      startTime: s.startTime ? new Date(s.startTime).toISOString().slice(0, 16) : '',
      endTime: s.endTime ? new Date(s.endTime).toISOString().slice(0, 16) : '',
      category: s.category || 'keynote',
      capacity: s.capacity || 100,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      title: form.title,
      topic: form.topic,
      description: form.description,
      speaker: { name: form.speakerName, title: form.speakerTitle },
      location: form.location,
      startTime: new Date(form.startTime).toISOString(),
      endTime: new Date(form.endTime).toISOString(),
      category: form.category,
      capacity: Number(form.capacity),
    };
    try {
      if (editingId) {
        await api.put(`/admin/sessions/${editingId}`, payload);
        addToast('Session updated and attendees notified!', 'success');
      } else {
        await api.post(`/admin/expos/${selectedExpoId}/sessions`, payload);
        addToast('Session created!', 'success');
      }
      setModalOpen(false);
      loadSessions();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save session', 'error');
    }
  };

  const handleDelete = async (sessionId) => {
    if (!window.confirm('Delete this session?')) return;
    try {
      await api.delete(`/admin/sessions/${sessionId}`);
      addToast('Session deleted', 'success');
      loadSessions();
    } catch (err) {
      addToast(err.response?.data?.message || 'Delete failed', 'error');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Schedule Management</h1>
            <p className="text-sm text-slate-600">Create and update sessions, speakers, time slots, and rooms.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={selectedExpoId}
              onChange={(e) => setSelectedExpoId(e.target.value)}
              aria-label="Select expo"
              className="input-field w-64"
            >
              {expos.map((ex) => (
                <option key={ex._id} value={ex._id}>
                  {ex.title}
                </option>
              ))}
            </select>
            {selectedExpoId && (
              <button type="button" onClick={openCreate} className="btn-primary">
                <Plus className="w-4 h-4" /> Add Session
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : sessions.length === 0 ? (
          <div className="card p-8 text-center text-slate-500">No sessions created for this expo yet.</div>
        ) : (
          <div className="space-y-3">
            {sessions.map((s) => (
              <article key={s._id} className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-xs font-semibold uppercase">
                      {s.category}
                    </span>
                    <span className="text-xs text-slate-500">{s.topic}</span>
                  </div>
                  <h2 className="font-bold text-slate-900">{s.title}</h2>
                  <p className="text-xs text-slate-600">
                    Speaker: <strong>{s.speaker?.name}</strong> • {s.location} •{' '}
                    {new Date(s.startTime).toLocaleString()} – {new Date(s.endTime).toLocaleTimeString()} •{' '}
                    {s.registeredCount}/{s.capacity} seats
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={() => openEdit(s)} className="btn-secondary text-xs px-3 py-1.5">
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button type="button" onClick={() => handleDelete(s._id)} className="btn-danger text-xs px-3 py-1.5">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Session' : 'Create Session'}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Session Title</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Topic</label>
              <input
                required
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field"
              >
                <option value="keynote">Keynote</option>
                <option value="workshop">Workshop</option>
                <option value="panel">Panel</option>
                <option value="demo">Demo</option>
                <option value="networking">Networking</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Speaker Name</label>
              <input
                required
                value={form.speakerName}
                onChange={(e) => setForm({ ...form, speakerName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Speaker Title</label>
              <input
                value={form.speakerTitle}
                onChange={(e) => setForm({ ...form, speakerTitle: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Room / Location</label>
              <input
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Capacity</label>
              <input
                type="number"
                min={1}
                required
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Start Time</label>
              <input
                type="datetime-local"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">End Time</label>
              <input
                type="datetime-local"
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingId ? 'Save Changes' : 'Create Session'}
            </button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
