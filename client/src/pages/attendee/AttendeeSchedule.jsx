import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Clock, MapPin, Trash2 } from 'lucide-react';
import api from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import AttendeeLayout from './AttendeeLayout';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function AttendeeSchedule() {
  const { addToast } = useToast();
  const [bookmarks, setBookmarks] = useState([]);
  const [sessionRegs, setSessionRegs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSchedule = async () => {
    try {
      const [bmRes, regRes] = await Promise.all([
        api.get('/attendee/bookmarks'),
        api.get('/attendee/registrations?type=session&limit=50'),
      ]);
      setBookmarks(bmRes.data.bookmarks || []);
      setSessionRegs((regRes.data.registrations || []).filter((r) => r.status === 'registered'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchedule();
  }, []);

  const removeBookmark = async (sessionId) => {
    await api.post(`/attendee/sessions/${sessionId}/bookmark`);
    addToast('Bookmark removed', 'info');
    loadSchedule();
  };

  return (
    <AttendeeLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Personal Schedule</h1>
          <p className="text-sm text-slate-600">Registered sessions and bookmarked reminders.</p>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="space-y-6">
            <section className="card p-6 space-y-4">
              <h2 className="font-bold text-slate-900">Registered Sessions ({sessionRegs.length})</h2>
              {sessionRegs.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No sessions registered yet.{' '}
                  <Link to="/expos" className="text-indigo-600 font-semibold hover:underline">
                    Browse expo schedules
                  </Link>
                </p>
              ) : (
                <div className="space-y-3">
                  {sessionRegs.map((reg) => (
                    <div key={reg._id} className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-4">
                      <div className="space-y-1">
                        <p className="font-semibold text-slate-900">{reg.session?.title}</p>
                        <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {reg.session?.startTime ? new Date(reg.session.startTime).toLocaleString() : ''}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {reg.session?.location}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded bg-emerald-50 text-emerald-700">
                        {reg.ticketCode}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="card p-6 space-y-4">
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-amber-500" />
                Bookmarked Reminders ({bookmarks.length})
              </h2>
              {bookmarks.length === 0 ? (
                <p className="text-sm text-slate-500">No bookmarked sessions.</p>
              ) : (
                <div className="space-y-3">
                  {bookmarks.map((bm) => (
                    <div key={bm._id} className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-4">
                      <div className="space-y-1">
                        <p className="font-semibold text-slate-900">{bm.session?.title}</p>
                        <p className="text-xs text-slate-500">
                          {bm.expo?.title} • {bm.session?.location} •{' '}
                          {bm.session?.startTime ? new Date(bm.session.startTime).toLocaleString() : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeBookmark(bm.session?._id)}
                        aria-label="Remove bookmark"
                        className="text-slate-400 hover:text-rose-600 p-1.5"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
