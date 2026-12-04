import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import AdminLayout from './AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';

const PIE_COLORS = ['#10b981', '#f59e0b', '#4f46e5', '#94a3b8'];

export default function AdminAnalytics() {
  const { socket } = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    try {
      const res = await api.get('/analytics/overview');
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  useEffect(() => {
    if (!socket) return undefined;
    socket.on('analytics:booth_visit', loadAnalytics);
    socket.on('booth:updated', loadAnalytics);
    socket.on('schedule:updated', loadAnalytics);
    return () => {
      socket.off('analytics:booth_visit', loadAnalytics);
      socket.off('booth:updated', loadAnalytics);
      socket.off('schedule:updated', loadAnalytics);
    };
  }, [socket]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Real-Time Analytics & Reporting</h1>
          <p className="text-sm text-slate-600">
            Live attendee engagement, booth traffic, and session popularity charts.
          </p>
        </div>

        {loading || !data ? (
          <LoadingSpinner label="Crunching live metrics..." />
        ) : (
          <div className="grid lg:grid-cols-2 gap-6">
            <section className="card p-6 space-y-4">
              <h2 className="font-bold text-slate-900">Session Popularity (Registrations & Bookmarks)</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.sessionPopularity}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="registered" name="Registered" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="bookmarks" name="Bookmarks" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="card p-6 space-y-4">
              <h2 className="font-bold text-slate-900">Booth Traffic (Profile & Map Visits)</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.boothTraffic}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="visits" name="Booth Visits" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="card p-6 space-y-4">
              <h2 className="font-bold text-slate-900">Attendee Engagement by Expo</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.attendeeEngagement}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="expoRegistrations" name="Expo Regs" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="sessionRegistrations" name="Session Regs" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="bookmarks" name="Bookmarks" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="card p-6 space-y-4">
              <h2 className="font-bold text-slate-900">Booth Allocation Breakdown</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.charts.boothStatusDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={95}
                      label
                    >
                      {data.charts.boothStatusDistribution.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
