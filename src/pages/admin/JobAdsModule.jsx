import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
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
  Search,
  Loader2,
  MapPin,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useMyCityStore } from '../../data/store';
import { ThemedSelect } from '../../components/common/ThemedSelect';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { lookupIndianPincode } from '../../lib/pincodeLookup';

export function JobAdsModule() {
  const reducedMotion = usePrefersReducedMotion();
  const {
    db,
    updateJobAdStatus,
    deleteJobAd,
    createJobAd,
    approveJobApplication,
    rejectJobApplication,
    deleteJobApplication,
  } = useMyCityStore();
  const [statusTab, setStatusTab] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [createType, setCreateType] = useState('business'); // 'business' | 'job'
  const [openMode, setOpenMode] = useState('specific'); // 'specific' | 'section'
  const [publishNow, setPublishNow] = useState(true);
  const [confirmDeleteAd, setConfirmDeleteAd] = useState(null);
  const [reviewAction, setReviewAction] = useState(null); // { ad, type: 'accept' | 'reject', isApplication?: boolean }
  const [reviewMessage, setReviewMessage] = useState('');
  const [failedImages, setFailedImages] = useState({});

  const [companyName, setCompanyName] = useState('');
  const [pincode, setPincode] = useState('');
  const [pincodeInfo, setPincodeInfo] = useState(null);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeStatus, setPincodeStatus] = useState('');
  const [place, setPlace] = useState('');
  const [districtId, setDistrictId] = useState('loc_sangli');
  const [payRange, setPayRange] = useState('₹10,000 – ₹18,000');
  const [jobType, setJobType] = useState('Full time');
  const [experience, setExperience] = useState('1–2 years');
  const [phone, setPhone] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageName, setImageName] = useState('');
  const [imageDims, setImageDims] = useState(null); // { w, h }
  const [imgFit, setImgFit] = useState('cover'); // 'cover' | 'contain'
  const [imgZoom, setImgZoom] = useState(1);
  const [imgPosX, setImgPosX] = useState(50);
  const [imgPosY, setImgPosY] = useState(50);
  const [cropping, setCropping] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState('');
  const [days, setDays] = useState(5);
  const [positions, setPositions] = useState([{ role: 'Sales Executive', vacancies: 2 }]);

  const jobApplications = Array.isArray(db.jobApplications) ? db.jobApplications : [];
  const pendingAppCount = jobApplications.filter((a) => a.status === 'pending_approval').length;
  const filtered = db.jobAds.filter((a) => statusTab === 'all' || a.status === statusTab);

  const gstRate = db.settings.gstRate ?? 14;
  const dailyRate = db.settings.adDailyRate ?? 100;
  const baseAmount = days * dailyRate;
  const gstAmount = Math.round((baseAmount * gstRate) / 100);
  const totalAmount = baseAmount + gstAmount;

  const openReviewModal = (ad, type, isApplication = false) => {
    setReviewAction({ ad, type, isApplication });
    setReviewMessage(type === 'accept' ? ad.adminMessage || ad.adminNote || '' : ad.rejectionReason || '');
  };

  const handleConfirmReview = async (e) => {
    e.preventDefault();
    if (!reviewAction) return;
    const { ad, type, isApplication } = reviewAction;
    const nowIso = new Date().toISOString();
    const message = reviewMessage.trim();
    if (isApplication) {
      if (type === 'accept') {
        await approveJobApplication(ad, message);
      } else {
        await rejectJobApplication(ad.id, message || 'Application did not meet posting guidelines.');
      }
      setReviewAction(null);
      setReviewMessage('');
      return;
    }
    if (type === 'accept') {
      const start = new Date();
      const end = new Date();
      const durationDays = Math.max(1, Number(ad.days || 1));
      end.setDate(start.getDate() + durationDays);
      await updateJobAdStatus(ad.id, 'live', {
        isActive: true,
        adminReviewed: true,
        adminMessage: message,
        adminNote: message,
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

  const applyCropTo1024x500 = () => {
    const src = imageUrl.trim();
    if (!src || !isValidImageSource(src)) return;
    setCropping(true);
    setFormError('');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const targetW = 1024;
      const targetH = 500;
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);

      const scaleBase =
        imgFit === 'contain'
          ? Math.min(targetW / img.width, targetH / img.height)
          : Math.max(targetW / img.width, targetH / img.height);
      const scale = scaleBase * imgZoom;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const drawX = ((targetW - drawW) * imgPosX) / 100;
      const drawY = ((targetH - drawH) * imgPosY) / 100;

      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      let result = canvas.toDataURL('image/jpeg', 0.82);
      if (result.length > 680000) {
        result = canvas.toDataURL('image/jpeg', 0.65);
      }
      if (result.length > 680000) {
        result = canvas.toDataURL('image/jpeg', 0.5);
      }
      setImageUrl(result);
      setImageName((prev) => (prev ? `${prev.replace(/\.[^.]+$/, '')}-1024x500.jpg` : 'banner-1024x500.jpg'));
      setImageDims({ w: targetW, h: targetH });
      setImgZoom(1);
      setImgPosX(50);
      setImgPosY(50);
      setCropping(false);
    };
    img.onerror = () => {
      setFormError('Could not crop external image due to CORS. Please upload the image file directly to adjust it.');
      setCropping(false);
    };
    img.src = src;
  };

  const runPincodeLookup = async (raw) => {
    const clean = String(raw || '').replace(/\D/g, '');
    if (clean.length !== 6) return;
    setPincodeLoading(true);
    setPincodeStatus('');
    try {
      const info = await lookupIndianPincode(clean);
      setPincodeInfo(info);
      if (info) {
        if (info.villages?.length > 0) {
          setPlace(info.villages[0]);
        } else if (info.city || info.district) {
          setPlace(info.city || info.district);
        }
        const matchedLoc = db.locations.find(
          (l) =>
            l.nameEn?.toLowerCase() === info.district?.toLowerCase() ||
            l.nameEn?.toLowerCase() === info.city?.toLowerCase() ||
            l.id === `loc_${String(info.district || '').toLowerCase()}`
        );
        if (matchedLoc) {
          setDistrictId(matchedLoc.id);
        }
        setPincodeStatus(`Found: ${info.displayLabel}`);
      } else {
        setPincodeStatus('Pincode not found. You can enter area manually.');
      }
    } finally {
      setPincodeLoading(false);
    }
  };

  useEffect(() => {
    const clean = pincode.replace(/\D/g, '');
    if (clean.length !== 6) {
      setPincodeInfo(null);
      setPincodeStatus('');
      return;
    }
    void runPincodeLookup(clean);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pincode]);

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
        setImageDims({ w: img.width, h: img.height });
        setImgZoom(1);
        setImgPosX(50);
        setImgPosY(50);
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
    const validPositions = createType === 'job' ? positions.filter((p) => p.role.trim()) : [];
    if (createType === 'job' && validPositions.length === 0) {
      setFormError('Please add at least one open position.');
      return;
    }
    const start = new Date();
    const end = new Date();
    end.setDate(start.getDate() + days);

    const isBusiness = createType === 'business';
    const cleanPincode = pincode.replace(/\D/g, '');
    createJobAd({
      ownerName: isBusiness ? companyName.trim() : 'Admin / Employer',
      companyName: companyName.trim(),
      place: place.trim() || 'Sangli',
      ...(cleanPincode.length === 6 ? { pincode: cleanPincode } : {}),
      districtId,
      talukaId: null,
      villageId: null,
      payRange: isBusiness ? '' : payRange,
      jobType: isBusiness ? 'Business Ad' : jobType,
      experience: isBusiness ? '' : experience,
      positions: validPositions,
      phone: cleanPhone,
      whatsapp: cleanPhone,
      ...(trimmedImageUrl ? { imageUrl: trimmedImageUrl, photoUrl: trimmedImageUrl } : {}),
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
      days,
      baseAmount,
      gstAmount,
      totalAmount,
      status: publishNow ? 'live' : 'pending_approval',
      isActive: publishNow,
      adminReviewed: publishNow,
      openMode,
    });
    setCompanyName('');
    setPincode('');
    setPincodeInfo(null);
    setPincodeStatus('');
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
            { key: 'job_applications', label: 'Job Applications' },
            { key: 'pending_approval', label: 'Pending Approval' },
            { key: 'live', label: 'Live' },
            { key: 'scheduled', label: 'Scheduled' },
            { key: 'expired', label: 'Expired' },
            { key: 'rejected', label: 'Rejected' },
          ].map(({ key: st, label }) => {
            const count =
              st === 'all'
                ? db.jobAds.length
                : st === 'job_applications'
                ? jobApplications.length
                : db.jobAds.filter((a) => a.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusTab(st)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all inline-flex items-center gap-1.5 ${
                  statusTab === st
                    ? 'coral-pill-glow text-white'
                    : 'bg-white/[0.06] border border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                <span>
                  {label} ({count})
                </span>
                {st === 'job_applications' && pendingAppCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold leading-none">
                    {pendingAppCount} new
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (showCreate && createType === 'business') {
                setShowCreate(false);
              } else {
                setCreateType('business');
                setShowCreate(true);
                setFormError('');
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full coral-pill-glow text-white text-xs font-bold hover:opacity-95"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreate && createType === 'business' ? 'Close Form' : 'Add Business Ad'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (showCreate && createType === 'job') {
                setShowCreate(false);
              } else {
                setCreateType('job');
                setShowCreate(true);
                setFormError('');
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-white text-xs font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreate && createType === 'job' ? 'Close Form' : 'Add Job Ad'}</span>
          </button>
        </div>
      </div>

      {/* Create Business Ad or Job Ad Drawer */}
      {showCreate && (
        <form
          onSubmit={handleCreateSubmit}
          className="glass-card rounded-[22px] border border-[#9333EA]/40 p-5 sm:p-6 space-y-4 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading font-bold text-base text-white">
              {createType === 'business' ? 'Add Business Ad' : 'Add Job Ad'}
            </h2>
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white/[0.06] border border-white/10">
              <button
                type="button"
                onClick={() => setCreateType('business')}
                className={`px-3.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                  createType === 'business' ? 'coral-pill-glow text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                Business Ad
              </button>
              <button
                type="button"
                onClick={() => setCreateType('job')}
                className={`px-3.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                  createType === 'job' ? 'coral-pill-glow text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                Job Ad
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder={createType === 'business' ? 'Business / Shop Name *' : 'Company / Shop Name *'}
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl glass-input"
              required
            />
            <div className="relative flex items-center">
              <MapPin className="w-3.5 h-3.5 text-[#FFB800] absolute left-3 pointer-events-none" />
              <input
                type="tel"
                inputMode="numeric"
                maxLength={6}
                placeholder="Pincode (Auto-fills area)"
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full pl-9 pr-9 py-2.5 rounded-xl glass-input"
              />
              <button
                type="button"
                onClick={() => void runPincodeLookup(pincode)}
                disabled={pincodeLoading || pincode.replace(/\D/g, '').length !== 6}
                aria-label="Lookup pincode"
                className="absolute right-2.5 p-1 rounded-md text-slate-300 hover:text-white disabled:opacity-40"
              >
                {pincodeLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              </button>
            </div>
            {pincodeInfo && pincodeInfo.villages?.length > 1 ? (
              <ThemedSelect
                value={place}
                onChange={setPlace}
                options={pincodeInfo.villages.map((v) => ({ value: v, label: v }))}
              />
            ) : (
              <input
                type="text"
                placeholder="Area / Place (e.g. Kupwad)"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl glass-input"
              />
            )}
            <ThemedSelect
              value={districtId}
              onChange={setDistrictId}
              options={db.locations
                .filter((l) => l.showInJobsPicker)
                .map((l) => ({ value: l.id, label: l.nameEn }))}
            />
            {createType === 'job' && (
              <>
                <input
                  type="text"
                  placeholder="Salary Range"
                  value={payRange}
                  onChange={(e) => setPayRange(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl glass-input"
                />
                <ThemedSelect
                  value={jobType}
                  onChange={setJobType}
                  options={[
                    { value: 'Full time', label: 'Full time' },
                    { value: 'Part time', label: 'Part time' },
                  ]}
                />
              </>
            )}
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

          {/* Optional Banner / Shop Image (1024 x 500 recommended) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-bold text-slate-200">
                Ad Banner Image (Optional)
              </label>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200 font-bold">
                  Recommended: 1024 × 500 px
                </span>
                {imageDims && (
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold border ${
                      imageDims.w === 1024 && imageDims.h === 500
                        ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                        : 'bg-white/10 border-white/15 text-slate-200'
                    }`}
                  >
                    Current: {imageDims.w} × {imageDims.h} px
                    {imageDims.w === 1024 && imageDims.h === 500 ? ' ✓' : ''}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <ImagePlus className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Paste image link (https://...) or upload a 1024 × 500 banner"
                  value={imageName ? `Uploaded: ${imageName}` : imageUrl}
                  readOnly={Boolean(imageName)}
                  onChange={(e) => {
                    setFormError('');
                    setImageName('');
                    setImageDims(null);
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
                      setImageDims(null);
                      setImgZoom(1);
                      setImgPosX(50);
                      setImgPosY(50);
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
            </div>

            {imageUrl.trim() && isValidImageSource(imageUrl.trim()) && (
              <div className="p-3.5 rounded-2xl bg-black/25 border border-white/10 space-y-3">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
                  <span className="font-semibold">Live 1024 × 500 Preview</span>
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-full bg-white/10 border border-white/10">
                    <button
                      type="button"
                      onClick={() => setImgFit('cover')}
                      className={`px-2.5 py-0.5 rounded-full font-bold transition-colors ${
                        imgFit === 'cover' ? 'coral-pill-glow text-white' : 'text-slate-300'
                      }`}
                    >
                      Cover (Fill)
                    </button>
                    <button
                      type="button"
                      onClick={() => setImgFit('contain')}
                      className={`px-2.5 py-0.5 rounded-full font-bold transition-colors ${
                        imgFit === 'contain' ? 'coral-pill-glow text-white' : 'text-slate-300'
                      }`}
                    >
                      Contain (Full)
                    </button>
                  </div>
                </div>

                <div className="relative w-full max-w-[512px] aspect-[1024/500] rounded-xl overflow-hidden border border-white/15 bg-white">
                  <img
                    src={imageUrl.trim()}
                    alt="1024x500 banner preview"
                    onLoad={(e) => {
                      const el = e.currentTarget;
                      if (el.naturalWidth && el.naturalHeight) {
                        setImageDims({ w: el.naturalWidth, h: el.naturalHeight });
                      }
                    }}
                    style={{
                      objectFit: imgFit,
                      objectPosition: `${imgPosX}% ${imgPosY}%`,
                      transform: `scale(${imgZoom})`,
                      transformOrigin: `${imgPosX}% ${imgPosY}%`,
                    }}
                    className="w-full h-full transition-transform duration-150"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
                  <label className="space-y-1">
                    <span className="flex justify-between text-slate-300 font-semibold">
                      <span>Zoom</span>
                      <span>{Math.round(imgZoom * 100)}%</span>
                    </span>
                    <input
                      type="range"
                      min={1}
                      max={2}
                      step={0.05}
                      value={imgZoom}
                      onChange={(e) => setImgZoom(Number(e.target.value))}
                      className="w-full accent-[#ee6244]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="flex justify-between text-slate-300 font-semibold">
                      <span>Position X</span>
                      <span>{imgPosX}%</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={imgPosX}
                      onChange={(e) => setImgPosX(Number(e.target.value))}
                      className="w-full accent-[#ee6244]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="flex justify-between text-slate-300 font-semibold">
                      <span>Position Y</span>
                      <span>{imgPosY}%</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={imgPosY}
                      onChange={(e) => setImgPosY(Number(e.target.value))}
                      className="w-full accent-[#ee6244]"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={cropping}
                    onClick={applyCropTo1024x500}
                    className="px-4 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs disabled:opacity-50"
                  >
                    {cropping ? 'Applying...' : 'Apply & Crop to 1024 × 500'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImgFit('cover');
                      setImgZoom(1);
                      setImgPosX(50);
                      setImgPosY(50);
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 font-bold text-xs"
                  >
                    Reset Adjust
                  </button>
                </div>
              </div>
            )}
          </div>

          {createType === 'job' && (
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
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-3">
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
              <label className="inline-flex items-center gap-1.5 text-slate-200 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={publishNow}
                  onChange={(e) => setPublishNow(e.target.checked)}
                  className="accent-emerald-400"
                />
                <span>Publish live immediately</span>
              </label>

              {createType === 'job' && (
                <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white/[0.06] border border-white/10">
                  <span className="px-2 text-[10.5px] font-semibold text-slate-400">On click:</span>
                  <button
                    type="button"
                    onClick={() => setOpenMode('specific')}
                    className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold transition-colors ${
                      openMode === 'specific' ? 'coral-pill-glow text-white' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Specific Ad
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenMode('section')}
                    className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold transition-colors ${
                      openMode === 'section' ? 'coral-pill-glow text-white' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Ads Section
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-full coral-pill-glow hover:opacity-95 text-white font-bold"
            >
              {publishNow
                ? createType === 'business'
                  ? 'Publish Business Ad'
                  : 'Publish Job Ad'
                : 'Submit for Approval'}
            </button>
          </div>
          {formError && (
            <p role="alert" className="text-xs font-semibold text-rose-400">
              {formError}
            </p>
          )}
        </form>
      )}

      {/* Job Applications Queue (from Firestore `jobApplications`) */}
      {statusTab === 'job_applications' ? (
        jobApplications.length === 0 ? (
          <div className="glass-card rounded-[22px] p-8 text-center text-xs sm:text-sm text-slate-400">
            No job applications found in Firestore yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            {jobApplications.map((app) => {
              const title =
                app.companyName ||
                app.shopName ||
                app.businessName ||
                app.applicantName ||
                'Job Application';
              const phoneNum = app.applicantPhone || app.phone || app.mobile || '';
              const placeText = app.place || app.city || app.village || app.area || '';
              const noteText = app.note || app.descriptionEn || app.description || '';
              const statusLabel =
                app.status === 'pending_approval'
                  ? 'Pending Approval'
                  : app.status === 'approved'
                  ? 'Approved & Live'
                  : app.status;
              return (
                <div
                  key={app.id}
                  className="h-full glass-card rounded-[22px] p-5 flex flex-col justify-between gap-4 border border-white/10"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-heading font-bold text-base text-white truncate">
                          {title}
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5 truncate">
                          {[placeText, app.jobType || app.field, app.experience]
                            .filter(Boolean)
                            .join(' • ') || app.id}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          app.status === 'approved'
                            ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                            : app.status === 'rejected'
                            ? 'bg-rose-500/15 border-rose-400/35 text-rose-300'
                            : 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                        }`}
                      >
                        {app.status === 'pending_approval' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-pulse" />
                        )}
                        {statusLabel}
                      </span>
                    </div>

                    {phoneNum && (
                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-sky-400" /> {phoneNum}
                        </span>
                        {app.whatsapp && (
                          <span className="inline-flex items-center gap-1.5">
                            <MessageCircle className="w-3.5 h-3.5 text-emerald-400" /> {app.whatsapp}
                          </span>
                        )}
                      </div>
                    )}

                    {noteText && (
                      <p className="text-xs text-slate-300 bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 leading-relaxed">
                        {noteText}
                      </p>
                    )}

                    {app.rejectionReason && app.status === 'rejected' && (
                      <p className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-400/20 rounded-lg px-2.5 py-1.5">
                        <strong>Rejection reason:</strong> {app.rejectionReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
                    {app.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => openReviewModal(app, 'accept', true)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-300 text-xs font-bold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve &amp; Publish
                      </button>
                    )}
                    {app.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => openReviewModal(app, 'reject', true)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 text-xs font-bold"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void deleteJobApplication(app.id)}
                      className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/30 text-slate-300 hover:text-rose-200 text-xs font-bold transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : filtered.length === 0 ? (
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
                      <div className="flex items-center gap-2 min-w-0">
                        <h3 className="font-heading font-bold text-base text-white truncate">{ad.companyName}</h3>
                        {ad._collectionName === 'jobVacancies' && (
                          <span className="shrink-0 px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-[10px] font-bold">
                            Vacancy
                          </span>
                        )}
                      </div>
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
              {!String(ad.jobType || '').toLowerCase().includes('business') &&
                String(ad.companyName || '').trim().toLowerCase() !== 'business ad' && (
                <button
                  type="button"
                  onClick={() =>
                    updateJobAdStatus(ad.id, ad.status, {
                      openMode: ad.openMode === 'section' ? 'specific' : 'section',
                    })
                  }
                  title="Choose what happens when someone taps this ad on the Home screen"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/12 border border-white/15 text-slate-200 text-xs font-bold transition-colors"
                >
                  {ad.openMode === 'section' ? 'Tap: Ads Section' : 'Tap: Specific Ad'}
                </button>
              )}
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

      {/* Accept / Reject Review Dialog (portaled above admin header/sidebar) */}
      {reviewAction && createPortal(
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{
            zIndex: 9999,
            backgroundColor: 'rgba(18, 6, 16, 0.72)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-ad-title"
          onClick={() => {
            setReviewAction(null);
            setReviewMessage('');
          }}
        >
          <form
            onSubmit={handleConfirmReview}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[22px] bg-white dark:bg-[#230b1d] border border-[#dfd5e1] dark:border-white/15 shadow-2xl p-6 space-y-4"
          >
            <h3 id="review-ad-title" className="font-heading font-bold text-lg text-[#2e0a24] dark:text-white">
              {reviewAction.type === 'accept'
                ? `Accept "${reviewAction.ad.companyName || reviewAction.ad.applicantName || 'Listing'}"?`
                : `Reject "${reviewAction.ad.companyName || reviewAction.ad.applicantName || 'Listing'}"?`}
            </h3>
            <p className="text-xs text-[#5d4c5b] dark:text-slate-300 leading-relaxed">
              {reviewAction.type === 'accept'
                ? reviewAction.isApplication
                  ? 'This approves the job application and publishes it directly to the live Jobs listing immediately.'
                  : 'This sets the ad live in the app immediately. You can add an optional note shown in Profile → My Advertisements.'
                : 'This hides the listing from the app. Enter a reason so the user knows what to fix.'}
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
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#f7f4f7] dark:bg-white/10 border border-[#dfd5e1] dark:border-white/15 text-[#2e0a24] dark:text-white placeholder:text-[#847482] text-xs focus:outline-none focus:ring-2 focus:ring-[#ee6244]/30"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setReviewAction(null);
                  setReviewMessage('');
                }}
                className="px-4 py-2 rounded-full border border-[#dfd5e1] dark:border-white/15 text-xs font-bold text-[#3d0e31] dark:text-slate-200 hover:bg-[#efeaf0] dark:hover:bg-white/10 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`px-5 py-2 rounded-full text-xs font-bold text-white ${
                  reviewAction.type === 'accept'
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-rose-600 hover:bg-rose-500'
                }`}
              >
                {reviewAction.type === 'accept' ? 'Accept & Go Live' : 'Confirm Reject'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {confirmDeleteAd && createPortal(
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{
            zIndex: 9999,
            backgroundColor: 'rgba(18, 6, 16, 0.72)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-ad-title"
          onClick={() => setConfirmDeleteAd(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[22px] bg-white dark:bg-[#230b1d] border border-[#dfd5e1] dark:border-white/15 shadow-2xl p-6 space-y-4"
          >
            <h3 id="delete-ad-title" className="font-heading font-bold text-lg text-[#2e0a24] dark:text-white">
              Delete &ldquo;{confirmDeleteAd.companyName}&rdquo;?
            </h3>
            <p className="text-xs sm:text-sm text-[#5d4c5b] dark:text-slate-300 leading-relaxed">
              This permanently removes this job advertisement from Firestore. Payment ledger history is preserved.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteAd(null)}
                className="px-4 py-2 rounded-full border border-[#dfd5e1] dark:border-white/15 text-xs font-bold text-[#3d0e31] dark:text-slate-200 hover:bg-[#efeaf0] dark:hover:bg-white/10 transition-colors"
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
                className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
