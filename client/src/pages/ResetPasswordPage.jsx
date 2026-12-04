import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await api.post(`/auth/reset-password/${token}`, { password });
      addToast('Password reset successful! Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Reset token invalid or expired.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main id="main-content" className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="card w-full max-w-md p-8 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Choose New Password</h1>
          <p className="text-sm text-slate-600 mt-1">Enter a new password for your EventSphere account.</p>
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="new-password" className="block text-sm font-medium text-slate-700 mb-1">
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="confirm-password" className="block text-sm font-medium text-slate-700 mb-1">
              Confirm New Password
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              minLength={6}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="input-field"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            <KeyRound className="w-4 h-4" />
            {submitting ? 'Resetting...' : 'Update Password'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600">
          <Link to="/login" className="text-indigo-600 hover:underline">
            Return to login
          </Link>
        </p>
      </div>
    </main>
  );
}
