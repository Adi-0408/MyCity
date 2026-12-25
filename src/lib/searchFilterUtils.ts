import type {
  AppLanguage,
  JobAdRecord,
  ProviderRecord,
  SearchFilterState,
  ServiceCategory,
} from '@/types/models';
import { isAdLiveAndActive } from '@/lib/dateUtils';

export const DEFAULT_FILTERS: SearchFilterState = {
  query: '',
  scope: 'all',
  selectedServiceIds: [],
  sort: 'default',
  maxPrice: null,
  maxKm: null,
  jobType: 'all',
  experience: 'all',
};

function extractFirstNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return value;
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/,/g, '');
    const match = cleaned.match(/\d+(?:\.\d+)?/);
    if (match) {
      const n = Number(match[0]);
      if (Number.isFinite(n) && n >= 0) return n;
    }
  }
  return null;
}

function getAllExtraFields(provider: ProviderRecord): Record<string, unknown> {
  return {
    ...(provider.answers && typeof provider.answers === 'object' ? provider.answers : {}),
    ...(provider.extraFields && typeof provider.extraFields === 'object' ? provider.extraFields : {}),
  };
}

/**
 * APK parity helper: extracts numeric service price/charge from provider extraFields/answers.
 */
export function extractProviderPrice(provider: ProviderRecord): number | null {
  const fields = getAllExtraFields(provider);
  const priceKeyRegex = /(price|charge|fee|rate|cost|rent|visiting|tariff|fare|bhade|rupee|amount|charges)/i;
  for (const [k, v] of Object.entries(fields)) {
    if (priceKeyRegex.test(k)) {
      const num = extractFirstNumber(v);
      if (num !== null && num > 0 && num < 500000) return num;
    }
  }
  return null;
}

/**
 * APK parity helper: extracts numeric service radius/distance (km) from provider extraFields/answers.
 */
export function extractProviderKm(provider: ProviderRecord): number | null {
  const fields = getAllExtraFields(provider);
  const kmKeyRegex = /(km|distance|radius|range|coverage|area_km)/i;
  for (const [k, v] of Object.entries(fields)) {
    if (kmKeyRegex.test(k)) {
      const num = extractFirstNumber(v);
      if (num !== null && num >= 0 && num < 5000) return num;
    }
  }
  return null;
}

export function extractSalaryNumber(payRange?: string): number {
  if (!payRange) return 0;
  const cleaned = payRange.replace(/,/g, '');
  const nums = cleaned.match(/\d+(?:\.\d+)?/g);
  if (!nums || nums.length === 0) return 0;
  const last = Number(nums[nums.length - 1]);
  return Number.isFinite(last) ? last : 0;
}

export function getServiceDisplayName(service: ServiceCategory, lang: AppLanguage): string {
  if (lang === 'mr' && service.nameMr?.trim()) return service.nameMr.trim();
  if (lang === 'hi' && service.nameHi?.trim()) return service.nameHi.trim();
  if (lang === 'hi' && service.nameMr?.trim()) return service.nameMr.trim();
  return service.nameEn || 'Service';
}

export function getProviderDisplayName(provider: ProviderRecord): string {
  return (
    provider.shopName?.trim() ||
    provider.name?.trim() ||
    provider.fullName?.trim() ||
    provider.ownerName?.trim() ||
    'Local Service Provider'
  );
}

export function getPositionsSummary(positions: JobAdRecord['positions']): string {
  if (!positions) return '';
  if (typeof positions === 'string') return positions.trim();
  if (Array.isArray(positions)) {
    return positions
      .map((p) => {
        const count = p.vacancies ? ` (${p.vacancies})` : '';
        return `${p.role}${count}`;
      })
      .join(', ');
  }
  return '';
}

export function matchesCity(itemCityOrDistrict: string | undefined, selectedCity: string): boolean {
  const target = selectedCity.trim().toLowerCase();
  if (!target || target === 'all' || target === 'all cities') return true;
  const candidate = String(itemCityOrDistrict || '').trim().toLowerCase();
  if (!candidate) return true;
  // Normalize location IDs like "loc_sangli" -> "sangli"
  const normTarget = target.replace(/^loc_/, '').replace(/_/g, ' ');
  const normCand = candidate.replace(/^loc_/, '').replace(/_/g, ' ');
  return normCand.includes(normTarget) || normTarget.includes(normCand);
}

export function matchesExperienceFilter(
  adExp: string | undefined,
  filterExp: SearchFilterState['experience']
): boolean {
  if (filterExp === 'all') return true;
  const raw = String(adExp || '').toLowerCase();
  if (!raw) return false;
  if (filterExp === 'Fresher') {
    return raw.includes('fresh') || raw.includes('0') || raw.includes('no exp') || raw.includes('any');
  }
  const num = extractFirstNumber(raw);
  if (filterExp === '1-2 yrs') {
    return raw.includes('1') || raw.includes('2') || (num !== null && num >= 1 && num <= 2);
  }
  if (filterExp === '3+ yrs') {
    return (num !== null && num >= 3) || raw.includes('3') || raw.includes('4') || raw.includes('5') || raw.includes('+');
  }
  return true;
}

