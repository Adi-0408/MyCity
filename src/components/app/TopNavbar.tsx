import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Globe,
  LogIn,
  ChevronDown,
  Briefcase,
  Heart,
  Home,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { localizeCityText } from '@/i18n/localizeHelpers';
import type { AppLanguage } from '@/types/models';
import { BrandLogo } from './BrandLogo';
import { CitySelectorModal } from './CitySelectorModal';
import { cn } from './cn';

const LANG_ORDER: AppLanguage[] = ['en', 'mr', 'hi'];
const LANG_LABEL: Record<AppLanguage, string> = {
  en: 'EN',
  mr: 'मराठी',
  hi: 'हिंदी',
};

export function TopNavbar() {
  const selectedCity = useAppStore((s) => s.selectedCity);
  const locations = useAppStore((s) => s.locations);
  const lang = useAppStore((s) => s.lang);
  const userProfile = useAppStore((s) => s.userProfile);
  const authUser = useAppStore((s) => s.authUser);
  const setLang = useAppStore((s) => s.setLang);

  const [cityOpen, setCityOpen] = useState(false);
  const copy = getAppCopy(lang);

  const cycleLang = () => {
    const idx = LANG_ORDER.indexOf(lang);
    setLang(LANG_ORDER[(idx + 1) % LANG_ORDER.length]);
  };

  const navLinks = [
    { to: '/app', label: copy.nav.home, icon: Home },
    { to: '/jobs', label: copy.nav.jobs, icon: Briefcase },
    { to: '/favorites', label: copy.nav.saved, icon: Heart },
  ];

  const initials = (userProfile?.name || authUser?.email || 'U').trim().charAt(0).toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--app-border)]/80 bg-[var(--app-surface)]/88 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Left: Brand + Calm City Pill */}
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/app" className="shrink-0" aria-label={copy.nav.appHomeAria}>
              <BrandLogo compact={false} className="hidden sm:inline-flex" />
              <BrandLogo compact className="sm:hidden" />
            </Link>

            <button
              type="button"
              onClick={() => setCityOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--app-soft)] border border-[var(--app-border)] hover:border-[#ee6244]/50 text-xs font-semibold text-[var(--app-heading)] max-w-[148px] sm:max-w-[190px] transition-colors"
            >
              <span className="truncate">
                {localizeCityText(selectedCity, locations, lang)}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--app-muted)] shrink-0" />
            </button>
          </div>

          {/* Center: Minimal 3-link Navigation with sliding spring pill */}
          <nav
            className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-[var(--app-soft)] border border-[var(--app-border)]"
            aria-label={copy.nav.appNav}
          >
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'relative inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap',
                      isActive
                        ? 'text-[var(--app-heading)] dark:text-white'
                        : 'text-[var(--app-muted)] hover:text-[var(--app-heading)]'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="desktop-top-nav-pill"
                          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-[var(--app-surface)] shadow-[0_2px_10px_-4px_rgba(61,14,49,0.2)] border border-[var(--app-border)]"
                        />
                      )}
                      {isActive && (
                        <span className="relative z-10 w-1.5 h-1.5 rounded-full bg-[#ee6244]" />
                      )}
                      <Icon className="relative z-10 w-3.5 h-3.5" />
                      <span className="relative z-10">{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Minimal Language + Avatar / Login */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={cycleLang}
              aria-label={`${copy.common.switchLanguage} (${LANG_LABEL[lang]})`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-transparent hover:bg-[var(--app-soft)] text-xs font-semibold text-[var(--app-heading)] transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-[var(--app-muted)]" />
              <span>{LANG_LABEL[lang]}</span>
            </button>

            {authUser ? (
              <Link
                to="/profile"
                aria-label={copy.nav.profile}
                className="w-9 h-9 rounded-full bg-gradient-to-br from-[#3d0e31] to-[#5d1d4a] text-white text-xs font-bold flex items-center justify-center ring-2 ring-[var(--app-border)] hover:ring-[#ee6244]/70 transition-all overflow-hidden"
              >
                {userProfile?.profilePhotoPath ? (
                  <img
                    src={userProfile.profilePhotoPath}
                    alt={userProfile.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </Link>
            ) : (
              <Link
                to="/login"
                className="app-coral-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{copy.nav.login}</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <CitySelectorModal open={cityOpen} onClose={() => setCityOpen(false)} />
    </>
  );
}
