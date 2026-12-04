import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Building2, Calendar, ClipboardList, Users } from 'lucide-react';
import api from '../../api/axios';
import AdminLayout from './AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useSocket } from '../../context/SocketContext';

export default function AdminDashboard() {
  const { socket } = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = async () => {
    try {
      const res = await api.get('/analytics/overview');
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    if (!socket) return undefined;
    socket.on('analytics:booth_visit', loadOverview);
    socket.on('booth:updated', loadOverview);
    socket.on('schedule:updated', loadOverview);
    return () => {
      socket.off('analytics:booth_visit', loadOverview);
      socket.off('booth:updated', loadOverview);
      socket.off('schedule:updated', loadOverview);
    };
  }, [socket]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Organizer Dashboard</h1>
            <p className="text-sm text-slate-600">Real-time overview of your expos, booths, and registrations.</p>
          </div>
          <Link to="/admin/expos" className="btn-primary">
            + Create New Expo
          </Link>
        </div>

        {loading || !data ? (
          <LoadingSpinner label="Loading KPIs..." />
        ) : (
          <>
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                { label: 'Total Expos', value: data.kpis.totalExpos, icon: Calendar, color: 'text-indigo-600 bg-indigo-50' },
                { label: 'Active Registrations', value: data.kpis.totalRegistrations, icon: Users, color: 'text-emerald-600 bg-emerald-50' },
                { label: 'Booth Occupancy', value: `${data.kpis.occupancyRate}%`, sub: `${data.kpis.allocatedBooths}/${data.kpis.totalBooths} booths`, icon: Building2, color: 'text-amber-600 bg-amber-50' },
                { label: 'Pending Apps', value: data.kpis.applicationStats.pending, sub: `${data.kpis.openFeedback} open support tickets`, icon: ClipboardList, color: 'text-rose-600 bg-rose-50' },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="card p-5 flex items-start justify-between">
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{stat.label}</p>
                      <p className="text-2xl font-bold text-slate-900 mt-1">{stat.value}</p>
                      {stat.sub && <p className="text-xs text-slate-500 mt-1">{stat.sub}</p>}
                    </div>
                    <div className={`p-2.5 rounded-xl ${stat.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="card p-6 space-y-3">
                <h2 className="font-bold text-slate-900">Quick Operations</h2>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <Link to="/admin/expos" className="p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 font-medium">
                    Manage Expos
                  </Link>
                  <Link to="/admin/floor-plan" className="p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 font-medium">
                    Allocate Booths
                  </Link>
                  <Link to="/admin/exhibitors" className="p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 font-medium">
                    Review Exhibitors ({data.kpis.applicationStats.pending})
                  </Link>
                  <Link to="/admin/schedule" className="p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 font-medium">
                    Update Schedule
                  </Link>
                </div>
              </div>

              <div className="card p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-slate-900">User Breakdown</h2>
                  <Link to="/admin/analytics" className="text-xs font-semibold text-indigo-600 inline-flex items-center gap-1 hover:underline">
                    <BarChart3 className="w-3.5 h-3.5" /> Full Analytics
                  </Link>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-600">Attendees</span>
                    <span className="font-semibold">{data.kpis.roleCounts.attendee}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-600">Exhibitors</span>
                    <span className="font-semibold">{data.kpis.roleCounts.exhibitor}</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-600">Admins / Organizers</span>
                    <span className="font-semibold">{data.kpis.roleCounts.admin}</span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
