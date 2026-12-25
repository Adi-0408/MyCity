import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { getLocationDisplayName } from '@/i18n/localizeHelpers';
import { fetchCategoryFields, fetchServiceById } from '@/data/repositories/catalogRepo';
import { registerServiceProvider } from '@/data/repositories/providerRepo';
import { formatINR, getServiceRegistrationPrice } from '@/lib/pricingUtils';
import { getPhoneError, sanitizePhoneInput } from '@/lib/phoneUtils';
import { getServiceDisplayName } from '@/lib/searchFilterUtils';
import type { CategoryField, CategoryFieldOption, ServiceCategory } from '@/types/models';
import { PhoneInput } from '@/components/app/PhoneInput';
import { ImageUploadField } from '@/components/app/ImageUploadField';
import { RazorpayCheckoutModal } from '@/components/app/RazorpayCheckoutModal';

function getOptionValue(opt: string | CategoryFieldOption): string {
  return typeof opt === 'string' ? opt : opt.en;
}

function getOptionLabel(opt: string | CategoryFieldOption, lang: string): string {
  if (typeof opt === 'string') return opt;
  if (lang === 'mr' && opt.mr) return opt.mr;
  if (lang === 'hi' && opt.hi) return opt.hi;
  return opt.en;
}

export function RegisterServicePage() {
  const { serviceId = '' } = useParams();
  const navigate = useNavigate();
  const lang = useAppStore((s) => s.lang);
  const authUser = useAppStore((s) => s.authUser);
  const userProfile = useAppStore((s) => s.userProfile);
  const setUserProfile = useAppStore((s) => s.setUserProfile);
  const services = useAppStore((s) => s.services);
  const locations = useAppStore((s) => s.locations);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const pushToast = useAppStore((s) => s.pushToast);
  const copy = getAppCopy(lang);

  const cachedService = useMemo(
    () => services.find((s) => s.id === serviceId) || null,
    [services, serviceId]
  );
  const [liveService, setLiveService] = useState<ServiceCategory | null>(null);
  const service = liveService && liveService.id === serviceId ? liveService : cachedService;

  // CRITICAL PER-SERVICE SUBSCRIPTION PRICE: read strictly from services/{serviceId}
  const subscriptionPrice = getServiceRegistrationPrice(service);
  const isFree = subscriptionPrice === 0;

  const [fields, setFields] = useState<CategoryField[]>([]);
  const [loadingFields, setLoadingFields] = useState(true);

  const [fullName, setFullName] = useState(userProfile?.name || '');
  const [shopName, setShopName] = useState(userProfile?.shopName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [whatsapp, setWhatsapp] = useState(userProfile?.phone || '');
  const [districtId, setDistrictId] = useState(
    selectedCity !== 'All Cities' ? selectedCity : userProfile?.city || 'Sangli'
  );
  const [address, setAddress] = useState(userProfile?.address || '');
  const [workTime, setWorkTime] = useState(userProfile?.workTime || '');
  const [experience, setExperience] = useState('');
  const [profilePhoto, setProfilePhoto] = useState(userProfile?.profilePhotoPath || '');
  const [shopPhoto, setShopPhoto] = useState(userProfile?.shopPhotoPath || '');
  const [extraValues, setExtraValues] = useState<Record<string, unknown>>({});

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  useEffect(() => {
    if (!serviceId) return;
    let active = true;
    setLoadingFields(true);
    // Always fetch fresh services/{serviceId} so subscriptionPrice is never stale from localStorage cache
    fetchServiceById(serviceId)
      .then((docItem) => {
        if (active && docItem) setLiveService(docItem);
      })
      .catch(() => {
        // Fallback to cached service if offline
      });
    fetchCategoryFields(serviceId)
      .then((list) => {
        if (active) setFields(list);
      })
      .catch(() => {
        if (active) setFields([]);
      })
      .finally(() => {
        if (active) setLoadingFields(false);
      });
    return () => {
      active = false;
    };
  }, [serviceId]);

  const validateForm = (): boolean => {
    setError(null);
    if (!authUser) {
      pushToast(copy.register.signInFirst, 'info');
      navigate('/login');
      return false;
    }
    if (!service) {
      setError(copy.register.categoryNotFound);
      return false;
    }
    if (!fullName.trim()) {
      setError(`${copy.register.fullName} ${copy.register.requiredSuffix}`);
      return false;
    }
    const phoneErr = getPhoneError(phone, { required: true, label: copy.register.phone, lang });
    if (phoneErr) {
      setError(phoneErr);
      return false;
    }
    const waErr = getPhoneError(whatsapp, { required: false, label: copy.register.whatsapp, lang });
    if (waErr) {
      setError(waErr);
      return false;
    }
    for (const f of fields) {
      const key = f.fieldKey || f.key || f.id;
      const val = extraValues[key];
      const req = Boolean(f.isRequired ?? f.required);
      const lbl =
        lang === 'mr' && f.labelMr
          ? f.labelMr
          : lang === 'hi' && f.labelHi
          ? f.labelHi
          : f.label || f.labelEn || key;
      if (req && (val === undefined || val === null || String(val).trim() === '')) {
        setError(`${lbl} ${copy.register.requiredSuffix}`);
        return false;
      }
      if (f.fieldType === 'phone' && val) {
        const dynErr = getPhoneError(String(val), { required: req, label: lbl, lang });
        if (dynErr) {
          setError(dynErr);
          return false;
        }
      }
    }
    return true;
  };

  const finalizeRegistration = async (paymentId?: string, paymentMethod?: string) => {
    if (!authUser || !service) return;
    setSubmitting(true);
    setError(null);
    try {
      await registerServiceProvider({
        userId: authUser.uid,
        service,
        subscriptionAmount: isFree ? 0 : subscriptionPrice,
        razorpayPaymentId: paymentId,
        paymentMethod,
        shopName: shopName.trim() || fullName.trim(),
        fullName: fullName.trim(),
        phone,
        whatsapp: whatsapp || phone,
        districtId,
        address,
        workTime,
        experience,
        profilePhotoPath: profilePhoto,
        shopPhotoPath: shopPhoto,
        extraFields: extraValues,
      });
      if (userProfile) {
        setUserProfile({
          ...userProfile,
          role: 'service',
          serviceCategoryId: service.id,
          shopName: shopName.trim() || fullName.trim(),
          workTime: workTime.trim(),
          isPaid: true,
          paymentStatus: isFree ? 'free' : 'paid',
          profilePhotoPath: profilePhoto || userProfile.profilePhotoPath,
          shopPhotoPath: shopPhoto || userProfile.shopPhotoPath,
        });
      }
      setCheckoutOpen(false);
      pushToast(copy.register.submitSuccess, 'success');
      navigate('/profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.register.registrationError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (isFree) {
      await finalizeRegistration();
    } else {
      setCheckoutOpen(true);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/join-service"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-muted)] hover:text-[var(--app-heading)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {copy.register.backCategories}
        </Link>
      </div>

      {/* Service Header + CRITICAL Per-Service Plan Card */}
      <div className="app-hero-banner rounded-[22px] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-white/70">
            {copy.register.badge}
          </p>
          <h1 className="app-editorial font-bold text-2xl text-white">
            {service ? getServiceDisplayName(service, lang) : copy.common.loading}
          </h1>
        </div>

        {isFree ? (
          <div className="px-4 py-2.5 rounded-2xl bg-[#e3efe0] border border-[#c5dfc0] text-[#255320] text-center">
            <span className="block font-heading font-extrabold text-lg leading-none">
              {copy.home.freeBadge}
            </span>
            <span className="block text-[10px] font-bold uppercase mt-1">
              {copy.register.noCheckoutNeeded}
            </span>
          </div>
        ) : (
          <div className="px-4 py-2.5 rounded-2xl bg-white/12 border border-white/20 text-white text-right">
            <span className="block font-heading font-extrabold text-xl leading-none">
              {formatINR(subscriptionPrice)}
            </span>
            <span className="block text-[10px] font-semibold uppercase text-white/75 mt-1">
              {copy.register.perServicePlan}
            </span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="app-card p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="block text-xs font-semibold text-[var(--app-heading)]">
              {copy.register.fullName} <span className="text-[#ee6244]">*</span>
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-shop" className="block text-xs font-semibold text-[var(--app-heading)]">
              {copy.register.shopName}
            </label>
            <input
              id="reg-shop"
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder={copy.common.optional}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            />
          </div>

          <PhoneInput label={copy.register.phone} value={phone} onChange={setPhone} required />
          <PhoneInput label={copy.register.whatsapp} value={whatsapp} onChange={setWhatsapp} />

          <div className="space-y-1.5">
            <label htmlFor="reg-city" className="block text-xs font-semibold text-[var(--app-heading)]">
              {copy.register.cityDistrict}
            </label>
            <select
              id="reg-city"
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value)}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.nameEn || loc.name}>
                  {getLocationDisplayName(loc, lang)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-time" className="block text-xs font-semibold text-[var(--app-heading)]">
              {copy.register.workingHours}
            </label>
            <input
              id="reg-time"
              type="text"
              value={workTime}
              onChange={(e) => setWorkTime(e.target.value)}
              placeholder={copy.register.workingHoursPlaceholder}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-exp" className="block text-xs font-semibold text-[var(--app-heading)]">
              {copy.register.experience}
            </label>
            <input
              id="reg-exp"
              type="text"
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder={copy.register.experiencePlaceholder}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-addr" className="block text-xs font-semibold text-[var(--app-heading)]">
              {copy.register.address}
            </label>
            <input
              id="reg-addr"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={copy.register.addressPlaceholder}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            />
          </div>
        </div>

        {/* Dynamic fields loaded from categoryFields */}
        {loadingFields ? (
          <div className="flex items-center gap-2 text-xs text-[var(--app-muted)] py-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#ee6244]" />
            {copy.register.loadingFields}
          </div>
        ) : (
          fields.length > 0 && (
            <div className="space-y-4 pt-3 border-t border-[var(--app-border)]">
              <h2 className="font-heading font-bold text-sm text-[var(--app-heading)]">
                {copy.register.additionalDetails}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {fields.map((field) => {
                  const key = field.fieldKey || field.key || field.id;
                  const label =
                    lang === 'mr' && field.labelMr
                      ? field.labelMr
                      : lang === 'hi' && field.labelHi
                      ? field.labelHi
                      : field.label || field.labelEn || key;
                  const required = Boolean(field.isRequired ?? field.required);
                  const val = extraValues[key] ?? '';
                  const fType = String(field.fieldType || 'text').toLowerCase();

                  if (fType === 'phone') {
                    return (
                      <PhoneInput
                        key={field.id}
                        label={label}
                        value={String(val)}
                        onChange={(digits) =>
                          setExtraValues((prev) => ({ ...prev, [key]: sanitizePhoneInput(digits) }))
                        }
                        required={required}
                      />
                    );
                  }

                  if (fType === 'select' || fType === 'dropdown' || fType === 'radio') {
                    return (
                      <div key={field.id} className="space-y-1.5">
                        <label className="block text-xs font-semibold text-[var(--app-heading)]">
                          {label} {required && <span className="text-[#ee6244]">*</span>}
                        </label>
                        <select
                          required={required}
                          value={String(val)}
                          onChange={(e) =>
                            setExtraValues((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                        >
                          <option value="">{copy.common.selectPlaceholder} {label}</option>
                          {(field.options || []).map((opt, idx) => (
                            <option key={idx} value={getOptionValue(opt)}>
                              {getOptionLabel(opt, lang)}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  }

                  if (fType === 'textarea') {
                    return (
                      <div key={field.id} className="space-y-1.5 sm:col-span-2">
                        <label className="block text-xs font-semibold text-[var(--app-heading)]">
                          {label} {required && <span className="text-[#ee6244]">*</span>}
                        </label>
                        <textarea
                          rows={2}
                          required={required}
                          value={String(val)}
                          onChange={(e) =>
                            setExtraValues((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          className="app-input w-full p-3 text-sm"
                        />
                      </div>
                    );
                  }

                  if (fType === 'checkbox') {
                    return (
                      <label
                        key={field.id}
                        className="flex items-center gap-2.5 p-3 rounded-[12px] bg-[var(--app-soft)] border border-[var(--app-border)] text-xs font-semibold text-[var(--app-heading)] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(val)}
                          onChange={(e) =>
                            setExtraValues((prev) => ({ ...prev, [key]: e.target.checked }))
                          }
                          className="w-4 h-4 accent-[#ee6244]"
                        />
                        <span>{label}</span>
                      </label>
                    );
                  }

                  return (
                    <div key={field.id} className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[var(--app-heading)]">
                        {label} {required && <span className="text-[#ee6244]">*</span>}
                      </label>
                      <input
                        type={fType === 'number' ? 'number' : fType === 'date' ? 'date' : 'text'}
                        required={required}
                        placeholder={lang === 'mr' && field.placeholderMr ? field.placeholderMr : field.placeholderEn || ''}
                        value={String(val)}
                        onChange={(e) =>
                          setExtraValues((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[var(--app-border)]">
          <ImageUploadField
            label={copy.register.profilePhotoOptional}
            value={profilePhoto}
            onChange={setProfilePhoto}
            aspectClass="h-32"
          />
          <ImageUploadField
            label={copy.register.shopPhotoOptional}
            value={shopPhoto}
            onChange={setShopPhoto}
            aspectClass="h-32"
          />
        </div>

        {/* Summary Card */}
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
              {isFree
                ? copy.register.freeHeading
                : `${copy.register.paidHeading}: ${formatINR(subscriptionPrice)}`}
            </p>
            <p className="opacity-85 mt-0.5">
              {isFree ? copy.register.freeNote : copy.register.paidNote}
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
          disabled={submitting || !service}
          className="app-coral-btn w-full min-h-[48px] rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>
            {isFree
              ? copy.register.registerFree
              : `${copy.register.payAndRegister} (${formatINR(subscriptionPrice)})`}
          </span>
        </button>
      </form>

      <RazorpayCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={service ? getServiceDisplayName(service, lang) : copy.register.badge}
        description={copy.register.perServicePlan}
        baseAmount={subscriptionPrice}
        gstAmount={0}
        totalAmount={subscriptionPrice}
        onSuccess={finalizeRegistration}
      />
    </div>
  );
}
