import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  CalendarPlus,
  Ban,
  Phone,
  MessageCircle,
  Plus,
  Building2,
  Trash2,
  ImagePlus,
  Upload,
  X,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useMyCityStore } from '../../data/store';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

export function JobAdsModule() {
  const reducedMotion = usePrefersReducedMotion();
  const { db, updateJobAdStatus, deleteJobAd, createJobAd } = useMyCityStore();
  const [statusTab, setStatusTab] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [confirmDeleteAd, setConfirmDeleteAd] = useState(null);
  const [reviewAction, setReviewAction] = useState(null); // { ad, type: 'accept' | 'reject' }
  const [reviewMessage, setReviewMessage] = useState('');
  const [failedImages, setFailedImages] = useState({});

  const [companyName, setCompanyName] = useState('');
  const [place, setPlace] = useState('');
  const [districtId, setDistrictId] = useState('loc_sangli');
  const [payRange, setPayRange] = useState('₹10,000 – ₹18,000');
  const [jobType, setJobType] = useState('Full time');
  const [experience, setExperience] = useState('1–2 years');
  const [phone, setPhone] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageName, setImageName] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState('');
  const [days, setDays] = useState(5);
  const [positions, setPositions] = useState([{ role: 'Sales Executive', vacancies: 2 }]);

  const filtered = db.jobAds.filter((a) => statusTab === 'all' || a.status === statusTab);

  const gstRate = db.settings.gstRate ?? 14;
  const dailyRate = db.settings.adDailyRate ?? 100;
  const baseAmount = days * dailyRate;
  const gstAmount = Math.round((baseAmount * gstRate) / 100);
  const totalAmount = baseAmount + gstAmount;

  const openReviewModal = (ad, type) => {
    setReviewAction({ ad, type });
    setReviewMessage(type === 'accept' ? ad.adminMessage || '' : ad.rejectionReason || '');
  };

  const handleConfirmReview = async (e) => {
    e.preventDefault();
    if (!reviewAction) return;
    const { ad, type } = reviewAction;
    const nowIso = new Date().toISOString();
    const message = reviewMessage.trim();
    if (type === 'accept') {
      const start = new Date();
      const end = new Date();
      const durationDays = Math.max(1, Number(ad.days || 1));
      end.setDate(start.getDate() + durationDays);
      await updateJobAdStatus(ad.id, 'live', {
        isActive: true,
        adminReviewed: true,
        adminMessage: message,
        rejectionReason: '',
        reviewedAt: nowIso,
        startDate: ad.startDate || start.toISOString().slice(0, 10),
        endDate: ad.endDate || end.toISOString().slice(0, 10),
      });
    } else {
      await updateJobAdStatus(ad.id, 'rejected', {
        isActive: false,
        adminReviewed: true,
        rejectionReason: message || 'Ad did not meet posting guidelines.',
        reviewedAt: nowIso,
      });
    }
    setReviewAction(null);
    setReviewMessage('');
  };

  const handleExtend = (ad) => {
    const end = new Date(ad.endDate);
    end.setDate(end.getDate() + 2);
    updateJobAdStatus(ad.id, 'live', {
      endDate: end.toISOString().slice(0, 10),
      days: (ad.days || 1) + 2,
    });
  };

  const isValidImageSource = (val) => /^https?:\/\/.+/i.test(val) || /^data:image\/[a-zA-Z0-9.+-]+;base64,.+/.test(val);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError('');
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setFormError('Image must be smaller than 8 MB.');
      return;
    }
    setUploadingImage(true);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 900;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        if (compressed.length > 700000) {
          setFormError('Image is too large even after compression. Try a smaller image.');
          setUploadingImage(false);
          return;
        }
        setImageUrl(compressed);
        setImageName(file.name);
        setUploadingImage(false);
      };
      img.onerror = () => {
        setFormError('Could not read the selected image. Please try another file.');
        setUploadingImage(false);
      };
      img.src = String(reader.result || '');
    };
    reader.onerror = () => {
      setFormError('Failed to read the selected file.');
      setUploadingImage(false);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    const cleanPhone = phone.replace(/\D/g, '').slice(0, 10);
    if (!companyName.trim()) {
      setFormError('Please enter the company or shop name.');
      return;
    }
    if (cleanPhone.length !== 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    const trimmedImageUrl = imageUrl.trim();
    if (trimmedImageUrl && !isValidImageSource(trimmedImageUrl)) {
      setFormError('Please enter an https:// / http:// image link, a data:image base64 URL, or upload an image.');
      return;
    }
    if (trimmedImageUrl.length > 700000) {
      setFormError('Image data is too large. Please upload a smaller image or use an https:// link.');
      return;
    }
    const validPositions = positions.filter((p) => p.role.trim());
    if (validPositions.length === 0) {
      setFormError('Please add at least one open position.');
      return;
    }
    const start = new Date();
    const end = new Date();
    end.setDate(start.getDate() + days);

    createJobAd({
      ownerName: 'Admin / Employer',
      companyName: companyName.trim(),
      place: place.trim() || 'Sangli',
      districtId,
      talukaId: null,
      villageId: null,
      payRange,
      jobType,
      experience,
      positions: validPositions,
      phone: cleanPhone,
      whatsapp: cleanPhone,
      ...(trimmedImageUrl ? { imageUrl: trimmedImageUrl } : {}),
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
      days,
      baseAmount,
      gstAmount,
      totalAmount,
      status: 'pending_approval',
      adminReviewed: false,
    });
    setCompanyName('');
    setPlace('');
    setPhone('');
    setImageUrl('');
    setImageName('');
    setPositions([{ role: 'Sales Executive', vacancies: 2 }]);
    setFormError('');
    setShowCreate(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'all', label: 'All' },
            { key: 'pending_approval', label: 'Pending Approval' },
            { key: 'live', label: 'Live' },
            { key: 'scheduled', label: 'Scheduled' },
            { key: 'expired', label: 'Expired' },
            { key: 'rejected', label: 'Rejected' },
          ].map(({ key: st, label }) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusTab(st)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                statusTab === st
                  ? 'coral-pill-glow text-white'
                  : 'bg-white/[0.06] border border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              {label} ({st === 'all' ? db.jobAds.length : db.jobAds.filter((a) => a.status === st).length})
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full coral-pill-glow text-white text-xs font-bold hover:opacity-95"
        >
          <Plus className="w-4 h-4" />
          <span>{showCreate ? 'Close Form' : 'Simulate Business Ad'}</span>
        </button>
      </div>

      {/* Create Multi-Role Business Ad Drawer */}
      {showCreate && (
        <form
          onSubmit={handleCreateSubmit}
          className="glass-card rounded-[22px] border border-[#9333EA]/40 p-5 sm:p-6 space-y-4 text-xs"
        >
          <h2 className="font-heading font-bold text-base text-white">New Multi-Role Business Ad (Pending Admin Approval)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Company / Shop Name *"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl glass-input"
              required
            />
            <input
              type="text"
              placeholder="Area / Place (e.g. Kupwad)"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl glass-input"
            />
            <select
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl glass-input"
            >
              {db.locations
                .filter((l) => l.showInJobsPicker)
                .map((l) => (
                  <option key={l.id} value={l.id} className="bg-slate-900">
                    {l.nameEn}
                  </option>
                ))}
            </select>
            <input
              type="text"
              placeholder="Salary Range"
              value={payRange}
              onChange={(e) => setPayRange(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl glass-input"
            />
            <select
              value={jobType}
              onChange={(e) => setJobType(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl glass-input"
            >
              <option value="Full time" className="bg-slate-900">Full time</option>
              <option value="Part time" className="bg-slate-900">Part time</option>
            </select>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              pattern="[0-9]{10}"
              title="Enter 10-digit mobile number"
              placeholder="10-digit Phone & WhatsApp *"
              value={phone}
              onChange={(e) => {
                setFormError('');
                setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
              }}
              className="px-3.5 py-2.5 rounded-xl glass-input"
              required
            />
          </div>

          {/* Optional Banner / Shop Image */}
          <div className="space-y-2">
            <label className="block font-bold text-slate-200">Ad / Shop Image (Optional)</label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <ImagePlus className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Paste image link (https://...) or base64 data URL"
                  value={imageName ? `Uploaded: ${imageName}` : imageUrl}
                  readOnly={Boolean(imageName)}
                  onChange={(e) => {
                    setFormError('');
                    setImageName('');
                    setImageUrl(e.target.value);
                  }}
                  className="w-full min-w-0 pl-9 pr-9 py-2.5 rounded-xl glass-input"
                />
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl('');
                      setImageName('');
                    }}
                    aria-label="Clear image"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <label
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 font-bold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                  uploadingImage ? 'opacity-60 pointer-events-none' : ''
                }`}
              >
                <Upload className="w-3.5 h-3.5 text-[#FFB800]" />
                <span>{uploadingImage ? 'Processing...' : 'Upload Image'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="sr-only"
                />
              </label>

              {imageUrl.trim() && isValidImageSource(imageUrl.trim()) && (
                <img
                  src={imageUrl.trim()}
                  alt="Ad preview"
                  className="w-16 h-11 rounded-lg object-cover border border-white/15 shrink-0 bg-white/5"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-200">Open Positions &amp; Vacancies ({positions.length}/10)</span>
              <button
                type="button"
                disabled={positions.length >= 10}
                onClick={() => setPositions((p) => [...p, { role: '', vacancies: 1 }])}
                className="text-[#FFB800] font-bold hover:underline disabled:opacity-40 disabled:no-underline"
              >
                + Add another position
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {positions.map((pos, idx) => (
                <div key={idx} className="flex items-center gap-2 min-w-0">
                  <input
                    type="text"
                    placeholder="Position (e.g. Manager)"
                    value={pos.role}
                    onChange={(e) =>
                      setPositions((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, role: e.target.value } : item))
                      )
                    }
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl glass-input"
                  />
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    aria-label={`Vacancies for position ${idx + 1}`}
                    value={pos.vacancies}
                    onChange={(e) =>
                      setPositions((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, vacancies: Number(e.target.value) } : item))
                      )
                    }
                    className="w-16 sm:w-20 px-2.5 py-2 rounded-xl glass-input shrink-0"
                  />
                  {positions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setPositions((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove position ${idx + 1}`}
                      title="Remove position"
                      className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-300">Duration:</span>
              {(Array.isArray(db.settings.adDurationOptions) && db.settings.adDurationOptions.length > 0
                ? db.settings.adDurationOptions
                : [1, 2, 5]
              ).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`px-3 py-1 rounded-full font-bold ${
                    days === d ? 'coral-pill-glow text-white' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {d}D
                </button>
              ))}
              <span className="ml-2 font-bold text-emerald-400">
                ₹{baseAmount} + ₹{gstAmount} GST ({gstRate}%) = ₹{totalAmount}/-
              </span>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-full coral-pill-glow hover:opacity-95 text-white font-bold"
            >
              Submit for Approval
            </button>
          </div>
          {formError && (
            <p role="alert" className="text-xs font-semibold text-rose-400">
              {formError}
            </p>
          )}
        </form>
      )}

      {/* Glass Job Ads Bento Grid */}
      {filtered.length === 0 ? (
        <div className="glass-card rounded-[22px] p-8 text-center text-xs sm:text-sm text-slate-400">
          No job ads match the selected status filter yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {filtered.map((ad) => {
          const baseAmt = Number(ad.baseAmount ?? 0);
          const gstAmt = Number(ad.gstAmount ?? 0);
          const totalAmt = Number(ad.totalAmount ?? baseAmt + gstAmt);
          const imgSrc = ad.imageUrl || ad.photoUrl || '';
          const showImg = Boolean(imgSrc) && isValidImageSource(imgSrc) && !failedImages[ad.id];
          return (
          <motion.div
            key={ad.id}
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="h-full glass-card rounded-[22px] p-5 hover:border-white/20 transition-colors flex flex-col justify-between gap-4"
          >
            <div className="flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {showImg ? (
                      <img
                        src={imgSrc}
                        alt={ad.companyName}
                        className="w-14 h-14 rounded-2xl object-cover border border-white/15 shrink-0 bg-white/5"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [ad.id]: true }))
                        }
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#9333EA]/25 to-[#E11D84]/15 border border-[#9333EA]/30 flex items-center justify-center shrink-0">
                        <Building2 className="w-6 h-6 text-[#FFB800]" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-heading font-bold text-base text-white truncate">{ad.companyName}</h3>
                      <p className="text-xs text-slate-400 mt-0.5 truncate">
                        {ad.place} • {ad.jobType} • <span className="text-emerald-300 font-semibold">{ad.payRange}</span>
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                      ad.status === 'live'
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                        : ad.status === 'pending_approval'
                        ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                        : ad.status === 'expired'
                        ? 'bg-white/10 border-white/15 text-slate-300'
                        : ad.status === 'rejected'
                        ? 'bg-rose-500/15 border-rose-400/35 text-rose-300'
                        : 'bg-sky-500/15 border-sky-400/35 text-sky-300'
                    }`}
                  >
                    {ad.status === 'live' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />}
                    {ad.status === 'pending_approval' && <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-pulse" />}
                    {ad.status === 'pending_approval' ? 'Pending Approval' : ad.status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(Array.isArray(ad.positions)
                    ? ad.positions
                    : typeof ad.positions === 'string' && ad.positions.trim()
                    ? ad.positions.split(',').map((s) => ({ role: s.trim(), vacancies: null })).filter((p) => p.role)
                    : []
                  ).map((pos, posIdx) => (
                    <span
                      key={`${typeof pos === 'string' ? pos : pos.role}-${posIdx}`}
                      className="max-w-full break-words [overflow-wrap:anywhere] px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/10 text-xs font-semibold text-slate-200"
                    >
                      {typeof pos === 'string' ? (
                        pos
                      ) : (
                        <>
                          {pos.role}
                          {pos.vacancies !== null && pos.vacancies !== undefined && (
                            <>
                              : <span className="text-[#FFB800]">{pos.vacancies}</span>
                            </>
                          )}
                        </>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-400 pt-2.5 border-t border-white/10">
                  <span>
                    {ad.startDate ? `${ad.startDate} → ` : 'Ends '}
                    {ad.endDate} ({ad.days}D)
                  </span>
                  <span className="font-bold text-white whitespace-nowrap">
                    ₹{baseAmt} + ₹{gstAmt} GST = <span className="text-[#FFB800]">₹{totalAmt}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-sky-400" /> {ad.phone}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-400" /> {ad.whatsapp}
                  </span>
                  {ad.razorpayPaymentId && (
                    <span className="font-mono text-[11px] text-slate-400">
                      Pay ID: {ad.razorpayPaymentId}
                    </span>
                  )}
                </div>

                {ad.adminMessage && ad.status === 'live' && (
                  <p className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-400/20 rounded-lg px-2.5 py-1.5">
                    <strong>Note to user:</strong> {ad.adminMessage}
                  </p>
                )}
                {ad.rejectionReason && ad.status === 'rejected' && (
                  <p className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-400/20 rounded-lg px-2.5 py-1.5">
                    <strong>Rejection reason:</strong> {ad.rejectionReason}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
              {ad.status !== 'live' && (
                <button
                  type="button"
                  onClick={() => openReviewModal(ad, 'accept')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-300 text-xs font-bold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {ad.status === 'pending_approval' ? 'Accept & Publish' : 'Restore Live'}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleExtend(ad)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/30 text-amber-200 text-xs font-bold"
              >
                <CalendarPlus className="w-3.5 h-3.5" /> Extend +2 Days
              </button>
              {ad.status !== 'rejected' && (
                <button
                  type="button"
                  onClick={() => openReviewModal(ad, 'reject')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 text-xs font-bold"
                >
                  {ad.status === 'live' ? <Ban className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  {ad.status === 'live' ? 'Take Down' : 'Reject'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setConfirmDeleteAd(ad)}
                className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/30 text-slate-300 hover:text-rose-200 text-xs font-bold transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </motion.div>
          );
        })}
        </div>
      )}

      {/* Accept / Reject Review Dialog (syncs message/reason to Flutter app) */}
      {reviewAction && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-ad-title"
        >
          <form onSubmit={handleConfirmReview} className="w-full max-w-md glass-panel rounded-[22px] p-6 space-y-4">
            <h3 id="review-ad-title" className="font-heading font-bold text-lg text-white">
              {reviewAction.type === 'accept'
                ? `Accept "${reviewAction.ad.companyName}"?`
                : `Reject "${reviewAction.ad.companyName}"?`}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {reviewAction.type === 'accept'
                ? 'This sets the ad live in the app immediately. You can add an optional note shown in Profile → My Advertisements.'
                : 'This hides the ad from the app. Enter a reason so the user knows what to fix in Profile → My Advertisements.'}
            </p>
            <textarea
              rows={3}
              value={reviewMessage}
              onChange={(e) => setReviewMessage(e.target.value)}
              placeholder={
                reviewAction.type === 'accept'
                  ? 'Optional acceptance message (e.g. Approved and now live!)'
                  : 'Rejection reason (e.g. Blurry banner image or invalid phone number)'
              }
              required={reviewAction.type === 'reject'}
              className="w-full px-3.5 py-2.5 rounded-xl glass-input text-xs"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setReviewAction(null);
                  setReviewMessage('');
                }}
                className="px-4 py-2 rounded-full border border-white/15 text-xs font-bold text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`px-5 py-2 rounded-full text-xs font-bold ${
                  reviewAction.type === 'accept'
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : 'bg-rose-600 hover:bg-rose-500 text-white'
                }`}
              >
                {reviewAction.type === 'accept' ? 'Accept & Go Live' : 'Confirm Reject'}
              </button>
            </div>
          </form>
        </div>
      )}

      {confirmDeleteAd && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-ad-title"
        >
          <div className="w-full max-w-md glass-panel rounded-[22px] p-6 space-y-4">
            <h3 id="delete-ad-title" className="font-heading font-bold text-lg text-white">
              Delete &ldquo;{confirmDeleteAd.companyName}&rdquo;?
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              This permanently removes this job advertisement from Firestore. Payment ledger history is preserved.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteAd(null)}
                className="px-4 py-2 rounded-full border border-white/15 text-xs font-bold text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = confirmDeleteAd.id;
                  setConfirmDeleteAd(null);
                  await deleteJobAd(id);
                }}
                className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
