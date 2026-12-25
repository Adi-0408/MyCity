import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { PhoneInput } from './PhoneInput';
import { submitJobApplication } from '@/data/repositories/adsJobsRepo';
import { getPhoneError } from '@/lib/phoneUtils';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import type { JobAdRecord } from '@/types/models';

interface QuickApplyModalProps {
  ad: JobAdRecord | null;
  onClose: () => void;
}

export function QuickApplyModal({ ad, onClose }: QuickApplyModalProps) {
  const lang = useAppStore((s) => s.lang);
  const authUser = useAppStore((s) => s.authUser);
  const userProfile = useAppStore((s) => s.userProfile);
  const seekerInfo = useAppStore((s) => s.seekerInfo);
  const saveSeekerInfo = useAppStore((s) => s.saveSeekerInfo);
  const pushToast = useAppStore((s) => s.pushToast);
  const copy = getAppCopy(lang);

  const [name, setName] = useState(seekerInfo.applicantName || userProfile?.name || '');
  const [phone, setPhone] = useState(seekerInfo.applicantPhone || userProfile?.phone || '');
  const [experience, setExperience] = useState(seekerInfo.experience || 'Fresher');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ad) return;
    setName(seekerInfo.applicantName || userProfile?.name || '');
    setPhone(seekerInfo.applicantPhone || userProfile?.phone || '');
    setExperience(seekerInfo.experience || 'Fresher');
    setError(null);
  }, [ad, seekerInfo, userProfile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ad) return;
    if (!name.trim()) {
      setError(copy.jobs.nameRequired);
      return;
    }
    const phoneErr = getPhoneError(phone, { required: true, label: copy.jobs.applicantPhone, lang });
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      saveSeekerInfo({
        applicantName: name.trim(),
        applicantPhone: phone,
        experience,
      });
      await submitJobApplication({
        adId: ad.id,
        companyName: ad.companyName,
        userId: authUser?.uid,
        applicantName: name.trim(),
        applicantPhone: phone,
        experience,
        note,
      });
      pushToast(copy.jobs.appliedSuccess, 'success');
      setNote('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.jobs.applyError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={Boolean(ad)}
      onClose={onClose}
      title={copy.jobs.applyNow}
      subtitle={ad?.companyName}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="apply-name" className="block text-xs font-semibold text-[var(--app-heading)]">
            {copy.jobs.applicantName} <span className="text-[#ee6244]">*</span>
          </label>
          <input
            id="apply-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={copy.jobs.applicantNamePlaceholder}
            className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
          />
        </div>

        <PhoneInput
          label={copy.jobs.applicantPhone}
          value={phone}
          onChange={setPhone}
          required
          error={error?.toLowerCase().includes('phone') ? error : null}
        />

        <div className="space-y-1.5">
          <label htmlFor="apply-exp" className="block text-xs font-semibold text-[var(--app-heading)]">
            {copy.home.experience}
          </label>
          <select
            id="apply-exp"
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
          >
            <option value="Fresher">{copy.home.fresher}</option>
            <option value="1–2 yrs">{copy.home.exp1to2}</option>
            <option value="3+ yrs">{copy.home.exp3plus}</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="apply-note" className="block text-xs font-semibold text-[var(--app-heading)]">
            {copy.jobs.noteLabel}
          </label>
          <textarea
            id="apply-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={copy.jobs.notePlaceholder}
            className="app-input w-full p-3 text-sm"
          />
        </div>

        {error && !error.toLowerCase().includes('phone') && (
          <p className="text-xs font-semibold text-[#c81e3a] dark:text-[#fda4af]">{error}</p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="app-coral-btn w-full py-3 rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{copy.jobs.submitApply}</span>
        </button>
      </form>
    </ModalDialog>
  );
}
