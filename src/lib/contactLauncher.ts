import { sanitizePhoneInput, toTelHref, toWhatsAppHref } from '@/lib/phoneUtils';

export function openPhoneDialer(phone: string): void {
  const digits = sanitizePhoneInput(phone);
  if (!digits) return;
  window.location.href = toTelHref(digits);
}

export function openWhatsAppChat(phone: string, message?: string): void {
  const url = toWhatsAppHref(phone, message);
  if (url === '#') return;
  window.open(url, '_blank', 'noopener,noreferrer');
}
