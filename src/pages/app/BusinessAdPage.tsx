import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { getLocationDisplayName } from '@/i18n/localizeHelpers';
import { submitBusinessAd } from '@/data/repositories/adsJobsRepo';
import { calculateAdPricing, formatINR } from '@/lib/pricingUtils';
import { getPhoneError } from '@/lib/phoneUtils';
import { PhoneInput } from '@/components/app/PhoneInput';
import { ImageUploadField } from '@/components/app/ImageUploadField';
import { RazorpayCheckoutModal } from '@/components/app/RazorpayCheckoutModal';
import { ModalDialog } from '@/components/app/ModalDialog';

export function BusinessAdPage() {
  const navigate = useNavigate();
  const lang = useAppStore((s) => s.lang);
  const authUser = useAppStore((s) => s.authUser);
  const userProfile = useAppStore((s) => s.userProfile);
  const locations = useAppStore((s) => s.locations);
  const settings = useAppStore((s) => s.settings);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const pushToast = useAppStore((s) => s.pushToast);
  const copy = getAppCopy(lang);

  const [companyName, setCompanyName] = useState('');
  const [ownerName, setOwnerName] = useState(userProfile?.name || '');
  const [districtId, setDistrictId] = useState(
    selectedCity !== 'All Cities' ? selectedCity : userProfile?.city || 'Sangli'
  );
  const [place, setPlace] = useState('');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [whatsapp, setWhatsapp] = useState(userProfile?.phone || '');
  const [payRange, setPayRange] = useState('');
  const [jobType, setJobType] = useState<'Full time' | 'Part time'>('Full time');
  const [experience, setExperience] = useState('Fresher');
  const [positions, setPositions] = useState('');
  const [days, setDays] = useState('1');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submittedOpen, setSubmittedOpen] = useState(false);

  const numericDays = useMemo(() => {
    const parsed = Math.round(Number(days));
    if (!Number.isFinite(parsed) || parsed < 1) return 1;
    return Math.min(365, parsed);
  }, [days]);

  const pricing = useMemo(() => calculateAdPricing(numericDays, settings), [numericDays, settings]);

  const handleProceed = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!authUser) {
      pushToast(copy.ad.signInFirst, 'info');
      navigate('/login');
      return;
    }
    if (!companyName.trim()) {
      setError(copy.ad.companyRequired);
      return;
    }
    if (!ownerName.trim()) {
      setError(`${copy.ad.ownerName} is required.`);
      return;
    }
    if (!districtId.trim()) {
      setError(`${copy.ad.districtCity} is required.`);
      return;
    }
    if (!place.trim()) {
      setError(`${copy.ad.placeArea} is required.`);
      return;
    }
    const phoneErr = getPhoneError(phone, { required: true, label: copy.ad.phone, lang });
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    const waErr = getPhoneError(whatsapp, { required: true, label: copy.ad.whatsapp, lang });
    if (waErr) {
      setError(waErr);
      return;
    }
    if (!jobType.trim()) {
      setError(`${copy.home.jobType} is required.`);
      return;
    }
    if (!experience.trim()) {
      setError(`${copy.home.experience} is required.`);
      return;
    }
    if (!payRange.trim()) {
      setError(`${copy.ad.payRangeLabel} is required.`);
      return;
    }
    if (!positions.trim()) {
      setError(`${copy.ad.positionsLabel} is required.`);
      return;
    }
    if (!photoDataUrl.trim()) {
      setError(`${copy.ad.bannerLabel} is required.`);
      return;
    }
    const parsedDays = Math.round(Number(days));
    if (!String(days).trim() || !Number.isFinite(parsedDays) || parsedDays < 1 || parsedDays > 365) {
      setError('Ad duration must be a number between 1 and 365 days.');
      return;
    }
    setDays(String(parsedDays));
    setCheckoutOpen(true);
  };

  const handlePaymentSuccess = async (paymentId: string, method: string) => {
    if (!authUser) return;
    try {
      await submitBusinessAd({
        userId: authUser.uid,
        role: userProfile?.role || 'customer',
        companyName,
        ownerName: ownerName || userProfile?.name || '',
        districtId,
        place,
        phone,
        whatsapp: whatsapp || phone,
        payRange,
        jobType,
        experience,
        positions,
        days: pricing.days,
        baseAmount: pricing.baseAmount,
        gstAmount: pricing.gstAmount,
        totalAmount: pricing.totalAmount,
        photoDataUrl,
        paymentMethod: method,
        razorpayPaymentId: paymentId,
      });
      setCheckoutOpen(false);
      setSubmittedOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.ad.submitError);
      setCheckoutOpen(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <Link
        to="/app"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--app-muted)] hover:text-[var(--app-heading)]"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> {copy.providers.back}
      </Link>

      <div className="app-hero-banner rounded-[22px] p-5 sm:p-6 space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider">
          <Clock className="w-3 h-3 text-[#f06343]" />
          {copy.ad.badge}
        </span>
        <h1 className="app-editorial font-bold text-2xl text-white">{copy.ad.title}</h1>
        <p className="text-xs sm:text-sm text-white/80">{copy.ad.subtitle}</p>
      </div>

      <form onSubmit={handleProceed} className="app-card p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="ad-company" className="block text-xs font-semibold text-[var(--app-heading)]">
              {copy.ad.companyName} <span className="text-[#ee6244]">*</span>
            </label>
            <input
              id="ad-company"
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder={copy.ad.companyPlaceholder}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ad-owner" className="block text-xs font-semibold text-[var(--app-heading)]">
              {copy.ad.ownerName} <span className="text-[#ee6244]">*</span>
            </label>
            <input
              id="ad-owner"
              type="text"
              required
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ad-district" className="block text-xs font-semibold text-[var(--app-heading)]">
              {copy.ad.districtCity} <span className="text-[#ee6244]">*</span>
            </label>
            <select
              id="ad-district"
              required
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
            <label htmlFor="ad-place" className="block text-xs font-semibold text-[var(--app-heading)]">
              {copy.ad.placeArea} <span className="text-[#ee6244]">*</span>
            </label>
            <input
              id="ad-place"
              type="text"
              required
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              placeholder={copy.ad.placePlaceholder}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            />
          </div>

          <PhoneInput label={copy.ad.phone} value={phone} onChange={setPhone} required />
          <PhoneInput label={copy.ad.whatsapp} value={whatsapp} onChange={setWhatsapp} required />

          <div className="space-y-1.5">
            <label htmlFor="ad-type" className="block text-xs font-semibold text-[var(--app-heading)]">
              {copy.home.jobType} <span className="text-[#ee6244]">*</span>
            </label>
            <select
              id="ad-type"
              required
              value={jobType}
              onChange={(e) => setJobType(e.target.value as 'Full time' | 'Part time')}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            >
              <option value="Full time">{copy.home.fullTime}</option>
              <option value="Part time">{copy.home.partTime}</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ad-exp" className="block text-xs font-semibold text-[var(--app-heading)]">
              {copy.home.experience} <span className="text-[#ee6244]">*</span>
            </label>
            <select
              id="ad-exp"
              required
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
            <label htmlFor="ad-pay" className="block text-xs font-semibold text-[var(--app-heading)]">
              {copy.ad.payRangeLabel} <span className="text-[#ee6244]">*</span>
            </label>
            <input
              id="ad-pay"
              type="text"
              required
              value={payRange}
              onChange={(e) => setPayRange(e.target.value)}
              placeholder={copy.ad.payRangePlaceholder}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ad-pos" className="block text-xs font-semibold text-[var(--app-heading)]">
              {copy.ad.positionsLabel} <span className="text-[#ee6244]">*</span>
            </label>
            <input
              id="ad-pos"
              type="text"
              required
              value={positions}
              onChange={(e) => setPositions(e.target.value)}
              placeholder={copy.ad.positionsPlaceholder}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            />
          </div>
        </div>

        <ImageUploadField
          label={`${copy.ad.bannerLabel} (1:1)`}
          value={photoDataUrl}
          onChange={setPhotoDataUrl}
          required
          aspectClass="aspect-square max-w-xs"
        />

        {/* Duration Input & Live Pricing */}
        <div className="space-y-3 pt-2 border-t border-[var(--app-border)]">
          <div className="space-y-1.5">
            <label
              htmlFor="ad-duration"
              className="block text-xs font-bold uppercase tracking-wider text-[var(--app-muted)]"
            >
              {copy.ad.durationTitle} <span className="text-[#ee6244]">*</span>
            </label>
            <div className="flex items-center gap-2.5 max-w-[200px]">
              <input
                id="ad-duration"
                type="number"
                inputMode="numeric"
                min={1}
                max={365}
                step={1}
                required
                value={days}
                onChange={(e) => setDays(e.target.value)}
                onBlur={() => {
                  const parsed = Math.round(Number(days));
                  setDays(String(Number.isFinite(parsed) && parsed >= 1 ? Math.min(365, parsed) : 1));
                }}
                className="app-input w-full min-h-[44px] px-3.5 text-sm font-bold tabular-nums"
              />
              <span className="text-xs font-semibold text-[var(--app-muted)] whitespace-nowrap">
                {numericDays === 1 ? copy.common.day : copy.common.days}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-[16px] bg-[var(--app-soft)] border border-[var(--app-border)] space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--app-muted)]">
                {copy.common.rateLabel} ({pricing.days} × {formatINR(pricing.effectivePerDay)}{copy.common.perDayShort})
              </span>
              <span className="font-semibold text-[var(--app-heading)]">
                {formatINR(pricing.baseAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--app-muted)]">{copy.common.gstLabel} ({pricing.gstRate}%)</span>
              <span className="font-semibold text-[var(--app-heading)]">
                {formatINR(pricing.gstAmount)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[var(--app-border)] text-sm font-bold">
              <span className="text-[var(--app-heading)]">{copy.common.totalPayable}</span>
              <span className="text-[#ee6244]">{formatINR(pricing.totalAmount)}</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-[12px] bg-[var(--app-danger-bg)] border border-[var(--app-danger-border)] text-xs font-semibold text-[var(--app-danger)]">
            {error}
          </div>
        )}

        <button
          type="submit"
          className="app-coral-btn w-full min-h-[48px] rounded-full text-sm font-bold"
        >
          {copy.ad.submitPay} • {formatINR(pricing.totalAmount)}
        </button>
      </form>

      <RazorpayCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={`${companyName} (${pricing.days} ${copy.common.days})`}
        description={copy.ad.checkoutDesc}
        baseAmount={pricing.baseAmount}
        gstAmount={pricing.gstAmount}
        totalAmount={pricing.totalAmount}
        onSuccess={handlePaymentSuccess}
      />

      <ModalDialog
        open={submittedOpen}
        onClose={() => {
          setSubmittedOpen(false);
          navigate('/profile');
        }}
        title={copy.ad.pendingTitle}
        maxWidthClass="max-w-md"
      >
        <div className="text-center space-y-4 py-2">
          <div className="w-14 h-14 rounded-full bg-[#e3efe0] border border-[#c5dfc0] text-[#255320] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <p className="text-sm text-[var(--app-text)] leading-relaxed">{copy.ad.pendingBody}</p>
          <button
            type="button"
            onClick={() => {
              setSubmittedOpen(false);
              navigate('/profile');
            }}
            className="app-coral-btn w-full py-3 rounded-full text-sm font-bold"
          >
            {copy.ad.trackInProfile}
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
