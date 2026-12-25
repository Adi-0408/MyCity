import { Heart, MapPin, Phone, MessageCircle, Briefcase, Clock } from 'lucide-react';
import type { JobAdRecord } from '@/types/models';
import { getPositionsSummary } from '@/lib/searchFilterUtils';
import { isValidImageSrc } from '@/lib/imageUpload';
import { openPhoneDialer, openWhatsAppChat } from '@/lib/contactLauncher';
import { formatShortDate } from '@/lib/dateUtils';
import { FALLBACK_AD_IMAGES } from '@/data/defaults';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { getExperienceLabel, getJobTypeLabel } from '@/i18n/localizeHelpers';
import { cn } from './cn';

interface JobAdCardProps {
  ad: JobAdRecord;
  index?: number;
  onApply: (ad: JobAdRecord) => void;
}

export function JobAdCard({ ad, index = 0, onApply }: JobAdCardProps) {
  const lang = useAppStore((s) => s.lang);
  const favoriteAds = useAppStore((s) => s.favoriteAds);
  const toggleFavoriteAd = useAppStore((s) => s.toggleFavoriteAd);
  const copy = getAppCopy(lang);

  const isFav = favoriteAds.includes(ad.id);
  const candidate = ad.photoUrl || ad.imageUrl || '';
  const img = isValidImageSrc(candidate)
    ? candidate
    : FALLBACK_AD_IMAGES[index % FALLBACK_AD_IMAGES.length];
  const positionsText = getPositionsSummary(ad.positions);

  return (
    <article className="app-card overflow-hidden flex flex-col hover:border-[#ee6244]/50 transition-all">
      <div className="relative h-40 w-full bg-[#3d0e31]">
        <img src={img} alt={ad.companyName} loading="lazy" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#21071b]/85 via-[#21071b]/15 to-transparent" />
        <button
          type="button"
          onClick={() => void toggleFavoriteAd(ad.id)}
          aria-label={isFav ? copy.common.removeSavedAd : copy.common.saveAd}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-[#3d0e31] flex items-center justify-center shadow"
        >
          <Heart className={cn('w-4 h-4', isFav && 'fill-[#ee6244] text-[#ee6244]')} />
        </button>
        <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f06343] text-[10px] font-bold uppercase">
              <Briefcase className="w-2.5 h-2.5" />
              {getJobTypeLabel(ad.jobType || 'Full time', lang)}
            </span>
            {ad.experience && (
              <span className="px-2 py-0.5 rounded-full bg-black/45 text-[10px] font-semibold">
                {getExperienceLabel(ad.experience, lang)}
              </span>
            )}
          </div>
          <h3 className="font-heading font-bold text-base mt-1.5 truncate">{ad.companyName}</h3>
        </div>
      </div>

      <div className="p-4 flex flex-col gap-3 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1 text-[var(--app-muted)]">
            <MapPin className="w-3.5 h-3.5 text-[#ee6244]" />
            {ad.place || ad.districtNameEn || copy.common.localArea}
          </span>
          {ad.payRange && (
            <span className="font-bold text-[#255320] dark:text-emerald-300">{ad.payRange}</span>
          )}
        </div>

        {positionsText && (
          <p className="text-xs font-medium text-[var(--app-heading)]">{positionsText}</p>
        )}

        {ad.endDate && (
          <p className="inline-flex items-center gap-1 text-[11px] text-[var(--app-muted)]">
            <Clock className="w-3 h-3" /> {formatShortDate(ad.endDate, lang)} {copy.common.validUntil}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2 pt-1 mt-auto">
          <button
            type="button"
            onClick={() => openPhoneDialer(ad.phone)}
            className="app-plum-btn inline-flex items-center justify-center gap-1 py-2 px-2 rounded-full text-xs font-bold"
          >
            <Phone className="w-3.5 h-3.5" /> {copy.common.call}
          </button>
          <button
            type="button"
            onClick={() =>
              openWhatsAppChat(
                ad.whatsapp || ad.phone,
                `Hi ${ad.companyName}, I would like to apply for your listing on ApnoCity.`
              )
            }
            className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-full bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold"
          >
            <MessageCircle className="w-3.5 h-3.5" /> {copy.common.chat}
          </button>
          <button
            type="button"
            onClick={() => onApply(ad)}
            className="app-coral-btn inline-flex items-center justify-center py-2 px-2 rounded-full text-xs font-bold"
          >
            {copy.jobs.applyNow}
          </button>
        </div>
      </div>
    </article>
  );
}
