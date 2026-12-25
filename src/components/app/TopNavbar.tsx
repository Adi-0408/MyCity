import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  MapPin,
  Sun,
  Moon,
  Monitor,
  Globe,
  LogIn,
  ShieldAlert,
  ChevronDown,
  Briefcase,
  CalendarCheck,
  Heart,
  Home,
  Tag,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { localizeCityText } from '@/i18n/localizeHelpers';
import type { AppLanguage, AppThemeMode } from '@/types/models';
import { BrandLogo } from './BrandLogo';
import { CitySelectorModal } from './CitySelectorModal';
import { cn } from './cn';

const LANG_ORDER: AppLanguage[] = ['en', 'mr', 'hi'];
const LANG_LABEL: Record<AppLanguage, string> = {
  en: 'EN',
  mr: 'मराठी',
  hi: 'हिंदी',
};

const THEME_ORDER: AppThemeMode[] = ['light', 'dark', 'system'];

export function TopNavbar() {
  const selectedCity = useAppStore((s) => s.selectedCity);
  const locations = useAppStore((s) => s.locations);
  const lang = useAppStore((s) => s.lang);
  const themeMode = useAppStore((s) => s.themeMode);
  const userProfile = useAppStore((s) => s.userProfile);
  const authUser = useAppStore((s) => s.authUser);
  const setLang = useAppStore((s) => s.setLang);
  const setThemeMode = useAppStore((s) => s.setThemeMode);

  const [cityOpen, setCityOpen] = useState(false);
  const copy = getAppCopy(lang);

  const cycleLang = () => {
    const idx = LANG_ORDER.indexOf(lang);
    setLang(LANG_ORDER[(idx + 1) % LANG_ORDER.length]);
  };

  const cycleTheme = () => {
    const idx = THEME_ORDER.indexOf(themeMode);
    setThemeMode(THEME_ORDER[(idx + 1) % THEME_ORDER.length]);
  };

  const navLinks = [
    { to: '/app', label: copy.nav.home, icon: Home },
    { to: '/jobs', label: copy.nav.jobs, icon: Briefcase },
    { to: '/deals', label: copy.nav.deals, icon: Tag },
    { to: '/bookings', label: copy.nav.bookings, icon: CalendarCheck },
    { to: '/favorites', label: copy.nav.saved, icon: Heart },
  ];

  const ThemeIcon = themeMode === 'dark' ? Moon : themeMode === 'system' ? Monitor : Sun;
  const initials = (userProfile?.name || authUser?.email || 'U').trim().charAt(0).toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--app-border)] bg-[var(--app-surface)]/92 backdrop-blur-xl">
        <div className="w-full px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link to="/app" className="shrink-0" aria-label={copy.nav.appHomeAria}>
              <BrandLogo compact={false} className="hidden sm:inline-flex" />
              <BrandLogo compact className="sm:hidden" />
            </Link>

            <button
              type="button"
              onClick={() => setCityOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[var(--app-soft)] border border-[var(--app-border)] hover:border-[#ee6244]/50 text-xs font-semibold text-[var(--app-heading)] max-w-[140px] sm:max-w-[180px] transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-[#ee6244] shrink-0" />
              <span className="truncate">
                {localizeCityText(selectedCity, locations, lang)}
              </span>
              <ChevronDown className="w-3 h-3 text-[var(--app-muted)] shrink-0" />
            </button>
          </div>

          <nav className="hidden lg:flex items-center gap-1 px-1.5 py-1 rounded-full bg-[var(--app-soft)] border border-[var(--app-border)]" aria-label={copy.nav.appNav}>
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap',
                      isActive
                        ? 'bg-[#3d0e31] text-white shadow-sm'
                        : 'text-[var(--app-muted)] hover:text-[var(--app-heading)] hover:bg-[var(--app-tint)]'
                    )
                  }
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              to="/emergency"
              title={copy.home.quickEmergency}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#f9e6e8] dark:bg-rose-500/20 border border-[#eac7cc] dark:border-rose-500/40 text-[#a62639] dark:text-rose-200 text-xs font-bold hover:opacity-90 transition-opacity"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>{copy.nav.emergency}</span>
            </Link>

            <button
              type="button"
              onClick={cycleLang}
              aria-label={`${copy.common.switchLanguage} (${LANG_LABEL[lang]})`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[var(--app-soft)] border border-[var(--app-border)] hover:border-[#ee6244]/50 text-xs font-semibold text-[var(--app-heading)] transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-[#ee6244]" />
              <span>{LANG_LABEL[lang]}</span>
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              title={`${copy.profile.appearance}: ${
                themeMode === 'dark'
                  ? copy.profile.dark
                  : themeMode === 'system'
                  ? copy.profile.system
                  : copy.profile.light
              }`}
              aria-label={`${copy.common.switchTheme} (${
                themeMode === 'dark'
                  ? copy.profile.dark
                  : themeMode === 'system'
                  ? copy.profile.system
                  : copy.profile.light
              })`}
              className="w-9 h-9 rounded-full bg-[var(--app-soft)] border border-[var(--app-border)] hover:border-[#ee6244]/50 flex items-center justify-center text-[var(--app-heading)] transition-colors"
            >
              <ThemeIcon className="w-4 h-4" />
            </button>

            {authUser ? (
              <Link
                to="/profile"
                aria-label={copy.nav.profile}
                className="w-9 h-9 rounded-full bg-gradient-to-br from-[#3d0e31] to-[#5d1d4a] text-white text-xs font-bold flex items-center justify-center ring-2 ring-[#ee6244]/35 hover:ring-[#ee6244] transition-all"
              >
                {userProfile?.profilePhotoPath ? (
                  <img
                    src={userProfile.profilePhotoPath}
                    alt={userProfile.name}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  initials
                )}
              </Link>
            ) : (
              <Link
                to="/login"
                className="app-coral-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap"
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
