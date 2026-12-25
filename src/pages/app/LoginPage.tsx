import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { Loader2, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { auth, googleProvider } from '@/lib/firebase';
import { createOrHydrateUserProfile } from '@/data/repositories/userRepo';
import { getPhoneError } from '@/lib/phoneUtils';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { BrandLogo } from '@/components/app/BrandLogo';
import { PhoneInput } from '@/components/app/PhoneInput';
import { ModalDialog } from '@/components/app/ModalDialog';
import { cn } from '@/components/app/cn';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const authReady = useAppStore((s) => s.authReady);
  const authUser = useAppStore((s) => s.authUser);
  const lang = useAppStore((s) => s.lang);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const setAuthState = useAppStore((s) => s.setAuthState);
  const pushToast = useAppStore((s) => s.pushToast);
  const copy = getAppCopy(lang);

  const rawFrom = (location.state as { from?: string } | null)?.from;
  const redirectTarget =
    rawFrom && rawFrom.startsWith('/') && !rawFrom.startsWith('/login') ? rawFrom : '/app';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const cityToSave = selectedCity === 'All Cities' ? 'Sangli' : selectedCity;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register') {
      if (!fullName.trim()) {
        setError(copy.auth.nameRequired);
        return;
      }
      if (password.length < 6) {
        setError(copy.auth.passwordMin);
        return;
      }
      if (password !== confirmPassword) {
        setError(copy.auth.passwordMismatch);
        return;
      }
      const phoneErr = getPhoneError(phone, { required: true, label: copy.auth.phone, lang });
      if (phoneErr) {
        setError(phoneErr);
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const profile = await createOrHydrateUserProfile(cred.user, { city: cityToSave });
        setAuthState(cred.user, profile, true);
        pushToast(`${copy.auth.welcomeBack}, ${profile.name}!`, 'success');
        navigate(redirectTarget, { replace: true });
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: fullName.trim() });
        await sendEmailVerification(cred.user).catch(() => {});
        const profile = await createOrHydrateUserProfile(cred.user, {
          name: fullName.trim(),
          phone,
          address: address.trim(),
          city: cityToSave,
        });
        setAuthState(cred.user, profile, true);
        pushToast('Account created! Please verify your email address from the link we sent.', 'success');
        navigate(redirectTarget, { replace: true });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : copy.auth.authFailed;
      setError(message.replace(/^Firebase:\s*/i, ''));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await createOrHydrateUserProfile(cred.user, { city: cityToSave });
      setAuthState(cred.user, profile, true);
      pushToast(`${copy.auth.signedInAs} ${profile.name}`, 'success');
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : copy.auth.authFailed;
      setError(message.replace(/^Firebase:\s*/i, ''));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, resetEmail.trim());
      pushToast(copy.auth.resetSent, 'success');
      setForgotOpen(false);
    } catch (err) {
      pushToast(err instanceof Error ? err.message.replace(/^Firebase:\s*/i, '') : copy.auth.authFailed, 'error');
    } finally {
      setResetLoading(false);
    }
  };

  if (authReady && authUser) {
    return <Navigate to={redirectTarget} replace />;
  }

  return (
    <div className="max-w-md mx-auto w-full px-4 py-8 sm:py-12 space-y-5 flex-1 flex flex-col justify-center">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-muted)] hover:text-[var(--app-heading)]"
        >
          <ArrowLeft className="w-4 h-4" /> {copy.auth.backToLanding}
        </Link>
        <Link
          to="/admin/login"
          className="text-xs font-semibold text-[#ee6244] hover:underline"
        >
          {copy.auth.adminLogin}
        </Link>
      </div>

      <div className="app-card overflow-hidden">
        <div className="app-hero-banner p-6 text-center space-y-2">
          <div className="flex justify-center">
            <BrandLogo onDark />
          </div>
          <h1 className="app-editorial font-bold text-xl text-white pt-1">
            {mode === 'login' ? copy.auth.signIn : copy.auth.register}
          </h1>
          <p className="text-xs text-white/75">
            {copy.auth.subtitle}
          </p>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-full bg-[var(--app-soft)] border border-[var(--app-border)]">
            {(['login', 'register'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                className={cn(
                  'py-2 rounded-full text-xs font-bold transition-all',
                  mode === m
                    ? 'bg-[#3d0e31] text-white shadow-sm'
                    : 'text-[var(--app-muted)] hover:text-[var(--app-heading)]'
                )}
              >
                {m === 'login' ? copy.auth.signIn : copy.auth.register}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleGoogle()}
            className="w-full min-h-[44px] rounded-full border border-[var(--app-border-strong)] bg-[var(--app-surface)] hover:bg-[var(--app-soft)] text-sm font-semibold text-[var(--app-heading)] flex items-center justify-center gap-2.5 transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.5 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.45c-.28 1.5-1.12 2.77-2.39 3.62v3.01h3.87c2.26-2.08 3.57-5.15 3.57-8.84z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.29 14.29A7.19 7.19 0 0 1 4.91 12c0-.8.14-1.57.38-2.29v-3.1H1.29A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1z"
              />
              <path
                fill="#EA4335"
                d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.61l4 3.1c.94-2.84 3.59-4.94 6.71-4.94z"
              />
            </svg>
            <span>{copy.auth.google}</span>
          </button>

          <div className="flex items-center gap-3 text-[11px] font-semibold text-[var(--app-muted)]">
            <span className="h-px flex-1 bg-[var(--app-border)]" />
            {copy.common.or}
            <span className="h-px flex-1 bg-[var(--app-border)]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-name" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {copy.auth.fullName} <span className="text-[#ee6244]">*</span>
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={copy.auth.fullNamePlaceholder}
                  className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="block text-xs font-semibold text-[var(--app-heading)]">
                {copy.auth.email} <span className="text-[#ee6244]">*</span>
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={copy.auth.emailPlaceholder}
                className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="auth-pw" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {copy.auth.password} <span className="text-[#ee6244]">*</span>
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setForgotOpen(true);
                    }}
                    className="text-[11px] font-semibold text-[#ee6244] hover:underline"
                  >
                    {copy.auth.forgot}
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-pw"
                  type={showPw ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={copy.auth.passwordPlaceholder}
                  className="app-input w-full min-h-[44px] pl-3.5 pr-10 text-sm font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? copy.common.hidePassword : copy.common.showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--app-muted)]"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="auth-pw2" className="block text-xs font-semibold text-[var(--app-heading)]">
                    {copy.auth.confirmPassword} <span className="text-[#ee6244]">*</span>
                  </label>
                  <input
                    id="auth-pw2"
                    type={showPw ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={copy.auth.confirmPasswordPlaceholder}
                    className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                  />
                </div>

                <PhoneInput
                  label={copy.auth.phone}
                  value={phone}
                  onChange={setPhone}
                  required
                />

                <div className="space-y-1.5">
                  <label htmlFor="auth-addr" className="block text-xs font-semibold text-[var(--app-heading)]">
                    {copy.auth.address}
                  </label>
                  <input
                    id="auth-addr"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={copy.auth.addressPlaceholder}
                    className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                  />
                </div>
              </>
            )}

            {error && (
              <div className="p-3 rounded-[12px] bg-[var(--app-danger-bg)] border border-[var(--app-danger-border)] text-xs font-semibold text-[var(--app-danger)]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="app-coral-btn w-full min-h-[46px] rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{mode === 'login' ? copy.auth.signIn : copy.auth.register}</span>
            </button>
          </form>
        </div>
      </div>

      <ModalDialog
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title={copy.auth.forgot}
        subtitle={copy.auth.forgotSubtitle}
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <input
            type="email"
            required
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            placeholder={copy.auth.emailPlaceholder}
            className="app-input w-full min-h-[44px] px-3.5 text-sm"
          />
          <button
            type="submit"
            disabled={resetLoading}
            className="app-coral-btn w-full py-2.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2"
          >
            {resetLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{copy.auth.sendReset}</span>
          </button>
        </form>
      </ModalDialog>
    </div>
  );
}
