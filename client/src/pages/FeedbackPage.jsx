import { useEffect, useState } from 'react';
import { MessageSquarePlus } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';

export default function FeedbackPage() {
  const { addToast } = useToast();
  const [expos, setExpos] = useState([]);
  const [myFeedback, setMyFeedback] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    expoId: '',
    category: 'suggestion',
    subject: '',
    message: '',
    rating: 5,
  });

  const loadData = async (targetPage = page) => {
    setLoading(true);
    try {
      const [fbRes, exRes] = await Promise.all([
        api.get(`/feedback/mine?page=${targetPage}&limit=5`),
        api.get('/expos?limit=50'),
      ]);
      setMyFeedback(fbRes.data.feedback || []);
      setPagination(fbRes.data.pagination);
      setExpos(exRes.data.expos || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/feedback', {
        ...form,
        expoId: form.expoId || null,
        rating: Number(form.rating),
      });
      addToast('Feedback submitted. Thank you!', 'success');
      setForm({ expoId: '', category: 'suggestion', subject: '', message: '', rating: 5 });
      loadData(1);
    } catch (err) {
      addToast(err.response?.data?.message || 'Submission failed', 'error');
    }
  };

  return (
    <main id="main-content" className="max-w-5xl mx-auto px-4 sm:px-6 py-8 grid lg:grid-cols-2 gap-8">
      <section className="card p-6 space-y-4 h-fit">
        <div className="flex items-center gap-2">
          <MessageSquarePlus className="w-5 h-5 text-indigo-600" />
          <h1 className="text-xl font-bold text-slate-900">Feedback & Support</h1>
        </div>
        <p className="text-sm text-slate-600">
          Share product suggestions, report issues, or contact event support.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fb-category" className="block text-sm font-medium text-slate-700 mb-1">
              Category
            </label>
            <select
              id="fb-category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field"
            >
              <option value="suggestion">Suggestion</option>
              <option value="support">Support Request</option>
              <option value="bug">Bug / Issue</option>
              <option value="general">General Feedback</option>
            </select>
          </div>

          <div>
            <label htmlFor="fb-expo" className="block text-sm font-medium text-slate-700 mb-1">
              Related Expo (optional)
            </label>
            <select
              id="fb-expo"
              value={form.expoId}
              onChange={(e) => setForm({ ...form, expoId: e.target.value })}
              className="input-field"
            >
              <option value="">General Platform</option>
              {expos.map((ex) => (
                <option key={ex._id} value={ex._id}>
                  {ex.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="fb-subject" className="block text-sm font-medium text-slate-700 mb-1">
              Subject
            </label>
            <input
              id="fb-subject"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="input-field"
              placeholder="Brief summary"
            />
          </div>

          <div>
            <label htmlFor="fb-rating" className="block text-sm font-medium text-slate-700 mb-1">
              Rating (1 to 5)
            </label>
            <select
              id="fb-rating"
              value={form.rating}
              onChange={(e) => setForm({ ...form, rating: e.target.value })}
              className="input-field"
            >
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>
                  {r} Star{r > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="fb-msg" className="block text-sm font-medium text-slate-700 mb-1">
              Message
            </label>
            <textarea
              id="fb-msg"
              rows={4}
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="input-field"
              placeholder="Describe your feedback or issue..."
            />
          </div>

          <button type="submit" className="btn-primary w-full">
            Submit Feedback
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Your Previous Submissions</h2>
        {loading ? (
          <LoadingSpinner />
        ) : myFeedback.length === 0 ? (
          <div className="card p-8 text-center text-slate-500">You have not submitted any feedback yet.</div>
        ) : (
          <div className="space-y-3">
            {myFeedback.map((fb) => (
              <article key={fb._id} className="card p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {fb.category}
                  </span>
                  <span
                    className={`text-xs font-semibold capitalize px-2 py-0.5 rounded ${
                      fb.status === 'resolved'
                        ? 'bg-emerald-50 text-emerald-700'
                        : fb.status === 'in_progress'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-indigo-50 text-indigo-700'
                    }`}
                  >
                    {fb.status.replace('_', ' ')}
                  </span>
                </div>
                <h3 className="font-semibold text-slate-900">{fb.subject}</h3>
                <p className="text-sm text-slate-600">{fb.message}</p>
                {fb.adminResponse && (
                  <div className="p-3 rounded-lg bg-indigo-50 text-xs text-indigo-900">
                    <strong>Admin Response:</strong> {fb.adminResponse}
                  </div>
                )}
              </article>
            ))}
            <Pagination pagination={pagination} onPageChange={setPage} />
          </div>
        )}
      </section>
    </main>
  );
}
