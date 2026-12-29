import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { TopNavbar } from './TopNavbar';
import { MobileBottomNav } from './MobileBottomNav';
import { BrandLogo } from './BrandLogo';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const lang = useAppStore((s) => s.lang);
  const copy = getAppCopy(lang);

  return (
    <div className="flex flex-col min-h-screen flex-1">
      <TopNavbar />

      <main className="flex-1 w-full px-3 sm:px-6 lg:px-8 pt-4 pb-24 lg:pb-12">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
      </main>

      <footer className="hidden lg:block border-t border-[var(--app-border)] bg-[var(--app-surface)]/80 py-6">
        <div className="w-full px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--app-muted)]">
          <div className="flex items-center gap-3">
            <BrandLogo compact />
            <span>• {copy.tagline}</span>
          </div>
          <div className="flex items-center gap-5 font-semibold">
            <Link to="/" className="hover:text-[var(--app-heading)]">{copy.nav.landing}</Link>
            <Link to="/business-ad" className="hover:text-[var(--app-heading)]">{copy.nav.postAd}</Link>
            <Link to="/emergency" className="hover:text-[var(--app-heading)]">{copy.nav.emergency}</Link>
            <Link to="/help" className="hover:text-[var(--app-heading)]">{copy.nav.help}</Link>
            <Link to="/admin" className="hover:text-[var(--app-heading)]">{copy.nav.admin}</Link>
          </div>
        </div>
      </footer>

      <MobileBottomNav />
    </div>
  );
}
