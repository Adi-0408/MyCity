import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  SlidersHorizontal,
  Loader2,
  MapPin,
  X,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { localizeCityText } from '@/i18n/localizeHelpers';
import { fetchAllLiveProviders, fetchProvidersByCategory } from '@/data/repositories/providerRepo';
import {
  DEFAULT_FILTERS,
  countActiveFilters,
  filterAndSortProviders,
  filterLiveAds,
  filterServices,
  getServiceDisplayName,
} from '@/lib/searchFilterUtils';
import { isWeddingEventsService } from '@/lib/weddingEventsConfig';
import { lookupIndianPincode, type PincodeInfo } from '@/lib/pincodeLookup';
import { ServiceSectionTabs, type ServiceSectionKey } from '@/components/app/ServiceSectionTabs';
import type { JobAdRecord, ProviderRecord, SearchFilterState } from '@/types/models';
import { SearchFilterDrawer } from '@/components/app/SearchFilterDrawer';
import { BusinessAdCarousel } from '@/components/app/BusinessAdCarousel';
import { ServiceCard } from '@/components/app/ServiceCard';
import { ProviderCard } from '@/components/app/ProviderCard';
import { ReviewsDrawer } from '@/components/app/ReviewsDrawer';
import { QuickApplyModal } from '@/components/app/QuickApplyModal';
import { EmptyState } from '@/components/app/EmptyState';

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
  const [allProviders, setAllProviders] = useState<ProviderRecord[]>([]);
  const allProvidersLoadedRef = useRef(false);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [pincodeInfo, setPincodeInfo] = useState<PincodeInfo | null>(null);
  const [pincodeLoading, setPincodeLoading] = useState(false);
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
      allProvidersLoadedRef.current = false;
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

  const resolvedLocationTerms = useMemo(() => {
    if (!pincodeInfo) return [];
    return [pincodeInfo.city, pincodeInfo.district, ...pincodeInfo.villages].filter(Boolean);
  }, [pincodeInfo]);

  const visibleAds = useMemo(() => {
    const filtered = filterLiveAds(liveAds, filters, {
      selectedCity,
      ignoreCityWhenSearching: true,
      resolvedLocationTerms,
    });
    const hasExplicitAdFilter =
      filters.query.trim() !== '' ||
      filters.jobType !== 'all' ||
      filters.experience !== 'all';
    if (filtered.length > 0 || hasExplicitAdFilter) return filtered;
    return liveAds;
  }, [liveAds, filters, selectedCity, resolvedLocationTerms]);

  // Fetch all live providers once when the user searches (without cancelling when they keep typing!)
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (allProvidersLoadedRef.current) return;
    if (!filters.query.trim()) return;
    allProvidersLoadedRef.current = true;
    setLoadingProviders(true);
    fetchAllLiveProviders(250)
      .then((list) => {
        if (!isMountedRef.current) return;
        cacheProviders(list);
        setAllProviders(list);
      })
      .catch(() => {
        allProvidersLoadedRef.current = false;
      })
      .finally(() => {
        if (isMountedRef.current) setLoadingProviders(false);
      });
  }, [filters.query, cacheProviders]);

  // Resolve 6-digit Indian pincode to village/city/district name
  useEffect(() => {
    const clean = filters.query.replace(/[\s-]/g, '');
    if (!/^\d{6}$/.test(clean)) {
      setPincodeInfo(null);
      setPincodeLoading(false);
      return;
    }
    let active = true;
    setPincodeLoading(true);
    lookupIndianPincode(clean)
      .then((info) => {
        if (active) setPincodeInfo(info);
      })
      .finally(() => {
        if (active) setPincodeLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters.query]);

  const matchingProviders = useMemo(() => {
    const hasQuery = filters.query.trim() !== '';
    const poolMap = new Map<string, ProviderRecord>();
    const sourceList =
      filters.scope === 'services' && filters.selectedServiceIds.length > 0
        ? selectedProviders
        : hasQuery
        ? [...allProviders, ...Object.values(providersCache)]
        : Object.values(providersCache);

    sourceList.forEach((p) => poolMap.set(p.id, p));
    const pool = Array.from(poolMap.values());
    if (pool.length === 0) return [];

    const shouldShow =
      hasQuery ||
      (filters.scope === 'services' && filters.selectedServiceIds.length > 0) ||
      filters.sort !== 'default' ||
      filters.maxPrice !== null ||
      filters.maxKm !== null;
    if (!shouldShow) return [];
    return filterAndSortProviders(pool, filters, {
      selectedCity,
      ignoreCityWhenSearching: true,
      resolvedLocationTerms,
    });
  }, [selectedProviders, allProviders, providersCache, filters, selectedCity, resolvedLocationTerms]);

  const hasNothing =
    !catalogLoading &&
    !loadingProviders &&
    !pincodeLoading &&
    filters.query.trim() === '' &&
    visibleServices.length === 0 &&
    visibleAds.length === 0 &&
    matchingProviders.length === 0;

  const cityLabel = localizeCityText(selectedCity, locations, lang);

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Calm Editorial Ivory Hero + Floating Search Pill */}
      <section className="relative pt-4 sm:pt-8 pb-2 flex flex-col items-center text-center">
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className="app-editorial font-bold text-3xl sm:text-4xl lg:text-[46px] leading-[1.12] text-[var(--app-heading)] tracking-[-0.02em] max-w-2xl"
        >
          {lang === 'mr'
            ? `${cityLabel} मध्ये विश्वासार्ह मदत, सहज शोधा.`
            : lang === 'hi'
            ? `${cityLabel} में भरोसेमंद मदद, आसानी से खोजें।`
            : `Find trusted help in ${cityLabel}, effortlessly.`}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="mt-3 text-sm sm:text-[15px] text-[var(--app-muted)] max-w-xl leading-relaxed"
        >
          {copy.home.heroSubtitle}
        </motion.p>

        {/* Floating White Pill Search Bar */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 w-full max-w-2xl"
        >
          <div className="app-search-pill flex items-center gap-2 rounded-full pl-4 sm:pl-5 pr-2 py-2">
            <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[var(--app-muted)] shrink-0" />
            <input
              type="search"
              value={filters.query}
              onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
              placeholder={copy.home.searchPlaceholder}
              aria-label={copy.home.searchPlaceholder}
              className="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] text-[var(--app-heading)] placeholder:text-[var(--app-muted)] font-medium focus:outline-none py-1.5"
            />
            {filters.query && (
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, query: '' }))}
                aria-label={copy.common.clearSearch}
                className="p-1.5 rounded-full text-[var(--app-muted)] hover:text-[var(--app-heading)] hover:bg-[var(--app-soft)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={copy.home.filters}
              className="relative p-2 rounded-full text-[var(--app-heading)] hover:bg-[var(--app-soft)] transition-colors shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" />
              {activeFilterCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#3d0e31] text-white text-[9.5px] font-extrabold flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="app-coral-btn px-5 sm:px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold shrink-0"
            >
              {lang === 'mr' ? 'शोधा' : lang === 'hi' ? 'खोजें' : 'Search'}
            </button>
          </div>
        </motion.div>

        {/* 4 Minimal Floating Quick-Filter Pills */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="mt-4 flex flex-wrap items-center justify-center gap-2"
        >
          <button
            type="button"
            onClick={() => {
              setFilters((prev) => ({ ...prev, scope: 'all' }));
              setActiveSection('home');
            }}
            className="px-3.5 py-1.5 rounded-full bg-[var(--app-surface)] border border-[var(--app-border)] hover:border-[#ee6244]/50 text-xs font-semibold text-[var(--app-heading)] shadow-[0_2px_8px_-4px_rgba(61,14,49,0.08)] transition-all"
          >
            {lang === 'mr' ? 'होम सर्व्हिसेस' : lang === 'hi' ? 'होम सर्विसेस' : 'Home Repair'}
          </button>
          <button
            type="button"
            onClick={() => {
              setFilters((prev) => ({ ...prev, scope: 'all' }));
              setActiveSection('wedding');
            }}
            className="px-3.5 py-1.5 rounded-full bg-[var(--app-surface)] border border-[var(--app-border)] hover:border-[#ee6244]/50 text-xs font-semibold text-[var(--app-heading)] shadow-[0_2px_8px_-4px_rgba(61,14,49,0.08)] transition-all"
          >
            {lang === 'mr' ? 'लग्न आणि इव्हेंट्स' : lang === 'hi' ? 'शादी और इवेंट्स' : 'Weddings & Events'}
          </button>
          <Link
            to="/jobs"
            className="px-3.5 py-1.5 rounded-full bg-[var(--app-surface)] border border-[var(--app-border)] hover:border-[#ee6244]/50 text-xs font-semibold text-[var(--app-heading)] shadow-[0_2px_8px_-4px_rgba(61,14,49,0.08)] transition-all"
          >
            {copy.nav.jobs}
          </Link>
          <Link
            to="/emergency"
            className="px-3.5 py-1.5 rounded-full bg-[var(--app-surface)] border border-[var(--app-border)] hover:border-[#c81e3a]/50 text-xs font-semibold text-[#a62639] dark:text-rose-200 shadow-[0_2px_8px_-4px_rgba(61,14,49,0.08)] transition-all"
          >
            {copy.nav.emergency}
          </Link>
        </motion.div>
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

      {/* Matching Service Providers — shown directly below search bar when searching */}
      {(loadingProviders || matchingProviders.length > 0 || filters.query.trim() !== '') && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="app-editorial font-bold text-lg sm:text-xl text-[var(--app-heading)]">
              {copy.home.matchingProviders}
              {!loadingProviders && matchingProviders.length > 0 && (
                <span className="ml-2 text-xs font-bold text-[#ee6244]">
                  ({matchingProviders.length})
                </span>
              )}
            </h2>
            {filters.query.trim() !== '' && (
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, query: '' }))}
                className="text-xs font-bold text-[#ee6244] hover:underline"
              >
                {copy.common.clearSearch}
              </button>
            )}
          </div>
          {filters.query.trim() !== '' && (pincodeLoading || pincodeInfo) && (
            <div className="px-4 py-3 rounded-2xl bg-[#efeaf0] dark:bg-[#5d1d4a]/30 border border-[#dfd5e1] dark:border-white/10 text-xs space-y-2.5">
              {pincodeLoading ? (
                <div className="flex items-center gap-2 text-[var(--app-muted)]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#ee6244]" />
                  <span>Looking up pincode {filters.query.trim()}...</span>
                </div>
              ) : pincodeInfo ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#ee6244] shrink-0" />
                    <span className="font-bold text-[#3d0e31] dark:text-white">
                      {pincodeInfo.displayLabel}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white/85 dark:bg-white/10 border border-[#dfd5e1] dark:border-white/15 text-[10.5px] font-bold text-[#5d1d4a] dark:text-white/85">
                      {pincodeInfo.pincode}
                    </span>
                    <span className="text-[11px] font-medium text-[var(--app-muted)]">
                      {pincodeInfo.villages.length}{' '}
                      {pincodeInfo.villages.length === 1 ? 'location' : 'locations'}
                    </span>
                  </div>
                  {pincodeInfo.villages.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {pincodeInfo.villages.map((locName) => (
                        <button
                          key={locName}
                          type="button"
                          onClick={() => setFilters((prev) => ({ ...prev, query: locName }))}
                          className="px-2.5 py-1 rounded-full bg-white/90 dark:bg-white/10 hover:bg-[#3d0e31] hover:text-white hover:border-[#3d0e31] dark:hover:bg-[#ee6244] dark:hover:border-[#ee6244] border border-[#dfd5e1] dark:border-white/15 text-[11px] font-semibold text-[#3d0e31] dark:text-white/90 transition-colors"
                        >
                          {locName}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : null}
            </div>
          )}

          {loadingProviders ? (
            <div className="flex items-center gap-2 text-xs text-[var(--app-muted)] py-6">
              <Loader2 className="w-4 h-4 animate-spin text-[#ee6244]" />
              {copy.common.loadingExperts}
            </div>
          ) : matchingProviders.length > 0 ? (
            <div className="stagger-grid grid grid-cols-1 md:grid-cols-2 gap-4">
              {matchingProviders.map((provider) => (
                <ProviderCard
                  key={provider.id}
                  provider={provider}
                  onOpenReviews={setReviewProvider}
                />
              ))}
            </div>
          ) : (
            <div className="app-card p-6 text-center text-xs text-[var(--app-muted)]">
              No service providers found for &ldquo;{filters.query.trim()}&rdquo;. Try another city, village, or pincode.
            </div>
          )}
        </section>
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
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {displayedServices.map((svc, idx) => (
                  <ServiceCard key={svc.id} service={svc} index={idx} />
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
