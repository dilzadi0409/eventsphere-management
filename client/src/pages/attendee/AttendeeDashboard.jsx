import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Calendar, Ticket, XCircle } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import AttendeeLayout from './AttendeeLayout';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AttendeeDashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [registrations, setRegistrations] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [regRes, bmRes] = await Promise.all([
        api.get('/attendee/registrations?limit=50'),
        api.get('/attendee/bookmarks'),
      ]);
      setRegistrations((regRes.data.registrations || []).filter((r) => r.status === 'registered'));
      setBookmarks(bmRes.data.bookmarks || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCancel = async (id) => {
    try {
      await api.delete(`/attendee/registrations/${id}`);
      addToast('Registration cancelled', 'info');
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Cancel failed', 'error');
    }
  };

  return (
    <AttendeeLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
            <p className="text-sm text-slate-600">Manage your event passes, session seats, and bookmarked talks.</p>
          </div>
          <Link to="/expos" className="btn-primary">
            <Calendar className="w-4 h-4" /> Explore Expos
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            <section className="card p-6 space-y-4">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <Ticket className="w-5 h-5 text-indigo-600" />
                My Registrations ({registrations.length})
              </h2>
              {registrations.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No active registrations yet.{' '}
                  <Link to="/expos" className="text-indigo-600 font-semibold hover:underline">
                    Browse expos
                  </Link>
                </p>
              ) : (
                <div className="space-y-3">
                  {registrations.map((reg) => (
                    <div key={reg._id} className="p-4 rounded-xl border border-slate-200 flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <span className="text-[11px] uppercase font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                          {reg.type} Pass • {reg.ticketCode}
                        </span>
                        <p className="font-semibold text-slate-900">
                          {reg.type === 'session' ? reg.session?.title : reg.expo?.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {reg.expo?.title}
                          {reg.session?.startTime
                            ? ` • ${new Date(reg.session.startTime).toLocaleString()}`
                            : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCancel(reg._id)}
                        aria-label="Cancel registration"
                        className="text-slate-400 hover:text-rose-600 p-1"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="card p-6 space-y-4">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <Bookmark className="w-5 h-5 text-amber-500" />
                Bookmarked Sessions ({bookmarks.length})
              </h2>
              {bookmarks.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Bookmark sessions on any expo page to receive schedule reminders.
                </p>
              ) : (
                <div className="space-y-3">
                  {bookmarks.map((bm) => (
                    <div key={bm._id} className="p-4 rounded-xl border border-slate-200 space-y-1">
                      <p className="font-semibold text-slate-900">{bm.session?.title}</p>
                      <p className="text-xs text-slate-600">
                        {bm.expo?.title} • {bm.session?.location}
                      </p>
                      <p className="text-xs text-slate-500">
                        {bm.session?.startTime ? new Date(bm.session.startTime).toLocaleString() : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </AttendeeLayout>
  );
}
