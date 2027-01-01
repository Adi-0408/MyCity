import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Plus, ShieldCheck, Trash2, Video } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getRegistrationLabels } from '@/i18n/registrationTranslations';
import { formatINR } from '@/lib/pricingUtils';
import { getPhoneError } from '@/lib/phoneUtils';
import { getTermsText, getTermsTitle } from '@/lib/legalTerms';
import { PhoneInput } from './PhoneInput';
import { ImageUploadField } from './ImageUploadField';
import { ModalDialog } from './ModalDialog';
import type { ServiceCategory } from '@/types/models';

export interface WeddingFieldDef {
  key: string;
  labelEn: string;
  fieldType: string;
  required?: boolean;
  showOnCard?: boolean;
  placeholderEn?: string;
  minItems?: number;
  maxItems?: number;
  options?: Array<{ en: string; mr?: string }>;
}

export interface WeddingServiceConfig {
  id: string;
  nameEn: string;
  nameMr?: string;
  hasVerificationBadge?: boolean;
  hasTerms?: boolean;
  fields: WeddingFieldDef[];
}

interface WeddingEventFormProps {
  config: WeddingServiceConfig;
  service: ServiceCategory;
  subscriptionPrice: number;
  isFree: boolean;
  submitting: boolean;
  onValidatedSubmit: (payload: {
    fullName: string;
    shopName: string;
    phone: string;
    whatsapp: string;
    districtId: string;
    address: string;
    experience: string;
    profilePhotoPath: string;
    shopPhotoPath: string;
    aadhaarPhotoUrl: string;
    extraFields: Record<string, unknown>;
  }) => void;
}

