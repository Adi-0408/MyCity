import { useEffect, useMemo, useState } from 'react';
import {
  Ambulance,
  Baby,
  Flame,
  HeartHandshake,
  Lock,
  Phone,
  RefreshCw,
  ShieldAlert,
  Siren,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { fetchEmergencyHelplines } from '@/data/repositories/catalogRepo';
import { FALLBACK_EMERGENCY_HELPLINES } from '@/data/defaults';
import { openPhoneDialer } from '@/lib/contactLauncher';
import { matchesCity } from '@/lib/searchFilterUtils';
import { getHelplineSubtitle, getHelplineTitle } from '@/i18n/localizeHelpers';
import type { EmergencyHelpline } from '@/types/models';

const ICON_LOOKUP: Record<string, LucideIcon> = {
  shieldalert: ShieldAlert,
  ambulance: Ambulance,
  siren: Siren,
  flame: Flame,
  hearthandshake: HeartHandshake,
  zap: Zap,
  lock: Lock,
  baby: Baby,
};

export function EmergencyPage() {
  const lang = useAppStore((s) => s.lang);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const copy = getAppCopy(lang);

  const [items, setItems] = useState<EmergencyHelpline[]>(FALLBACK_EMERGENCY_HELPLINES);
  const [isFallback, setIsFallback] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = async (forceRefresh = false) => {
    setLoading(true);
    try {
      const res = await fetchEmergencyHelplines(forceRefresh);
      setItems(res.items);
      setIsFallback(res.isFallback);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(false);
  }, []);

  const visible = useMemo(() => {
    return items.filter((h) => {
      const city = String(h.city || '').trim().toLowerCase();
      if (!city || city === 'all') return true;
      return matchesCity(city, selectedCity);
    });
  }, [items, selectedCity]);

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="rounded-[22px] p-5 sm:p-7 bg-gradient-to-br from-[#7f1d1d] via-[#991b1b] to-[#3d0e31] text-white shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider">
            <ShieldAlert className="w-3 h-3" /> {copy.emergency.badge}
          </span>
          <h1 className="app-editorial font-bold text-2xl sm:text-3xl">{copy.emergency.title}</h1>
          <p className="text-xs sm:text-sm text-white/85">{copy.emergency.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => void load(true)}
          aria-label={copy.home.refresh}
          className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {isFallback && (
        <div className="px-4 py-2.5 rounded-[14px] bg-[#fbeee6] dark:bg-[#f06343]/15 border border-[#edd0bc] dark:border-[#f06343]/35 text-xs font-semibold text-[#8c3d19] dark:text-[#ffb49f]">
          {copy.emergency.fallbackNotice}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {visible.map((h) => {
          const Icon = ICON_LOOKUP[String(h.icon || '').toLowerCase()] || Phone;
          const accent = h.color || '#DC2626';
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => openPhoneDialer(h.number)}
              className="app-card p-4 flex items-center gap-4 text-left hover:border-[#ee6244] transition-all group"
            >
              <span
                className="w-12 h-12 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-sm"
                style={{ backgroundColor: accent }}
              >
                <Icon className="w-6 h-6" />
              </span>
              <div className="flex-1 min-w-0">
                <h2 className="font-heading font-bold text-sm text-[var(--app-heading)] truncate">
                  {getHelplineTitle(h, lang)}
                </h2>
                {getHelplineSubtitle(h, lang) && (
                  <p className="text-[11px] text-[var(--app-muted)] line-clamp-1 mt-0.5">
                    {getHelplineSubtitle(h, lang)}
                  </p>
                )}
              </div>
              <div className="text-right shrink-0">
                <span className="block font-heading font-extrabold text-xl text-[var(--app-heading)] tabular-nums group-hover:text-[#ee6244] transition-colors">
                  {h.number}
                </span>
                <span className="block text-[10px] font-bold uppercase text-[#ee6244]">
                  {copy.emergency.callNow}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
