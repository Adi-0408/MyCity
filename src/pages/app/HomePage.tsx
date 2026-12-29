import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  Briefcase,
  Megaphone,
  RefreshCw,
  Loader2,
  X,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { localizeCityText } from '@/i18n/localizeHelpers';
import { fetchProvidersByCategory } from '@/data/repositories/providerRepo';
import {
  DEFAULT_FILTERS,
  countActiveFilters,
  filterAndSortProviders,
  filterLiveAds,
  filterServices,
  getServiceDisplayName,
} from '@/lib/searchFilterUtils';
import { isWeddingEventsService } from '@/lib/weddingEventsConfig';
import { ServiceSectionTabs, type ServiceSectionKey } from '@/components/app/ServiceSectionTabs';
import type { JobAdRecord, ProviderRecord, SearchFilterState } from '@/types/models';
import { SearchFilterDrawer } from '@/components/app/SearchFilterDrawer';
import { BusinessAdCarousel } from '@/components/app/BusinessAdCarousel';
import { ServiceCard } from '@/components/app/ServiceCard';
import { ProviderCard } from '@/components/app/ProviderCard';
import { ReviewsDrawer } from '@/components/app/ReviewsDrawer';
import { QuickApplyModal } from '@/components/app/QuickApplyModal';
import { EmptyState } from '@/components/app/EmptyState';
import sangliHeritage from '@/assets/sangli-heritage.jpg';