export function WeddingEventForm({
  config,
  service,
  subscriptionPrice,
  isFree,
  submitting,
  onValidatedSubmit,
}: WeddingEventFormProps) {
  const lang = useAppStore((s) => s.lang);
  const userProfile = useAppStore((s) => s.userProfile);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const L = getRegistrationLabels(lang);

  const adminRequiredPhotos =
    typeof service.requiredPhotos === 'number' &&
    Number.isFinite(service.requiredPhotos) &&
    service.requiredPhotos >= 0
      ? Math.round(service.requiredPhotos)
      : null;

  const effectiveFields = useMemo(() => {
    if (adminRequiredPhotos === null) return config.fields;
    return config.fields.map((f) => {
      if (f.fieldType !== 'multi_photo') return f;
      // Keep the separate 2 Shop Photos requirement on Wedding Invitation Cards
      if (config.id === 'srv_wedding_invitation' && f.key === 'shop_photos') return f;
      const cleanBase = f.labelEn.replace(/\s*\([^)]*photos?[^)]*\)/i, '').trim();
      return {
        ...f,
        required: adminRequiredPhotos > 0,
        minItems: adminRequiredPhotos,
        maxItems: Math.max(adminRequiredPhotos, 1),
        labelEn: `${cleanBase} (${adminRequiredPhotos} ${adminRequiredPhotos === 1 ? 'Photo' : 'Photos'})`,
      };
    });
  }, [config.fields, config.id, adminRequiredPhotos]);

  const [values, setValues] = useState<Record<string, unknown>>(() => {
    const init: Record<string, unknown> = {};
    effectiveFields.forEach((f) => {
      if (f.fieldType === 'multiselect') init[f.key] = [];
      else if (f.fieldType === 'multi_photo') {
        const count = f.minItems && f.minItems > 0 ? Math.min(f.minItems, f.maxItems || 4) : 0;
        init[f.key] = Array.from({ length: count }, () => '');
      } else if (f.fieldType === 'multi_video') {
        init[f.key] = Array.from({ length: f.maxItems || 2 }, () => '');
      } else if (f.fieldType === 'boolean') {
        init[f.key] = null;
      } else if (f.key === 'phone') {
        init[f.key] = userProfile?.phone || '';
      } else if (f.key === 'whatsapp') {
        init[f.key] = userProfile?.phone || '';
      } else if (f.key === 'full_name' || f.key === 'owner_name') {
        init[f.key] = userProfile?.name || '';
      } else if (f.key === 'city') {
        init[f.key] = selectedCity !== 'All Cities' ? selectedCity : userProfile?.city || '';
      } else {
        init[f.key] = '';
      }
    });
    return init;
  });

  // Sync photo upload slots if Admin updates requiredPhotos live from Firestore
  useEffect(() => {
    if (adminRequiredPhotos === null) return;
    setValues((prev) => {
      let changed = false;
      const next = { ...prev };
      effectiveFields.forEach((f) => {
        if (f.fieldType !== 'multi_photo') return;
        if (config.id === 'srv_wedding_invitation' && f.key === 'shop_photos') return;
        const current = Array.isArray(prev[f.key]) ? (prev[f.key] as string[]) : [];
        if (current.length !== adminRequiredPhotos) {
          changed = true;
          next[f.key] =
            current.length > adminRequiredPhotos
              ? current.slice(0, adminRequiredPhotos)
              : [...current, ...Array.from({ length: adminRequiredPhotos - current.length }, () => '')];
        }
      });
      return changed ? next : prev;
    });
  }, [adminRequiredPhotos, effectiveFields, config.id]);

  const [otherText, setOtherText] = useState<Record<string, string>>({});
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [aadhaarPhoto, setAadhaarPhoto] = useState(userProfile?.aadhaarPhotoUrl || '');
  const [error, setError] = useState<string | null>(null);

  const setVal = (key: string, next: unknown) =>
    setValues((prev) => ({ ...prev, [key]: next }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    for (const f of effectiveFields) {
      const val = values[f.key];
      if (f.fieldType === 'phone') {
        const err = getPhoneError(String(val || ''), {
          required: Boolean(f.required),
          label: f.labelEn,
          lang,
        });
        if (err) {
          setError(err);
          return;
        }
        continue;
      }

      if (f.fieldType === 'boolean') {
        if (f.required && val === null) {
          setError(`${f.labelEn} is required.`);
          return;
        }
        continue;
      }

      if (f.fieldType === 'multiselect') {
        const arr = Array.isArray(val) ? (val as string[]) : [];
        if (f.required && arr.length === 0) {
          setError(`Please select at least one option for ${f.labelEn}.`);
          return;
        }
        if (arr.includes('Other') && !(otherText[f.key] || '').trim()) {
          setError(`Please specify "Other" for ${f.labelEn}.`);
          return;
        }
        continue;
      }

      if (f.fieldType === 'multi_photo') {
        const list = (Array.isArray(val) ? (val as string[]) : []).filter((s) => String(s || '').trim());
        const minReq = f.required ? f.minItems || 1 : 0;
        if (list.length < minReq) {
          setError(`Please upload at least ${minReq} photo(s) for ${f.labelEn}.`);
          return;
        }
        continue;
      }

      if (f.required && String(val ?? '').trim() === '') {
        setError(`${f.labelEn} is required.`);
        return;
      }
    }

    if (config.hasTerms && !termsAccepted) {
      setError('Please accept the Terms & Conditions to continue.');
      return;
    }

    const existingAadhaarKey = effectiveFields.find((f) => /aadhaar|aadhar/i.test(f.key))?.key;
    const resolvedAadhaar = String(
      (existingAadhaarKey ? values[existingAadhaarKey] : '') || aadhaarPhoto || ''
    ).trim();
    if (!resolvedAadhaar) {
      setError(
        lang === 'mr'
          ? 'आधार कार्ड फोटो अपलोड करणे अनिवार्य आहे.'
          : lang === 'hi'
          ? 'आधार कार्ड फोटो अपलोड करना अनिवार्य है।'
          : 'Aadhaar Card photo is required for all services.'
      );
      return;
    }

    const cleanedExtra: Record<string, unknown> = {
      service_section: 'wedding_events',
      profile_status: 'active',
      aadhaar_card: resolvedAadhaar,
      ...(config.hasVerificationBadge ? { verification_status: 'pending' } : {}),
      ...(config.hasTerms ? { terms_accepted: true } : {}),
    };

    let firstPhoto = '';
    let profilePhoto = '';

    effectiveFields.forEach((f) => {
      const val = values[f.key];
      if (f.fieldType === 'multi_photo' || f.fieldType === 'multi_video') {
        const arr = (Array.isArray(val) ? (val as string[]) : []).filter((s) => String(s || '').trim());
        cleanedExtra[f.key] = arr;
        if (f.fieldType === 'multi_photo' && !firstPhoto && arr[0]) firstPhoto = arr[0];
      } else if (f.fieldType === 'photo') {
        const str = String(val || '').trim();
        cleanedExtra[f.key] = str;
        if (!profilePhoto && str) profilePhoto = str;
      } else if (f.fieldType === 'multiselect') {
        cleanedExtra[f.key] = Array.isArray(val) ? val : [];
        if ((otherText[f.key] || '').trim()) {
          cleanedExtra[`${f.key}_other`] = otherText[f.key].trim();
        }
      } else {
        cleanedExtra[f.key] = val;
      }
    });

    const businessName = String(
      values.parlour_name ||
        values.catering_business_name ||
        values.shop_name ||
        values.business_name ||
        values.group_name ||
        values.hall_name ||
        values.stage_name ||
        values.full_name ||
        values.owner_name ||
        service.nameEn
    ).trim();

    const personName = String(
      values.full_name || values.owner_name || businessName
    ).trim();

    onValidatedSubmit({
      fullName: personName,
      shopName: businessName,
      phone: String(values.phone || ''),
      whatsapp: String(values.whatsapp || values.phone || ''),
      districtId: String(values.city || selectedCity || 'Sangli'),
      address: String(values.full_address || ''),
      experience: values.work_experience_years ? String(values.work_experience_years) : '',
      profilePhotoPath: profilePhoto || firstPhoto,
      shopPhotoPath: firstPhoto || profilePhoto,
      aadhaarPhotoUrl: resolvedAadhaar,
      extraFields: cleanedExtra,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="app-card rounded-[24px] p-5 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--app-border)]">
        <h2 className="font-heading font-bold text-sm sm:text-base text-[var(--app-heading)]">
          {lang === 'mr' && config.nameMr ? config.nameMr : config.nameEn}
        </h2>
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wide">
          {config.hasVerificationBadge && (
            <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-700 dark:text-amber-300">
              {L.verificationPending}
            </span>
          )}
          <span className="px-2.5 py-1 rounded-full bg-[var(--app-sage-bg)] border border-[var(--app-sage-border)] text-[var(--app-sage)]">
            {L.profileActive}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {effectiveFields.map((field) => {
          const val = values[field.key];
          const req = Boolean(field.required);

          if (field.fieldType === 'phone') {
            return (
              <PhoneInput
                key={field.key}
                label={field.labelEn}
                value={String(val || '')}
                onChange={(digits) => setVal(field.key, digits)}
                required={req}
              />
            );
          }

          if (field.fieldType === 'boolean') {
            return (
              <div key={field.key} className="space-y-2">
                <label className="block text-xs font-semibold text-[var(--app-heading)]">
                  {field.labelEn} {req && <span className="text-[#ee6244]">*</span>}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: L.yes, v: true },
                    { label: L.no, v: false },
                  ].map((o) => (
                    <button
                      key={o.label}
                      type="button"
                      onClick={() => setVal(field.key, o.v)}
                      className={`py-2.5 rounded-[12px] border text-xs font-bold transition-colors ${
                        val === o.v
                          ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                          : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)]'
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          }

          if (field.fieldType === 'dropdown') {
            return (
              <div key={field.key} className="space-y-2">
                <label className="block text-xs font-semibold text-[var(--app-heading)]">
                  {field.labelEn} {req && <span className="text-[#ee6244]">*</span>}
                </label>
                <div className="flex flex-wrap gap-2">
                  {(field.options || []).map((o) => (
                    <button
                      key={o.en}
                      type="button"
                      onClick={() => setVal(field.key, o.en)}
                      className={`px-3.5 py-2 rounded-full border text-xs font-bold transition-colors ${
                        val === o.en
                          ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                          : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)] hover:border-[#ee6244]/50'
                      }`}
                    >
                      {lang === 'mr' && o.mr ? o.mr : o.en}
                    </button>
                  ))}
                </div>
              </div>
            );
          }

          if (field.fieldType === 'multiselect') {
            const selectedArr = Array.isArray(val) ? (val as string[]) : [];
            return (
              <div key={field.key} className="space-y-2 sm:col-span-2">
                <label className="block text-xs font-semibold text-[var(--app-heading)]">
                  {field.labelEn} {req && <span className="text-[#ee6244]">*</span>}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {(field.options || []).map((o) => {
                    const checked = selectedArr.includes(o.en);
                    return (
                      <label
                        key={o.en}
                        className={`flex items-center gap-2.5 p-2.5 rounded-[12px] border text-xs font-semibold cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#3d0e31]/10 dark:bg-[#3d0e31]/40 border-[#3d0e31] text-[var(--app-heading)]'
                            : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)] hover:border-[#ee6244]/40'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setVal(
                              field.key,
                              checked
                                ? selectedArr.filter((x) => x !== o.en)
                                : [...selectedArr, o.en]
                            )
                          }
                          className="w-4 h-4 accent-[#ee6244] shrink-0"
                        />
                        <span>
                          {lang === 'mr' && o.mr ? o.mr : o.en}
                          {lang !== 'mr' && o.mr ? (
                            <span className="text-[var(--app-muted)] font-normal"> ({o.mr})</span>
                          ) : null}
                        </span>
                      </label>
                    );
                  })}
                </div>
                {selectedArr.includes('Other') && (
                  <input
                    type="text"
                    required
                    value={otherText[field.key] || ''}
                    onChange={(e) =>
                      setOtherText((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    placeholder={L.otherSpecify}
                    className="app-input w-full min-h-[42px] px-3.5 text-sm font-medium mt-1"
                  />
                )}
              </div>
            );
          }

          if (field.fieldType === 'photo') {
            return (
              <div key={field.key} className="sm:col-span-2 max-w-sm">
                <ImageUploadField
                  label={`${field.labelEn}${req ? ' *' : ''}`}
                  value={String(val || '')}
                  onChange={(url) => setVal(field.key, url)}
                  aspectClass="h-36"
                  uploadFolder={/aadhaar|aadhar/i.test(field.key) ? 'kyc' : 'wedding'}
                  uploadLabel={/aadhaar|aadhar/i.test(field.key) ? 'aadhaar_front' : 'wedding_photo'}
                  categoryId={category.id}
                />
              </div>
            );
          }

          if (field.fieldType === 'multi_photo') {
            const list = Array.isArray(val) ? (val as string[]) : [''];
            const maxItems = field.maxItems || 4;
            return (
              <div key={field.key} className="space-y-2.5 sm:col-span-2 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--app-heading)]">
                    {field.labelEn} {req && <span className="text-[#ee6244]">*</span>}
                  </p>
                  {list.length < maxItems && (
                    <button
                      type="button"
                      onClick={() => setVal(field.key, [...list, ''])}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--app-soft)] border border-[var(--app-border)] text-[11px] font-bold text-[#3d0e31] hover:border-[#ee6244]/50"
                    >
                      <Plus className="w-3 h-3" /> Add Photo ({list.length}/{maxItems})
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {list.map((src, idx) => (
                    <div key={idx} className="relative">
                      <ImageUploadField
                        label={`Photo ${idx + 1}`}
                        value={src}
                        onChange={(url) => {
                          const next = [...list];
                          next[idx] = url;
                          setVal(field.key, next);
                        }}
                        aspectClass="h-28"
                        uploadFolder="wedding"
                        uploadLabel="wedding_photo"
                        categoryId={category.id}
                      />
                      {list.length > (field.minItems || 1) && (
                        <button
                          type="button"
                          onClick={() => setVal(field.key, list.filter((_, i) => i !== idx))}
                          className="absolute top-0 right-0 p-1 text-rose-500 hover:text-rose-600"
                          aria-label={`Remove photo ${idx + 1}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          }

          if (field.fieldType === 'multi_video') {
            const list = Array.isArray(val) ? (val as string[]) : ['', ''];
            return (
              <div key={field.key} className="space-y-2 sm:col-span-2">
                <label className="text-xs font-semibold text-[var(--app-heading)] flex items-center gap-1.5">
                  <Video className="w-3.5 h-3.5 text-[#ee6244]" />
                  <span>{field.labelEn}</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {list.map((vidUrl, idx) => (
                    <input
                      key={idx}
                      type="url"
                      value={vidUrl}
                      onChange={(e) => {
                        const next = [...list];
                        next[idx] = e.target.value;
                        setVal(field.key, next);
                      }}
                      placeholder={`Video / Reel Link ${idx + 1} (YouTube / Instagram)`}
                      className="app-input w-full min-h-[42px] px-3.5 text-xs sm:text-sm font-medium"
                    />
                  ))}
                </div>
              </div>
            );
          }

          if (field.fieldType === 'textarea') {
            return (
              <div key={field.key} className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-semibold text-[var(--app-heading)]">
                  {field.labelEn} {req && <span className="text-[#ee6244]">*</span>}
                </label>
                <textarea
                  rows={2}
                  required={req}
                  value={String(val || '')}
                  onChange={(e) => setVal(field.key, e.target.value)}
                  placeholder={field.placeholderEn || ''}
                  className="app-input w-full p-3 text-sm font-medium"
                />
              </div>
            );
          }

          return (
            <div key={field.key} className="space-y-1.5">
              <label className="block text-xs font-semibold text-[var(--app-heading)]">
                {field.labelEn} {req && <span className="text-[#ee6244]">*</span>}
              </label>
              <input
                type={field.fieldType === 'number' ? 'number' : field.fieldType === 'url' ? 'url' : 'text'}
                min={field.fieldType === 'number' ? 0 : undefined}
                required={req}
                value={String(val || '')}
                onChange={(e) => setVal(field.key, e.target.value)}
                placeholder={field.placeholderEn || ''}
                className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
              />
            </div>
          );
        })}
      </div>

      {!effectiveFields.some((f) => /aadhaar|aadhar/i.test(f.key)) && (
        <div className="max-w-sm">
          <ImageUploadField
            label={
              lang === 'mr'
                ? 'आधार कार्ड फोटो *'
                : lang === 'hi'
                ? 'आधार कार्ड फोटो *'
                : 'Aadhaar Card Photo *'
            }
            required
            value={aadhaarPhoto}
            onChange={setAadhaarPhoto}
            aspectClass="h-36"
            uploadFolder="kyc"
            uploadLabel="aadhaar_front"
            categoryId={category.id}
          />
        </div>
      )}

      {config.hasTerms && (
        <div className="p-3.5 rounded-[14px] bg-[var(--app-soft)] border border-[var(--app-border)] text-xs text-[var(--app-heading)] space-y-2">
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              required
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-[#ee6244] shrink-0"
            />
            <span>
              {L.termsText} <span className="text-[#ee6244]">*</span>
            </span>
          </label>
          <button
            type="button"
            onClick={() => setTermsOpen(true)}
            className="ml-6 font-bold text-[#ee6244] hover:underline"
          >
            {lang === 'mr' ? 'नियम व अटी वाचा' : 'Read Terms & Conditions'}
          </button>
        </div>
      )}

      <ModalDialog
        open={termsOpen}
        onClose={() => setTermsOpen(false)}
        title={getTermsTitle(lang)}
        maxWidthClass="max-w-lg"
      >
        <p className="text-sm text-[var(--app-text)] leading-relaxed whitespace-pre-line max-h-[60vh] overflow-y-auto">
          {getTermsText(lang)}
        </p>
      </ModalDialog>

      {/* Subscription Fee Summary */}
      <div
        className={
          isFree
            ? 'p-4 rounded-[16px] bg-[#e3efe0] border border-[#c5dfc0] text-[#255320] flex items-center gap-3'
            : 'p-4 rounded-[16px] bg-[var(--app-soft)] border border-[var(--app-border)] flex items-center gap-3'
        }
      >
        {isFree ? (
          <CheckCircle2 className="w-5 h-5 shrink-0" />
        ) : (
          <ShieldCheck className="w-5 h-5 shrink-0 text-[#ee6244]" />
        )}
        <div className="text-xs">
          <p className="font-bold">
            {isFree ? 'FREE Registration' : `${L.subscriptionFee}: ${formatINR(subscriptionPrice)}`}
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-[12px] bg-[var(--app-danger-bg)] border border-[var(--app-danger-border)] text-xs font-semibold text-[var(--app-danger)]">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="app-coral-btn w-full min-h-[48px] rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
        <span>
          {isFree ? L.createProfile : `${L.createProfile} (${formatINR(subscriptionPrice)})`}
        </span>
      </button>
    </form>
  );
}
