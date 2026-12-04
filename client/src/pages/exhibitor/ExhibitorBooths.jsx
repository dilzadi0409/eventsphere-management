import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus, Save, Trash2 } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import ExhibitorLayout from './ExhibitorLayout';
import FloorPlanGrid from '../../components/FloorPlanGrid';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function ExhibitorBooths() {
  const { user } = useAuth();
  const { socket, joinExpo, leaveExpo } = useSocket();
  const { addToast } = useToast();

  const [applications, setApplications] = useState([]);
  const [selectedExpoId, setSelectedExpoId] = useState('');
  const [booths, setBooths] = useState([]);
  const [selectedBooth, setSelectedBooth] = useState(null);
  const [neighbors, setNeighbors] = useState([]);
  const [loading, setLoading] = useState(true);

  const [productsInput, setProductsInput] = useState('');
  const [staffList, setStaffList] = useState([]);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    api
      .get('/exhibitor/applications?limit=20')
      .then((res) => {
        const apps = res.data.applications || [];
        setApplications(apps);
        const approved = apps.find((a) => a.status === 'approved') || apps[0];
        if (approved?.expo?._id) setSelectedExpoId(approved.expo._id);
      })
      .finally(() => setLoading(false));
  }, []);

  const loadFloor = useCallback(async () => {
    if (!selectedExpoId) return;
    const [bRes, nRes] = await Promise.all([
      api.get(`/expos/${selectedExpoId}/booths`),
      api.get(`/exhibitor/expos/${selectedExpoId}/neighbors`).catch(() => ({ data: { neighbors: [] } })),
    ]);
    const list = bRes.data.booths || [];
    setBooths(list);
    setNeighbors(nRes.data.neighbors || []);

    const mine = list.find((b) => (b.exhibitor?._id || b.exhibitor) === user?._id);
    if (mine) {
      setSelectedBooth(mine);
      setProductsInput((mine.productsShowcased || []).join(', '));
      setStaffList(mine.staffInfo || []);
      setNotes(mine.notes || '');
    }
  }, [selectedExpoId, user?._id]);

  useEffect(() => {
    loadFloor();
    if (selectedExpoId) joinExpo(selectedExpoId);
    return () => {
      if (selectedExpoId) leaveExpo(selectedExpoId);
    };
  }, [selectedExpoId, loadFloor, joinExpo, leaveExpo]);

  useEffect(() => {
    if (!socket) return undefined;
    socket.on('booth:updated', loadFloor);
    return () => socket.off('booth:updated', loadFloor);
  }, [socket, loadFloor]);

  const handleSelectBooth = (b) => {
    setSelectedBooth(b);
    if ((b.exhibitor?._id || b.exhibitor) === user?._id) {
      setProductsInput((b.productsShowcased || []).join(', '));
      setStaffList(b.staffInfo || []);
      setNotes(b.notes || '');
    }
  };

  const handleReserve = async (boothId) => {
    try {
      await api.post(`/exhibitor/expos/${selectedExpoId}/booths/${boothId}/reserve`);
      addToast('Booth reserved successfully!', 'success');
      loadFloor();
    } catch (err) {
      addToast(err.response?.data?.message || 'Reservation failed', 'error');
    }
  };

  const handleSaveBoothDetails = async (e) => {
    e.preventDefault();
    if (!selectedBooth) return;
    try {
      await api.put(`/exhibitor/booths/${selectedBooth._id}`, {
        productsShowcased: productsInput,
        staffInfo: staffList,
        notes,
      });
      addToast('Booth showcase details saved!', 'success');
      loadFloor();
    } catch (err) {
      addToast(err.response?.data?.message || 'Save failed', 'error');
    }
  };

  const activeApp = applications.find((a) => a.expo?._id === selectedExpoId);
  const isMyBooth =
    selectedBooth && (selectedBooth.exhibitor?._id || selectedBooth.exhibitor) === user?._id;

  return (
    <ExhibitorLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Floor Plan & Booth Management</h1>
            <p className="text-sm text-slate-600">
              Select an available booth (once approved) and manage your booth staff & products.
            </p>
          </div>
          {applications.length > 0 && (
            <select
              value={selectedExpoId}
              onChange={(e) => {
                setSelectedExpoId(e.target.value);
                setSelectedBooth(null);
              }}
              className="input-field w-64"
            >
              {applications.map((a) => (
                <option key={a._id} value={a.expo?._id}>
                  {a.expo?.title} ({a.status})
                </option>
              ))}
            </select>
          )}
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : applications.length === 0 ? (
          <div className="card p-8 text-center text-slate-500">
            Apply for an expo first to view and reserve booths on its floor plan.
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-slate-900">Expo Floor Plan</h2>
                  {activeApp && (
                    <span className="text-xs font-semibold capitalize px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                      Application: {activeApp.status}
                    </span>
                  )}
                </div>
                <FloorPlanGrid
                  booths={booths}
                  selectedBoothId={selectedBooth?._id}
                  highlightExhibitorId={user?._id}
                  onSelectBooth={handleSelectBooth}
                />
              </div>

              <div className="card p-6 space-y-3">
                <h2 className="font-bold text-slate-900">Neighboring Exhibitors ({neighbors.length})</h2>
                {neighbors.length === 0 ? (
                  <p className="text-sm text-slate-500">No neighboring exhibitors assigned yet.</p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {neighbors.map((n) => (
                      <div key={n._id} className="p-3 rounded-lg border border-slate-200 text-sm">
                        <p className="font-semibold text-slate-900">
                          {n.exhibitor?.companyName || n.exhibitor?.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          Booth {n.boothNumber} • {n.exhibitor?.category} • {n.exhibitor?.email}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="card p-6 space-y-4 h-fit">
              <h2 className="font-bold text-slate-900">
                {selectedBooth ? `Booth ${selectedBooth.boothNumber}` : 'Select a Booth'}
              </h2>
              {!selectedBooth ? (
                <p className="text-sm text-slate-500">Click a booth on the floor plan to reserve or edit it.</p>
              ) : isMyBooth ? (
                <form onSubmit={handleSaveBoothDetails} className="space-y-4">
                  <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> This is your assigned booth
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Products Showcased (comma-separated)
                    </label>
                    <input
                      value={productsInput}
                      onChange={(e) => setProductsInput(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-700">Booth Staff</label>
                      <button
                        type="button"
                        onClick={() => setStaffList([...staffList, { name: '', role: 'Representative', email: '' }])}
                        className="text-xs font-semibold text-indigo-600 inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Staff
                      </button>
                    </div>
                    {staffList.map((st, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                        <div className="flex gap-1.5">
                          <input
                            placeholder="Staff Name"
                            value={st.name}
                            onChange={(e) => {
                              const next = [...staffList];
                              next[idx].name = e.target.value;
                              setStaffList(next);
                            }}
                            className="input-field text-xs py-1"
                          />
                          <button
                            type="button"
                            onClick={() => setStaffList(staffList.filter((_, i) => i !== idx))}
                            className="text-rose-600 p-1"
                            aria-label="Remove staff"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          placeholder="Role (e.g. Demo Lead)"
                          value={st.role}
                          onChange={(e) => {
                            const next = [...staffList];
                            next[idx].role = e.target.value;
                            setStaffList(next);
                          }}
                          className="input-field text-xs py-1"
                        />
                      </div>
                    ))}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Booth Notes</label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <button type="submit" className="btn-primary w-full">
                    <Save className="w-4 h-4" /> Save Booth Details
                  </button>
                </form>
              ) : (
                <div className="space-y-3 text-sm">
                  <p>
                    Status: <strong className="capitalize">{selectedBooth.status}</strong>
                  </p>
                  <p>
                    Size: <strong className="capitalize">{selectedBooth.size}</strong> ({selectedBooth.dimensions})
                  </p>
                  <p>
                    Price: <strong>${selectedBooth.price}</strong>
                  </p>
                  {selectedBooth.status === 'available' && (
                    <button
                      type="button"
                      disabled={activeApp?.status !== 'approved'}
                      onClick={() => handleReserve(selectedBooth._id)}
                      className="btn-primary w-full"
                    >
                      {activeApp?.status === 'approved' ? 'Reserve This Booth' : 'Approval Required to Reserve'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ExhibitorLayout>
  );
}
