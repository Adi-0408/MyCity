import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { PhoneInput } from './PhoneInput';
import { createServiceBooking } from '@/data/repositories/bookingRepo';
import { BOOKING_TIME_SLOTS, todayIsoDate } from '@/lib/dateUtils';
import { getPhoneError } from '@/lib/phoneUtils';
import { getProviderDisplayName } from '@/lib/searchFilterUtils';
import { getSlotLabel } from '@/i18n/localizeHelpers';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import type { ProviderRecord } from '@/types/models';

interface BookingModalProps {
  provider: ProviderRecord | null;
  onClose: () => void;
}

export function BookingModal({ provider, onClose }: BookingModalProps) {
  const navigate = useNavigate();
  const lang = useAppStore((s) => s.lang);
  const authUser = useAppStore((s) => s.authUser);
  const userProfile = useAppStore((s) => s.userProfile);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const pushToast = useAppStore((s) => s.pushToast);
  const copy = getAppCopy(lang);

  const [date, setDate] = useState(todayIsoDate());
  const [slot, setSlot] = useState<string>(BOOKING_TIME_SLOTS[0]);
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [issueNote, setIssueNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!provider) return;
    if (!authUser) {
      pushToast(copy.booking.signInToast, 'info');
      onClose();
      navigate('/login');
      return;
    }

    const phoneErr = getPhoneError(phone, { required: true, label: copy.booking.phone, lang });
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await createServiceBooking({
        customerUid: authUser.uid,
        customerName: userProfile?.name || authUser.displayName || authUser.email || 'Customer',
        customerPhone: phone,
        provider,
        city: selectedCity === 'All Cities' ? userProfile?.city || '' : selectedCity,
        scheduledDate: date,
        scheduledSlot: slot,
        issueNote,
      });
      pushToast(copy.booking.sentToast, 'success');
      setIssueNote('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.booking.errorToast);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={Boolean(provider)}
      onClose={onClose}
      title={copy.booking.title}
      subtitle={provider ? getProviderDisplayName(provider) : undefined}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="bkg-date" className="block text-xs font-semibold text-[var(--app-heading)]">
            {copy.booking.date}
          </label>
          <input
            id="bkg-date"
            type="date"
            min={todayIsoDate()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="bkg-slot" className="block text-xs font-semibold text-[var(--app-heading)]">
            {copy.booking.slot}
          </label>
          <select
            id="bkg-slot"
            value={slot}
            onChange={(e) => setSlot(e.target.value)}
            className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
          >
            {BOOKING_TIME_SLOTS.map((s) => (
              <option key={s} value={s}>
                {getSlotLabel(s, lang)}
              </option>
            ))}
          </select>
        </div>

        <PhoneInput
          label={copy.booking.phone}
          value={phone}
          onChange={setPhone}
          required
          error={error?.toLowerCase().includes('phone') ? error : null}
        />

        <div className="space-y-1.5">
          <label htmlFor="bkg-note" className="block text-xs font-semibold text-[var(--app-heading)]">
            {copy.booking.note}
          </label>
          <textarea
            id="bkg-note"
            rows={3}
            value={issueNote}
            onChange={(e) => setIssueNote(e.target.value)}
            placeholder={copy.booking.notePlaceholder}
            className="app-input w-full p-3.5 text-sm"
          />
        </div>

        {error && !error.toLowerCase().includes('phone') && (
          <p className="text-xs font-semibold text-[#c81e3a] dark:text-[#fda4af]">{error}</p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="app-coral-btn w-full py-3 px-4 rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{copy.booking.submit}</span>
        </button>
      </form>
    </ModalDialog>
  );
}
