import { useState, type FormEvent } from 'react';
import { Briefcase, CheckCircle2, Loader2, User } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { FIRESTORE_PATHS } from '@/lib/firestorePaths';
import { useAppStore } from '@/store/useAppStore';
import { getPhoneError, sanitizePhoneInput } from '@/lib/phoneUtils';
import { PhoneInput } from './PhoneInput';
import { ImageUploadField } from './ImageUploadField';

export const JOBS_UNLOCK_STORAGE_KEY = 'apnocity_jobs_unlocked_v1';

export interface JobsGateProfile {
  fullName: string;
  phone: string;
  aadhaarPhoto: string;
  unlockedAt: string;
}

export function isJobsGateUnlocked(uid?: string | null, userProfile?: Record<string, unknown> | null): boolean {
  if (userProfile?.jobsProfileCompleted === true) return true;
  if (userProfile?.aadhaarPhotoUrl && userProfile?.phone && userProfile?.name) return true;
  try {
    const raw = localStorage.getItem(JOBS_UNLOCK_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<JobsGateProfile> & { uid?: string };
    if (uid && parsed.uid && parsed.uid !== uid) return false;
    return Boolean(parsed.fullName && parsed.phone && parsed.aadhaarPhoto);
  } catch {
    return false;
  }
}

const GATE_COPY = {
  en: {
    title: 'View Local Jobs',
    subtitle: 'Fill simple details once to unlock jobs',
    fullName: 'Full Name',
    mobile: 'Mobile Number',
    aadhaar: 'Upload Aadhaar Card Photo',
    cta: 'Continue to Jobs',
    nameErr: 'Full Name is required.',
    aadhaarErr: 'Please upload your Aadhaar Card photo to continue.',
    saveErr: 'Could not save your details. Please try again.',
  },
  mr: {
    title: 'स्थानिक नोकऱ्या पहा',
    subtitle: 'नोकऱ्या अनलॉक करण्यासाठी ही माहिती एकदाच भरा',
    fullName: 'पूर्ण नाव',
    mobile: 'मोबाईल नंबर',
    aadhaar: 'आधार कार्ड फोटो अपलोड करा',
    cta: 'नोकऱ्यांवर जा',
    nameErr: 'पूर्ण नाव आवश्यक आहे.',
    aadhaarErr: 'पुढे जाण्यासाठी आधार कार्ड फोटो अपलोड करा.',
    saveErr: 'माहिती जतन करता आली नाही. कृपया पुन्हा प्रयत्न करा.',
  },
  hi: {
    title: 'स्थानीय नौकरियाँ देखें',
    subtitle: 'नौकरियाँ अनलॉक करने के लिए यह जानकारी एक बार भरें',
    fullName: 'पूरा नाम',
    mobile: 'मोबाइल नंबर',
    aadhaar: 'आधार कार्ड फोटो अपलोड करें',
    cta: 'नौकरियों पर जाएं',
    nameErr: 'पूरा नाम आवश्यक है।',
    aadhaarErr: 'आगे बढ़ने के लिए आधार कार्ड फोटो अपलोड करें।',
    saveErr: 'जानकारी सहेजी नहीं जा सकी। कृपया पुनः प्रयास करें।',
  },
};

export function JobsUnlockGate({ onUnlocked }: { onUnlocked: () => void }) {
  const lang = useAppStore((s) => s.lang);
  const authUser = useAppStore((s) => s.authUser);
  const userProfile = useAppStore((s) => s.userProfile);
  const setUserProfile = useAppStore((s) => s.setUserProfile);
  const pushToast = useAppStore((s) => s.pushToast);
  const t = GATE_COPY[lang] || GATE_COPY.en;

  const [fullName, setFullName] = useState(userProfile?.name || '');
  const [phone, setPhone] = useState(sanitizePhoneInput(userProfile?.phone || ''));
  const [aadhaarPhoto, setAadhaarPhoto] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError(t.nameErr);
      return;
    }
    const phoneErr = getPhoneError(phone, { required: true, label: t.mobile, lang });
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    if (!aadhaarPhoto.trim()) {
      setError(t.aadhaarErr);
      return;
    }

    setSubmitting(true);
    try {
      const now = new Date().toISOString();
      const record: JobsGateProfile & { uid?: string } = {
        uid: authUser?.uid,
        fullName: fullName.trim(),
        phone,
        aadhaarPhoto,
        unlockedAt: now,
      };
      localStorage.setItem(JOBS_UNLOCK_STORAGE_KEY, JSON.stringify(record));

      if (authUser?.uid) {
        await updateDoc(doc(firestore, FIRESTORE_PATHS.users, authUser.uid), {
          name: fullName.trim(),
          phone,
          aadhaarPhotoUrl: aadhaarPhoto,
          aadhaarPhotoPath: aadhaarPhoto,
          jobsProfileCompleted: true,
          updatedAt: now,
        });
        if (userProfile) {
          setUserProfile({
            ...userProfile,
            name: fullName.trim(),
            phone,
          });
        }
      }

      pushToast(t.title, 'success');
      onUnlocked();
    } catch {
      setError(t.saveErr);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[68vh] flex items-center justify-center px-2 py-6">
      <form
        onSubmit={handleSubmit}
        className="animate-modal-pop relative overflow-hidden w-full max-w-md rounded-[28px] bg-[var(--app-surface)] border border-[var(--app-border)] shadow-[0_22px_54px_-22px_rgba(46,10,36,0.28)] p-6 sm:p-7 space-y-5"
      >
        {/* Subtle corner accent blobs matching the card design */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-[#e9d5ff]/55 dark:bg-purple-500/15"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -left-10 w-24 h-24 rounded-full bg-[#fde8e4]/65 dark:bg-[#ee6244]/15"
        />

        {/* Header */}
        <div className="relative z-10 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-white flex items-center justify-center shadow-[0_10px_22px_-8px_rgba(168,85,247,0.65)] shrink-0">
            <Briefcase className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h1 className="app-editorial font-bold text-xl text-[var(--app-heading)] leading-tight">
              {t.title}
            </h1>
            <p className="text-xs text-[var(--app-muted)] mt-0.5">{t.subtitle}</p>
          </div>
        </div>

        {/* Fields */}
        <div className="relative z-10 space-y-3.5">
          <div className="space-y-1.5">
            <label htmlFor="jobs-gate-name" className="block text-xs font-semibold text-[var(--app-heading)]">
              {t.fullName} <span className="text-[#ee6244]">*</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#5d1d4a] dark:text-[#f06343] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="jobs-gate-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={`${t.fullName} *`}
                className="app-input w-full min-h-[46px] pl-10 pr-3.5 text-sm font-medium"
              />
            </div>
          </div>

          <PhoneInput label={`${t.mobile} *`} value={phone} onChange={setPhone} required />

          <ImageUploadField
            label={`${t.aadhaar} *`}
            value={aadhaarPhoto}
            onChange={setAadhaarPhoto}
            aspectClass="h-36"
            uploadFolder="kyc"
            uploadLabel="aadhaar_front"
          />
        </div>

        {error && (
          <div className="relative z-10 p-3 rounded-[12px] bg-[var(--app-danger-bg)] border border-[var(--app-danger-border)] text-xs font-semibold text-[var(--app-danger)]">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="relative z-10 app-coral-btn w-full min-h-[48px] rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
          <span>{t.cta}</span>
        </button>
      </form>
    </div>
  );
}
