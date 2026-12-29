import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Loader2, Megaphone, RefreshCw, Search } from 'lucide-react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { fetchLiveJobAds } from '@/data/repositories/adsJobsRepo';
import {
  DEFAULT_FILTERS,
  extractSalaryNumber,
  filterLiveAds,
} from '@/lib/searchFilterUtils';
import type { JobAdRecord, SearchFilterState } from '@/types/models';
import { JobAdCard } from '@/components/app/JobAdCard';
import { QuickApplyModal } from '@/components/app/QuickApplyModal';
import { EmptyState } from '@/components/app/EmptyState';
import { JobsUnlockGate, isJobsGateUnlocked } from '@/components/app/JobsUnlockGate';

export function JobsPage() {
  const lang = useAppStore((s) => s.lang);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const authUser = useAppStore((s) => s.authUser);
  const userProfile = useAppStore((s) => s.userProfile);
  const cacheAds = useAppStore((s) => s.cacheAds);
  const copy = getAppCopy(lang);

  const [unlocked, setUnlocked] = useState(() =>
    isJobsGateUnlocked(authUser?.uid, userProfile as unknown as Record<string, unknown> | null)
  );

  useEffect(() => {
    if (isJobsGateUnlocked(authUser?.uid, userProfile as unknown as Record<string, unknown> | null)) {
      setUnlocked(true);
    }
  }, [authUser?.uid, userProfile]);

  const [ads, setAds] = useState<JobAdRecord[]>([]);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [salarySort, setSalarySort] = useState<'default' | 'asc' | 'desc'>('default');
  const [filters, setFilters] = useState<SearchFilterState>({
    ...DEFAULT_FILTERS,
    scope: 'jobs',
  });
  const [applyAd, setApplyAd] = useState<JobAdRecord | null>(null);

  const load = async (reset = false) => {
    if (reset) setLoading(true);
    else setLoadingMore(true);
    try {
      const res = await fetchLiveJobAds({
        forceRefresh: reset,
        cursor: reset ? null : cursor,
      });
      cacheAds(res.items);
      setAds((prev) => (reset ? res.items : [...prev, ...res.items]));
      setCursor(res.lastDoc);
      setHasMore(res.hasMore);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (!unlocked) return;
    void load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlocked]);

  const visibleAds = useMemo(() => {
    const filtered = filterLiveAds(ads, filters, { selectedCity });
    if (salarySort === 'default') return filtered;
    return [...filtered].sort((a, b) => {
      const sa = extractSalaryNumber(a.payRange);
      const sb = extractSalaryNumber(b.payRange);
      return salarySort === 'asc' ? sa - sb : sb - sa;
    });
  }, [ads, filters, selectedCity, salarySort]);

  if (!unlocked) {
    return <JobsUnlockGate onUnlocked={() => setUnlocked(true)} />;
  }

  return (
    <div className="space-y-5">
      <div className="app-hero-banner rounded-[22px] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="app-editorial font-bold text-2xl text-white">{copy.jobs.title}</h1>
          <p className="text-xs sm:text-sm text-white/80">{copy.jobs.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load(true)}
            aria-label={copy.home.refresh}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <Link
            to="/business-ad"
            className="app-coral-btn inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold"
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>{copy.jobs.postJobCta}</span>
          </Link>
        </div>
      </div>

      <div className="app-card p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--app-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => setFilters((p) => ({ ...p, query: e.target.value }))}
            placeholder={copy.jobs.searchPlaceholder}
            className="app-input w-full min-h-[40px] pl-9 pr-3 text-sm"
          />
        </div>

        <select
          value={filters.jobType}
          onChange={(e) =>
            setFilters((p) => ({
              ...p,
              jobType: e.target.value as SearchFilterState['jobType'],
            }))
          }
          aria-label={copy.home.jobType}
          className="app-input min-h-[40px] px-3 text-xs font-semibold"
        >
          <option value="all">{copy.jobs.allJobTypes}</option>
          <option value="Full time">{copy.home.fullTime}</option>
          <option value="Part time">{copy.home.partTime}</option>
        </select>

        <select
          value={filters.experience}
          onChange={(e) =>
            setFilters((p) => ({
              ...p,
              experience: e.target.value as SearchFilterState['experience'],
            }))
          }
          aria-label={copy.home.experience}
          className="app-input min-h-[40px] px-3 text-xs font-semibold"
        >
          <option value="all">{copy.jobs.allExperience}</option>
          <option value="Fresher">{copy.home.fresher}</option>
          <option value="1-2 yrs">{copy.home.exp1to2}</option>
          <option value="3+ yrs">{copy.home.exp3plus}</option>
        </select>

        <select
          value={salarySort}
          onChange={(e) => setSalarySort(e.target.value as 'default' | 'asc' | 'desc')}
          aria-label={copy.jobs.sortSalaryAria}
          className="app-input min-h-[40px] px-3 text-xs font-semibold"
        >
          <option value="default">{copy.home.sortDefault}</option>
          <option value="asc">{copy.jobs.salaryLowHigh}</option>
          <option value="desc">{copy.jobs.salaryHighLow}</option>
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="app-card h-64 animate-pulse bg-[var(--app-soft)]" />
          ))}
        </div>
      ) : visibleAds.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="w-6 h-6" />}
          title={copy.jobs.noJobs}
          action={
            <Link
              to="/business-ad"
              className="app-coral-btn px-5 py-2.5 rounded-full text-xs font-bold"
            >
              {copy.jobs.postJobCta}
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleAds.map((ad, idx) => (
              <JobAdCard key={ad.id} ad={ad} index={idx} onApply={setApplyAd} />
            ))}
          </div>
          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void load(false)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--app-surface)] border border-[var(--app-border-strong)] text-xs font-bold text-[var(--app-heading)]"
              >
                {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {copy.providers.loadMore}
              </button>
            </div>
          )}
        </>
      )}

      <QuickApplyModal ad={applyAd} onClose={() => setApplyAd(null)} />
    </div>
  );
}