export function countActiveFilters(filters: SearchFilterState): number {
  let count = 0;
  if (filters.scope !== 'all') count++;
  if (filters.selectedServiceIds.length > 0) count++;
  if (filters.sort !== 'default') count++;
  if (filters.maxPrice !== null) count++;
  if (filters.maxKm !== null) count++;
  if (filters.jobType !== 'all') count++;
  if (filters.experience !== 'all') count++;
  return count;
}

export function filterServices(
  services: ServiceCategory[],
  filters: SearchFilterState
): ServiceCategory[] {
  if (filters.scope === 'jobs') return [];
  const q = filters.query.trim().toLowerCase();
  return services.filter((svc) => {
    if (svc.type === 'job_ad') return false;
    if (
      filters.scope === 'services' &&
      filters.selectedServiceIds.length > 0 &&
      !filters.selectedServiceIds.includes(svc.id)
    ) {
      return false;
    }
    if (!q) return true;
    const hay = [
      svc.nameEn,
      svc.nameMr,
      svc.nameHi,
      svc.descriptionEn,
      svc.descriptionMr,
      ...(Array.isArray(svc.keywords) ? svc.keywords : []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });
}

export function filterAndSortProviders(
  providers: ProviderRecord[],
  filters: SearchFilterState,
  options: { selectedCity?: string; availableOnly?: boolean; favoriteIds?: string[] } = {}
): ProviderRecord[] {
  const q = filters.query.trim().toLowerCase();
  const favSet = options.favoriteIds ? new Set(options.favoriteIds) : null;

  const filtered = providers.filter((p) => {
    if (p.isLive === false) return false;
    if (
      filters.scope === 'services' &&
      filters.selectedServiceIds.length > 0 &&
      !filters.selectedServiceIds.includes(p.categoryId)
    ) {
      return false;
    }
    if (options.availableOnly && p.isAvailable === false) return false;
    if (favSet && !favSet.has(p.id)) return false;
    if (options.selectedCity && options.selectedCity !== 'All Cities') {
      const locText = [p.districtId, p.townNameEn, p.city, p.address].filter(Boolean).join(' ');
      if (locText && !matchesCity(locText, options.selectedCity)) return false;
    }
    if (filters.maxPrice !== null) {
      const price = extractProviderPrice(p);
      if (price !== null && price > filters.maxPrice) return false;
    }
    if (filters.maxKm !== null) {
      const km = extractProviderKm(p);
      if (km !== null && km > filters.maxKm) return false;
    }
    if (q) {
      const hay = [
        p.name,
        p.fullName,
        p.shopName,
        p.categoryName,
        p.categoryNameEn,
        p.address,
        p.townNameEn,
        p.city,
        p.experience,
        p.phone,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (filters.sort === 'default') return filtered;

  return [...filtered].sort((a, b) => {
    if (filters.sort === 'price_asc' || filters.sort === 'price_desc') {
      const pa = extractProviderPrice(a);
      const pb = extractProviderPrice(b);
      if (pa === null && pb === null) return 0;
      if (pa === null) return 1;
      if (pb === null) return -1;
      return filters.sort === 'price_asc' ? pa - pb : pb - pa;
    }
    if (filters.sort === 'km_asc' || filters.sort === 'km_desc') {
      const ka = extractProviderKm(a);
      const kb = extractProviderKm(b);
      if (ka === null && kb === null) return 0;
      if (ka === null) return 1;
      if (kb === null) return -1;
      return filters.sort === 'km_asc' ? ka - kb : kb - ka;
    }
    return 0;
  });
}

export function filterLiveAds(
  ads: JobAdRecord[],
  filters: SearchFilterState,
  options: { selectedCity?: string } = {}
): JobAdRecord[] {
  if (filters.scope === 'services') return [];
  const q = filters.query.trim().toLowerCase();

  return ads.filter((ad) => {
    if (!isAdLiveAndActive(ad)) return false;
    if (options.selectedCity && options.selectedCity !== 'All Cities') {
      const locText = [ad.districtId, ad.districtNameEn, ad.place].filter(Boolean).join(' ');
      if (locText && !matchesCity(locText, options.selectedCity)) return false;
    }
    if (filters.jobType !== 'all' && ad.jobType) {
      if (ad.jobType.toLowerCase() !== filters.jobType.toLowerCase()) return false;
    }
    if (!matchesExperienceFilter(ad.experience, filters.experience)) return false;
    if (q) {
      const hay = [
        ad.companyName,
        ad.ownerName,
        ad.place,
        ad.districtNameEn,
        ad.jobType,
        ad.experience,
        ad.payRange,
        ad.descriptionEn,
        getPositionsSummary(ad.positions),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
