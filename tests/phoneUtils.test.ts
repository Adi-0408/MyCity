import { describe, expect, it } from 'vitest';
import {
  getPhoneError,
  isValidPhone,
  sanitizePhoneInput,
  toWhatsAppNumber,
} from '../src/lib/phoneUtils';

describe('Global phoneUtils rule', () => {
  it('strips all non-digits including +, spaces, dashes, and parentheses', () => {
    expect(sanitizePhoneInput('98765-43210')).toBe('9876543210');
    expect(sanitizePhoneInput('+91 98765-43210')).toBe('9198765432');
    expect(sanitizePhoneInput('(0233) 222-3344')).toBe('0233222334');
    expect(sanitizePhoneInput('abc98765 43210999')).toBe('9876543210');
  });

  it('caps sanitized phone numbers at 10 digits', () => {
    expect(sanitizePhoneInput('91987654321012345')).toHaveLength(10);
  });

  it('validates strictly 10 digits and handles optional empty values', () => {
    expect(isValidPhone('9876543210', { required: true })).toBe(true);
    expect(isValidPhone('98765-43210', { required: true })).toBe(true);
    expect(isValidPhone('12345', { required: true })).toBe(false);
    expect(isValidPhone('', { required: false })).toBe(true);
    expect(isValidPhone('', { required: true })).toBe(false);
    expect(getPhoneError('12345', { required: true })).toMatch(/10 digits/);
  });

  it('prepends India country code 91 for 10-digit WhatsApp links', () => {
    expect(toWhatsAppNumber('9876543210')).toBe('919876543210');
  });
});
