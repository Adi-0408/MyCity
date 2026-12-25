import { useEffect, useState } from 'react';
import { Menu, X, Globe, Download, Smartphone } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLanguage } from '../../hooks/useLanguage';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { MagneticButton } from '../common/MagneticButton';
import apnocityLogo from '../../assets/apnocity-logo.png';

export function BrandLogo({ darkText = true }) {
  return (
    <span className="group inline-flex items-center gap-2.5 select-none">
      <img
        src={apnocityLogo}
        alt="apnocity"
        className="w-9 h-9 rounded-[11px] object-cover shrink-0 shadow-[0_6px_18px_-6px_rgba(124,58,237,0.55)] ring-1 ring-[#7C3AED]/30 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3"
      />
      <span className={`font-heading font-bold text-lg tracking-tight ${darkText ? 'text-[#1B0642]' : 'text-white'}`}>
        Apno
        <span className="bg-gradient-to-r from-[#FF9E00] via-[#FF2E93] to-[#9333EA] bg-clip-text text-transparent">
          city
        </span>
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
          ? 'bg-[#FAF7FF]/95 backdrop-blur-xl shadow-[0_10px_30px_-10px_rgba(27,6,66,0.16)] py-2.5 border-b border-[#1B0642]/10'
          : 'bg-[#FAF7FF]/90 backdrop-blur-md py-4 border-b border-transparent'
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
          aria-label="apnocity"
        >
          <BrandLogo />
        </a>

        {/* Desktop navigation with animated active indicator */}
        <nav
          className="relative isolate hidden lg:flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#1B0642]/[0.045] border border-[#1B0642]/10"
          aria-label={t.nav.mainNav}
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
                  isActive ? 'text-[#1B0642] font-semibold' : 'text-[#1B0642]/75 hover:text-[#1B0642]'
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
                    className="absolute inset-0 rounded-full bg-white shadow-[0_2px_10px_-2px_rgba(27,6,66,0.14)] border border-[#1B0642]/10 z-0"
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#1B0642]/15 bg-white/85 hover:bg-white hover:border-[#E11D84]/50 text-xs sm:text-sm font-semibold text-[#1B0642] transition-all shadow-sm whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 text-[#E11D84]" aria-hidden="true" />
            <span>{t.langName}</span>
          </button>

          <a
            href="/app"
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#3d0e31] to-[#5d1d4a] hover:from-[#4e133e] hover:to-[#6d2357] text-white font-semibold text-sm shadow-sm transition-colors whitespace-nowrap"
          >
            <Smartphone className="w-4 h-4 text-[#f06343]" aria-hidden="true" />
            <span>{t.nav.openApp}</span>
          </a>

          <MagneticButton
            type="button"
            onClick={() => handleLink('download')}
            className="btn-shimmer hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E11D84] hover:bg-[#BE185D] text-[#1B0642] font-semibold text-sm shadow-sm transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{t.nav.getApp}</span>
          </MagneticButton>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl border border-[#1B0642]/15 bg-white/80 text-[#1B0642] transition-colors hover:bg-white"
            aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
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
            className="lg:hidden border-t border-[#1B0642]/10 bg-[#FAF7FF]/95 backdrop-blur-xl px-4 py-4 space-y-1.5 shadow-lg"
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
                      ? 'bg-[#1B0642] text-[#FAF7FF]'
                      : 'text-[#1B0642] hover:bg-[#1B0642]/5'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <a
              href="/app"
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#3d0e31] to-[#5d1d4a] text-white font-semibold text-sm shadow-sm"
            >
              <Smartphone className="w-4 h-4 text-[#f06343]" aria-hidden="true" />
              <span>{t.nav.openApp}</span>
            </a>
            <button
              type="button"
              onClick={() => handleLink('download')}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#E11D84] text-[#1B0642] font-semibold text-sm shadow-sm"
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
