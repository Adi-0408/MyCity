import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MapPin, Phone, MessageCircle, Briefcase, ChevronRight, Megaphone, ArrowRight, Banknote } from 'lucide-react';
import type { JobAdRecord } from '@/types/models';
import { getPositionsSummary } from '@/lib/searchFilterUtils';
import { isValidImageSrc } from '@/lib/imageUpload';
import { openPhoneDialer, openWhatsAppChat } from '@/lib/contactLauncher';
import { FALLBACK_AD_IMAGES } from '@/data/defaults';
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

export function BusinessAdCarousel({ ads, onApply }: BusinessAdCarouselProps) {
  const lang = useAppStore((s) => s.lang);
  const favoriteAds = useAppStore((s) => s.favoriteAds);
  const toggleFavoriteAd = useAppStore((s) => s.toggleFavoriteAd);
  const copy = getAppCopy(lang);
  const [selectedAd, setSelectedAd] = useState<JobAdRecord | null>(null);

  if (ads.length === 0) return null;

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

      {/* Mobile-only 1:1 Square Sponsored Banner Carousel */}
      <div className="flex sm:hidden gap-3 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory">
        {ads.map((ad, idx) => {
          const candidate = ad.photoUrl || ad.imageUrl || '';
          const img = isValidImageSrc(candidate)
            ? candidate
            : FALLBACK_AD_IMAGES[idx % FALLBACK_AD_IMAGES.length];
          const posText = getPositionsSummary(ad.positions);

          return (
            <article
              key={`mob-${ad.id}`}
              onClick={() => setSelectedAd(ad)}
              className="snap-start shrink-0 w-full relative aspect-square rounded-[22px] overflow-hidden cursor-pointer bg-[#3d0e31] shadow-[0_12px_28px_-14px_rgba(46,10,36,0.45)]"
            >
              <img
                src={img}
                alt={ad.companyName}
                loading="lazy"
                className="w-full h-full object-cover"
              />
              {/* Dark plum scrim for crisp white text contrast */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#2e0a24]/92 via-[#2e0a24]/30 to-[#2e0a24]/45"
              />

              <div className="absolute inset-0 z-10 p-4 flex flex-col justify-between text-white">
                {/* Top row: Sponsored Ad + Job Type pills on left, View → pill on right */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f06343] text-[10px] font-bold text-white whitespace-nowrap shrink-0">
                      <Megaphone className="w-2.5 h-2.5" />
                      Sponsored Ad
                    </span>
                    {ad.jobType && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-sm border border-white/20 text-[10px] font-semibold text-white whitespace-nowrap shrink-0">
                        {getJobTypeLabel(ad.jobType, lang)}
                      </span>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white text-[#2e0a24] text-[11px] font-bold shadow-sm shrink-0">
                    <span>View</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>

                {/* Bottom: Company name + metadata */}
                <div className="space-y-1.5">
                  <h3 className="font-heading font-extrabold text-xl leading-tight text-white line-clamp-2 drop-shadow-sm">
                    {ad.companyName}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] font-semibold text-white/95">
                    {ad.payRange && (
                      <span className="inline-flex items-center gap-1 min-w-0">
                        <Banknote className="w-3.5 h-3.5 text-[#6ee7b7] shrink-0" />
                        <span className="truncate">{ad.payRange}</span>
                      </span>
                    )}
                    {posText && (
                      <span className="inline-flex items-center gap-1 min-w-0">
                        <Briefcase className="w-3.5 h-3.5 text-[#ffc400] shrink-0" />
                        <span className="truncate">{posText}</span>
                      </span>
                    )}
                    {(ad.place || ad.districtNameEn) && (
                      <span className="inline-flex items-center gap-1 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-[#f06343] shrink-0" />
                        <span className="truncate">{ad.place || ad.districtNameEn}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Desktop / Tablet 1:1 Square Ad Carousel */}
      <div className="hidden sm:flex gap-3.5 overflow-x-auto no-scrollbar pb-2 snap-x snap-mandatory">
        {ads.map((ad, idx) => {
          const candidate = ad.photoUrl || ad.imageUrl || '';
          const img = isValidImageSrc(candidate)
            ? candidate
            : FALLBACK_AD_IMAGES[idx % FALLBACK_AD_IMAGES.length];
          const isFav = favoriteAds.includes(ad.id);
          const posText = getPositionsSummary(ad.positions);

          return (
            <article
              key={ad.id}
              onClick={() => setSelectedAd(ad)}
              className="snap-start shrink-0 w-[260px] sm:w-[280px] app-card overflow-hidden cursor-pointer hover:border-[#ee6244]/50 transition-all group"
            >
              <div className="relative aspect-square w-full bg-[#3d0e31] overflow-hidden">
                <img
                  src={img}
                  alt={ad.companyName}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#21071b]/85 via-[#21071b]/20 to-transparent" />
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
                <div className="absolute bottom-2.5 left-3 right-3 text-white">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f06343] text-[10px] font-bold uppercase tracking-wide">
                    <Briefcase className="w-2.5 h-2.5" />
                    {getJobTypeLabel(ad.jobType, lang)}
                  </span>
                  <h3 className="font-heading font-bold text-sm mt-1 truncate">
                    {ad.companyName}
                  </h3>
                </div>
              </div>

              <div className="p-3.5 space-y-2">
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
                className="w-full h-48 object-cover rounded-[14px] border border-[var(--app-border)]"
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
