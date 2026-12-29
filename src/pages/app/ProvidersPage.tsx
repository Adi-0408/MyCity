import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Heart, Loader2, RefreshCw, Search, Wrench } from 'lucide-react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { localizeCityText } from '@/i18n/localizeHelpers';
import { fetchProvidersByCategory } from '@/data/repositories/providerRepo';
import {
  DEFAULT_FILTERS,
  filterAndSortProviders,
  getServiceDisplayName,
} from '@/lib/searchFilterUtils';
import { isWeddingEventsService } from '@/lib/weddingEventsConfig';
import type { ProviderRecord, SearchFilterState } from '@/types/models';
import { ProviderCard } from '@/components/app/ProviderCard';
import { ReviewsDrawer } from '@/components/app/ReviewsDrawer';
import { EmptyState } from '@/components/app/EmptyState';
import { cn } from '@/components/app/cn';

export function ProvidersPage() {
  const { serviceId = '' } = useParams();
  const lang = useAppStore((s) => s.lang);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const locations = useAppStore((s) => s.locations);
  const services = useAppStore((s) => s.services);
  const favoriteProviders = useAppStore((s) => s.favoriteProviders);
  const cacheProviders = useAppStore((s) => s.cacheProviders);
  const copy = getAppCopy(lang);

  const service = useMemo(
    () => services.find((s) => s.id === serviceId) || null,
    [services, serviceId]
  );

  const [providers, setProviders] = useState<ProviderRecord[]>([]);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filters, setFilters] = useState<SearchFilterState>(DEFAULT_FILTERS);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [reviewProvider, setReviewProvider] = useState<ProviderRecord | null>(null);

  const loadPage = useCallback(
    async (reset = false) => {
      if (!serviceId) return;
      if (reset) setLoading(true);
      else setLoadingMore(true);
      try {
        const res = await fetchProvidersByCategory(serviceId, {
          cursor: reset ? null : cursor,
        });
        cacheProviders(res.items);
        setProviders((prev) => (reset ? res.items : [...prev, ...res.items]));
        setCursor(res.lastDoc);
        setHasMore(res.hasMore);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [serviceId, cursor, cacheProviders]
  );

  useEffect(() => {
    void loadPage(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId]);

  const filtered = useMemo(
    () =>
      filterAndSortProviders(providers, filters, {
        selectedCity,
        availableOnly,
        favoriteIds: savedOnly ? favoriteProviders : undefined,
      }),
    [providers, filters, selectedCity, availableOnly, savedOnly, favoriteProviders]
  );

  const handleRatingUpdated = (providerId: string, rating: number, reviewCount: number) => {
    setProviders((prev) =>
      prev.map((p) => (p.id === providerId ? { ...p, rating, reviewCount } : p))
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            to="/app"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-muted)] hover:text-[var(--app-heading)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {copy.providers.back}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="app-editorial font-bold text-2xl text-[var(--app-heading)]">
              {service ? getServiceDisplayName(service, lang) : copy.providers.titleFallback}
            </h1>
            {service && (
              <span
                className={cn(
                  'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border',
                  isWeddingEventsService(service)
                    ? 'bg-[#f8e4e6] border-[#e8cbd0] text-[#7a1f3d]'
                    : 'bg-[var(--app-sage-bg)] border-[var(--app-sage-border)] text-[var(--app-sage)]'
                )}
              >
                {isWeddingEventsService(service)
                  ? lang === 'mr'
                    ? 'लग्न आणि इव्हेंट्स'
                    : lang === 'hi'
                    ? 'शादी और इवेंट्स'
                    : 'Wedding & Events'
                  : lang === 'mr'
                  ? 'होम सर्व्हिसेस'
                  : lang === 'hi'
                  ? 'होम सर्विसेस'
                  : 'Home Services'}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--app-muted)]">
            {filtered.length} {copy.providers.expertsSuffix} • {localizeCityText(selectedCity, locations, lang)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadPage(true)}
            className="w-9 h-9 rounded-full bg-[var(--app-surface)] border border-[var(--app-border)] flex items-center justify-center text-[var(--app-heading)]"
            aria-label={copy.home.refresh}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="app-card p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--app-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={filters.query}
              onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
              placeholder={copy.providers.searchPlaceholder}
              className="app-input w-full min-h-[40px] pl-9 pr-3 text-sm"
            />
          </div>

          <select
            value={filters.sort}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                sort: e.target.value as SearchFilterState['sort'],
              }))
            }
            aria-label={copy.providers.sortAria}
            className="app-input min-h-[40px] px-3 text-xs font-semibold"
          >
            <option value="default">{copy.home.sortDefault}</option>
            <option value="price_asc">{copy.home.sortPriceAsc}</option>
            <option value="price_desc">{copy.home.sortPriceDesc}</option>
            <option value="km_asc">{copy.home.sortKmAsc}</option>
            <option value="km_desc">{copy.home.sortKmDesc}</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setAvailableOnly((v) => !v)}
            className={cn(
              'px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors',
              availableOnly
                ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-text)]'
            )}
          >
            {copy.providers.available}
          </button>
          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors',
              savedOnly
                ? 'bg-[#ee6244] border-[#ee6244] text-white'
                : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-text)]'
            )}
          >
            <Heart className={cn('w-3 h-3', savedOnly && 'fill-white')} />
            {copy.providers.savedOnly}
          </button>
          {[5, 10, 25, 50].map((km) => (
            <button
              key={km}
              type="button"
              onClick={() =>
                setFilters((prev) => ({ ...prev, maxKm: prev.maxKm === km ? null : km }))
              }
              className={cn(
                'px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors',
                filters.maxKm === km
                  ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                  : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-text)]'
              )}
            >
              ≤ {km} {copy.common.km}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="app-card h-44 animate-pulse bg-[var(--app-soft)]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Wrench className="w-6 h-6" />}
          title={copy.providers.noProviders}
          action={
            <Link
              to="/app"
              className="app-coral-btn inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-bold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {copy.providers.back}
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((provider) => (
              <ProviderCard
                key={provider.id}
                provider={provider}
                onOpenReviews={setReviewProvider}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void loadPage(false)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--app-surface)] border border-[var(--app-border-strong)] text-xs font-bold text-[var(--app-heading)] hover:bg-[var(--app-soft)]"
              >
                {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {copy.providers.loadMore}
              </button>
            </div>
          )}
        </>
      )}

      <ReviewsDrawer
        provider={reviewProvider}
        onClose={() => setReviewProvider(null)}
        onRatingUpdated={handleRatingUpdated}
      />
    </div>
  );
}
