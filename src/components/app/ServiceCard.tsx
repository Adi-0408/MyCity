import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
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
  index?: number;
}

export function ServiceCard({ service, to, showPriceBadge = false, index = 0 }: ServiceCardProps) {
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
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.32,
        delay: Math.min(index * 0.035, 0.28),
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
    >
      <Link
        to={target}
        className="group relative flex flex-col items-center justify-center text-center gap-3 p-5 sm:p-6 min-h-[144px] sm:min-h-[156px] rounded-[22px] bg-[var(--app-soft)] hover:bg-[var(--app-surface)] border border-[var(--app-border)] hover:border-[#ee6244]/40 shadow-[0_2px_10px_-6px_rgba(61,14,49,0.06)] hover:shadow-[0_14px_30px_-14px_rgba(61,14,49,0.16)] transition-all duration-200"
      >
        {showPriceBadge && (
          <span
            className={
              price === 0
                ? 'absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[var(--app-sage-bg)] border border-[var(--app-sage-border)] text-[var(--app-sage)] text-[10px] font-bold uppercase tracking-wide'
                : 'absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[#3d0e31] text-white text-[10px] font-bold'
            }
          >
            {price === 0 ? copy.home.freeBadge : `₹${price}${copy.home.perMonth}`}
          </span>
        )}

        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white dark:bg-[#2b1533] border border-[var(--app-border)] shadow-[0_6px_16px_-8px_rgba(61,14,49,0.16)] flex items-center justify-center overflow-hidden transition-transform duration-300 group-hover:scale-105">
          {imgSrc ? (
            <img
              src={imgSrc}
              alt={name}
              loading="lazy"
              className="w-full h-full object-cover"
            />
          ) : (
            <IconComp className="w-7 h-7 text-[#5d1d4a] dark:text-[#f06343]" strokeWidth={1.9} />
          )}
        </div>

        <h3 className="font-heading font-semibold text-sm sm:text-[15px] text-[var(--app-heading)] leading-snug line-clamp-2 max-w-[160px]">
          {name}
        </h3>
      </Link>
    </motion.div>
  );
}
