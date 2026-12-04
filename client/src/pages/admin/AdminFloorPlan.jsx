import { useCallback, useEffect, useState } from 'react';
import { Grid3X3, Plus, Trash2 } from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { useSocket } from '../../context/SocketContext';
import AdminLayout from './AdminLayout';
import FloorPlanGrid from '../../components/FloorPlanGrid';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AdminFloorPlan() {
  const { addToast } = useToast();
  const { socket, joinExpo, leaveExpo } = useSocket();
  const [expos, setExpos] = useState([]);
  const [selectedExpoId, setSelectedExpoId] = useState('');
  const [booths, setBooths] = useState([]);
  const [exhibitors, setExhibitors] = useState([]);
  const [selectedBooth, setSelectedBooth] = useState(null);
  const [loading, setLoading] = useState(true);

  const [newBooth, setNewBooth] = useState({
    boothNumber: '',
    size: 'medium',
    dimensions: '15x15 ft',
    price: 1200,
    row: 1,
    col: 1,
    zone: 'Main Hall',
  });

  const [allocStatus, setAllocStatus] = useState('available');
  const [allocExhibitorId, setAllocExhibitorId] = useState('');

  useEffect(() => {
    Promise.all([api.get('/expos?limit=50'), api.get('/admin/users?role=exhibitor&limit=100')])
      .then(([exRes, uRes]) => {
        const list = exRes.data.expos || [];
        setExpos(list);
        if (list.length > 0) setSelectedExpoId(list[0]._id);
        setExhibitors(uRes.data.users || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const loadBooths = useCallback(async () => {
    if (!selectedExpoId) return;
    const res = await api.get(`/expos/${selectedExpoId}/booths`);
    setBooths(res.data.booths || []);
  }, [selectedExpoId]);

  useEffect(() => {
    loadBooths();
    if (selectedExpoId) joinExpo(selectedExpoId);
    return () => {
      if (selectedExpoId) leaveExpo(selectedExpoId);
    };
  }, [selectedExpoId, loadBooths, joinExpo, leaveExpo]);

  useEffect(() => {
    if (!socket) return undefined;
    socket.on('booth:updated', loadBooths);
    socket.on('booth:grid_generated', loadBooths);
    socket.on('booth:deleted', loadBooths);
    return () => {
      socket.off('booth:updated', loadBooths);
      socket.off('booth:grid_generated', loadBooths);
      socket.off('booth:deleted', loadBooths);
    };
  }, [socket, loadBooths]);

  const handleSelectBooth = (booth) => {
    setSelectedBooth(booth);
    setAllocStatus(booth.status);
    setAllocExhibitorId(booth.exhibitor?._id || '');
  };

  const handleAddBooth = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/admin/expos/${selectedExpoId}/booths`, {
        boothNumber: newBooth.boothNumber,
        size: newBooth.size,
        dimensions: newBooth.dimensions,
        price: Number(newBooth.price),
        position: {
          row: Number(newBooth.row),
          col: Number(newBooth.col),
          zone: newBooth.zone,
        },
      });
      addToast(`Booth ${newBooth.boothNumber} created!`, 'success');
      setNewBooth({ ...newBooth, boothNumber: '' });
      loadBooths();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to create booth', 'error');
    }
  };

  const handleGenerateGrid = async () => {
    try {
      const res = await api.post(`/admin/expos/${selectedExpoId}/booths/generate`, {
        rows: 3,
        cols: 4,
        basePrice: 800,
      });
      addToast(`Generated ${res.data.createdCount} booths!`, 'success');
      loadBooths();
    } catch (err) {
      addToast(err.response?.data?.message || 'Grid generation failed', 'error');
    }
  };

  const handleUpdateAllocation = async (e) => {
    e.preventDefault();
    if (!selectedBooth) return;
    try {
      await api.put(`/admin/booths/${selectedBooth._id}`, {
        status: allocStatus,
        exhibitorId: allocExhibitorId || null,
      });
      addToast(`Booth ${selectedBooth.boothNumber} updated!`, 'success');
      loadBooths();
    } catch (err) {
      addToast(err.response?.data?.message || 'Allocation failed', 'error');
    }
  };

  const handleDeleteBooth = async (boothId) => {
    try {
      await api.delete(`/admin/booths/${boothId}`);
      addToast('Booth deleted', 'success');
      setSelectedBooth(null);
      loadBooths();
    } catch (err) {
      addToast(err.response?.data?.message || 'Delete failed', 'error');
    }
  };

  const currentExpo = expos.find((e) => e._id === selectedExpoId);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Floor Plan & Booth Allocation</h1>
            <p className="text-sm text-slate-600">Create booths and allocate spaces to exhibitors in real time.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedExpoId}
              onChange={(e) => {
                setSelectedExpoId(e.target.value);
                setSelectedBooth(null);
              }}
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
              <button type="button" onClick={handleGenerateGrid} className="btn-secondary">
                <Grid3X3 className="w-4 h-4" /> Auto-Generate 3x4 Grid
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 card p-6 space-y-4">
              <h2 className="font-bold text-slate-900">Interactive Floor Grid</h2>
              <FloorPlanGrid
                booths={booths}
                cols={currentExpo?.floorPlanCols || 4}
                selectedBoothId={selectedBooth?._id}
                onSelectBooth={handleSelectBooth}
              />
            </div>

            <div className="space-y-6">
              {selectedBooth && (
                <form onSubmit={handleUpdateAllocation} className="card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900">Allocate Booth {selectedBooth.boothNumber}</h3>
                    <button
                      type="button"
                      onClick={() => handleDeleteBooth(selectedBooth._id)}
                      aria-label="Delete booth"
                      className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                    <select
                      value={allocStatus}
                      onChange={(e) => setAllocStatus(e.target.value)}
                      className="input-field"
                    >
                      <option value="available">Available</option>
                      <option value="reserved">Reserved</option>
                      <option value="occupied">Occupied</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Assign Exhibitor</label>
                    <select
                      value={allocExhibitorId}
                      onChange={(e) => setAllocExhibitorId(e.target.value)}
                      className="input-field"
                    >
                      <option value="">-- Unassigned --</option>
                      {exhibitors.map((ex) => (
                        <option key={ex._id} value={ex._id}>
                          {ex.companyName || ex.name} ({ex.email})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className="btn-primary w-full">
                    Save Booth Allocation
                  </button>
                </form>
              )}

              <form onSubmit={handleAddBooth} className="card p-5 space-y-3">
                <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-indigo-600" /> Add Single Booth
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder="Booth # (e.g. D401)"
                    value={newBooth.boothNumber}
                    onChange={(e) => setNewBooth({ ...newBooth, boothNumber: e.target.value })}
                    className="input-field"
                  />
                  <select
                    value={newBooth.size}
                    onChange={(e) => setNewBooth({ ...newBooth, size: e.target.value })}
                    className="input-field"
                  >
                    <option value="small">Small</option>
                    <option value="medium">Medium</option>
                    <option value="large">Large</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    required
                    placeholder="Price ($)"
                    value={newBooth.price}
                    onChange={(e) => setNewBooth({ ...newBooth, price: e.target.value })}
                    className="input-field"
                  />
                  <input
                    placeholder="Zone"
                    value={newBooth.zone}
                    onChange={(e) => setNewBooth({ ...newBooth, zone: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={1}
                    placeholder="Row"
                    value={newBooth.row}
                    onChange={(e) => setNewBooth({ ...newBooth, row: e.target.value })}
                    className="input-field"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="Col"
                    value={newBooth.col}
                    onChange={(e) => setNewBooth({ ...newBooth, col: e.target.value })}
                    className="input-field"
                  />
                </div>
                <button type="submit" className="btn-primary w-full">
                  Create Booth
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
