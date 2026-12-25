import { NavLink } from 'react-router-dom';
import { Home, Briefcase, CalendarCheck, Heart, User } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { cn } from './cn';

export function MobileBottomNav() {
  const lang = useAppStore((s) => s.lang);
  const copy = getAppCopy(lang);

  const items = [
    { to: '/app', label: copy.nav.home, icon: Home },
    { to: '/jobs', label: copy.nav.jobs, icon: Briefcase },
    { to: '/bookings', label: copy.nav.bookings, icon: CalendarCheck },
    { to: '/favorites', label: copy.nav.saved, icon: Heart },
    { to: '/profile', label: copy.nav.profile, icon: User },
  ];

  return (
    <nav
      aria-label={copy.nav.mobileNav}
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--app-border)] bg-[var(--app-surface)]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'relative flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors',
                  isActive ? 'text-[#3d0e31] dark:text-[#f06343]' : 'text-[var(--app-muted)]'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute top-0 inset-x-4 h-[3px] rounded-b-full bg-[#ee6244]" />
                  )}
                  <Icon className={cn('w-5 h-5', isActive && 'scale-105')} />
                  <span className="truncate max-w-[64px]">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
