import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Lock, Eye, EyeOff } from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import apnocityLogo from '../../assets/apnocity-logo.png';
import sangliHeritage from '../../assets/sangli-heritage.jpg';

export function AdminLoginPage() {
  const { loginAdmin, loginAdminWithGoogle } = useMyCityStore();
  const [email, setEmail] = useState('admin@gmail.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/admin';

  const handleGoogleLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await loginAdminWithGoogle();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      navigate(redirectTo, { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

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
    <div className="admin-app admin-login relative min-h-screen bg-[#f7f4f7] text-[#2b1e28] flex flex-col justify-center items-center p-4 sm:p-6 overflow-hidden">
      {/* Subtle heritage bridge watermark across the bottom */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed bottom-0 inset-x-0 h-56 sm:h-72 overflow-hidden opacity-45"
      >
        <img
          src={sangliHeritage}
          alt=""
          className="w-full h-full object-cover object-bottom mix-blend-multiply"
          style={{
            maskImage: 'linear-gradient(to top, rgba(0,0,0,0.9) 25%, rgba(0,0,0,0.35) 70%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.9) 25%, rgba(0,0,0,0.35) 70%, transparent 100%)',
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="bg-white border border-[#e3dae4] rounded-[24px] shadow-[0_20px_50px_-20px_rgba(46,10,36,0.16)] p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={apnocityLogo}
                  alt="apnocity"
                  className="w-10 h-10 rounded-[12px] object-cover shrink-0 shadow-[0_6px_16px_-6px_rgba(238,98,68,0.45)]"
                />
                <div>
                  <p className="font-editorial font-bold text-xl leading-tight text-[#2e0a24]">Apnocity</p>
                  <p className="text-[9.5px] font-semibold tracking-[0.14em] uppercase text-[#6e5c6c]">
                    Admin Portal
                  </p>
                </div>
              </div>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5e4d5c] hover:text-[#2e0a24] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Landing Page</span>
              </Link>
            </div>

            <div className="border-t border-[#eee7ef] pt-5">
              <h1 className="font-editorial font-bold text-[28px] leading-tight text-[#2e0a24]">
                Admin Sign In
              </h1>
              <p className="text-xs sm:text-sm text-[#665564] mt-1">
                Manage apnocity operations from one secure account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-xs font-bold text-[#3d293a] mb-1.5">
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
                <label htmlFor="admin-pass" className="block text-xs font-bold text-[#3d293a] mb-1.5">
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
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#6a5767] hover:text-[#2e0a24] hover:bg-[#efeaf0] transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs font-semibold text-[#a62639]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full bg-[#3d0e31] hover:bg-[#521642] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_8px_20px_-6px_rgba(61,14,49,0.5)] transition-colors disabled:opacity-60"
              >
                <Lock className="w-4 h-4" />
                <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
              </button>
            </form>

            <div className="flex items-center gap-3 text-[11px] font-semibold text-[#857684]">
              <span className="h-px flex-1 bg-[#e3dae4]" />
              OR
              <span className="h-px flex-1 bg-[#e3dae4]" />
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogleLogin}
              className="w-full py-2.5 rounded-full border border-[#d9cfdb] bg-[#f9f6fa] hover:bg-[#efeaf0] text-[#2e0a24] font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.45c-.28 1.5-1.12 2.77-2.39 3.62v3.01h3.87c2.26-2.08 3.57-5.15 3.57-8.84z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.29 14.29A7.19 7.19 0 0 1 4.91 12c0-.8.14-1.57.38-2.29v-3.1H1.29A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1z" />
                <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.61l4 3.1c.94-2.84 3.59-4.94 6.71-4.94z" />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
