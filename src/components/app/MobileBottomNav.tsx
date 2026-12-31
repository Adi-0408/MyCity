import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, Briefcase, Heart, User } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { cn } from './cn';

export function MobileBottomNav() {
  const lang = useAppStore((s) => s.lang);
  const copy = getAppCopy(lang);

  const items = [
    { to: '/app', label: copy.nav.home, icon: Home },
    { to: '/jobs', label: copy.nav.jobs, icon: Briefcase },
    { to: '/favorites', label: copy.nav.saved, icon: Heart },
    { to: '/profile', label: copy.nav.profile, icon: User },
  ];

  return (
    <motion.nav
      aria-label={copy.nav.mobileNav}
      initial={{ y: 24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      className="lg:hidden fixed bottom-[max(14px,env(safe-area-inset-bottom))] inset-x-0 z-40 flex justify-center px-4 pointer-events-none"
    >
      <div
        className={cn(
          'pointer-events-auto grid grid-cols-4 items-center gap-0.5 p-1.5 w-full max-w-[360px] rounded-full',
          'bg-white/85 dark:bg-[#221028]/82 backdrop-blur-2xl backdrop-saturate-150',
          'border border-white/80 dark:border-white/15',
          'shadow-[0_14px_38px_-12px_rgba(61,14,49,0.25),inset_0_1px_0_rgba(255,255,255,0.9)]',
          'dark:shadow-[0_16px_42px_-12px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.12)]'
        )}
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'relative flex flex-col items-center justify-center gap-0.5 py-2 px-2 rounded-full text-[10.5px] font-bold transition-colors select-none',
                  isActive
                    ? 'text-[#ee6244]'
                    : 'text-[#6f5f6c] dark:text-white/65 hover:text-[#3d0e31] dark:hover:text-white'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="mobile-floating-nav-pill"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 32,
                        mass: 0.7,
                      }}
                      className="absolute inset-0 rounded-full bg-[#fdece8] dark:bg-[#ee6244]/20"
                    />
                  )}
                  <motion.span
                    whileTap={{ scale: 0.86 }}
                    animate={{
                      scale: isActive ? 1.06 : 1,
                      y: isActive ? -0.5 : 0,
                    }}
                    transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                    className="relative z-10 flex flex-col items-center gap-0.5"
                  >
                    <Icon className="w-[19px] h-[19px]" strokeWidth={isActive ? 2.4 : 1.9} />
                    <span className="leading-none truncate max-w-[68px]">{item.label}</span>
                  </motion.span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </motion.nav>
  );
}
