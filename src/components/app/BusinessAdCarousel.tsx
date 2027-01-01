import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, MapPin, Phone, MessageCircle, Briefcase, ChevronRight } from 'lucide-react';
import type { JobAdRecord } from '@/types/models';
import { getPositionsSummary } from '@/lib/searchFilterUtils';
import { isValidImageSrc } from '@/lib/imageUpload';
import { openPhoneDialer, openWhatsAppChat } from '@/lib/contactLauncher';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { getExperienceLabel, getJobTypeLabel } from '@/i18n/localizeHelpers';
import { formatShortDate } from '@/lib/dateUtils';
import { ModalDialog } from './ModalDialog';
import { cn } from './cn';

interface BusinessAdCarouselProps {
  ads: JobAdRecord[];
  onApply?: (ad: JobAdRecord) => void;
}

function isBusinessAdItem(ad: JobAdRecord): boolean {
  const jt = String(ad.jobType || '').trim().toLowerCase();
  const company = String(ad.companyName || '').trim().toLowerCase();
  return (
    jt.includes('business') ||
    jt === 'ad' ||
    jt === 'advertisement' ||
    jt === 'banner' ||
    company === 'business ad'
  );
}

export function BusinessAdCarousel({ ads, onApply }: BusinessAdCarouselProps) {
  const navigate = useNavigate();
  const lang = useAppStore((s) => s.lang);
  const favoriteAds = useAppStore((s) => s.favoriteAds);
  const toggleFavoriteAd = useAppStore((s) => s.toggleFavoriteAd);
  const copy = getAppCopy(lang);
  const [selectedAd, setSelectedAd] = useState<JobAdRecord | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const mobileScrollRef = useRef<HTMLDivElement>(null);

  if (ads.length === 0) return null;

  const handleAdClick = (ad: JobAdRecord) => {
    // Business Ads stay on the Home screen and never redirect anywhere.
    if (isBusinessAdItem(ad)) return;

    if (ad.openMode === 'section') {
      navigate('/jobs');
      return;
    }
    navigate(`/jobs?adId=${encodeURIComponent(ad.id)}`);
  };

  const handleMobileScroll = () => {
    const el = mobileScrollRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeSlide) setActiveSlide(Math.max(0, Math.min(ads.length - 1, idx)));
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="app-editorial font-bold text-lg sm:text-xl text-[var(--app-heading)]">
          {copy.home.liveAds}
        </h2>
        <Link
          to="/jobs"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#ee6244] hover:underline"
        >
          <span>{copy.home.viewAll}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Mobile clean landscape banner carousel (matches mobile app) */}
      <div className="sm:hidden space-y-2.5">
        <div
          ref={mobileScrollRef}
          onScroll={handleMobileScroll}
          className="flex gap-3 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory"
        >
          {ads.map((ad) => {
            const candidate = ad.photoUrl || ad.imageUrl || '';
            const img = isValidImageSrc(candidate) ? candidate : '';
            const isBiz = isBusinessAdItem(ad);

            return (
              <article
                key={`mob-${ad.id}`}
                onClick={isBiz ? undefined : () => handleAdClick(ad)}
                className={cn(
                  'snap-start shrink-0 w-full relative aspect-[1024/500] rounded-[18px] overflow-hidden bg-[var(--app-surface)] border border-[var(--app-border)]/60 shadow-[0_8px_22px_-12px_rgba(46,10,36,0.32)]',
                  !isBiz && 'cursor-pointer'
                )}
              >
                {img ? (
                  <img
                    src={img}
                    alt={ad.companyName}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                ) : null}
              </article>
            );
          })}
        </div>

        {ads.length > 1 && (
          <div className="flex items-center justify-center gap-1.5" aria-hidden="true">
            {ads.map((ad, idx) => (
              <span
                key={`dot-${ad.id}`}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300',
                  idx === activeSlide
                    ? 'w-5 bg-[#3d0e31] dark:bg-[#ee6244]'
                    : 'w-1.5 bg-[#dfd5e1] dark:bg-white/25'
                )}
              />
            ))}
          </div>
        )}
      </div>

      {/* Desktop / Tablet clean landscape ad carousel */}
      <div className="hidden sm:flex gap-3.5 overflow-x-auto no-scrollbar pb-2 snap-x snap-mandatory">
        {ads.map((ad) => {
          const candidate = ad.photoUrl || ad.imageUrl || '';
          const img = isValidImageSrc(candidate) ? candidate : '';
          const isFav = favoriteAds.includes(ad.id);
          const posText = getPositionsSummary(ad.positions);
          const isBiz = isBusinessAdItem(ad);

          return (
            <article
              key={ad.id}
              onClick={isBiz ? undefined : () => handleAdClick(ad)}
              className={cn(
                'snap-start shrink-0 w-[320px] md:w-[360px] app-card overflow-hidden transition-all group',
                !isBiz && 'cursor-pointer hover:border-[#ee6244]/50'
              )}
            >
              <div className="relative aspect-[1024/500] w-full bg-[var(--app-soft)] overflow-hidden">
                {img ? (
                  <img
                    src={img}
                    alt={ad.companyName}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : null}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void toggleFavoriteAd(ad.id);
                  }}
                  aria-label={isFav ? copy.common.removeSavedAd : copy.common.saveAd}
                  className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 text-[#3d0e31] flex items-center justify-center shadow"
                >
                  <Heart
                    className={cn('w-4 h-4', isFav && 'fill-[#ee6244] text-[#ee6244]')}
                  />
                </button>
              </div>

              <div className="p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-heading font-bold text-sm text-[var(--app-heading)] truncate">
                    {ad.companyName}
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f06343]/12 text-[#d94d30] text-[10px] font-bold uppercase tracking-wide shrink-0">
                    <Briefcase className="w-2.5 h-2.5" />
                    {getJobTypeLabel(ad.jobType, lang)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-[var(--app-muted)] truncate">
                    <MapPin className="w-3.5 h-3.5 text-[#ee6244] shrink-0" />
                    <span className="truncate">{ad.place || ad.districtNameEn || copy.common.localArea}</span>
                  </span>
                  {ad.payRange && (
                    <span className="font-bold text-[#255320] dark:text-emerald-300 shrink-0">
                      {ad.payRange}
                    </span>
                  )}
                </div>
                {posText && (
                  <p className="text-[11px] text-[var(--app-muted)] line-clamp-1">{posText}</p>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <ModalDialog
        open={Boolean(selectedAd)}
        onClose={() => setSelectedAd(null)}
        title={selectedAd?.companyName || copy.common.adDetails}
        subtitle={selectedAd?.place || selectedAd?.districtNameEn}
      >
        {selectedAd && (
          <div className="space-y-4">
            {isValidImageSrc(selectedAd.photoUrl || selectedAd.imageUrl) && (
              <img
                src={selectedAd.photoUrl || selectedAd.imageUrl}
                alt={selectedAd.companyName}
                className="w-full aspect-[1024/500] object-contain rounded-[14px] border border-[var(--app-border)] bg-[var(--app-soft)]"
              />
            )}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-[12px] bg-[var(--app-soft)] border border-[var(--app-border)]">
                <span className="block text-[var(--app-muted)]">{copy.common.jobAdType}</span>
                <span className="font-bold text-[var(--app-heading)]">{getJobTypeLabel(selectedAd.jobType, lang)}</span>
              </div>
              <div className="p-3 rounded-[12px] bg-[var(--app-soft)] border border-[var(--app-border)]">
                <span className="block text-[var(--app-muted)]">{copy.common.payOffer}</span>
                <span className="font-bold text-[#255320] dark:text-emerald-300">
                  {selectedAd.payRange || copy.common.contactDirectly}
                </span>
              </div>
              <div className="p-3 rounded-[12px] bg-[var(--app-soft)] border border-[var(--app-border)]">
                <span className="block text-[var(--app-muted)]">{copy.home.experience}</span>
                <span className="font-bold text-[var(--app-heading)]">{getExperienceLabel(selectedAd.experience, lang)}</span>
              </div>
              <div className="p-3 rounded-[12px] bg-[var(--app-soft)] border border-[var(--app-border)]">
                <span className="block text-[var(--app-muted)]">{copy.common.validUntil}</span>
                <span className="font-bold text-[var(--app-heading)]">
                  {formatShortDate(selectedAd.endDate, lang) || copy.common.active}
                </span>
              </div>
            </div>
            {getPositionsSummary(selectedAd.positions) && (
              <div className="text-xs">
                <span className="font-bold text-[var(--app-heading)]">{copy.common.positionsOffer}: </span>
                <span className="text-[var(--app-muted)]">{getPositionsSummary(selectedAd.positions)}</span>
              </div>
            )}
            {selectedAd.descriptionEn && (
              <p className="text-sm text-[var(--app-text)] leading-relaxed">
                {selectedAd.descriptionEn}
              </p>
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => openPhoneDialer(selectedAd.phone)}
                className="app-plum-btn flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full text-xs font-bold"
              >
                <Phone className="w-3.5 h-3.5" /> {copy.common.call}
              </button>
              <button
                type="button"
                onClick={() =>
                  openWhatsAppChat(
                    selectedAd.whatsapp || selectedAd.phone,
                    `Hi ${selectedAd.companyName}, I saw your listing on ApnoCity.`
                  )
                }
                className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold"
              >
                <MessageCircle className="w-3.5 h-3.5" /> {copy.common.whatsapp}
              </button>
              {onApply && (
                <button
                  type="button"
                  onClick={() => {
                    const ad = selectedAd;
                    setSelectedAd(null);
                    onApply(ad);
                  }}
                  className="app-coral-btn w-full py-2.5 px-4 rounded-full text-xs font-bold"
                >
                  {copy.jobs.applyNow}
                </button>
              )}
            </div>
          </div>
        )}
      </ModalDialog>
    </section>
  );
}
