import { Check, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { DEFAULT_FILTERS, getServiceDisplayName } from '@/lib/searchFilterUtils';
import type { SearchFilterState, SearchScope, SearchSort, ServiceCategory } from '@/types/models';
import { cn } from './cn';

interface SearchFilterDrawerProps {
  open: boolean;
  onClose: () => void;
  filters: SearchFilterState;
  onChange: (next: SearchFilterState) => void;
  services: ServiceCategory[];
}

const MAX_KM_OPTIONS: Array<number | null> = [null, 5, 10, 25, 50];

export function SearchFilterDrawer({
  open,
  onClose,
  filters,
  onChange,
  services,
}: SearchFilterDrawerProps) {
  const lang = useAppStore((s) => s.lang);
  const copy = getAppCopy(lang);

  const serviceCategories = services.filter((s) => s.type !== 'job_ad');

  const setScope = (scope: SearchScope) => {
    onChange({
      ...filters,
      scope,
      selectedServiceIds: scope === 'services' ? filters.selectedServiceIds : [],
    });
  };

  const toggleServiceId = (id: string) => {
    const exists = filters.selectedServiceIds.includes(id);
    const next = exists
      ? filters.selectedServiceIds.filter((x) => x !== id)
      : [...filters.selectedServiceIds, id];
    onChange({ ...filters, selectedServiceIds: next });
  };

  const chipCls = (active: boolean) =>
    cn(
      'px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap',
      active
        ? 'bg-[#3d0e31] border-[#3d0e31] text-white dark:bg-[#f06343] dark:border-[#f06343]'
        : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-text)] hover:bg-[var(--app-tint)]'
    );

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      variant="drawer"
      title={copy.home.filters}
      subtitle={copy.common.filtersInstant}
    >
      <div className="space-y-6 pb-4">
        {/* Scope */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--app-muted)] flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#ee6244]" />
            {copy.home.scopeLabel}
          </h3>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: copy.home.scopeAll },
                { id: 'services', label: copy.home.scopeServices },
                { id: 'jobs', label: copy.home.scopeJobs },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setScope(s.id)}
                className={chipCls(filters.scope === s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </section>

        {/* Multi-select Services chips when Scope === 'services' */}
        {filters.scope === 'services' && serviceCategories.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--app-muted)]">
                {copy.home.selectServices}
              </h3>
              {filters.selectedServiceIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChange({ ...filters, selectedServiceIds: [] })}
                  className="text-[11px] font-semibold text-[#ee6244] hover:underline"
                >
                  {copy.common.clear} ({filters.selectedServiceIds.length})
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {serviceCategories.map((svc) => {
                const active = filters.selectedServiceIds.includes(svc.id);
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => toggleServiceId(svc.id)}
                    className={cn(chipCls(active), 'inline-flex items-center gap-1')}
                  >
                    {active && <Check className="w-3 h-3" />}
                    <span>{getServiceDisplayName(svc, lang)}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Sort */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--app-muted)]">
            {copy.home.sortLabel}
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {(
              [
                { id: 'default', label: copy.home.sortDefault },
                { id: 'price_asc', label: copy.home.sortPriceAsc },
                { id: 'price_desc', label: copy.home.sortPriceDesc },
                { id: 'km_asc', label: copy.home.sortKmAsc },
                { id: 'km_desc', label: copy.home.sortKmDesc },
              ] as Array<{ id: SearchSort; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...filters, sort: opt.id })}
                className={cn(
                  'flex items-center justify-between px-3.5 py-2.5 rounded-[12px] border text-xs font-semibold transition-colors',
                  filters.sort === opt.id
                    ? 'bg-[#3d0e31] border-[#3d0e31] text-white dark:bg-[#f06343] dark:border-[#f06343]'
                    : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-text)]'
                )}
              >
                <span>{opt.label}</span>
                {filters.sort === opt.id && <Check className="w-3.5 h-3.5" />}
              </button>
            ))}
          </div>
        </section>

        {/* Max Distance */}
        {filters.scope !== 'jobs' && (
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--app-muted)]">
              {copy.home.maxKm}
            </h3>
            <div className="flex flex-wrap gap-2">
              {MAX_KM_OPTIONS.map((val) => (
                <button
                  key={String(val)}
                  type="button"
                  onClick={() => onChange({ ...filters, maxKm: val })}
                  className={chipCls(filters.maxKm === val)}
                >
                  {val === null ? copy.home.anyKm : `≤ ${val} ${copy.common.km}`}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Job Filters */}
        {filters.scope !== 'services' && (
          <>
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--app-muted)]">
                {copy.home.jobType}
              </h3>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: copy.home.any },
                    { id: 'Full time', label: copy.home.fullTime },
                    { id: 'Part time', label: copy.home.partTime },
                  ] as const
                ).map((jt) => (
                  <button
                    key={jt.id}
                    type="button"
                    onClick={() => onChange({ ...filters, jobType: jt.id })}
                    className={chipCls(filters.jobType === jt.id)}
                  >
                    {jt.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--app-muted)]">
                {copy.home.experience}
              </h3>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: copy.home.any },
                    { id: 'Fresher', label: copy.home.fresher },
                    { id: '1-2 yrs', label: copy.home.exp1to2 },
                    { id: '3+ yrs', label: copy.home.exp3plus },
                  ] as const
                ).map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => onChange({ ...filters, experience: ex.id })}
                    className={chipCls(filters.experience === ex.id)}
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        <div className="flex items-center gap-2.5 pt-2 sticky bottom-0 bg-[var(--app-surface)] py-3 border-t border-[var(--app-border)]">
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_FILTERS, query: filters.query })}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-[var(--app-border-strong)] bg-[var(--app-soft)] text-xs font-bold text-[var(--app-heading)] hover:bg-[var(--app-tint)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {copy.home.resetFilters}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="app-coral-btn flex-1 py-2.5 px-4 rounded-full text-xs font-bold"
          >
            {copy.home.applyFilters}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
