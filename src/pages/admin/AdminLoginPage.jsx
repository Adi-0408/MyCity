import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Lock, Eye, EyeOff } from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import apnocityLogo from '../../assets/apnocity-logo.png';

export function AdminLoginPage() {
  const { loginAdmin } = useMyCityStore();
  const [email, setEmail] = useState('admin@gmail.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="admin-app admin-login relative min-h-screen bg-[#0B051A] text-slate-100 flex flex-col justify-center items-center p-4 sm:p-6 overflow-hidden">
      {/* Ambient glows */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none">
        <div
          className="absolute -top-32 -left-32 w-[520px] h-[520px] rounded-full opacity-40 blur-[130px]"
          style={{ background: 'radial-gradient(circle, #7C3AED 0%, #3B0B8C 50%, transparent 72%)' }}
        />
        <div
          className="absolute -bottom-32 -right-32 w-[540px] h-[540px] rounded-full opacity-35 blur-[130px]"
          style={{ background: 'radial-gradient(circle, #FF2E93 0%, #FF9E00 45%, transparent 75%)' }}
        />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Left: Frosted Login Form */}
        <div className="glass-panel rounded-[24px] p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src={apnocityLogo}
                  alt="apnocity"
                  className="w-10 h-10 rounded-[12px] object-cover shrink-0 shadow-[0_8px_24px_-6px_rgba(217,70,239,0.55)] ring-1 ring-white/15"
                />
                <span className="font-heading font-bold text-lg text-white">
                  Apno
                  <span className="bg-gradient-to-r from-[#FF9E00] via-[#FF2E93] to-[#A855F7] bg-clip-text text-transparent">
                    city
                  </span>
                </span>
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
                <div className="relative">
                  <input
                    id="admin-pass"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-3.5 pr-11 py-2.5 rounded-xl glass-input text-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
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
