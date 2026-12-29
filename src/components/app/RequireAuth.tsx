import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { onAuthStateChanged, sendEmailVerification, signOut, type User } from 'firebase/auth';
import { Loader2, MailCheck, LogOut, RefreshCw } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { fetchUserProfile, subscribeUserProfile } from '@/data/repositories/userRepo';
import { STORAGE_KEYS } from '@/lib/firestorePaths';
import { ToastHost } from './ToastHost';

function isAdminAccount(user: User | null, role?: string): boolean {
  if (!user) return false;
  if (role === 'admin') return true;
  return (user.email || '').trim().toLowerCase() === 'admin@gmail.com';
}

function requiresEmailVerification(user: User | null, role?: string): boolean {
  if (!user) return false;
  if (isAdminAccount(user, role)) return false;
  if (user.emailVerified) return false;
  const usesPasswordProvider =
    Array.isArray(user.providerData) &&
    user.providerData.some((p) => p.providerId === 'password');
  return usesPasswordProvider;
}

/**
 * Shared Auth + Theme + Language bootstrap mounted ONLY on ApnoCity app routes (/login and protected app routes).
 * Catalog fetches run strictly AFTER the user is authenticated and email-verified.
 */
export function AppAuthLayout() {
  const themeMode = useAppStore((s) => s.themeMode);
  const lang = useAppStore((s) => s.lang);
  const authUser = useAppStore((s) => s.authUser);
  const userProfile = useAppStore((s) => s.userProfile);
  const setAuthState = useAppStore((s) => s.setAuthState);
  const loadCatalog = useAppStore((s) => s.loadCatalog);

  useEffect(() => {
    const root = document.documentElement;
    const apply = (isDark: boolean) => {
      root.classList.toggle('dark', isDark);
    };
    if (themeMode === 'dark') {
      apply(true);
      return;
    }
    if (themeMode === 'light') {
      apply(false);
      return;
    }
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    apply(Boolean(mq?.matches));
    const listener = (e: MediaQueryListEvent) => apply(e.matches);
    mq?.addEventListener?.('change', listener);
    return () => mq?.removeEventListener?.('change', listener);
  }, [themeMode]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    let active = true;
    let unsubProfile: (() => void) | null = null;

    const cleanupProfile = () => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
    };

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      cleanupProfile();
      if (!active) return;
      if (!user) {
        setAuthState(null, null, true);
        return;
      }
      // Keep users/{uid} synced in real time across web & mobile app
      unsubProfile = subscribeUserProfile(
        user.uid,
        (profile) => {
          if (!active) return;
          setAuthState(user, profile, true);
          // Sync account city if the browser has no saved city preference yet
          if (profile?.city) {
            try {
              const saved = window.localStorage.getItem(STORAGE_KEYS.selectedCity);
              if (!saved) {
                useAppStore.getState().setCity(profile.city);
              }
            } catch {
              // ignore storage errors
            }
          }
        },
        () => {
          if (!active) return;
          setAuthState(user, null, true);
        }
      );
    });

    return () => {
      active = false;
      cleanupProfile();
      unsubAuth();
    };
  }, [setAuthState]);

  // Zero catalog reads until authenticated & verified (admins bypass verification)
  useEffect(() => {
    if (authUser && !requiresEmailVerification(authUser, userProfile?.role)) {
      void loadCatalog();
    }
  }, [authUser, userProfile?.role, loadCatalog]);

  return (
    <div className="apnocity-app min-h-screen flex flex-col">
      <Outlet />
      <ToastHost />
    </div>
  );
}

/**
 * Route guard: redirects unauthenticated visitors to /login and blocks unverified email/password accounts.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const location = useLocation();
  const lang = useAppStore((s) => s.lang);
  const authReady = useAppStore((s) => s.authReady);
  const authUser = useAppStore((s) => s.authUser);
  const userProfile = useAppStore((s) => s.userProfile);
  const setAuthState = useAppStore((s) => s.setAuthState);
  const pushToast = useAppStore((s) => s.pushToast);
  const copy = getAppCopy(lang);

  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);

  if (!authReady) {
    return (
      <div className="flex-1 min-h-screen flex items-center justify-center p-6">
        <div className="app-card px-6 py-4 flex items-center gap-3 text-sm font-semibold text-[var(--app-heading)]">
          <Loader2 className="w-4 h-4 animate-spin text-[#ee6244]" />
          <span>{copy.common.checkingSession}</span>
        </div>
      </div>
    );
  }

  if (!authUser) {
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" replace state={{ from }} />;
  }

  if (requiresEmailVerification(authUser, userProfile?.role)) {
    const handleCheckVerified = async () => {
      if (!auth.currentUser) return;
      setChecking(true);
      try {
        await auth.currentUser.reload();
        if (auth.currentUser.emailVerified) {
          const profile = await fetchUserProfile(auth.currentUser.uid).catch(() => null);
          setAuthState(auth.currentUser, profile, true);
          pushToast('Email verified! Welcome to ApnoCity.', 'success');
        } else {
          pushToast('Email is not verified yet. Please click the link in your inbox.', 'info');
        }
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Could not refresh status.', 'error');
      } finally {
        setChecking(false);
      }
    };

    const handleResend = async () => {
      if (!auth.currentUser) return;
      setResending(true);
      try {
        await sendEmailVerification(auth.currentUser);
        pushToast(`Verification email resent to ${authUser.email}.`, 'success');
      } catch (err) {
        pushToast(
          err instanceof Error
            ? err.message.replace(/^Firebase:\s*/i, '')
            : 'Could not resend verification email.',
          'error'
        );
      } finally {
        setResending(false);
      }
    };

    const handleSignOut = async () => {
      await signOut(auth).catch(() => {});
      setAuthState(null, null, true);
    };

    return (
      <div className="flex-1 min-h-screen flex items-center justify-center p-4 sm:p-6">
        <div className="app-card max-w-md w-full p-6 sm:p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#f8e4e6] border border-[#e8cbd0] text-[#7a1f3d] flex items-center justify-center mx-auto">
            <MailCheck className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="app-editorial font-bold text-2xl text-[var(--app-heading)]">
              Verify Your Email
            </h1>
            <p className="text-sm text-[var(--app-muted)] leading-relaxed">
              We sent a verification link to{' '}
              <strong className="text-[var(--app-heading)]">{authUser.email}</strong>. Please
              verify your email address before accessing ApnoCity.
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              disabled={checking}
              onClick={handleCheckVerified}
              className="app-coral-btn w-full min-h-[46px] rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {checking ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>I&apos;ve Verified — Continue</span>
            </button>

            <button
              type="button"
              disabled={resending}
              onClick={handleResend}
              className="w-full min-h-[44px] rounded-full border border-[var(--app-border-strong)] bg-[var(--app-soft)] hover:bg-[var(--app-tint)] text-[var(--app-heading)] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              {resending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Resend Verification Email</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="w-full py-2 text-xs font-semibold text-[#a62639] hover:underline inline-flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
