import { cn } from './cn';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';

interface BrandLogoProps {
  compact?: boolean;
  onDark?: boolean;
  className?: string;
}

/**
 * Official ApnoCity logo lockup (sole exception kept in English: brand name & logo).
 * Tagline translates with active language.
 */
export function BrandLogo({ compact = false, onDark = false, className }: BrandLogoProps) {
  const lang = useAppStore((s) => s.lang);
  const copy = getAppCopy(lang);
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <img
        src="/assets/apnocity/apnocity_a_mark.png"
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).src = '/apnocity-logo.png';
        }}
        alt="ApnoCity"
        className={cn(
          'rounded-[11px] object-cover shrink-0 shadow-sm ring-1',
          compact ? 'w-8 h-8' : 'w-9 h-9',
          onDark ? 'ring-white/20 bg-white/10' : 'ring-[#3d0e31]/15 bg-[#3d0e31]'
        )}
      />
      <span className="leading-none flex flex-col">
        <span
          className={cn(
            'font-heading font-extrabold tracking-tight',
            compact ? 'text-[17px]' : 'text-[19px]',
            onDark ? 'text-white' : 'text-[var(--app-heading)]'
          )}
        >
          Apno
          <span style={{ color: '#FFC400' }}>ci</span>
          <span style={{ color: '#FF5FA2' }}>ty</span>
        </span>
        {!compact && (
          <span
            className={cn(
              'text-[9px] font-bold tracking-[0.18em] uppercase mt-0.5',
              onDark ? 'text-white/75' : 'text-[var(--app-muted)]'
            )}
          >
            {copy.tagline}
          </span>
        )}
      </span>
    </span>
  );
}
