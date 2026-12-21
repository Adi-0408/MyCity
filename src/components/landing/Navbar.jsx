import { useEffect, useState } from 'react';
import { Menu, X, Globe, Download } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLanguage } from '../../hooks/useLanguage';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { MagneticButton } from '../common/MagneticButton';

export function BrandLogo({ darkText = true }) {
  return (
    <span className="group inline-flex items-center gap-2.5 select-none">
      <svg
        className="w-9 h-9 shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        <rect width="48" height="48" rx="14" fill="#1E1B4B" />
        <path
          d="M24 10c-6.1 0-11 4.9-11 11 0 7.7 9.4 15.8 10.3 16.5.4.3 1 .3 1.4 0 .9-.7 10.3-8.8 10.3-16.5 0-6.1-4.9-11-11-11z"
          fill="#F59E0B"
        />
        <circle cx="24" cy="20.5" r="4.5" fill="#1E1B4B" />
        <circle cx="35" cy="13" r="4" fill="#10B981" stroke="#FFFBF5" strokeWidth="2" />
      </svg>
      <span className={`font-heading font-bold text-lg tracking-tight ${darkText ? 'text-[#1E1B4B]' : 'text-[#FFFBF5]'}`}>
        apnocity
      </span>
    </span>
  );
}

export function Navbar({ onScrollTo, activeSectionId = 'hero' }) {
  const { lang, toggleLang, t } = useLanguage();
  const reducedMotion = usePrefersReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { id: 'hero', label: t.nav.home },
    { id: 'how-it-works', label: t.nav.howItWorks },
    { id: 'providers', label: t.nav.providers },
    { id: 'jobs', label: t.nav.jobs },
    { id: 'download', label: t.nav.download },
  ];

  const handleLink = (id) => {
    setMobileOpen(false);
    onScrollTo(id);
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#FFFBF5]/95 backdrop-blur-xl shadow-[0_10px_30px_-10px_rgba(30,27,75,0.16)] py-2.5 border-b border-[#1E1B4B]/10'
          : 'bg-[#FFFBF5]/90 backdrop-blur-md py-4 border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
        <a
          href="#hero"
          onClick={(e) => {
            e.preventDefault();
            handleLink('hero');
          }}
          className="shrink-0"
          aria-label="apnocity Home"
        >
          <BrandLogo />
        </a>

        {/* Desktop navigation with animated active indicator */}
        <nav
          className="relative isolate hidden lg:flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#1E1B4B]/[0.045] border border-[#1E1B4B]/10"
          aria-label="Main navigation"
        >
          {navItems.map((item) => {
            const isActive =
              activeSectionId === item.id ||
              (activeSectionId === 'why-my-city' && item.id === 'jobs');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLink(item.id)}
                className={`relative px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive ? 'text-[#1E1B4B] font-semibold' : 'text-[#1E1B4B]/75 hover:text-[#1E1B4B]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-pill"
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 380, damping: 32 }
                    }
                    className="absolute inset-0 rounded-full bg-white shadow-[0_2px_10px_-2px_rgba(30,27,75,0.14)] border border-[#1E1B4B]/10 z-0"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleLang}
            aria-label={`Switch language to ${t.switchLabel}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#1E1B4B]/15 bg-white/85 hover:bg-white hover:border-[#F59E0B]/50 text-xs sm:text-sm font-semibold text-[#1E1B4B] transition-all shadow-sm whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
            <span>{lang === 'en' ? 'मराठी' : 'EN'}</span>
          </button>

          <MagneticButton
            type="button"
            onClick={() => handleLink('download')}
            className="btn-shimmer hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-[#1E1B4B] font-semibold text-sm shadow-sm transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{t.nav.getApp}</span>
          </MagneticButton>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl border border-[#1E1B4B]/15 bg-white/80 text-[#1E1B4B] transition-colors hover:bg-white"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Animated Mobile Menu Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="lg:hidden border-t border-[#1E1B4B]/10 bg-[#FFFBF5]/95 backdrop-blur-xl px-4 py-4 space-y-1.5 shadow-lg"
          >
            {navItems.map((item) => {
              const isActive = activeSectionId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLink(item.id)}
                  className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#1E1B4B] text-[#FFFBF5]'
                      : 'text-[#1E1B4B] hover:bg-[#1E1B4B]/5'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleLink('download')}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#F59E0B] text-[#1E1B4B] font-semibold text-sm shadow-sm"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{t.nav.getApp}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
