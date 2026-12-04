import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, FilePlus2, Grid3X3, XCircle } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import ExhibitorLayout from './ExhibitorLayout';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function ExhibitorDashboard() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [applications, setApplications] = useState([]);
  const [booths, setBooths] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [appRes, boothRes] = await Promise.all([
        api.get('/exhibitor/applications?limit=20'),
        api.get('/exhibitor/booths'),
      ]);
      setApplications(appRes.data.applications || []);
      setBooths(boothRes.data.booths || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!socket) return undefined;
    socket.on('application:updated', loadData);
    socket.on('booth:updated', loadData);
    return () => {
      socket.off('application:updated', loadData);
      socket.off('booth:updated', loadData);
    };
  }, [socket]);

  return (
    <ExhibitorLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome, {user?.companyName || user?.name}
            </h1>
            <p className="text-sm text-slate-600">Track your expo applications, booth reservations, and inquiries.</p>
          </div>
          <div className="flex gap-2">
            <Link to="/exhibitor/apply" className="btn-primary">
              <FilePlus2 className="w-4 h-4" /> Apply for Expo
            </Link>
            <Link to="/exhibitor/booths" className="btn-secondary">
              <Grid3X3 className="w-4 h-4" /> Manage Booths
            </Link>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            <section className="card p-6 space-y-4">
              <h2 className="font-bold text-slate-900">My Expo Applications ({applications.length})</h2>
              {applications.length === 0 ? (
                <p className="text-sm text-slate-500">
                  You haven&apos;t applied to any expos yet.{' '}
                  <Link to="/exhibitor/apply" className="text-indigo-600 font-semibold hover:underline">
                    Submit an application
                  </Link>
                  .
                </p>
              ) : (
                <div className="space-y-3">
                  {applications.map((app) => (
                    <div key={app._id} className="p-4 rounded-xl border border-slate-200 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-slate-900">{app.expo?.title}</p>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                            app.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-700'
                              : app.status === 'rejected'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {app.status === 'approved' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : app.status === 'rejected' ? (
                            <XCircle className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          {app.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Category: {app.category} • Booth:{' '}
                        {app.assignedBooth ? app.assignedBooth.boothNumber : 'Not assigned yet'}
                      </p>
                      {app.adminNotes && (
                        <p className="text-xs text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded">
                          Organizer Note: {app.adminNotes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="card p-6 space-y-4">
              <h2 className="font-bold text-slate-900">My Assigned Booths ({booths.length})</h2>
              {booths.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Once your application is approved, reserve an available booth on the{' '}
                  <Link to="/exhibitor/booths" className="text-indigo-600 font-semibold hover:underline">
                    Floor Plan
                  </Link>
                  .
                </p>
              ) : (
                <div className="space-y-3">
                  {booths.map((b) => (
                    <div key={b._id} className="p-4 rounded-xl border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-indigo-700">Booth {b.boothNumber}</span>
                        <span className="text-xs capitalize px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold">
                          {b.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{b.expo?.title}</p>
                      <p className="text-xs text-slate-500">
                        {b.size} ({b.dimensions}) • {b.staffInfo?.length || 0} staff listed
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </ExhibitorLayout>
  );
}
