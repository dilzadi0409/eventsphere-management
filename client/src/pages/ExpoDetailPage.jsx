import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bookmark,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquare,
  Search,
  Users,
} from 'lucide-react';
import api, { resolveAssetUrl } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import FloorPlanGrid from '../components/FloorPlanGrid';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';

export default function ExpoDetailPage() {
  const { id } = useParams();
  const { isAuthenticated, user } = useAuth();
  const { socket, joinExpo, leaveExpo } = useSocket();
  const { addToast } = useToast();

  const [expo, setExpo] = useState(null);
  const [stats, setStats] = useState(null);
  const [booths, setBooths] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [exhibitors, setExhibitors] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [myBookmarks, setMyBookmarks] = useState([]);
  const [activeTab, setActiveTab] = useState('schedule');
  const [loading, setLoading] = useState(true);

  const [sessionFilter, setSessionFilter] = useState('');
  const [exKeyword, setExKeyword] = useState('');
  const [exCategory, setExCategory] = useState('');
  const [selectedBooth, setSelectedBooth] = useState(null);
  const [highlightExhibitorId, setHighlightExhibitorId] = useState(null);

  const [inquiryTarget, setInquiryTarget] = useState(null);
  const [inquirySubject, setInquirySubject] = useState('');
  const [inquiryMessage, setInquiryMessage] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [expoRes, boothsRes, sessionsRes, exRes] = await Promise.all([
        api.get(`/expos/${id}`),
        api.get(`/expos/${id}/booths`),
        api.get(`/expos/${id}/sessions?limit=50`),
        api.get(`/expos/${id}/exhibitors?limit=50`),
      ]);
      setExpo(expoRes.data.expo);
      setStats(expoRes.data.stats);
      setBooths(boothsRes.data.booths || []);
      setSessions(sessionsRes.data.sessions || []);
      setExhibitors(exRes.data.exhibitors || []);

      if (isAuthenticated) {
        const [regRes, bmRes] = await Promise.all([
          api.get('/attendee/registrations?limit=100'),
          api.get('/attendee/bookmarks'),
        ]);
        setMyRegistrations(regRes.data.registrations || []);
        setMyBookmarks(bmRes.data.bookmarks || []);
      }
    } catch {
      addToast('Failed to load expo details', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated, addToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    joinExpo(id);
    return () => leaveExpo(id);
  }, [id, joinExpo, leaveExpo]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleRefresh = () => {
      loadAll();
    };
    socket.on('booth:updated', handleRefresh);
    socket.on('booth:grid_generated', handleRefresh);
    socket.on('schedule:updated', handleRefresh);
    socket.on('expo:updated', handleRefresh);
    return () => {
      socket.off('booth:updated', handleRefresh);
      socket.off('booth:grid_generated', handleRefresh);
      socket.off('schedule:updated', handleRefresh);
      socket.off('expo:updated', handleRefresh);
    };
  }, [socket, loadAll]);

  const isRegisteredForExpo = myRegistrations.some(
    (r) => r.type === 'expo' && r.status === 'registered' && (r.expo?._id || r.expo) === id
  );

  const registeredSessionIds = new Set(
    myRegistrations
      .filter((r) => r.type === 'session' && r.status === 'registered')
      .map((r) => r.session?._id || r.session)
  );

  const bookmarkedSessionIds = new Set(
    myBookmarks.map((b) => b.session?._id || b.session)
  );

  const handleRegisterExpo = async () => {
    try {
      await api.post(`/attendee/expos/${id}/register`);
      addToast('Registered for expo!', 'success');
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Registration failed', 'error');
    }
  };

  const handleRegisterSession = async (sessionId) => {
    try {
      await api.post(`/attendee/sessions/${sessionId}/register`);
      addToast('Registered for session!', 'success');
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Session registration failed', 'error');
    }
  };

  const handleToggleBookmark = async (sessionId) => {
    try {
      const res = await api.post(`/attendee/sessions/${sessionId}/bookmark`);
      addToast(res.data.bookmarked ? 'Session bookmarked & reminder set' : 'Bookmark removed', 'success');
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Bookmark failed', 'error');
    }
  };

  const handleSelectBooth = async (booth) => {
    setSelectedBooth(booth);
    try {
      await api.post(`/expos/${id}/booths/${booth._id}/visit`);
    } catch {
      // non-blocking analytics call
    }
  };

  const handleSendInquiry = async (e) => {
    e.preventDefault();
    if (!inquiryTarget) return;
    try {
      await api.post('/messages', {
        receiverId: inquiryTarget.exhibitor?._id || inquiryTarget._id,
        expoId: id,
        subject: inquirySubject || `Inquiry regarding ${expo.title}`,
        content: inquiryMessage,
        channel: 'inquiry',
      });
      addToast('Inquiry sent to exhibitor!', 'success');
      setInquiryTarget(null);
      setInquirySubject('');
      setInquiryMessage('');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to send inquiry', 'error');
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading event hub..." />;
  if (!expo) {
    return (
      <main id="main-content" className="max-w-4xl mx-auto p-8 text-center">
        <p className="text-slate-600">Expo not found.</p>
        <Link to="/expos" className="btn-primary mt-4">
          Back to Expos
        </Link>
      </main>
    );
  }

  const filteredSessions = sessions.filter((s) => {
    if (!sessionFilter) return true;
    const q = sessionFilter.toLowerCase();
    return (
      s.title.toLowerCase().includes(q) ||
      s.topic.toLowerCase().includes(q) ||
      s.speaker?.name?.toLowerCase().includes(q)
    );
  });

  const filteredExhibitors = exhibitors.filter((ex) => {
    const matchCat = !exCategory || ex.category.toLowerCase().includes(exCategory.toLowerCase());
    if (!exKeyword) return matchCat;
    const q = exKeyword.toLowerCase();
    const matchKw =
      ex.companyName.toLowerCase().includes(q) ||
      ex.description.toLowerCase().includes(q) ||
      ex.productsServices?.some((p) => p.toLowerCase().includes(q));
    return matchCat && matchKw;
  });

  return (
    <main id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <section className="card p-6 sm:p-8 bg-gradient-to-r from-indigo-900 to-slate-900 text-white border-0">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/30 border border-indigo-400/40 capitalize">
                {expo.status}
              </span>
              <span className="text-xs text-indigo-200">{expo.theme}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold">{expo.title}</h1>
            <p className="text-sm sm:text-base text-indigo-100/90">{expo.description}</p>
            <div className="flex flex-wrap gap-4 text-xs sm:text-sm text-indigo-200 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {new Date(expo.startDate).toLocaleDateString()} – {new Date(expo.endDate).toLocaleDateString()}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                {expo.location}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
            {isAuthenticated ? (
              isRegisteredForExpo ? (
                <span className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-100 text-sm font-semibold">
                  <CheckCircle2 className="w-4 h-4" /> Registered for Expo
                </span>
              ) : (
                <button type="button" onClick={handleRegisterExpo} className="btn-primary bg-indigo-500 hover:bg-indigo-400 py-2.5">
                  Register for Expo
                </button>
              )
            ) : (
              <Link to="/login" className="btn-primary bg-indigo-500 hover:bg-indigo-400 py-2.5">
                Sign In to Register
              </Link>
            )}
            {user?.role === 'exhibitor' && (
              <Link to="/exhibitor/apply" className="btn-secondary bg-white/10 text-white border-white/25 hover:bg-white/20">
                Apply as Exhibitor
              </Link>
            )}
          </div>
        </div>

        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-white/15">
            <div className="bg-white/10 rounded-lg p-3">
              <p className="text-xs text-indigo-200">Total Booths</p>
              <p className="text-xl font-bold">{stats.boothsCount}</p>
            </div>
            <div className="bg-white/10 rounded-lg p-3">
              <p className="text-xs text-indigo-200">Available Booths</p>
              <p className="text-xl font-bold">{stats.availableBoothsCount}</p>
            </div>
            <div className="bg-white/10 rounded-lg p-3">
              <p className="text-xs text-indigo-200">Sessions</p>
              <p className="text-xl font-bold">{stats.sessionsCount}</p>
            </div>
            <div className="bg-white/10 rounded-lg p-3">
              <p className="text-xs text-indigo-200">Exhibitors</p>
              <p className="text-xl font-bold">{stats.exhibitorsCount}</p>
            </div>
          </div>
        )}
      </section>

      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto" role="tablist">
        {[
          { key: 'schedule', label: `Schedule (${sessions.length})` },
          { key: 'floorplan', label: `Interactive Floor Plan (${booths.length})` },
          { key: 'exhibitors', label: `Exhibitors (${exhibitors.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            role="tab"
            type="button"
            aria-selected={activeTab === tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
              activeTab === tab.key
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'schedule' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <h2 className="text-xl font-bold text-slate-900">Event Schedule & Workshops</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="search"
                value={sessionFilter}
                onChange={(e) => setSessionFilter(e.target.value)}
                placeholder="Filter sessions or speakers..."
                className="input-field pl-9 w-64"
              />
            </div>
          </div>

          {filteredSessions.length === 0 ? (
            <div className="card p-8 text-center text-slate-500">No sessions scheduled yet.</div>
          ) : (
            <div className="space-y-3">
              {filteredSessions.map((session) => {
                const isReg = registeredSessionIds.has(session._id);
                const isBm = bookmarkedSessionIds.has(session._id);
                return (
                  <article key={session._id} className="card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-xs font-semibold uppercase">
                          {session.category}
                        </span>
                        <span className="text-xs font-medium text-slate-500">{session.topic}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{session.title}</h3>
                      <p className="text-sm text-slate-600">{session.description}</p>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {session.speaker?.name}
                          {session.speaker?.title ? ` — ${session.speaker.title}` : ''}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {session.location}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {new Date(session.startTime).toLocaleString()}
                        </span>
                        <span>
                          Seats: {session.registeredCount}/{session.capacity}
                        </span>
                      </div>
                    </div>

                    {isAuthenticated && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleBookmark(session._id)}
                          aria-label={isBm ? 'Remove bookmark' : 'Bookmark session'}
                          className={`btn-secondary px-3 ${
                            isBm ? 'bg-amber-50 border-amber-300 text-amber-800' : ''
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${isBm ? 'fill-amber-500 text-amber-500' : ''}`} />
                          {isBm ? 'Bookmarked' : 'Bookmark'}
                        </button>
                        {isReg ? (
                          <span className="px-3 py-2 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                            Seat Reserved
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRegisterSession(session._id)}
                            disabled={session.registeredCount >= session.capacity}
                            className="btn-primary"
                          >
                            {session.registeredCount >= session.capacity ? 'Full' : 'Register'}
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'floorplan' && (
        <section className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-900">Live Expo Floor Plan</h2>
            <p className="text-xs text-slate-500">Click any booth to inspect exhibitor details, products, and staff.</p>
            <FloorPlanGrid
              booths={booths}
              cols={expo.floorPlanCols || 4}
              selectedBoothId={selectedBooth?._id}
              highlightExhibitorId={highlightExhibitorId}
              onSelectBooth={handleSelectBooth}
            />
          </div>

          <div className="card p-6 space-y-4 h-fit">
            <h3 className="text-lg font-bold text-slate-900">Booth Inspector</h3>
            {selectedBooth ? (
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xl font-bold text-indigo-700">{selectedBooth.boothNumber}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-slate-100 text-slate-800">
                    {selectedBooth.status}
                  </span>
                </div>
                <p className="text-slate-600">
                  Size: <strong className="capitalize">{selectedBooth.size}</strong> ({selectedBooth.dimensions})
                </p>
                <p className="text-slate-600">
                  Zone: <strong>{selectedBooth.position?.zone || 'Main Hall'}</strong> • Price:{' '}
                  <strong>${selectedBooth.price}</strong>
                </p>
                {selectedBooth.exhibitor ? (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-indigo-600" />
                      {selectedBooth.exhibitor.companyName || selectedBooth.exhibitor.name}
                    </p>
                    <p className="text-xs text-slate-500">{selectedBooth.exhibitor.category}</p>
                    {selectedBooth.productsShowcased?.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-slate-700 mb-1">Products / Services:</p>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedBooth.productsShowcased.map((p) => (
                            <span key={p} className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-xs">
                              {p}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {isAuthenticated && selectedBooth.exhibitor._id !== user?._id && (
                      <button
                        type="button"
                        onClick={() => setInquiryTarget(selectedBooth.exhibitor)}
                        className="btn-primary w-full mt-2"
                      >
                        <MessageSquare className="w-4 h-4" />
                        Message Exhibitor
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                    This booth is currently unallocated.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Select a booth on the grid to view details.</p>
            )}
          </div>
        </section>
      )}

      {activeTab === 'exhibitors' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">Participating Exhibitors</h2>
            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                value={exKeyword}
                onChange={(e) => setExKeyword(e.target.value)}
                placeholder="Search company or product..."
                className="input-field w-56"
              />
              <input
                type="text"
                value={exCategory}
                onChange={(e) => setExCategory(e.target.value)}
                placeholder="Filter category..."
                className="input-field w-44"
              />
            </div>
          </div>

          {filteredExhibitors.length === 0 ? (
            <div className="card p-8 text-center text-slate-500">No approved exhibitors match your filter.</div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredExhibitors.map((item) => (
                <article key={item._id} className="card p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-3">
                      {item.logoUrl || item.exhibitor?.logoUrl ? (
                        <img
                          src={resolveAssetUrl(item.logoUrl || item.exhibitor?.logoUrl)}
                          alt={item.companyName}
                          className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                          <Building2 className="w-6 h-6" />
                        </div>
                      )}
                      <div>
                        <h3 className="font-bold text-slate-900">{item.companyName}</h3>
                        <p className="text-xs font-medium text-indigo-600">{item.category}</p>
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 line-clamp-3">{item.description}</p>
                    {item.productsServices?.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {item.productsServices.map((prod) => (
                          <span key={prod} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs">
                            {prod}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    {item.assignedBooth ? (
                      <button
                        type="button"
                        onClick={() => {
                          setHighlightExhibitorId(item.exhibitor?._id);
                          setActiveTab('floorplan');
                        }}
                        className="text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        Booth {item.assignedBooth.boothNumber} (View Map)
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">Booth pending</span>
                    )}
                    {isAuthenticated && item.exhibitor?._id !== user?._id && (
                      <button
                        type="button"
                        onClick={() => setInquiryTarget(item)}
                        className="btn-secondary text-xs px-3 py-1.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Inquire
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <Modal
        isOpen={Boolean(inquiryTarget)}
        onClose={() => setInquiryTarget(null)}
        title={`Message ${inquiryTarget?.companyName || inquiryTarget?.name || 'Exhibitor'}`}
      >
        <form onSubmit={handleSendInquiry} className="space-y-4">
          <div>
            <label htmlFor="inq-subj" className="block text-sm font-medium text-slate-700 mb-1">
              Subject
            </label>
            <input
              id="inq-subj"
              required
              value={inquirySubject}
              onChange={(e) => setInquirySubject(e.target.value)}
              placeholder="Demo or product inquiry"
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="inq-msg" className="block text-sm font-medium text-slate-700 mb-1">
              Message
            </label>
            <textarea
              id="inq-msg"
              rows={4}
              required
              value={inquiryMessage}
              onChange={(e) => setInquiryMessage(e.target.value)}
              placeholder="Ask about products, schedule a booth meeting..."
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setInquiryTarget(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Send Message
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
