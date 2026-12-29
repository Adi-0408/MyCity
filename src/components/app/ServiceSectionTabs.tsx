import { useRef, type ReactNode } from 'react';
import { Home, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';

export type ServiceSectionKey = 'home' | 'wedding';

interface ServiceSectionTabsProps {
  active: ServiceSectionKey;
  onChange: (next: ServiceSectionKey) => void;
  homeCount: number;
  weddingCount: number;
  children: ReactNode;
}

export function ServiceSectionTabs({
  active,
  onChange,
  homeCount,
  weddingCount,
  children,
}: ServiceSectionTabsProps) {
  const lang = useAppStore((s) => s.lang);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const tabs: Array<{
    id: ServiceSectionKey;
    title: string;
    subtitle: string;
    count: number;
    icon: typeof Home;
  }> = [
    {
      id: 'home',
      title: lang === 'mr' ? 'होम सर्व्हिसेस' : lang === 'hi' ? 'होम सर्विसेस' : 'Home Services',
      subtitle:
        lang === 'mr'
          ? 'इलेक्ट्रिशियन, प्लंबर, ड्रायव्हर आणि घरगुती सेवा'
          : lang === 'hi'
          ? 'इलेक्ट्रीशियन, प्लंबर, ड्राइवर और घरेलू सेवाएं'
          : 'Electrician, plumber, drivers & daily repairs',
      count: homeCount,
      icon: Home,
    },
    {
      id: 'wedding',
      title:
        lang === 'mr'
          ? 'लग्न आणि इव्हेंट्स'
          : lang === 'hi'
          ? 'शादी और इवेंट्स'
          : 'Wedding & Events',
      subtitle:
        lang === 'mr'
          ? 'पार्लर, केटरिंग, डेकोरेशन, हॉल व कलाकार'
          : lang === 'hi'
          ? 'पार्लर, कैटरिंग, डेकोरेशन, हॉल और कलाकार'
          : 'Parlour, catering, decor, halls & artists',
      count: weddingCount,
      icon: Sparkles,
    },
  ];

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    // Only react to deliberate horizontal swipes
    if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (dx < 0 && active === 'home' && weddingCount > 0) {
      onChange('wedding');
    } else if (dx > 0 && active === 'wedding' && homeCount > 0) {
      onChange('home');
    }
  };

  return (
    <div className="space-y-4">
      {/* Side-by-side 2 cards on ALL screen sizes (no horizontal scroll on mobile) */}
      <div
        role="tablist"
        aria-label="Service sections"
        className="grid grid-cols-2 gap-2.5 sm:gap-3"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.id)}
              className={`min-w-0 text-left rounded-[16px] sm:rounded-[18px] p-2.5 sm:p-4 border transition-all duration-200 flex items-center justify-between gap-2 sm:gap-3 ${
                isActive
                  ? 'bg-[#3d0e31] border-[#5d1d4a] text-white shadow-[0_12px_26px_-14px_rgba(61,14,49,0.55)]'
                  : 'bg-[var(--app-surface)] border-[var(--app-border)] text-[var(--app-heading)] hover:border-[#ee6244]/50'
              }`}
            >
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <span
                  className={`w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[#ee6244] text-white shadow-sm'
                      : 'bg-[var(--app-soft)] border border-[var(--app-border)] text-[#5d1d4a] dark:text-[#f06343]'
                  }`}
                >
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </span>
                <div className="min-w-0">
                  <p
                    className={`app-editorial font-bold text-[12.5px] sm:text-lg leading-tight truncate ${
                      isActive ? 'text-white' : 'text-[var(--app-heading)]'
                    }`}
                  >
                    {tab.title}
                  </p>
                  <p
                    className={`hidden sm:block text-[11px] truncate mt-0.5 ${
                      isActive ? 'text-white/75' : 'text-[var(--app-muted)]'
                    }`}
                  >
                    {tab.subtitle}
                  </p>
                </div>
              </div>

              <span
                className={`px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-extrabold shrink-0 ${
                  isActive
                    ? 'bg-white/15 text-white border border-white/20'
                    : 'bg-[var(--app-soft)] text-[#5d1d4a] dark:text-[#f06343] border border-[var(--app-border)]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Swipeable content panel */}
      <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd} className="overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            initial={{ opacity: 0, x: active === 'wedding' ? 28 : -28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: active === 'wedding' ? -28 : 28 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
