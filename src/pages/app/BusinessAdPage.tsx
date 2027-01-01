import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Globe,
  Home,
  ImagePlus,
  Loader2,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  Phone,
  Receipt,
  Search,
  Store,
  X,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { submitBusinessAd, subscribeMyJobAds } from '@/data/repositories/adsJobsRepo';
import { calculateAdPricing, formatINR } from '@/lib/pricingUtils';
import { isValidImageSrc, uploadImageToStorage } from '@/lib/imageUpload';
import { getPhoneError } from '@/lib/phoneUtils';
import { lookupIndianPincode, type PincodeInfo } from '@/lib/pincodeLookup';
import { isAdLiveAndActive } from '@/lib/dateUtils';
import type { JobAdRecord } from '@/types/models';
import { RazorpayCheckoutModal } from '@/components/app/RazorpayCheckoutModal';
import { ModalDialog } from '@/components/app/ModalDialog';
import { cn } from '@/components/app/cn';

type AdPageTab = 'create' | 'history';

const DEFAULT_STATES = [
  'Maharashtra',
  'Karnataka',
  'Goa',
  'Gujarat',
  'Madhya Pradesh',
  'Telangana',
  'Andhra Pradesh',
  'Other',
];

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

  const [activeTab, setActiveTab] = useState<AdPageTab>('create');

  // Form state
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [sameAsMobile, setSameAsMobile] = useState(false);
  const [whatsapp, setWhatsapp] = useState(userProfile?.phone || '');
  const [pincode, setPincode] = useState('');
  const [pincodeInfo, setPincodeInfo] = useState<PincodeInfo | null>(null);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [stateName, setStateName] = useState('Maharashtra');
  const [districtName, setDistrictName] = useState(
    selectedCity !== 'All Cities' ? selectedCity : userProfile?.city || ''
  );
  const [taluka, setTaluka] = useState('');
  const [village, setVillage] = useState('');
  const [days, setDays] = useState<number>(1);
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submittedOpen, setSubmittedOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // History state
  const [myAds, setMyAds] = useState<JobAdRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    if (sameAsMobile) {
      setWhatsapp(phone);
    }
  }, [sameAsMobile, phone]);

  useEffect(() => {
    if (!authUser) {
      setMyAds([]);
      return;
    }
    setHistoryLoading(true);
    const unsub = subscribeMyJobAds(
      authUser.uid,
      (list) => {
        setMyAds(list);
        setHistoryLoading(false);
      },
      () => setHistoryLoading(false)
    );
    return () => unsub();
  }, [authUser]);

  // Auto-lookup pincode (same helper as HomePage)
  const runPincodeLookup = async (raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (clean.length !== 6) return;
    setPincodeLoading(true);
    try {
      const info = await lookupIndianPincode(clean);
      setPincodeInfo(info);
      if (info) {
        if (info.state) setStateName(info.state);
        if (info.district) setDistrictName(info.district);
        if (info.city) setTaluka(info.city);
        if (info.villages.length === 1) {
          setVillage(info.villages[0]);
        } else if (info.villages.length > 0 && !info.villages.includes(village)) {
          setVillage(info.villages[0]);
        }
        pushToast(`Found: ${info.displayLabel}`, 'success');
      } else {
        pushToast('Pincode not found. You can enter location manually.', 'info');
      }
    } finally {
      setPincodeLoading(false);
    }
  };

  useEffect(() => {
    const clean = pincode.replace(/\D/g, '');
    if (clean.length !== 6) {
      setPincodeInfo(null);
      return;
    }
    void runPincodeLookup(clean);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pincode]);

  const durationOptions = useMemo(() => {
    const raw = (settings as unknown as Record<string, unknown>)?.adDurationOptions;
    if (Array.isArray(raw) && raw.length > 0) {
      const nums = raw.map((d) => Number(d)).filter((n) => Number.isFinite(n) && n >= 1);
      if (nums.length > 0) return Array.from(new Set(nums)).sort((a, b) => a - b);
    }
    return [1, 2, 3, 5];
  }, [settings]);

  const pricing = useMemo(() => calculateAdPricing(days, settings), [days, settings]);

  const districtOptions = useMemo(() => {
    const set = new Set<string>();
    locations.forEach((loc) => {
      const name = (loc.nameEn || loc.name || '').trim();
      if (name) set.add(name);
    });
    if (districtName.trim()) set.add(districtName.trim());
    return Array.from(set);
  }, [locations, districtName]);

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setUploadingPhoto(true);
    try {
      const url = await uploadImageToStorage(file, {
        folder: 'job_ad',
        label: 'business_ad_banner',
      });
      setPhotoDataUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleProceed = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!authUser) {
      pushToast(copy.ad.signInFirst, 'info');
      navigate('/login');
      return;
    }
    if (!photoDataUrl.trim()) {
      setError('Please upload a Business Ad Poster (16:9).');
      return;
    }
    if (!companyName.trim()) {
      setError(copy.ad.companyRequired);
      return;
    }
    const phoneErr = getPhoneError(phone, { required: true, label: 'Mobile Number', lang });
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    const waNumber = sameAsMobile ? phone : whatsapp || phone;
    const waErr = getPhoneError(waNumber, { required: true, label: 'WhatsApp Number', lang });
    if (waErr) {
      setError(waErr);
      return;
    }
    if (!stateName.trim()) {
      setError('Please select a State.');
      return;
    }
    if (!districtName.trim()) {
      setError('Please select a District.');
      return;
    }
    setCheckoutOpen(true);
  };

  const composedPlace = useMemo(() => {
    const parts = [village.trim(), taluka.trim(), districtName.trim(), stateName.trim()].filter(
      Boolean
    );
    const deduped: string[] = [];
    parts.forEach((p) => {
      if (!deduped.some((d) => d.toLowerCase() === p.toLowerCase())) deduped.push(p);
    });
    const base = deduped.join(', ');
    const cleanPin = pincode.replace(/\D/g, '');
    return cleanPin.length === 6 ? `${base} - ${cleanPin}` : base;
  }, [village, taluka, districtName, stateName, pincode]);

  const handlePaymentSuccess = async (paymentId: string, method: string) => {
    if (!authUser) return;
    try {
      await submitBusinessAd({
        userId: authUser.uid,
        role: userProfile?.role || 'customer',
        companyName: companyName.trim(),
        ownerName: userProfile?.name || companyName.trim(),
        districtId: districtName.trim(),
        place: composedPlace,
        phone: phone.trim(),
        whatsapp: (sameAsMobile ? phone : whatsapp || phone).trim(),
        payRange: '',
        jobType: 'Business Ad' as 'Full time',
        experience: '',
        positions: '',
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
    <div className="max-w-xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="w-9 h-9 rounded-full hover:bg-[var(--app-soft)] text-[var(--app-heading)] flex items-center justify-center transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-heading font-extrabold text-xl sm:text-2xl text-[var(--app-heading)]">
          Business Ad
        </h1>
      </div>

      {/* 2-Tab Underline Switcher */}
      <div className="grid grid-cols-2 border-b border-[var(--app-border)]">
        {(
          [
            { id: 'create', label: 'Business Ad' },
            { id: 'history', label: 'History' },
          ] as Array<{ id: AdPageTab; label: string }>
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'relative py-3 text-sm font-bold transition-colors',
                isActive
                  ? 'text-[#3d0e31] dark:text-[#f06343]'
                  : 'text-[var(--app-heading)]/65 hover:text-[var(--app-heading)]'
              )}
            >
              <span>{tab.label}</span>
              {isActive && (
                <motion.span
                  layoutId="business-ad-tab-underline"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute bottom-[-1px] left-1/2 -translate-x-1/2 h-[3px] w-12 rounded-full bg-[#ee6244]"
                />
              )}
            </button>
          );
        })}
      </div>

      {activeTab === 'history' ? (
        <div className="space-y-3 pt-1">
          {!authUser ? (
            <div className="app-card p-6 text-center text-sm text-[var(--app-muted)]">
              Sign in to view your submitted business ads.
            </div>
          ) : historyLoading ? (
            <div className="space-y-3">
              <div className="aspect-[16/9] rounded-[18px] bg-[var(--app-soft)] animate-pulse" />
            </div>
          ) : myAds.length === 0 ? (
            <div className="app-card p-8 text-center space-y-1.5">
              <p className="font-heading font-bold text-sm text-[var(--app-heading)]">
                No ads submitted yet
              </p>
              <p className="text-xs text-[var(--app-muted)]">
                Your submitted business ads and approval status will appear here.
              </p>
            </div>
          ) : (
            myAds.map((ad) => {
              const isLive = isAdLiveAndActive(ad);
              const isRejected = ad.status === 'rejected';
              const img = ad.photoUrl || ad.imageUrl || '';
              return (
                <div key={ad.id} className="app-card overflow-hidden">
                  {isValidImageSrc(img) && (
                    <div className="aspect-[16/9] w-full bg-[var(--app-soft)] overflow-hidden">
                      <img src={img} alt={ad.companyName} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-heading font-bold text-sm text-[var(--app-heading)]">
                        {ad.companyName}
                      </h3>
                      <span
                        className={cn(
                          'px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border shrink-0',
                          isRejected
                            ? 'bg-[var(--app-danger-bg)] border-[var(--app-danger-border)] text-[var(--app-danger)]'
                            : isLive
                            ? 'bg-[var(--app-sage-bg)] border-[var(--app-sage-border)] text-[var(--app-sage)]'
                            : 'bg-[#fbeee6] border-[#edd0bc] text-[#8c3d19]'
                        )}
                      >
                        {isRejected ? 'Rejected' : isLive ? 'Live' : 'Pending'}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--app-muted)]">
                      {ad.place || ad.districtNameEn} • {ad.days || 1}{' '}
                      {ad.days === 1 ? 'Day' : 'Days'}
                    </p>
                    {(ad.rejectionReason || ad.adminNote || ad.adminMessage) && (
                      <p className="text-xs p-2.5 rounded-xl bg-[var(--app-soft)] border border-[var(--app-border)] text-[var(--app-text)]">
                        {ad.rejectionReason || ad.adminNote || ad.adminMessage}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <form onSubmit={handleProceed} className="space-y-3.5 pt-1">
          {/* 16:9 Banner Poster Upload Box */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="sr-only"
            />
            {photoDataUrl ? (
              <div className="relative aspect-[16/9] w-full rounded-[20px] overflow-hidden border border-[#3d0e31]/25 bg-[var(--app-soft)] shadow-sm">
                <img
                  src={photoDataUrl}
                  alt="Business ad poster preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPhotoDataUrl('')}
                  aria-label="Remove poster"
                  className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="w-full aspect-[16/9] rounded-[20px] border-2 border-dashed border-[#3d0e31]/30 dark:border-[#f06343]/40 bg-[#efeaf0]/70 dark:bg-[#5d1d4a]/20 hover:bg-[#efeaf0] dark:hover:bg-[#5d1d4a]/30 transition-colors flex flex-col items-center justify-center gap-2 p-6 text-center cursor-pointer"
              >
                {uploadingPhoto ? (
                  <Loader2 className="w-9 h-9 text-[#3d0e31] dark:text-[#f06343] animate-spin" />
                ) : (
                  <ImagePlus className="w-9 h-9 text-[#3d0e31] dark:text-[#f06343]" strokeWidth={1.8} />
                )}
                <div className="space-y-0.5">
                  <p className="font-heading font-bold text-sm text-[var(--app-heading)]">
                    Upload Business Ad Poster (16:9)
                  </p>
                  <p className="text-xs text-[var(--app-muted)]">
                    Wide banner poster • 1 Image
                  </p>
                </div>
              </button>
            )}
          </div>

          {/* Business / Shop Name */}
          <div className="flex items-center gap-3 px-3.5 min-h-[52px] rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-[0_4px_14px_-8px_rgba(46,10,36,0.12)] focus-within:ring-2 focus-within:ring-[#ee6244]/25 focus-within:border-[#ee6244]/50">
            <span className="w-9 h-9 rounded-xl bg-[#efeaf0] dark:bg-[#5d1d4a]/35 text-[#3d0e31] dark:text-[#f06343] flex items-center justify-center shrink-0">
              <Store className="w-4 h-4" />
            </span>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Business / Shop Name *"
              className="flex-1 min-w-0 bg-transparent text-sm font-medium text-[var(--app-heading)] placeholder:text-[var(--app-muted)] focus:outline-none"
            />
          </div>

          {/* Mobile Number */}
          <div className="flex items-center gap-3 px-3.5 min-h-[52px] rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-[0_4px_14px_-8px_rgba(46,10,36,0.12)] focus-within:ring-2 focus-within:ring-[#ee6244]/25 focus-within:border-[#ee6244]/50">
            <span className="w-9 h-9 rounded-xl bg-[var(--app-sage-bg)] text-[var(--app-sage)] flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4" />
            </span>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="Mobile Number *"
              className="flex-1 min-w-0 bg-transparent text-sm font-medium text-[var(--app-heading)] placeholder:text-[var(--app-muted)] focus:outline-none"
            />
          </div>

          {/* Checkbox: WhatsApp same as Mobile */}
          <label className="flex items-center gap-2.5 px-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={sameAsMobile}
              onChange={(e) => setSameAsMobile(e.target.checked)}
              className="w-4 h-4 rounded accent-[#3d0e31]"
            />
            <span className="text-xs font-semibold text-[#255320] dark:text-emerald-300">
              WhatsApp number is same as Mobile Number
            </span>
          </label>

          {/* WhatsApp Number */}
          <div className="flex items-center gap-3 px-3.5 min-h-[52px] rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-[0_4px_14px_-8px_rgba(46,10,36,0.12)] focus-within:ring-2 focus-within:ring-[#ee6244]/25 focus-within:border-[#ee6244]/50">
            <span className="w-9 h-9 rounded-xl bg-[var(--app-sage-bg)] text-[#16A34A] flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4" />
            </span>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              disabled={sameAsMobile}
              value={sameAsMobile ? phone : whatsapp}
              onChange={(e) => setWhatsapp(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="WhatsApp Number"
              className="flex-1 min-w-0 bg-transparent text-sm font-medium text-[var(--app-heading)] placeholder:text-[var(--app-muted)] focus:outline-none disabled:opacity-65"
            />
          </div>

          {/* Pincode Auto-fill */}
          <div className="space-y-2">
            <div className="flex items-center gap-3 px-3.5 min-h-[52px] rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-[0_4px_14px_-8px_rgba(46,10,36,0.12)] focus-within:ring-2 focus-within:ring-[#ee6244]/25 focus-within:border-[#ee6244]/50">
              <span className="w-9 h-9 rounded-xl bg-[#fbeee6] dark:bg-[#ee6244]/20 text-[#ee6244] flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Pincode (Auto-fills State, District & Village)"
                className="flex-1 min-w-0 bg-transparent text-sm font-medium text-[var(--app-heading)] placeholder:text-[var(--app-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void runPincodeLookup(pincode)}
                disabled={pincodeLoading || pincode.replace(/\D/g, '').length !== 6}
                aria-label="Lookup pincode"
                className="w-8 h-8 rounded-full hover:bg-[var(--app-soft)] text-[#3d0e31] dark:text-[#f06343] flex items-center justify-center shrink-0 disabled:opacity-40"
              >
                {pincodeLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
              </button>
            </div>

            {pincodeInfo && (
              <div className="px-3.5 py-2.5 rounded-2xl bg-[#efeaf0] dark:bg-[#5d1d4a]/25 border border-[#dfd5e1] dark:border-white/10 space-y-1.5 text-xs">
                <p className="font-bold text-[#3d0e31] dark:text-white">
                  {pincodeInfo.displayLabel} ({pincodeInfo.pincode})
                </p>
                {pincodeInfo.villages.length > 1 && (
                  <div className="flex flex-wrap gap-1.5">
                    {pincodeInfo.villages.slice(0, 8).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setVillage(v)}
                        className={cn(
                          'px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors',
                          village === v
                            ? 'bg-[#3d0e31] border-[#3d0e31] text-white dark:bg-[#ee6244] dark:border-[#ee6244]'
                            : 'bg-white/80 dark:bg-white/10 border-[#dfd5e1] dark:border-white/15 text-[var(--app-heading)]'
                        )}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* State */}
          <div className="relative pt-1.5">
            <span className="absolute left-4 top-0 z-10 px-1.5 bg-[var(--app-bg)] text-[10.5px] font-semibold text-[var(--app-muted)]">
              State *
            </span>
            <div className="flex items-center gap-3 px-3.5 min-h-[52px] rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-[0_4px_14px_-8px_rgba(46,10,36,0.12)]">
              <span className="w-9 h-9 rounded-xl bg-[#efeaf0] dark:bg-[#5d1d4a]/35 text-[#3d0e31] dark:text-[#f06343] flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" />
              </span>
              <select
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                required
                className="flex-1 min-w-0 bg-transparent text-sm font-semibold text-[var(--app-heading)] focus:outline-none cursor-pointer"
              >
                {Array.from(new Set([...DEFAULT_STATES, stateName].filter(Boolean))).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* District */}
          <div className="relative pt-1.5">
            <span className="absolute left-4 top-0 z-10 px-1.5 bg-[var(--app-bg)] text-[10.5px] font-semibold text-[var(--app-muted)]">
              District *
            </span>
            <div className="flex items-center gap-3 px-3.5 min-h-[52px] rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-[0_4px_14px_-8px_rgba(46,10,36,0.12)]">
              <span className="w-9 h-9 rounded-xl bg-[#f9e6e8] dark:bg-rose-500/20 text-[#a62639] dark:text-rose-300 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </span>
              <select
                value={districtName}
                onChange={(e) => setDistrictName(e.target.value)}
                required
                className="flex-1 min-w-0 bg-transparent text-sm font-semibold text-[var(--app-heading)] focus:outline-none cursor-pointer"
              >
                <option value="">Select District in {stateName}</option>
                {districtOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Taluka / Block */}
          <div className="relative pt-1.5">
            <span className="absolute left-4 top-0 z-10 px-1.5 bg-[var(--app-bg)] text-[10.5px] font-semibold text-[var(--app-muted)]">
              Taluka / Block
            </span>
            <div className="flex items-center gap-3 px-3.5 min-h-[52px] rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-[0_4px_14px_-8px_rgba(46,10,36,0.12)]">
              <span className="w-9 h-9 rounded-xl bg-[#fbeee6] dark:bg-amber-500/20 text-[#8c3d19] dark:text-amber-300 flex items-center justify-center shrink-0">
                <MapIcon className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={taluka}
                onChange={(e) => setTaluka(e.target.value)}
                placeholder="Select or type Taluka"
                className="flex-1 min-w-0 bg-transparent text-sm font-medium text-[var(--app-heading)] placeholder:text-[var(--app-muted)] focus:outline-none"
              />
            </div>
          </div>

          {/* Village / City / Area */}
          <div className="flex items-center gap-3 px-3.5 min-h-[52px] rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-[0_4px_14px_-8px_rgba(46,10,36,0.12)] focus-within:ring-2 focus-within:ring-[#ee6244]/25 focus-within:border-[#ee6244]/50">
            <span className="w-9 h-9 rounded-xl bg-[var(--app-sage-bg)] text-[var(--app-sage)] flex items-center justify-center shrink-0">
              <Home className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder="Village / City / Area"
              className="flex-1 min-w-0 bg-transparent text-sm font-medium text-[var(--app-heading)] placeholder:text-[var(--app-muted)] focus:outline-none"
            />
          </div>

          {/* Pay & Advertise Duration */}
          <div className="space-y-2.5 pt-2">
            <p className="text-sm font-bold text-[var(--app-heading)]">
              Pay &amp; Advertise Duration
            </p>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {durationOptions.map((d) => {
                const p = calculateAdPricing(d, settings);
                const selected = days === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDays(d)}
                    className={cn(
                      'shrink-0 px-4 py-2.5 rounded-full text-xs font-bold border transition-all whitespace-nowrap',
                      selected
                        ? 'bg-[#3d0e31] border-[#3d0e31] text-white dark:bg-[#ee6244] dark:border-[#ee6244] shadow-sm'
                        : 'bg-[var(--app-surface)] border-[var(--app-border)] text-[var(--app-heading)] hover:border-[#ee6244]/50'
                    )}
                  >
                    {d} {d === 1 ? 'Day' : 'Days'} • {formatINR(p.baseAmount)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Total Summary Card */}
          <div className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-[#efeaf0] dark:bg-[#5d1d4a]/25 border border-[#dfd5e1] dark:border-white/10">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-white/80 dark:bg-white/10 text-[#3d0e31] dark:text-[#f06343] flex items-center justify-center shrink-0">
                <Receipt className="w-4 h-4" />
              </span>
              <span className="text-sm font-bold text-[var(--app-heading)]">
                Total (incl. {pricing.gstRate}% GST)
              </span>
            </div>
            <span className="font-heading font-extrabold text-base text-[#3d0e31] dark:text-[#f06343]">
              {formatINR(pricing.totalAmount)}/-
            </span>
          </div>

          {error && (
            <div className="p-3 rounded-2xl bg-[var(--app-danger-bg)] border border-[var(--app-danger-border)] text-xs font-semibold text-[var(--app-danger)]">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="app-coral-btn w-full min-h-[50px] rounded-full text-sm font-bold shadow-md"
          >
            {copy.ad.submitPay} • {formatINR(pricing.totalAmount)}
          </button>
        </form>
      )}

      <RazorpayCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={`${companyName} (${pricing.days} ${pricing.days === 1 ? 'Day' : 'Days'})`}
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
          setActiveTab('history');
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
              setActiveTab('history');
            }}
            className="app-coral-btn w-full py-3 rounded-full text-sm font-bold"
          >
            View in History
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
