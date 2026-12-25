import { Link } from 'react-router-dom';
import {
  Zap,
  Wrench,
  Hammer,
  Paintbrush,
  Sparkles,
  Car,
  Truck,
  Camera,
  Sun,
  Trees,
  Home,
  Baby,
  Utensils,
  Briefcase,
  ArrowRight,
  type LucideIcon,
} from 'lucide-react';
import type { ServiceCategory } from '@/types/models';
import { getServiceDisplayName } from '@/lib/searchFilterUtils';
import { getServiceRegistrationPrice } from '@/lib/pricingUtils';
import { resolveServiceFallbackImage } from '@/data/defaults';
import { isValidImageSrc } from '@/lib/imageUpload';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';

const ICON_MAP: Record<string, LucideIcon> = {
  zap: Zap,
  wrench: Wrench,
  hammer: Hammer,
  paintbrush: Paintbrush,
  sparkles: Sparkles,
  car: Car,
  truck: Truck,
  camera: Camera,
  sun: Sun,
  trees: Trees,
  home: Home,
  baby: Baby,
  utensils: Utensils,
  briefcase: Briefcase,
};

interface ServiceCardProps {
  service: ServiceCategory;
  to?: string;
  showPriceBadge?: boolean;
}

export function ServiceCard({ service, to, showPriceBadge = true }: ServiceCardProps) {
  const lang = useAppStore((s) => s.lang);
  const copy = getAppCopy(lang);
  const name = getServiceDisplayName(service, lang);
  const price = getServiceRegistrationPrice(service);
  const target = to || `/providers/${service.id}`;

  const customImg = isValidImageSrc(service.iconUrl)
    ? service.iconUrl
    : isValidImageSrc(service.imageUrl)
    ? service.imageUrl
    : null;
  const imgSrc = customImg || resolveServiceFallbackImage(service);
  const IconComp = ICON_MAP[String(service.icon || '').toLowerCase()] || Wrench;

  return (
    <Link
      to={target}
      className="group app-card overflow-hidden flex flex-col hover:border-[#ee6244]/50 hover:-translate-y-0.5 transition-all"
    >
      <div className="relative h-28 sm:h-32 w-full overflow-hidden bg-gradient-to-br from-[#3d0e31] via-[#5d1d4a] to-[#7a2b61]">
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white/90">
            <IconComp className="w-10 h-10" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#24071d]/75 via-[#24071d]/10 to-transparent" />

        {showPriceBadge && (
          <span
            className={
              price === 0
                ? 'absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[#e3efe0] border border-[#c5dfc0] text-[#255320] text-[10px] font-extrabold uppercase tracking-wide shadow-sm'
                : 'absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[#3d0e31]/90 border border-white/20 text-white text-[10px] font-bold shadow-sm'
            }
          >
            {price === 0 ? copy.home.freeBadge : `₹${price}${copy.home.perMonth}`}
          </span>
        )}
      </div>

      <div className="p-3.5 flex items-center justify-between gap-2 flex-1">
        <div className="min-w-0">
          <h3 className="font-heading font-bold text-sm text-[var(--app-heading)] truncate">
            {name}
          </h3>
          {service.descriptionEn && (
            <p className="text-[11px] text-[var(--app-muted)] line-clamp-1 mt-0.5">
              {lang === 'mr' && service.descriptionMr
                ? service.descriptionMr
                : lang === 'hi' && service.descriptionHi
                ? service.descriptionHi
                : lang === 'hi' && service.descriptionMr
                ? service.descriptionMr
                : service.descriptionEn}
            </p>
          )}
        </div>
        <span className="w-7 h-7 rounded-full bg-[var(--app-soft)] border border-[var(--app-border)] flex items-center justify-center text-[#5d1d4a] dark:text-[#f06343] group-hover:bg-[#ee6244] group-hover:text-white group-hover:border-[#ee6244] transition-colors shrink-0">
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </Link>
  );
}
