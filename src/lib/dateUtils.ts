import type { AppLanguage, DateValue, JobAdRecord } from '@/types/models';
import { LIVE_AD_STATUSES } from '@/lib/firestorePaths';

export function getDateLocale(lang: AppLanguage): string {
  if (lang === 'mr') return 'mr-IN';
  if (lang === 'hi') return 'hi-IN';
  return 'en-IN';
}

export function toIsoString(val: DateValue): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'number') return new Date(val).toISOString();
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'object') {
    if (typeof val.toDate === 'function') {
      try {
        return val.toDate().toISOString();
      } catch {
        return '';
      }
    }
    if (typeof val.toMillis === 'function') {
      return new Date(val.toMillis()).toISOString();
    }
    if (typeof val.seconds === 'number') {
      return new Date(val.seconds * 1000).toISOString();
    }
  }
  return '';
}

export function toMillis(val: DateValue): number {
  const iso = toIsoString(val);
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

export function formatShortDate(val: DateValue, lang: AppLanguage = 'en'): string {
  const ms = toMillis(val);
  if (!ms) return '';
  return new Intl.DateTimeFormat(getDateLocale(lang), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}

export function formatDateTime(val: DateValue, lang: AppLanguage = 'en'): string {
  const ms = toMillis(val);
  if (!ms) return '';
  return new Intl.DateTimeFormat(getDateLocale(lang), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms));
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysIsoDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(0, days));
  return d.toISOString().slice(0, 10);
}

export function isAdExpired(ad: Pick<JobAdRecord, 'endDate'>): boolean {
  if (!ad.endDate) return false;
  const raw = String(ad.endDate).trim();
  if (!raw) return false;
  // Treat YYYY-MM-DD as inclusive through end of day local time
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? Date.parse(`${raw}T23:59:59`)
    : Date.parse(raw);
  if (Number.isNaN(parsed)) return false;
  return parsed < Date.now();
}

export function isAdLiveAndActive(ad: JobAdRecord): boolean {
  const status = String(ad.status || '').toLowerCase();
  const isApproved = (LIVE_AD_STATUSES as readonly string[]).includes(status);
  if (!isApproved) return false;
  if (ad.isActive === false) return false;
  // Trust the admin-managed `status` ('live' vs 'expired'/'rejected') so ads
  // marked live in the Admin panel are always visible in the app.
  return true;
}

export const BOOKING_TIME_SLOTS = [
  '09:00 AM - 11:00 AM',
  '11:00 AM - 01:00 PM',
  '02:00 PM - 04:00 PM',
  '04:00 PM - 06:00 PM',
  '06:00 PM - 08:00 PM',
] as const;
