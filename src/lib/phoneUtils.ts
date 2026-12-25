/**
 * Global phone input sanitization & validation rule shared across EVERY form in ApnoCity.
 * - Strips all non-digits on both typing and paste (e.g. "98765-43210" -> "9876543210")
 * - Caps length at 10 digits
 * - Validates length is strictly 10 digits (optional fields allow empty)
 */
export function sanitizePhoneInput(raw: string): string {
  return String(raw ?? '').replace(/\D/g, '').slice(0, 10);
}

export function isValidPhone(raw: string, options: { required?: boolean } = {}): boolean {
  const digits = sanitizePhoneInput(raw);
  if (!digits) return !options.required;
  return digits.length === 10;
}

import type { AppLanguage } from '@/types/models';

export function getPhoneError(
  raw: string,
  options: { required?: boolean; label?: string; lang?: AppLanguage } = {}
): string | null {
  const digits = sanitizePhoneInput(raw);
  const lang = options.lang || 'en';
  const defaultLabel =
    lang === 'mr' ? 'फोन नंबर' : lang === 'hi' ? 'फ़ोन नंबर' : 'Phone number';
  const label = options.label || defaultLabel;
  if (!digits) {
    if (!options.required) return null;
    if (lang === 'mr') return `${label} आवश्यक आहे (१० अंक).`;
    if (lang === 'hi') return `${label} आवश्यक है (10 अंक)।`;
    return `${label} is required (10 digits).`;
  }
  if (digits.length !== 10) {
    if (lang === 'mr') return `${label} नेमके १० अंकांचा असावा.`;
    if (lang === 'hi') return `${label} ठीक 10 अंकों का होना चाहिए।`;
    return `${label} must be exactly 10 digits.`;
  }
  return null;
}

export function toTelHref(raw: string): string {
  const digits = sanitizePhoneInput(raw);
  if (!digits) return '#';
  return `tel:${digits}`;
}

export function toWhatsAppNumber(raw: string): string {
  const digits = sanitizePhoneInput(raw);
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function toWhatsAppHref(raw: string, message?: string): string {
  const wa = toWhatsAppNumber(raw);
  if (!wa) return '#';
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${wa}${query}`;
}
