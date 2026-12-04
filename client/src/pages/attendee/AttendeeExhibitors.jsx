import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, MapPin, MessageSquare, Search } from 'lucide-react';
import api, { resolveAssetUrl } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import AttendeeLayout from './AttendeeLayout';
import Pagination from '../../components/Pagination';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';

export default function AttendeeExhibitors() {
  const { addToast } = useToast();
  const [exhibitors, setExhibitors] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('');
  const [product, setProduct] = useState('');
  const [loading, setLoading] = useState(true);

  const [inquiryTarget, setInquiryTarget] = useState(null);
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');

  const loadExhibitors = useCallback(async (targetPage = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: targetPage, limit: 9 });
      if (keyword) params.set('keyword', keyword);
      if (category) params.set('category', category);
      if (product) params.set('product', product);
      const res = await api.get(`/attendee/exhibitors?${params.toString()}`);
      setExhibitors(res.data.exhibitors || []);
      setPagination(res.data.pagination);
    } finally {
      setLoading(false);
    }
  }, [page, keyword, category, product]);

  useEffect(() => {
    loadExhibitors(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadExhibitors(1);
  };

  const handleSendInquiry = async (e) => {
    e.preventDefault();
    try {
      await api.post('/messages', {
        receiverId: inquiryTarget.exhibitor?._id,
        expoId: inquiryTarget.expo?._id,
        subject: subject || 'Attendee Inquiry',
        content,
        channel: 'inquiry',
      });
      addToast('Inquiry sent!', 'success');
      setInquiryTarget(null);
      setSubject('');
      setContent('');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to send inquiry', 'error');
    }
  };

  return (
    <AttendeeLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Exhibitor Directory</h1>
          <p className="text-sm text-slate-600">Search exhibitors by category, product, or keyword and locate their booths.</p>
        </div>

        <form onSubmit={handleSearch} className="card p-4 grid sm:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Keyword..."
              className="input-field pl-9"
            />
          </div>
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category (e.g. CleanTech)"
            className="input-field"
          />
          <input
            type="text"
            value={product}
            onChange={(e) => setProduct(e.target.value)}
            placeholder="Product / service..."
            className="input-field"
          />
          <button type="submit" className="btn-primary">
            Filter Exhibitors
          </button>
        </form>

        {loading ? (
          <LoadingSpinner />
        ) : exhibitors.length === 0 ? (
          <div className="card p-8 text-center text-slate-500">No exhibitors match your search criteria.</div>
        ) : (
          <>
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
              {exhibitors.map((ex) => (
                <article key={ex._id} className="card p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-3">
                      {ex.logoUrl || ex.exhibitor?.logoUrl ? (
                        <img
                          src={resolveAssetUrl(ex.logoUrl || ex.exhibitor?.logoUrl)}
                          alt={ex.companyName}
                          className="w-11 h-11 rounded-lg object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                          <Building2 className="w-5 h-5" />
                        </div>
                      )}
                      <div>
                        <h2 className="font-bold text-slate-900">{ex.companyName}</h2>
                        <p className="text-xs font-medium text-indigo-600">{ex.category}</p>
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 line-clamp-3">{ex.description}</p>
                    {ex.productsServices?.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {ex.productsServices.map((p) => (
                          <span key={p} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs">
                            {p}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="truncate">{ex.expo?.title}</span>
                      {ex.assignedBooth && (
                        <Link
                          to={`/expos/${ex.expo?._id}`}
                          className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline shrink-0"
                        >
                          <MapPin className="w-3.5 h-3.5" /> Booth {ex.assignedBooth.boothNumber}
                        </Link>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setInquiryTarget(ex)}
                      className="btn-secondary w-full text-xs py-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Send Inquiry
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <Modal
        isOpen={Boolean(inquiryTarget)}
        onClose={() => setInquiryTarget(null)}
        title={`Inquiry to ${inquiryTarget?.companyName || ''}`}
      >
        <form onSubmit={handleSendInquiry} className="space-y-4">
          <input
            required
            placeholder="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="input-field"
          />
          <textarea
            rows={4}
            required
            placeholder="Write your question or appointment request..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="input-field"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setInquiryTarget(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Send Inquiry
            </button>
          </div>
        </form>
      </Modal>
    </AttendeeLayout>
  );
}
