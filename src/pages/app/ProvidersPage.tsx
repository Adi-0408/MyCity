import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BadgeCheck,
  Clock,
  Heart,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  Star,
  Wrench,
  X,
} from 'lucide-react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { localizeCityText } from '@/i18n/localizeHelpers';
import { fetchProvidersByCategory } from '@/data/repositories/providerRepo';
import { logProviderCall } from '@/data/repositories/bookingRepo';
import {
  DEFAULT_FILTERS,
  extractProviderPrice,
  filterAndSortProviders,
  getProviderDisplayName,
  getServiceDisplayName,
} from '@/lib/searchFilterUtils';
import { isWeddingEventsService } from '@/lib/weddingEventsConfig';
import { isValidImageSrc } from '@/lib/imageUpload';
import { openPhoneDialer, openWhatsAppChat } from '@/lib/contactLauncher';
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
  const authUser = useAppStore((s) => s.authUser);
  const userProfile = useAppStore((s) => s.userProfile);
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
  const [selectedProvider, setSelectedProvider] = useState<ProviderRecord | null>(null);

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
        if (reset && res.items.length > 0) {
          setSelectedProvider((curr) => curr || res.items[0]);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [serviceId, cursor, cacheProviders]
  );

  useEffect(() => {
    setSelectedProvider(null);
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
    setSelectedProvider((prev) =>
      prev && prev.id === providerId ? { ...prev, rating, reviewCount } : prev
    );
  };

  const handleQuickCall = (provider: ProviderRecord) => {
    const caller =
      userProfile ||
      (authUser
        ? {
            uid: authUser.uid,
            name: authUser.displayName || authUser.email?.split('@')[0] || 'Customer',
            email: authUser.email || '',
            role: 'customer' as const,
            city: selectedCity === 'All Cities' ? '' : selectedCity,
            phone: authUser.phoneNumber || '',
            address: '',
            favoriteProviders: [],
            favoriteAds: [],
          }
        : null);
    void logProviderCall(provider, caller, selectedCity).catch(() => {});
    openPhoneDialer(provider.phone);
  };

  const activeName = selectedProvider ? getProviderDisplayName(selectedProvider) : '';
  const activePrice = selectedProvider ? extractProviderPrice(selectedProvider) : null;
  const activeAvatar = selectedProvider
    ? isValidImageSrc(selectedProvider.profilePhotoPath)
      ? selectedProvider.profilePhotoPath
      : isValidImageSrc(selectedProvider.photoUrl)
      ? selectedProvider.photoUrl
      : isValidImageSrc(selectedProvider.shopPhotoPath)
      ? selectedProvider.shopPhotoPath
      : ''
    : '';

  return (
    <div className="space-y-6">
      {/* Clean Header & Breadcrumb */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1.5">
          <Link
            to="/app"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-muted)] hover:text-[var(--app-heading)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {copy.providers.back}
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="app-editorial font-bold text-2xl sm:text-3xl text-[var(--app-heading)]">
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
          <p className="text-xs sm:text-sm text-[var(--app-muted)]">
            {filtered.length} {copy.providers.expertsSuffix} • {localizeCityText(selectedCity, locations, lang)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadPage(true)}
          className="w-9 h-9 rounded-full bg-[var(--app-surface)] border border-[var(--app-border)] hover:border-[#ee6244]/50 flex items-center justify-center text-[var(--app-heading)] transition-colors"
          aria-label={copy.home.refresh}
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Calm Inline Search + Minimal Filter Chips */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--app-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
            placeholder={copy.providers.searchPlaceholder}
            className="app-input w-full min-h-[42px] pl-10 pr-3 rounded-full text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAvailableOnly((v) => !v)}
            className={cn(
              'px-3.5 py-2 rounded-full border text-xs font-semibold transition-colors',
              availableOnly
                ? 'bg-[#3d0e31] border-[#3d0e31] text-white dark:bg-[#ee6244] dark:border-[#ee6244]'
                : 'bg-[var(--app-surface)] border-[var(--app-border)] text-[var(--app-heading)]'
            )}
          >
            {copy.providers.available}
          </button>
          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1 px-3.5 py-2 rounded-full border text-xs font-semibold transition-colors',
              savedOnly
                ? 'bg-[#ee6244] border-[#ee6244] text-white'
                : 'bg-[var(--app-surface)] border-[var(--app-border)] text-[var(--app-heading)]'
            )}
          >
            <Heart className={cn('w-3 h-3', savedOnly && 'fill-white')} />
            {copy.providers.savedOnly}
          </button>
          <select
            value={filters.sort}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                sort: e.target.value as SearchFilterState['sort'],
              }))
            }
            aria-label={copy.providers.sortAria}
            className="app-input min-h-[36px] px-3 rounded-full text-xs font-semibold"
          >
            <option value="default">{copy.home.sortDefault}</option>
            <option value="price_asc">{copy.home.sortPriceAsc}</option>
            <option value="price_desc">{copy.home.sortPriceDesc}</option>
            <option value="km_asc">{copy.home.sortKmAsc}</option>
            <option value="km_desc">{copy.home.sortKmDesc}</option>
          </select>
        </div>
      </div>

      {/* Main Content: 65 / 35 Split Layout on Desktop */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="app-card h-36 animate-pulse bg-[var(--app-soft)]" />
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 65% — Provider Stack */}
          <div className={cn('space-y-3.5', selectedProvider ? 'lg:col-span-8' : 'lg:col-span-12')}>
            {filtered.map((provider) => (
              <ProviderCard
                key={provider.id}
                provider={provider}
                selected={selectedProvider?.id === provider.id}
                onSelect={setSelectedProvider}
                onOpenReviews={setReviewProvider}
              />
            ))}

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
          </div>

          {/* Right 35% — Sticky Animated Quick Connect Panel (Desktop) */}
          <AnimatePresence mode="wait">
            {selectedProvider && (
              <motion.aside
                key={selectedProvider.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                className="hidden lg:block lg:col-span-4 sticky top-24"
              >
                <div className="app-card p-6 space-y-5 shadow-[0_18px_40px_-16px_rgba(61,14,49,0.16)]">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-heading font-bold text-base text-[var(--app-heading)] truncate">
                      {activeName}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSelectedProvider(null)}
                      aria-label="Close panel"
                      className="p-1.5 rounded-full text-[var(--app-muted)] hover:bg-[var(--app-soft)] hover:text-[var(--app-heading)] transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Compact Summary Row */}
                  <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[var(--app-soft)] border border-[var(--app-border)]">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-full overflow-hidden bg-gradient-to-br from-[#3d0e31] to-[#5d1d4a] text-white font-heading font-bold text-lg flex items-center justify-center shrink-0">
                        {activeAvatar ? (
                          <img src={activeAvatar} alt={activeName} className="w-full h-full object-cover" />
                        ) : (
                          activeName.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="font-bold text-sm text-[var(--app-heading)] truncate">
                            {activeName}
                          </span>
                          {selectedProvider.isVerified && (
                            <BadgeCheck className="w-4 h-4 text-[#10B981] shrink-0" />
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--app-muted)]">
                          <Star className="w-3.5 h-3.5 fill-[#FFB800] text-[#FFB800]" />
                          {Number(selectedProvider.rating || 0).toFixed(1)} ({selectedProvider.reviewCount || 0})
                        </span>
                      </div>
                    </div>
                    {activePrice !== null && (
                      <span className="font-heading font-extrabold text-lg text-[var(--app-heading)] shrink-0">
                        ₹{activePrice}
                      </span>
                    )}
                  </div>

                  {/* Key Details */}
                  <div className="space-y-2.5 text-xs text-[var(--app-muted)]">
                    {(selectedProvider.address || selectedProvider.townNameEn || selectedProvider.districtId) && (
                      <div className="flex items-start gap-2.5 p-3 rounded-xl border border-[var(--app-border)]">
                        <MapPin className="w-4 h-4 text-[#ee6244] shrink-0 mt-0.5" />
                        <span className="text-[var(--app-heading)] font-medium">
                          {selectedProvider.address || selectedProvider.townNameEn || selectedProvider.districtId}
                        </span>
                      </div>
                    )}
                    {selectedProvider.workTime && (
                      <div className="flex items-center gap-2.5 p-3 rounded-xl border border-[var(--app-border)]">
                        <Clock className="w-4 h-4 text-[#ee6244] shrink-0" />
                        <span className="text-[var(--app-heading)] font-medium">
                          {selectedProvider.workTime}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Clear Primary & Secondary CTAs */}
                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleQuickCall(selectedProvider)}
                      className="app-coral-btn w-full py-3 rounded-full text-sm font-bold inline-flex items-center justify-center gap-2"
                    >
                      <Phone className="w-4 h-4" />
                      <span>{copy.providers.call} {activeName.split(' ')[0]}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        openWhatsAppChat(
                          selectedProvider.whatsapp || selectedProvider.phone,
                          `Hi ${activeName}, I found your contact on ApnoCity.`
                        )
                      }
                      className="w-full py-2.5 rounded-full bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>{copy.providers.whatsapp}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setReviewProvider(selectedProvider)}
                      className="w-full py-2.5 rounded-full bg-[var(--app-soft)] hover:bg-[var(--app-tint)] text-[var(--app-heading)] text-xs font-bold transition-colors"
                    >
                      {copy.providers.reviews} ({selectedProvider.reviewCount || 0})
                    </button>
                  </div>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
      )}

      <ReviewsDrawer
        provider={reviewProvider}
        onClose={() => setReviewProvider(null)}
        onRatingUpdated={handleRatingUpdated}
      />
    </div>
  );
}
