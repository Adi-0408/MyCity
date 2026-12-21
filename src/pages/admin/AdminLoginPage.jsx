import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Lock, Sparkles } from 'lucide-react';
import { useMyCityStore } from '../../data/store';

export function AdminLoginPage() {
  const { loginAdmin } = useMyCityStore();
  const [email, setEmail] = useState('admin@gmail.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/admin';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!password.trim()) {
      setError('Please enter your password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginAdmin(email, password);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      navigate(redirectTo, { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-app admin-login relative min-h-screen bg-[#070B14] text-slate-100 flex flex-col justify-center items-center p-4 sm:p-6 overflow-hidden">
      {/* Ambient glows */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none">
        <div
          className="absolute -top-32 -left-32 w-[520px] h-[520px] rounded-full opacity-35 blur-[130px]"
          style={{ background: 'radial-gradient(circle, #312E81 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-32 -right-32 w-[540px] h-[540px] rounded-full opacity-35 blur-[130px]"
          style={{ background: 'radial-gradient(circle, #B45309 0%, #F59E0B 45%, transparent 75%)' }}
        />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Left: Frosted Login Form */}
        <div className="glass-panel rounded-[24px] p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl coral-pill-glow flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <span className="font-heading font-bold text-lg text-white">apnocity</span>
              </div>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Landing Page</span>
              </Link>
            </div>

            <div>
              <h1 className="font-heading font-bold text-2xl text-white">Admin Sign In</h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Manage apnocity operations from one secure account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm"
                  autoComplete="username"
                  required
                />
              </div>

              <div>
                <label htmlFor="admin-pass" className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Password
                </label>
                <input
                  id="admin-pass"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm"
                  required
                />
              </div>

              {error && (
                <p role="alert" className="text-xs font-semibold text-rose-400">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full coral-pill-glow text-white font-bold text-sm flex items-center justify-center gap-2 hover:opacity-95 transition-opacity disabled:opacity-60"
              >
                <Lock className="w-4 h-4" />
                <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
              </button>
            </form>
          </div>

        </div>
      </div>
    </div>
  );
}
