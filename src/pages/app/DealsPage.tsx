import { useEffect, useMemo, useState } from 'react';
import { Tag } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { DEFAULT_FILTERS, filterLiveAds } from '@/lib/searchFilterUtils';
import type { JobAdRecord } from '@/types/models';
import { JobAdCard } from '@/components/app/JobAdCard';
import { QuickApplyModal } from '@/components/app/QuickApplyModal';
import { EmptyState } from '@/components/app/EmptyState';

export function DealsPage() {
  const lang = useAppStore((s) => s.lang);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const liveAds = useAppStore((s) => s.liveAds);
  const loadLiveAds = useAppStore((s) => s.loadLiveAds);
  const copy = getAppCopy(lang);
  const [loading, setLoading] = useState(liveAds.length === 0);
  const [applyAd, setApplyAd] = useState<JobAdRecord | null>(null);

  useEffect(() => {
    let active = true;
    loadLiveAds().finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loadLiveAds]);

  const deals = useMemo(
    () => filterLiveAds(liveAds, { ...DEFAULT_FILTERS, scope: 'jobs' }, { selectedCity }),
    [liveAds, selectedCity]
  );

  return (
    <div className="space-y-5">
      <div className="app-hero-banner rounded-[22px] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="app-editorial font-bold text-2xl text-white">{copy.deals.title}</h1>
          <p className="text-xs sm:text-sm text-white/80">{copy.deals.subtitle}</p>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="app-card h-60 animate-pulse bg-[var(--app-soft)]" />
          ))}
        </div>
      ) : deals.length === 0 ? (
        <EmptyState
          icon={<Tag className="w-6 h-6" />}
          title={copy.deals.empty}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {deals.map((ad, idx) => (
            <JobAdCard key={ad.id} ad={ad} index={idx} onApply={setApplyAd} />
          ))}
        </div>
      )}

      <QuickApplyModal ad={applyAd} onClose={() => setApplyAd(null)} />
    </div>
  );
}
