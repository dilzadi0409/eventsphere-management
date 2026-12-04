import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ExhibitorLayout from './ExhibitorLayout';

export default function ExhibitorApply() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [expos, setExpos] = useState([]);
  const [form, setForm] = useState({
    expoId: '',
    companyName: user?.companyName || '',
    category: user?.category || '',
    description: user?.bio || '',
    productsServices: (user?.productsServices || []).join(', '),
    contactEmail: user?.email || '',
    contactPhone: user?.phone || '',
    website: user?.website || '',
    preferredBoothSize: 'medium',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [docFiles, setDocFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/expos?limit=50').then((res) => {
      const list = res.data.expos || [];
      setExpos(list);
      if (list.length > 0) {
        setForm((prev) => ({ ...prev, expoId: list[0]._id }));
      }
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (logoFile) fd.append('logo', logoFile);
      for (const file of docFiles) {
        fd.append('documents', file);
      }

      await api.post('/exhibitor/applications', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      addToast('Exhibitor application submitted!', 'success');
      navigate('/exhibitor');
    } catch (err) {
      addToast(err.response?.data?.message || 'Application submission failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ExhibitorLayout>
      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Apply to Exhibit at an Expo</h1>
          <p className="text-sm text-slate-600">
            Provide your company details, showcase products, and supporting documents.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          <div>
            <label htmlFor="app-expo" className="block text-sm font-medium text-slate-700 mb-1">
              Select Expo
            </label>
            <select
              id="app-expo"
              required
              value={form.expoId}
              onChange={(e) => setForm({ ...form, expoId: e.target.value })}
              className="input-field"
            >
              {expos.map((ex) => (
                <option key={ex._id} value={ex._id}>
                  {ex.title} ({new Date(ex.startDate).toLocaleDateString()})
                </option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="app-company" className="block text-sm font-medium text-slate-700 mb-1">
                Company Name
              </label>
              <input
                id="app-company"
                required
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="app-cat" className="block text-sm font-medium text-slate-700 mb-1">
                Industry Category
              </label>
              <input
                id="app-cat"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g. AI & Robotics, CleanTech"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label htmlFor="app-desc" className="block text-sm font-medium text-slate-700 mb-1">
              Company & Showcase Description
            </label>
            <textarea
              id="app-desc"
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field"
              placeholder="What will you demonstrate at your booth?"
            />
          </div>

          <div>
            <label htmlFor="app-products" className="block text-sm font-medium text-slate-700 mb-1">
              Products / Services (comma-separated)
            </label>
            <input
              id="app-products"
              value={form.productsServices}
              onChange={(e) => setForm({ ...form, productsServices: e.target.value })}
              placeholder="Smart Sensor, Edge Gateway, Analytics Cloud"
              className="input-field"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="app-email" className="block text-sm font-medium text-slate-700 mb-1">
                Contact Email
              </label>
              <input
                id="app-email"
                type="email"
                required
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="app-phone" className="block text-sm font-medium text-slate-700 mb-1">
                Contact Phone
              </label>
              <input
                id="app-phone"
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="app-size" className="block text-sm font-medium text-slate-700 mb-1">
                Preferred Booth Size
              </label>
              <select
                id="app-size"
                value={form.preferredBoothSize}
                onChange={(e) => setForm({ ...form, preferredBoothSize: e.target.value })}
                className="input-field"
              >
                <option value="small">Small (10x10 ft)</option>
                <option value="medium">Medium (15x15 ft)</option>
                <option value="large">Large (20x20 ft)</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label htmlFor="app-logo" className="block text-sm font-medium text-slate-700 mb-1">
                Company Logo (optional)
              </label>
              <input
                id="app-logo"
                type="file"
                accept="image/*"
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold"
              />
            </div>
            <div>
              <label htmlFor="app-docs" className="block text-sm font-medium text-slate-700 mb-1">
                Compliance / Brochure Docs (optional)
              </label>
              <input
                id="app-docs"
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.txt,image/*"
                onChange={(e) => setDocFiles(Array.from(e.target.files || []))}
                className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
            <Upload className="w-4 h-4" />
            {submitting ? 'Submitting Application...' : 'Submit Application'}
          </button>
        </form>
      </div>
    </ExhibitorLayout>
  );
}