export function HomePage() {
  const lang = useAppStore((s) => s.lang);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const userProfile = useAppStore((s) => s.userProfile);
  const locations = useAppStore((s) => s.locations);
  const services = useAppStore((s) => s.services);
  const liveAds = useAppStore((s) => s.liveAds);
  const catalogLoading = useAppStore((s) => s.catalogLoading);
  const loadCatalog = useAppStore((s) => s.loadCatalog);
  const loadLiveAds = useAppStore((s) => s.loadLiveAds);
  const cacheProviders = useAppStore((s) => s.cacheProviders);
  const providersCache = useAppStore((s) => s.providersCache);
  const pushToast = useAppStore((s) => s.pushToast);

  const copy = getAppCopy(lang);
  const [filters, setFilters] = useState<SearchFilterState>(DEFAULT_FILTERS);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedProviders, setSelectedProviders] = useState<ProviderRecord[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [reviewProvider, setReviewProvider] = useState<ProviderRecord | null>(null);
  const [applyAd, setApplyAd] = useState<JobAdRecord | null>(null);
  const [activeSection, setActiveSection] = useState<ServiceSectionKey>('home');

  useEffect(() => {
    void loadLiveAds();
  }, [loadLiveAds]);

  // When Scope === 'services' and user selects specific service chips, fetch those providers once (cached)
  useEffect(() => {
    if (filters.scope !== 'services' || filters.selectedServiceIds.length === 0) {
      setSelectedProviders([]);
      return;
    }
    let active = true;
    setLoadingProviders(true);
    Promise.all(
      filters.selectedServiceIds.slice(0, 4).map((catId) =>
        fetchProvidersByCategory(catId, { pageSize: 15 })
      )
    )
      .then((results) => {
        if (!active) return;
        const flat = results.flatMap((r) => r.items);
        cacheProviders(flat);
        setSelectedProviders(flat);
      })
      .catch(() => {
        if (active) setSelectedProviders([]);
      })
      .finally(() => {
        if (active) setLoadingProviders(false);
      });
    return () => {
      active = false;
    };
  }, [filters.scope, filters.selectedServiceIds.join(','), cacheProviders]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadCatalog(true), loadLiveAds(true)]);
      pushToast(copy.common.catalogRefreshed, 'success');
    } finally {
      setRefreshing(false);
    }
  };

  const activeFilterCount = countActiveFilters(filters);

  const visibleServices = useMemo(
    () => filterServices(services, filters),
    [services, filters]
  );

  const visibleAds = useMemo(() => {
    const filtered = filterLiveAds(liveAds, filters, { selectedCity });
    const hasExplicitAdFilter =
      filters.query.trim() !== '' ||
      filters.jobType !== 'all' ||
      filters.experience !== 'all';
    if (filtered.length > 0 || hasExplicitAdFilter) return filtered;
    return liveAds;
  }, [liveAds, filters, selectedCity]);

  const matchingProviders = useMemo(() => {
    const pool =
      filters.scope === 'services' && filters.selectedServiceIds.length > 0
        ? selectedProviders
        : Object.values(providersCache);
    if (pool.length === 0) return [];
    const shouldShow =
      (filters.scope === 'services' && filters.selectedServiceIds.length > 0) ||
      filters.sort !== 'default' ||
      filters.maxPrice !== null ||
      filters.maxKm !== null;
    if (!shouldShow) return [];
    return filterAndSortProviders(pool, filters, { selectedCity });
  }, [selectedProviders, providersCache, filters, selectedCity]);

  const quickPills = [
    {
      to: '/business-ad',
      label: copy.home.quickPostAd,
      icon: Megaphone,
      cls: 'bg-[#3d0e31] border-[#5d1d4a] text-white',
    },
  ];

  const hasNothing =
    !catalogLoading &&
    visibleServices.length === 0 &&
    visibleAds.length === 0 &&
    matchingProviders.length === 0;

  return (
    <div className="space-y-6">
      {/* Editorial Plum Hero Banner + Master Search */}
      <section className="relative app-hero-banner rounded-[24px] p-5 sm:p-7 lg:px-8 lg:py-7 overflow-hidden shadow-[0_14px_34px_-16px_rgba(46,10,36,0.45)]">
        {/* Decorative concentric arcs & coral accent dots */}
        <svg
          aria-hidden="true"
          viewBox="0 0 420 220"
          className="pointer-events-none absolute right-0 top-0 h-full w-[58%] opacity-35"
          fill="none"
        >
          <circle cx="340" cy="210" r="105" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
          <circle cx="340" cy="210" r="150" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
          <circle cx="340" cy="210" r="195" stroke="rgba(255,255,255,0.11)" strokeWidth="1" />
          <circle cx="340" cy="210" r="240" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <circle cx="204" cy="94" r="3.5" fill="#f06343" />
          <circle cx="268" cy="48" r="2.2" fill="#f7b7a5" />
          <circle cx="152" cy="148" r="2" fill="rgba(255,255,255,0.45)" />
        </svg>

        {/* Arched Sangli heritage bridge artwork on the right (desktop) */}
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute right-8 bottom-0 w-[300px] xl:w-[340px] h-[160px] xl:h-[175px] rounded-t-full overflow-hidden border-t border-x border-white/20 bg-[#ede3ef]/95"
        >
          <img
            src={sangliHeritage}
            alt=""
            className="w-full h-full object-cover object-center opacity-90"
            style={{ filter: 'sepia(0.18) hue-rotate(285deg) saturate(0.95) contrast(1.05)' }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(61,14,49,0.2) 0%, rgba(61,14,49,0.05) 55%, rgba(61,14,49,0.38) 100%)',
            }}
          />
        </div>

        <div className="relative z-10 space-y-4">
          {/* Full-width top bar: Location badge left, Refresh button pinned far right */}
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-white/95">
              <Briefcase className="w-3 h-3 text-[#f06343]" />
              {localizeCityText(selectedCity, locations, lang)}
            </span>
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/12 hover:bg-white/22 border border-white/20 text-[11.5px] font-semibold text-white transition-colors shrink-0 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{copy.home.refresh}</span>
            </button>
          </div>

          {/* Left copy + Master Search (stays crisp and readable beside right artwork) */}
          <div className="max-w-2xl lg:max-w-[58%] space-y-3">
            <h1 className="app-editorial font-bold text-2xl sm:text-3xl lg:text-[34px] leading-[1.12] text-white tracking-[-0.015em]">
              {copy.home.greeting}
            </h1>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-xl">
              {copy.home.heroSubtitle}
            </p>

            {/* Master Search + Filters trigger */}
            <div className="flex items-center gap-2.5 pt-1.5">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#6c5e6a] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={filters.query}
                  onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
                  placeholder={copy.home.searchPlaceholder}
                  aria-label={copy.home.searchPlaceholder}
                  className="w-full min-h-[46px] pl-10 pr-9 rounded-[14px] bg-white text-[#2e0a24] placeholder:text-[#847482] text-sm font-medium shadow-md focus:outline-none focus:ring-2 focus:ring-[#f06343]"
                />
                {filters.query && (
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, query: '' }))}
                    aria-label={copy.common.clearSearch}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6c5e6a] hover:text-[#2e0a24]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="app-coral-btn min-h-[46px] px-4 sm:px-5 rounded-[14px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span className="hidden sm:inline">{copy.home.filters}</span>
                {activeFilterCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-white text-[#3d0e31] text-[10px] font-extrabold flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Action Pills */}
      <section className="flex flex-wrap gap-2 sm:gap-2.5 pb-1">
        {quickPills.map((pill) => {
          const Icon = pill.icon;
          return (
            <Link
              key={pill.to}
              to={pill.to}
              className={`inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full border text-xs font-bold shadow-sm hover:opacity-90 transition-opacity ${pill.cls}`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{pill.label}</span>
            </Link>
          );
        })}
      </section>

      {/* Active filter chips summary */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[var(--app-muted)]">{copy.common.activeFilters}</span>
          {filters.scope !== 'all' && (
            <span className="px-2.5 py-1 rounded-full bg-[#3d0e31] text-white font-semibold">
              {filters.scope === 'services' ? copy.home.scopeServices : copy.home.scopeJobs}
            </span>
          )}
          {filters.selectedServiceIds.map((id) => {
            const svc = services.find((s) => s.id === id);
            return (
              <span
                key={id}
                className="px-2.5 py-1 rounded-full bg-[#fbeee6] border border-[#edd0bc] text-[#8c3d19] font-semibold"
              >
                {svc ? getServiceDisplayName(svc, lang) : id}
              </span>
            );
          })}
          {filters.maxPrice !== null && (
            <span className="px-2.5 py-1 rounded-full bg-[var(--app-soft)] border border-[var(--app-border)] font-semibold">
              ≤ ₹{filters.maxPrice}
            </span>
          )}
          {filters.maxKm !== null && (
            <span className="px-2.5 py-1 rounded-full bg-[var(--app-soft)] border border-[var(--app-border)] font-semibold">
              ≤ {filters.maxKm} {copy.common.km}
            </span>
          )}
          <button
            type="button"
            onClick={() => setFilters(DEFAULT_FILTERS)}
            className="text-[#ee6244] font-bold hover:underline ml-1"
          >
            {copy.home.clearFilters}
          </button>
        </div>
      )}

      {/* Live Business Advertisements Carousel */}
      {filters.scope !== 'services' && visibleAds.length > 0 && (
        <BusinessAdCarousel ads={visibleAds} onApply={(ad) => setApplyAd(ad)} />
      )}

      {/* Explore Services: Side-by-side tabs (Desktop) + Swipeable switcher (Mobile) */}
      {filters.scope !== 'jobs' && (() => {
        const homeServices = visibleServices.filter((s) => !isWeddingEventsService(s));
        const weddingServices = visibleServices.filter((s) => isWeddingEventsService(s));
        const displayedServices = activeSection === 'wedding' ? weddingServices : homeServices;

        if (catalogLoading) {
          return (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="app-card h-44 animate-pulse bg-[var(--app-soft)]" />
              ))}
            </div>
          );
        }

        if (homeServices.length === 0 && weddingServices.length === 0) return null;

        return (
          <ServiceSectionTabs
            active={activeSection}
            onChange={setActiveSection}
            homeCount={homeServices.length}
            weddingCount={weddingServices.length}
          >
            {displayedServices.length > 0 ? (
              <div className="stagger-grid grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                {displayedServices.map((svc) => (
                  <ServiceCard key={svc.id} service={svc} />
                ))}
              </div>
            ) : (
              <div className="app-card p-8 text-center text-xs text-[var(--app-muted)]">
                {lang === 'mr'
                  ? 'या विभागात सध्या कोणतीही सेवा उपलब्ध नाही.'
                  : lang === 'hi'
                  ? 'इस अनुभाग में अभी कोई सेवा उपलब्ध नहीं है।'
                  : 'No services available in this section yet.'}
              </div>
            )}
          </ServiceSectionTabs>
        );
      })()}

      {/* Matching Providers section when Services multi-select or price/km filter active */}
      {(loadingProviders || matchingProviders.length > 0) && (
        <section className="space-y-3">
          <h2 className="app-editorial font-bold text-lg sm:text-xl text-[var(--app-heading)]">
            {copy.home.matchingProviders}
          </h2>
          {loadingProviders ? (
            <div className="flex items-center gap-2 text-xs text-[var(--app-muted)] py-6">
              <Loader2 className="w-4 h-4 animate-spin text-[#ee6244]" />
              {copy.common.loadingExperts}
            </div>
          ) : (
            <div className="stagger-grid grid grid-cols-1 md:grid-cols-2 gap-4">
              {matchingProviders.map((provider) => (
                <ProviderCard
                  key={provider.id}
                  provider={provider}
                  onOpenReviews={setReviewProvider}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {hasNothing && (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title={copy.home.noResultsTitle}
          description={copy.home.noResultsBody}
          action={
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="app-coral-btn px-5 py-2.5 rounded-full text-xs font-bold"
            >
              {copy.home.clearFilters}
            </button>
          }
        />
      )}

      <SearchFilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        filters={filters}
        onChange={setFilters}
        services={services}
      />
      <ReviewsDrawer provider={reviewProvider} onClose={() => setReviewProvider(null)} />
      <QuickApplyModal ad={applyAd} onClose={() => setApplyAd(null)} />
    </div>
  );
}
