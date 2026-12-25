import { MapPin, Check } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { getLocationDisplayName, getLocationTypeLabel } from '@/i18n/localizeHelpers';
import { cn } from './cn';

interface CitySelectorModalProps {
  open: boolean;
  onClose: () => void;
}

export function CitySelectorModal({ open, onClose }: CitySelectorModalProps) {
  const selectedCity = useAppStore((s) => s.selectedCity);
  const locations = useAppStore((s) => s.locations);
  const lang = useAppStore((s) => s.lang);
  const setCity = useAppStore((s) => s.setCity);
  const copy = getAppCopy(lang);

  const pick = (city: string) => {
    setCity(city);
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={copy.home.selectCity}
      subtitle={copy.common.savedAuto}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => pick('All Cities')}
          className={cn(
            'w-full flex items-center justify-between gap-3 px-4 py-3 rounded-[14px] border text-sm font-semibold transition-colors',
            selectedCity === 'All Cities'
              ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
              : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)] hover:bg-[var(--app-tint)]'
          )}
        >
          <span className="inline-flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-[#f06343]" />
            <span>{copy.home.allCities}</span>
          </span>
          {selectedCity === 'All Cities' && <Check className="w-4 h-4 text-[#f06343]" />}
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          {locations.map((loc) => {
            const nameEn = loc.nameEn || loc.name;
            const display = getLocationDisplayName(loc, lang);
            const active = selectedCity.toLowerCase() === nameEn.toLowerCase();
            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => pick(nameEn)}
                className={cn(
                  'flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[14px] border text-sm font-medium transition-colors text-left',
                  active
                    ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                    : 'bg-[var(--app-surface)] border-[var(--app-border)] text-[var(--app-text)] hover:bg-[var(--app-soft)]'
                )}
              >
                <span className="truncate">
                  <span className="block font-semibold truncate">{display}</span>
                  <span
                    className={cn(
                      'block text-[10px] uppercase tracking-wider',
                      active ? 'text-white/70' : 'text-[var(--app-muted)]'
                    )}
                  >
                    {getLocationTypeLabel(loc.type, lang)}
                  </span>
                </span>
                {active && <Check className="w-4 h-4 text-[#f06343] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </ModalDialog>
  );
}
