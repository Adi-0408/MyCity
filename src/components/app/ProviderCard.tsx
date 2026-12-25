import {
  BadgeCheck,
  CalendarPlus,
  Clock,
  Heart,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Star,
} from 'lucide-react';
import type { ProviderRecord } from '@/types/models';
import {
  extractProviderKm,
  extractProviderPrice,
  getProviderDisplayName,
} from '@/lib/searchFilterUtils';
import { isValidImageSrc } from '@/lib/imageUpload';
import { openPhoneDialer, openWhatsAppChat } from '@/lib/contactLauncher';
import { logProviderCall } from '@/data/repositories/bookingRepo';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { cn } from './cn';

interface ProviderCardProps {
  provider: ProviderRecord;
  onOpenReviews: (provider: ProviderRecord) => void;
}

export function ProviderCard({ provider, onOpenReviews }: ProviderCardProps) {
  const lang = useAppStore((s) => s.lang);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const authUser = useAppStore((s) => s.authUser);
  const userProfile = useAppStore((s) => s.userProfile);
  const favoriteProviders = useAppStore((s) => s.favoriteProviders);
  const toggleFavoriteProvider = useAppStore((s) => s.toggleFavoriteProvider);
  const copy = getAppCopy(lang);

  const name = getProviderDisplayName(provider);
  const isFav = favoriteProviders.includes(provider.id);
  const price = extractProviderPrice(provider);
  const km = extractProviderKm(provider);
  const avatar = isValidImageSrc(provider.profilePhotoPath)
    ? provider.profilePhotoPath
    : isValidImageSrc(provider.photoUrl)
    ? provider.photoUrl
    : isValidImageSrc(provider.shopPhotoPath)
    ? provider.shopPhotoPath
    : '';
  const initial = name.charAt(0).toUpperCase();

  const handleCall = () => {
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
    // Log to callLogs + create bookingType:'call', status:'called' (non-blocking)
    void logProviderCall(provider, caller, selectedCity).catch(() => {});
    openPhoneDialer(provider.phone);
  };

  return (
    <article className="app-card p-4 sm:p-5 flex flex-col gap-3.5 hover:border-[#ee6244]/45 transition-all">
      <div className="flex items-start gap-3.5">
        <div className="w-14 h-14 rounded-2xl overflow-hidden bg-gradient-to-br from-[#3d0e31] to-[#5d1d4a] text-white font-heading font-bold text-xl flex items-center justify-center shrink-0 ring-2 ring-[var(--app-border)]">
          {avatar ? (
            <img src={avatar} alt={name} className="w-full h-full object-cover" />
          ) : (
            initial
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="font-heading font-bold text-[15px] text-[var(--app-heading)] truncate">
                  {name}
                </h3>
                {provider.isVerified && (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[var(--app-sage-bg)] border border-[var(--app-sage-border)] text-[var(--app-sage)] text-[10px] font-bold">
                    <BadgeCheck className="w-3 h-3" />
                    {copy.providers.verified}
                  </span>
                )}
              </div>
              {provider.shopName && provider.name && provider.shopName !== provider.name && (
                <p className="text-xs text-[var(--app-muted)] truncate">{provider.name}</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => void toggleFavoriteProvider(provider.id)}
              aria-label={isFav ? copy.common.removeSavedProvider : copy.common.saveProvider}
              className="w-8 h-8 rounded-full bg-[var(--app-soft)] border border-[var(--app-border)] flex items-center justify-center hover:border-[#ee6244] transition-colors shrink-0"
            >
              <Heart className={cn('w-4 h-4 text-[var(--app-muted)]', isFav && 'fill-[#ee6244] text-[#ee6244]')} />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-[var(--app-muted)]">
            <span className="inline-flex items-center gap-1 font-bold text-[var(--app-heading)]">
              <Star className="w-3.5 h-3.5 fill-[#FFB800] text-[#FFB800]" />
              {Number(provider.rating || 0).toFixed(1)}
              <span className="font-normal text-[var(--app-muted)]">
                ({provider.reviewCount || 0})
              </span>
            </span>
            {provider.experience && <span>• {provider.experience}</span>}
            {price !== null && (
              <span className="font-bold text-[#255320] dark:text-emerald-300">
                • ₹{price}
              </span>
            )}
            {km !== null && <span>• {km} {copy.common.km}</span>}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--app-muted)]">
        {(provider.address || provider.townNameEn || provider.districtId) && (
          <span className="inline-flex items-center gap-1 truncate max-w-full">
            <MapPin className="w-3.5 h-3.5 text-[#ee6244] shrink-0" />
            <span className="truncate">
              {provider.address || provider.townNameEn || provider.districtId}
            </span>
          </span>
        )}
        {provider.workTime && (
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>{provider.workTime}</span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
        <button
          type="button"
          onClick={handleCall}
          className="app-plum-btn inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full text-xs font-bold"
        >
          <Phone className="w-3.5 h-3.5" />
          <span>{copy.providers.call}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            openWhatsAppChat(
              provider.whatsapp || provider.phone,
              `Hi ${name}, I found your contact on ApnoCity.`
            )
          }
          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold transition-colors"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>{copy.providers.whatsapp}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenReviews(provider)}
          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-[var(--app-soft)] border border-[var(--app-border-strong)] text-[var(--app-heading)] text-xs font-bold hover:bg-[var(--app-tint)] transition-colors"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>{copy.providers.reviews}</span>
        </button>
      </div>
    </article>
  );
}
