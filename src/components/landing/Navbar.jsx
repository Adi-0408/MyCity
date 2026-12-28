import { useEffect, useState } from 'react';
import { Menu, X, Globe, Smartphone, ArrowUpRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLanguage } from '../../hooks/useLanguage';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import apnocityLogo from '../../assets/apnocity-logo.png';

export function BrandLogo({ darkText = true }) {
  return (
    <span className="group inline-flex items-center gap-2.5 select-none">
      <img
        src={apnocityLogo}
        alt="apnocity"
        className="w-8 h-8 rounded-[10px] object-cover shrink-0 shadow-[0_6px_14px_-4px_rgba(238,98,68,0.45)] transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3"
      />
      <span
        className={`font-editorial font-extrabold text-[18px] tracking-[-0.02em] leading-none ${
          darkText ? 'text-[#2e0a24]' : 'text-white'
        }`}
      >
        Apnocity
      </span>
    </span>
  );
}

export function Navbar({ onScrollTo, activeSectionId = 'hero' }) {
  const { toggleLang, t } = useLanguage();
  const reducedMotion = usePrefersReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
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
    <header className="fixed top-3 inset-x-0 z-50 px-3 sm:px-6 pointer-events-none">
      <div
        className={`pointer-events-auto w-full rounded-full border transition-[background-color,border-color,box-shadow] duration-150 flex items-center justify-between gap-2 sm:gap-4 px-4 sm:px-6 py-2 ${
          scrolled
            ? 'bg-white/95 backdrop-blur-xl border-[#d8ccd9] shadow-[0_14px_34px_-14px_rgba(46,10,36,0.22)]'
            : 'bg-white/88 backdrop-blur-lg border-[#e3dae4] shadow-[0_8px_22px_-12px_rgba(46,10,36,0.12)]'
        }`}
      >
        {/* Left: Brand + Live City Dot */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              handleLink('hero');
            }}
            aria-label="apnocity"
          >
            <BrandLogo darkText />
          </a>
          <span aria-hidden="true" className="hidden md:block h-4 w-px bg-[#e3dae4]" />
          <span className="hidden md:inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#245320]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2f7d24] animate-pulse" />
            Sangli
          </span>
        </div>

        {/* Center: Clean Editorial Nav */}
        <nav
          className="hidden lg:flex items-center gap-1"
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
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  isActive ? 'text-white' : 'text-[#4f3c4d] hover:text-[#2e0a24]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="masthead-active-pill"
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 700, damping: 44, mass: 0.55 }
                    }
                    className="absolute inset-0 rounded-full bg-[#3d0e31] shadow-[0_4px_12px_-4px_rgba(61,14,49,0.5)]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#ee6244]" />
                  )}
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right: Language + Open App CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            aria-label={`Switch language to ${t.switchLabel}`}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#f8f4f9] hover:bg-[#efeaf0] border border-[#e3dae4] text-[11px] font-bold text-[#2e0a24] transition-colors whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 text-[#ee6244]" aria-hidden="true" />
            <span>{t.langName}</span>
          </button>

          <a
            href="/app"
            className="btn-shimmer hidden sm:inline-flex items-center gap-1.5 pl-4 pr-3 py-1.5 rounded-full bg-[#3d0e31] hover:bg-[#521642] text-white font-bold text-xs shadow-[0_6px_16px_-6px_rgba(61,14,49,0.5)] transition-all group whitespace-nowrap"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#f06343]" aria-hidden="true" />
            <span>{t.nav.openApp}</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-white/75 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-full bg-[#f8f4f9] border border-[#e3dae4] text-[#2e0a24]"
            aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Floating Mobile Menu Card */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto lg:hidden w-full mt-2.5 rounded-[24px] border border-[#dfd5e1] bg-white/98 backdrop-blur-xl p-4 space-y-1.5 shadow-[0_20px_50px_-16px_rgba(46,10,36,0.22)]"
          >
            {navItems.map((item) => {
              const isActive = activeSectionId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLink(item.id)}
                  className={`flex w-full items-center justify-between px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#3d0e31] text-white'
                      : 'text-[#311f2e] hover:bg-[#f5eff6]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="w-2 h-2 rounded-full bg-[#ee6244]" />}
                </button>
              );
            })}
            <a
              href="/app"
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-[#ee6244] text-white font-bold text-sm"
            >
              <Smartphone className="w-4 h-4" />
              <span>{t.nav.openAppFull}</span>
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
