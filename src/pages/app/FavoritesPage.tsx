import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, LogIn } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { fetchProviderById } from '@/data/repositories/providerRepo';
import { fetchJobAdById } from '@/data/repositories/adsJobsRepo';
import type { JobAdRecord, ProviderRecord } from '@/types/models';
import { ProviderCard } from '@/components/app/ProviderCard';
import { JobAdCard } from '@/components/app/JobAdCard';
import { BookingModal } from '@/components/app/BookingModal';
import { ReviewsDrawer } from '@/components/app/ReviewsDrawer';
import { QuickApplyModal } from '@/components/app/QuickApplyModal';
import { EmptyState } from '@/components/app/EmptyState';

export function FavoritesPage() {
  const lang = useAppStore((s) => s.lang);
  const authUser = useAppStore((s) => s.authUser);
  const favoriteProviders = useAppStore((s) => s.favoriteProviders);
  const favoriteAds = useAppStore((s) => s.favoriteAds);
  const providersCache = useAppStore((s) => s.providersCache);
  const adsCache = useAppStore((s) => s.adsCache);
  const cacheProviders = useAppStore((s) => s.cacheProviders);
  const cacheAds = useAppStore((s) => s.cacheAds);
  const copy = getAppCopy(lang);

  const [savedProviders, setSavedProviders] = useState<ProviderRecord[]>([]);
  const [savedAds, setSavedAds] = useState<JobAdRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [bookingProvider, setBookingProvider] = useState<ProviderRecord | null>(null);
  const [reviewProvider, setReviewProvider] = useState<ProviderRecord | null>(null);
  const [applyAd, setApplyAd] = useState<JobAdRecord | null>(null);

  useEffect(() => {
    if (!authUser) {
      setSavedProviders([]);
      setSavedAds([]);
      return;
    }
    let active = true;
    const hydrate = async () => {
      setLoading(true);
      try {
        const missingProvIds = favoriteProviders.filter((id) => !providersCache[id]);
        const missingAdIds = favoriteAds.filter((id) => !adsCache[id]);

        const [fetchedProvs, fetchedAds] = await Promise.all([
          Promise.all(missingProvIds.map((id) => fetchProviderById(id).catch(() => null))),
          Promise.all(missingAdIds.map((id) => fetchJobAdById(id).catch(() => null))),
        ]);

        const validProvs = fetchedProvs.filter((p): p is ProviderRecord => Boolean(p));
        const validAds = fetchedAds.filter((a): a is JobAdRecord => Boolean(a));
        if (validProvs.length > 0) cacheProviders(validProvs);
        if (validAds.length > 0) cacheAds(validAds);

        if (!active) return;
        const provMap = { ...providersCache };
        validProvs.forEach((p) => {
          provMap[p.id] = p;
        });
        const adMap = { ...adsCache };
        validAds.forEach((a) => {
          adMap[a.id] = a;
        });

        setSavedProviders(
          favoriteProviders.map((id) => provMap[id]).filter((p): p is ProviderRecord => Boolean(p))
        );
        setSavedAds(favoriteAds.map((id) => adMap[id]).filter((a): a is JobAdRecord => Boolean(a)));
      } finally {
        if (active) setLoading(false);
      }
    };
    void hydrate();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser, favoriteProviders.join(','), favoriteAds.join(',')]);

  if (!authUser) {
    return (
      <div className="max-w-lg mx-auto py-8">
        <EmptyState
          icon={<Heart className="w-6 h-6" />}
          title={copy.favorites.title}
          description={copy.favorites.signInPrompt}
          action={
            <Link
              to="/login"
              className="app-coral-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold"
            >
              <LogIn className="w-4 h-4" />
              {copy.nav.login}
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="app-hero-banner rounded-[22px] p-5 sm:p-6">
        <h1 className="app-editorial font-bold text-2xl text-white">{copy.favorites.title}</h1>
        <p className="text-xs text-white/80 mt-1">
          {savedProviders.length} {copy.favorites.providersSuffix} • {savedAds.length} {copy.favorites.adsSuffix}
        </p>
      </div>

      {!loading && savedProviders.length === 0 && savedAds.length === 0 ? (
        <EmptyState
          icon={<Heart className="w-6 h-6" />}
          title={copy.favorites.empty}
          action={
            <Link
              to="/app"
              className="app-coral-btn px-5 py-2.5 rounded-full text-xs font-bold"
            >
              {copy.common.browseServices}
            </Link>
          }
        />
      ) : (
        <>
          {savedProviders.length > 0 && (
            <section className="space-y-3">
              <h2 className="app-editorial font-bold text-lg text-[var(--app-heading)]">
                {copy.favorites.providers}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {savedProviders.map((provider) => (
                  <ProviderCard
                    key={provider.id}
                    provider={provider}
                    onBook={setBookingProvider}
                    onOpenReviews={setReviewProvider}
                  />
                ))}
              </div>
            </section>
          )}

          {savedAds.length > 0 && (
            <section className="space-y-3">
              <h2 className="app-editorial font-bold text-lg text-[var(--app-heading)]">
                {copy.favorites.ads}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedAds.map((ad, idx) => (
                  <JobAdCard key={ad.id} ad={ad} index={idx} onApply={setApplyAd} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <BookingModal provider={bookingProvider} onClose={() => setBookingProvider(null)} />
      <ReviewsDrawer provider={reviewProvider} onClose={() => setReviewProvider(null)} />
      <QuickApplyModal ad={applyAd} onClose={() => setApplyAd(null)} />
    </div>
  );
}
