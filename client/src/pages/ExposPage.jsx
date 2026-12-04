import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Search } from 'lucide-react';
import api from '../api/axios';
import LoadingSpinner from '../components/LoadingSpinner';
import Pagination from '../components/Pagination';

export default function ExposPage() {
  const [expos, setExpos] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadExpos = async (targetPage = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: targetPage, limit: 9 });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      const res = await api.get(`/expos?${params.toString()}`);
      setExpos(res.data.expos || []);
      setPagination(res.data.pagination);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpos(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadExpos(1);
  };

  return (
    <main id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Expos & Trade Shows</h1>
          <p className="text-sm text-slate-600 mt-1">
            Discover upcoming events, explore interactive floor plans, and register for sessions.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, theme, city..."
              aria-label="Search expos"
              className="input-field pl-9 w-64"
            />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="input-field w-40"
          >
            <option value="">All Statuses</option>
            <option value="upcoming">Upcoming</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
          </select>
          <button type="submit" className="btn-primary">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading expos..." />
      ) : expos.length === 0 ? (
        <div className="card p-10 text-center text-slate-500">
          No expos match your criteria.
        </div>
      ) : (
        <>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {expos.map((expo) => (
              <article key={expo._id} className="card p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 capitalize">
                      {expo.status}
                    </span>
                    <span className="text-xs font-medium text-slate-500 truncate">{expo.theme}</span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">{expo.title}</h2>
                  <p className="text-sm text-slate-600 line-clamp-3">{expo.description}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-indigo-500 shrink-0" />
                    {new Date(expo.startDate).toLocaleDateString()} – {new Date(expo.endDate).toLocaleDateString()}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span>{expo.location}</span>
                  </p>
                  <Link to={`/expos/${expo._id}`} className="btn-primary w-full mt-3">
                    Open Event Hub
                  </Link>
                </div>
              </article>
            ))}
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </main>
  );
}
