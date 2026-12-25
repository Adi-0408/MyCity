import type { PlatformSettings, ServiceCategory } from '@/types/models';

/**
 * CRITICAL PER-SERVICE SUBSCRIPTION PRICING:
 * Reads subscriptionPrice STRICTLY from the selected services/{serviceId} document.
 * NEVER falls back to a global plan price. Missing / <= 0 means FREE.
 */
export function getServiceRegistrationPrice(service: ServiceCategory | null | undefined): number {
  if (!service) return 0;
  const raw = service.subscriptionPrice;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num);
}

export function isFreeServiceRegistration(service: ServiceCategory | null | undefined): boolean {
  return getServiceRegistrationPrice(service) === 0;
}

export interface AdPricingBreakdown {
  days: number;
  effectivePerDay: number;
  baseAmount: number;
  gstRate: number;
  gstAmount: number;
  totalAmount: number;
}

/**
 * Matches Admin Panel PaymentsModule.jsx logic:
 * effectivePerDay = adDailyRate / max(1, adDurationDays ?? 1)
 */
export function calculateAdPricing(
  days: number,
  settings: Pick<PlatformSettings, 'adDailyRate' | 'adDurationDays' | 'gstRate'>
): AdPricingBreakdown {
  const safeDays = Math.max(1, Math.round(Number(days) || 1));
  const rawRate = Math.max(0, Number(settings.adDailyRate ?? 100) || 100);
  const baseDays = Math.max(1, Math.round(Number(settings.adDurationDays ?? 1) || 1));
  const effectivePerDay = Math.round((rawRate / baseDays) * 100) / 100;
  const baseAmount = Math.round(safeDays * effectivePerDay);
  const gstRate = Math.min(100, Math.max(0, Number(settings.gstRate ?? 14)));
  const gstAmount = Math.round((baseAmount * gstRate) / 100);
  const totalAmount = baseAmount + gstAmount;

  return {
    days: safeDays,
    effectivePerDay,
    baseAmount,
    gstRate,
    gstAmount,
    totalAmount,
  };
}

export const DEFAULT_AD_DURATION_OPTIONS = [1, 2, 5, 7, 15, 30];

export function normalizeAdDurationOptions(raw: unknown): number[] {
  const source = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
    ? raw.split(/[\s,]+/)
    : [];
  const cleaned = Array.from(
    new Set(
      source
        .map((v) => Math.round(Number(v)))
        .filter((n) => Number.isFinite(n) && n >= 1 && n <= 365)
    )
  ).sort((a, b) => a - b);
  return cleaned.length > 0 ? cleaned : DEFAULT_AD_DURATION_OPTIONS;
}

export function formatINR(amount: number): string {
  return `₹${Math.round(Number(amount) || 0).toLocaleString('en-IN')}`;
}
