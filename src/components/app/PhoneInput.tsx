import { useId, type ClipboardEvent, type ChangeEvent } from 'react';
import { Phone } from 'lucide-react';
import { sanitizePhoneInput } from '@/lib/phoneUtils';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { cn } from './cn';

interface PhoneInputProps {
  value: string;
  onChange: (digits: string) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
  error?: string | null;
  disabled?: boolean;
  id?: string;
  name?: string;
  className?: string;
  helperText?: string;
}

/**
 * Shared global phone input enforcing phoneUtils.ts rules on BOTH typing AND paste:
 * - Strips all non-digits immediately
 * - Caps at 10 digits
 */
export function PhoneInput({
  value,
  onChange,
  label,
  placeholder,
  required = false,
  error,
  disabled = false,
  id,
  name,
  className,
  helperText,
}: PhoneInputProps) {
  const autoId = useId();
  const inputId = id || autoId;
  const lang = useAppStore((s) => s.lang);
  const copy = getAppCopy(lang);
  const resolvedPlaceholder = placeholder || '9876543210';

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    onChange(sanitizePhoneInput(e.target.value));
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text');
    onChange(sanitizePhoneInput(pasted));
  };

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-[var(--app-heading)]"
        >
          {label} {required && <span className="text-[#ee6244]">*</span>}
        </label>
      )}
      <div className="relative">
        <Phone
          className="w-4 h-4 text-[var(--app-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id={inputId}
          name={name}
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          disabled={disabled}
          value={sanitizePhoneInput(value)}
          onChange={handleChange}
          onPaste={handlePaste}
          maxLength={10}
          placeholder={resolvedPlaceholder}
          aria-invalid={Boolean(error)}
          className={cn(
            'app-input w-full min-h-[44px] pl-10 pr-12 text-sm font-medium',
            error && 'border-rose-500 focus:border-rose-500'
          )}
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-[var(--app-muted)] tabular-nums">
          {sanitizePhoneInput(value).length}/10
        </span>
      </div>
      {error ? (
        <p className="text-[11px] font-medium text-[#c81e3a] dark:text-[#fda4af]">{error}</p>
      ) : helperText ? (
        <p className="text-[11px] text-[var(--app-muted)]">{helperText}</p>
      ) : null}
    </div>
  );
}
