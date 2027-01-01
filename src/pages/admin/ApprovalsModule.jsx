import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ShieldCheck,
  XCircle,
  RotateCcw,
  Eye,
  EyeOff,
  Phone,
  MapPin,
  Car,
  AlertTriangle,
  CheckCircle2,
  X,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  ExternalLink,
  Search,
} from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import { ThemedSelect } from '../../components/common/ThemedSelect';
import { canViewAadhaar } from '../../components/admin/adminPermissions';
import {
  getProviderAnswers,
  resolveProviderCategory,
  resolveProviderTown,
} from '../../components/admin/providerLookup';
import {
  getDefaultPhotoSlotsForService,
  normalizePhotoSlots,
} from '../../lib/photoSlotsConfig';

const PRESET_REASONS = [
  'Aadhaar photo is blurry — please re-upload clearly.',
  'Profile photo does not show face clearly.',
  'Phone number mismatch with Aadhaar details.',
  'Vehicle / Car photo missing for Driver category.',
];

const AADHAAR_IMAGE_KEYS = [
  'aadhaarImageUrl',
  'aadhaarPhotoUrl',
  'aadhaarUrl',
  'aadhaarCardUrl',
  'aadhaarFrontUrl',
  'aadhaarImage',
  'aadhaarPhoto',
  'aadhaar_card',
  'aadhaarPhotoPath',
  'aadhaarCardPath',
  'aadhaarPath',
  'aadhaarFrontPath',
  'aadharImageUrl',
  'aadharPhotoUrl',
  'aadharUrl',
  'aadharCardUrl',
  'aadharPhotoPath',
  'idProofUrl',
  'idProofPath',
];

const AADHAAR_BACK_KEYS = ['aadhaarBackUrl', 'aadhaarBackPath', 'aadharBackUrl', 'aadharBackPath'];

const isWebImageUrl = (val) =>
  typeof val === 'string' && (/^https?:\/\/.+/i.test(val.trim()) || /^data:image\/[a-zA-Z0-9.+-]+;base64,.+/i.test(val.trim()));

function formatImageLabel(rawLabel) {
  return String(rawLabel || '')
    .replace(/\s+(path|url|urls)$/i, '')
    .trim();
}

function renderDetailValue(val) {
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (Array.isArray(val)) {
    return val.map((item) => String(item)).filter(Boolean).join(', ') || '—';
  }
  const str = String(val);
  if (str.length > 180 && str.startsWith('data:')) {
    return <span className="text-[11px] text-slate-400 italic">Image attached</span>;
  }
  return str;
}

function findFirstValue(sources, keys) {
  for (const src of sources) {
    if (!src) continue;
    for (const key of keys) {
      const val = src[key];
      if (typeof val === 'string' && val.trim()) return val.trim();
    }
  }
  return '';
}

export function ApprovalsModule() {
  const {
    db,
    adminUser,
    markProviderReviewed,
    toggleProviderStatus,
    requestProviderChanges,
    logAadhaarView,
  } = useMyCityStore();
  const [filterMode, setFilterMode] = useState('unreviewed'); // 'unreviewed' | 'verified' | 'suspended' | 'all'
  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  const countNew = db.providers.filter((p) => !p.adminReviewed && p.status !== 'suspended').length;
  const countVerified = db.providers.filter((p) => p.adminReviewed && p.status !== 'suspended').length;
  const countSuspended = db.providers.filter((p) => p.status === 'suspended').length;

  const queue = db.providers.filter((p) => {
    if (filterMode === 'unreviewed' && (p.adminReviewed || p.status === 'suspended')) return false;
    if (filterMode === 'verified' && (!p.adminReviewed || p.status === 'suspended')) return false;
    if (filterMode === 'suspended' && p.status !== 'suspended') return false;

    const { category, categoryLabel } = resolveProviderCategory(db.categories, p);
    if (catFilter !== 'all' && p.categoryId !== catFilter && category?.id !== catFilter) {
      return false;
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const { townLabel } = resolveProviderTown(db.locations, p);
      const haystack = [
        p.name,
        p.fullName,
        p.phone,
        p.address,
        p.shopName,
        categoryLabel,
        townLabel,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const [selectedId, setSelectedId] = useState(queue[0]?.id || null);
  const [revealedIds, setRevealedIds] = useState({});
  const [showNoteBox, setShowNoteBox] = useState(false);
  const [reasonText, setReasonText] = useState('');
  const [lightbox, setLightbox] = useState(null); // { items: [{ src, label }], index: number }

  useEffect(() => {
    if (!lightbox) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowRight') {
        setLightbox((prev) =>
          prev && prev.items.length > 1
            ? { ...prev, index: (prev.index + 1) % prev.items.length }
            : prev
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightbox((prev) =>
          prev && prev.items.length > 1
            ? { ...prev, index: (prev.index - 1 + prev.items.length) % prev.items.length }
            : prev
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightbox]);

  const selected = queue.find((p) => p.id === selectedId) || queue[0] || null;
  const allowAadhaar = canViewAadhaar(adminUser?.role);

  const handleRevealAadhaar = (providerId) => {
    if (!allowAadhaar) return;
    const isCurrentlyOpen = !!revealedIds[providerId];
    if (!isCurrentlyOpen) {
      logAadhaarView(providerId);
    }
    setRevealedIds((prev) => ({ ...prev, [providerId]: !isCurrentlyOpen }));
  };

  const { category, categoryLabel } = selected
    ? resolveProviderCategory(db.categories, selected)
    : { category: null, categoryLabel: '' };
  const { townLabel } = selected ? resolveProviderTown(db.locations, selected) : { townLabel: '' };
  const selectedAnswers = selected ? getProviderAnswers(selected) : {};
  const fields = selected
    ? db.categoryFields.filter((f) => f.categoryId === (category?.id || selected.categoryId))
    : [];
  const fieldKeys = new Set(fields.map((f) => f.key));
  const extraEntries = Object.entries(selectedAnswers).filter(
    ([k, v]) => !fieldKeys.has(k) && k !== 'aadhaar_card' && v !== '' && v != null
  );
  const displayAge = selected ? selected.age || selectedAnswers.age : '';
  const displayGender = selected ? selected.gender || selectedAnswers.gender : '';
  const duplicatePhone = selected
    ? db.providers.filter((p) => p.phone === selected.phone && p.id !== selected.id).length > 0
    : false;
  const isRevealed = selected ? !!revealedIds[selected.id] : false;
  const aadhaarFrontRaw = selected ? findFirstValue([selected, selectedAnswers], AADHAAR_IMAGE_KEYS) : '';
  const aadhaarBackRaw = selected ? findFirstValue([selected, selectedAnswers], AADHAAR_BACK_KEYS) : '';
  const aadhaarFrontUrl = isWebImageUrl(aadhaarFrontRaw) ? aadhaarFrontRaw : '';
  const aadhaarBackUrl = isWebImageUrl(aadhaarBackRaw) ? aadhaarBackRaw : '';
  const hasLocalOnlyAadhaarPath = Boolean(aadhaarFrontRaw && !aadhaarFrontUrl);

  // Collect all unique displayable photos for the top gallery strip
  const galleryPhotos = [];
  const seenPhotoSrcs = new Set();
  const pushGalleryPhoto = (src, label) => {
    if (!isWebImageUrl(src)) return;
    const trimmed = src.trim();
    if (seenPhotoSrcs.has(trimmed)) return;
    seenPhotoSrcs.add(trimmed);
    galleryPhotos.push({ src: trimmed, label });
  };
  if (selected) {
    const customSlots = normalizePhotoSlots(category?.photoSlots);
    const resolvedPhotoSlots =
      customSlots.length > 0 ? customSlots : getDefaultPhotoSlotsForService(category);
    const getSlotLabel = (idx, fallback) => {
      const slot = resolvedPhotoSlots[idx];
      if (!slot) return fallback;
      const subs = [slot.labelMr, slot.labelHi].filter(Boolean).join(' • ');
      return { label: slot.labelEn || fallback, subLabel: subs };
    };

    const pushLabeledPhoto = (src, labelOrObj) => {
      if (!isWebImageUrl(src)) return;
      const trimmed = src.trim();
      if (seenPhotoSrcs.has(trimmed)) return;
      seenPhotoSrcs.add(trimmed);
      if (typeof labelOrObj === 'string') {
        galleryPhotos.push({ src: trimmed, label: labelOrObj, subLabel: '' });
      } else {
        galleryPhotos.push({
          src: trimmed,
          label: labelOrObj.label,
          subLabel: labelOrObj.subLabel || '',
        });
      }
    };

    pushLabeledPhoto(
      selected.profilePhotoUrl || selected.profilePhotoPath || selected.photoUrl || '',
      'Profile Photo'
    );
    pushLabeledPhoto(selected.shopPhotoUrl || selected.shopPhotoPath || '', 'Shop / Work Photo');
    ['carPhotoUrls', 'vehiclePhotoUrls', 'workPhotoUrls'].forEach((arrKey) => {
      const arr = selected[arrKey];
      if (Array.isArray(arr)) {
        arr.forEach((item, idx) => {
          pushLabeledPhoto(item, getSlotLabel(idx, `Photo ${idx + 1}`));
        });
      }
    });
    fields.forEach((f) => {
      const val = selectedAnswers[f.key];
      const lbl = formatImageLabel(f.labelEn);
      if (isWebImageUrl(val)) pushLabeledPhoto(val, lbl);
      else if (Array.isArray(val)) {
        val.forEach((item, idx) => {
          if (isWebImageUrl(item)) pushLabeledPhoto(item, getSlotLabel(idx, `${lbl} ${idx + 1}`));
        });
      }
    });
    extraEntries.forEach(([k, val]) => {
      if (k === 'aadhaar_card' || /aadhaar|aadhar/i.test(k)) return;
      const lbl = formatImageLabel(
        k.replace(/_/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/\s+/g, ' ').trim()
      );
      if (isWebImageUrl(val)) pushLabeledPhoto(val, lbl);
      else if (Array.isArray(val)) {
        val.forEach((item, idx) => {
          if (isWebImageUrl(item)) pushLabeledPhoto(item, getSlotLabel(idx, `${lbl} ${idx + 1}`));
        });
      }
    });
  }
  const textFieldEntries = fields.filter((f) => {
    const val = selectedAnswers[f.key];
    if (val === undefined || val === '') return false;
    if (isWebImageUrl(val)) return false;
    if (Array.isArray(val) && val.some((item) => isWebImageUrl(item))) return false;
    return true;
  });
  const textExtraEntries = extraEntries.filter(([, val]) => {
    if (isWebImageUrl(val)) return false;
    if (Array.isArray(val) && val.some((item) => isWebImageUrl(item))) return false;
    return true;
  });
  const profileAvatarUrl =
    selected && isWebImageUrl(selected.profilePhotoUrl || selected.profilePhotoPath || '')
      ? (selected.profilePhotoUrl || selected.profilePhotoPath).trim()
      : '';

  const openLightbox = (items, index = 0) => {
    if (!items.length) return;
    setLightbox({ items, index });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Submissions List */}
      <div className="lg:col-span-4 glass-card rounded-[22px] p-4 space-y-3 lg:sticky lg:top-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <h2 className="font-heading font-bold text-sm text-white">
            Submissions ({queue.length})
          </h2>
          {(searchQuery || catFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCatFilter('all');
              }}
              className="text-[11px] font-bold text-[#ee6244] hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {[
            { id: 'unreviewed', label: `New (${countNew})` },
            { id: 'verified', label: `Verified (${countVerified})` },
            { id: 'suspended', label: `Suspended (${countSuspended})` },
            { id: 'all', label: `All (${db.providers.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-2.5 py-1 rounded-full font-bold border transition-colors ${
                filterMode === tab.id
                  ? 'coral-pill-glow text-white border-transparent'
                  : 'bg-white/[0.05] text-slate-300 border-white/10 hover:bg-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Category Filter */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, phone, city, category..."
              className="w-full pl-8 pr-3 py-2 rounded-xl glass-input text-xs"
            />
          </div>

          <ThemedSelect
            value={catFilter}
            onChange={setCatFilter}
            ariaLabel="Filter submissions by category"
            options={[
              { value: 'all', label: 'All Categories' },
              ...db.categories
                .filter((c) => c.type !== 'job_ad')
                .map((c) => ({ value: c.id, label: c.nameEn })),
            ]}
          />
        </div>

        <div className="space-y-2 max-h-[58vh] overflow-y-auto thin-scroll pr-1">
          {queue.length === 0 ? (
            <div className="p-6 rounded-2xl border border-dashed border-white/10 text-center space-y-1.5">
              <p className="text-xs font-semibold text-slate-300">
                {searchQuery || catFilter !== 'all'
                  ? 'No matching submissions'
                  : filterMode === 'unreviewed'
                  ? 'No new submissions'
                  : 'No submissions yet'}
              </p>
              <p className="text-[11px] text-slate-500">
                {searchQuery || catFilter !== 'all'
                  ? 'Try clearing your search or category filter.'
                  : filterMode === 'unreviewed'
                  ? 'Paid providers waiting for review will appear here.'
                  : 'Submissions from the mobile app will appear here.'}
              </p>
            </div>
          ) : (
            queue.map((item) => {
              const { categoryLabel: itemCatLabel } = resolveProviderCategory(db.categories, item);
              const { townLabel: itemTownLabel } = resolveProviderTown(db.locations, item);
              const active = selected?.id === item.id;
              const itemAvatar = isWebImageUrl(item.profilePhotoUrl || item.profilePhotoPath || '')
                ? (item.profilePhotoUrl || item.profilePhotoPath).trim()
                : '';
              const itemName = (item.name || item.fullName || 'Service Provider').trim();
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setReasonText('');
                    setShowNoteBox(false);
                  }}
                  className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center gap-2.5 ${
                    active
                      ? 'coral-pill-glow border-transparent text-white'
                      : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08] text-slate-200'
                  }`}
                >
                  {itemAvatar ? (
                    <img
                      src={itemAvatar}
                      alt={itemName}
                      className="w-10 h-10 rounded-xl object-cover border border-white/15 shrink-0"
                    />
                  ) : (
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-heading font-bold text-xs shrink-0 ${
                        active ? 'bg-black/25 text-white' : 'bg-[#3d0e31]/10 text-[#3d0e31]'
                      }`}
                    >
                      {itemName
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-heading font-bold text-xs truncate">{itemName}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold shrink-0 ${
                          item.status === 'suspended'
                            ? 'bg-rose-500/30 text-rose-100'
                            : item.adminReviewed
                            ? 'bg-emerald-500/25 text-emerald-200'
                            : active
                            ? 'bg-black/25 text-white'
                            : 'bg-[#9333EA]/20 text-[#F5D0FE]'
                        }`}
                      >
                        {item.status === 'suspended'
                          ? 'Suspended'
                          : item.adminReviewed
                          ? 'Verified'
                          : 'New'}
                      </span>
                    </div>
                    <p className={`text-[11px] font-medium truncate mt-0.5 ${active ? 'text-white/90' : 'text-slate-300'}`}>
                      {itemCatLabel} • {itemTownLabel}
                    </p>
                    <p className={`text-[10px] truncate mt-0.5 ${active ? 'text-white/75' : 'text-slate-400'}`}>
                      {item.phone || '—'} • ₹{item.subscriptionAmount ?? 199}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Inspector */}
      <div className="lg:col-span-8 min-w-0 glass-card rounded-[22px] p-5 sm:p-6 space-y-5">
        {!selected ? (
          <div className="py-12 px-4 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <h3 className="font-heading font-bold text-base text-white">
              {filterMode === 'unreviewed' ? 'All New Submissions Reviewed' : 'No Submissions Selected'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto">
              {filterMode === 'unreviewed'
                ? 'Every paid provider has been inspected. Switch to All to view verified or suspended providers.'
                : 'Select a submission from the list on the left to inspect its details and Aadhaar.'}
            </p>
            {filterMode === 'unreviewed' && db.providers.length > 0 && (
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className="px-4 py-2 rounded-full bg-white/[0.08] hover:bg-white/15 border border-white/15 text-xs font-bold text-white"
              >
                View All ({db.providers.length})
              </button>
            )}
          </div>
        ) : (
        <>
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {profileAvatarUrl ? (
              <button
                type="button"
                onClick={() => openLightbox([{ src: profileAvatarUrl, label: 'Profile Photo' }], 0)}
                className="w-14 h-14 rounded-2xl overflow-hidden border border-white/15 shrink-0 hover:opacity-90 transition-opacity"
                title="View profile photo"
              >
                <img src={profileAvatarUrl} alt={selected.name || 'Provider'} className="w-full h-full object-cover" />
              </button>
            ) : (
              <div className="w-14 h-14 rounded-2xl coral-pill-glow text-white flex items-center justify-center font-heading font-bold text-lg shrink-0">
                {(selected.name || 'SP')
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading font-bold text-lg text-white break-words">{selected.name}</h2>
                {selected.nameMr && <span className="text-sm text-slate-400 break-words">({selected.nameMr})</span>}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 mt-1">
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-emerald-400" /> {selected.phone}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#FFB800]" /> {townLabel}
                </span>
                {displayAge && <span>Age: {displayAge}</span>}
                {displayGender && <span>Gender: {displayGender}</span>}
              </div>
            </div>
          </div>

          <div className="sm:text-right space-y-1">
            <span className="inline-block px-3 py-1 rounded-full bg-white/10 border border-white/15 text-white text-xs font-bold">
              {categoryLabel}
            </span>
            <p className="text-xs font-bold text-emerald-400">
              Paid ₹{selected.subscriptionAmount ?? category?.subscriptionPrice ?? 199} ✓
            </p>
          </div>
        </div>

        {duplicatePhone && (
          <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Another provider record shares this mobile number.</span>
          </div>
        )}

        {/* Photos Gallery Strip */}
        {galleryPhotos.length > 0 && (
          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading font-bold text-sm text-white">
                Uploaded Photos ({galleryPhotos.length})
              </h3>
              <span className="text-[11px] text-slate-400">Click any photo to view full screen</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
              {galleryPhotos.map((photo, idx) => (
                <button
                  key={`${photo.label}_${idx}`}
                  type="button"
                  onClick={() => openLightbox(galleryPhotos, idx)}
                  className="group relative rounded-xl overflow-hidden border border-white/15 bg-black/20 text-left focus:outline-none focus:ring-2 focus:ring-[#ee6244]"
                >
                  <div className="aspect-square overflow-hidden">
                    <img
                      src={photo.src}
                      alt={photo.label}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="px-2.5 py-1.5 bg-white/[0.04] border-t border-white/10 flex items-center justify-between gap-1.5">
                    <div className="min-w-0">
                      <span className="block text-[11px] font-semibold text-slate-200 truncate capitalize">
                        {photo.label}
                      </span>
                      {photo.subLabel && (
                        <span className="block text-[10px] text-slate-400 truncate">
                          {photo.subLabel}
                        </span>
                      )}
                    </div>
                    <Maximize2 className="w-3 h-3 text-slate-400 shrink-0 group-hover:text-white" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Submitted Details + Aadhaar */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div className="xl:col-span-7 min-w-0 overflow-hidden p-4 sm:p-5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-3">
            <h3 className="font-heading font-bold text-sm text-white pb-2 border-b border-white/10">
              Submitted Details
            </h3>
            {selected.bioEn && (
              <p className="text-xs text-slate-300 leading-relaxed border-b border-white/10 pb-2 break-words [overflow-wrap:anywhere]">
                {selected.bioEn}
              </p>
            )}
            <dl className="divide-y divide-white/10 text-xs">
              {textFieldEntries.map((f) => {
                const rawVal = selectedAnswers[f.key];
                const cleanLabel = formatImageLabel(f.labelEn);
                return (
                  <div key={f.id} className="grid grid-cols-[minmax(0,44%)_minmax(0,1fr)] gap-3 py-2.5 items-start">
                    <dt className="text-slate-400 break-words">{cleanLabel}</dt>
                    <dd className="min-w-0 font-semibold text-white text-right break-words [overflow-wrap:anywhere]">
                      {renderDetailValue(rawVal)}
                    </dd>
                  </div>
                );
              })}
              {textExtraEntries.map(([key, val]) => {
                const label = key
                  .replace(/_/g, ' ')
                  .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
                  .replace(/\s+/g, ' ')
                  .trim();
                return (
                  <div key={key} className="grid grid-cols-[minmax(0,44%)_minmax(0,1fr)] gap-3 py-2.5 items-start">
                    <dt className="text-slate-400 capitalize break-words">{label}</dt>
                    <dd className="min-w-0 font-semibold text-white text-right break-words [overflow-wrap:anywhere]">
                      {renderDetailValue(val)}
                    </dd>
                  </div>
                );
              })}
              {textFieldEntries.length === 0 && textExtraEntries.length === 0 && (
                <p className="text-slate-400 py-2">No extra text details submitted.</p>
              )}
            </dl>
            {category?.type === 'vehicle_service' && galleryPhotos.length === 0 && (
              <div className="mt-2 p-3 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center gap-3 text-xs text-sky-200 min-w-0">
                <Car className="w-5 h-5 text-sky-400 shrink-0" />
                <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                  {selectedAnswers.carNameSeater || 'Vehicle photo attached'}
                </span>
              </div>
            )}
          </div>

          <div className="xl:col-span-5 xl:sticky xl:top-4 min-w-0 overflow-hidden p-4 sm:p-5 rounded-2xl bg-black/30 border border-white/10 space-y-3">
            <h3 className="font-heading font-bold text-sm text-white">Aadhaar Check</h3>
            <p className="text-xs text-slate-300 break-words">
              Aadhaar: <strong className="text-[#FFB800] break-all">{selected.aadhaarMasked || 'Not provided'}</strong>
            </p>

            {allowAadhaar ? (
              <>
                <button
                  type="button"
                  onClick={() => handleRevealAadhaar(selected.id)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-colors"
                >
                  {isRevealed ? <EyeOff className="w-4 h-4 text-[#FFB800]" /> : <Eye className="w-4 h-4 text-[#FFB800]" />}
                  <span>{isRevealed ? 'Hide Aadhaar' : 'View Aadhaar'}</span>
                </button>

                {isRevealed && (
                  <div className="p-3.5 rounded-xl bg-white text-slate-900 border border-[#9333EA] space-y-2.5 text-xs min-w-0 overflow-hidden">
                    <p className="font-bold border-b border-slate-200 pb-1">Aadhaar Preview</p>
                    <div className="space-y-1">
                      <p className="break-words">Name: {selected.name}</p>
                      {displayAge && <p>Age: {displayAge}</p>}
                      <p className="break-words [overflow-wrap:anywhere]">Address: {selected.address}</p>
                      <p className="font-mono font-bold pt-1 break-all">{selected.aadhaarMasked}</p>
                    </div>

                    {aadhaarFrontUrl && (
                      <div className="space-y-1.5 pt-2 border-t border-slate-200">
                        <p className="text-[11px] font-semibold text-slate-600">
                          {aadhaarBackUrl ? 'Aadhaar Front Image' : 'Aadhaar Card Image'}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            openLightbox(
                              [
                                { src: aadhaarFrontUrl, label: aadhaarBackUrl ? 'Aadhaar Front' : 'Aadhaar Card' },
                                ...(aadhaarBackUrl ? [{ src: aadhaarBackUrl, label: 'Aadhaar Back' }] : []),
                              ],
                              0
                            )
                          }
                          className="w-full block rounded-lg overflow-hidden border border-slate-200 bg-slate-50 hover:opacity-95"
                        >
                          <img
                            src={aadhaarFrontUrl}
                            alt={`Aadhaar card for ${selected.name || 'provider'}`}
                            className="w-full max-h-56 object-contain bg-slate-50"
                          />
                        </button>
                      </div>
                    )}

                    {aadhaarBackUrl && (
                      <div className="space-y-1.5 pt-2 border-t border-slate-200">
                        <p className="text-[11px] font-semibold text-slate-600">Aadhaar Back Image</p>
                        <button
                          type="button"
                          onClick={() =>
                            openLightbox(
                              [
                                ...(aadhaarFrontUrl ? [{ src: aadhaarFrontUrl, label: 'Aadhaar Front' }] : []),
                                { src: aadhaarBackUrl, label: 'Aadhaar Back' },
                              ],
                              aadhaarFrontUrl ? 1 : 0
                            )
                          }
                          className="w-full block rounded-lg overflow-hidden border border-slate-200 bg-slate-50 hover:opacity-95"
                        >
                          <img
                            src={aadhaarBackUrl}
                            alt={`Aadhaar back side for ${selected.name || 'provider'}`}
                            className="w-full max-h-56 object-contain bg-slate-50"
                          />
                        </button>
                      </div>
                    )}

                    {hasLocalOnlyAadhaarPath && (
                      <div className="pt-2 border-t border-slate-200 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5 space-y-1">
                        <p className="font-semibold">Image not accessible on web yet</p>
                        <p className="break-all [overflow-wrap:anywhere] text-amber-700">
                          Saved as a local Android file path: <span className="font-mono">{aadhaarFrontRaw}</span>
                        </p>
                      </div>
                    )}

                    {!aadhaarFrontUrl && !aadhaarBackUrl && !hasLocalOnlyAadhaarPath && (
                      <p className="pt-2 border-t border-slate-200 text-[11px] text-slate-500 italic">
                        No Aadhaar image attached to this submission.
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <p className="text-xs text-rose-300">Only Super Admin and Moderators can view Aadhaar.</p>
            )}
          </div>
        </div>

        {/* Simple Actions */}
        <div className="space-y-3 pt-3 border-t border-white/10">
          {showNoteBox && (
            <div className="space-y-2 p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="review-reason" className="text-xs font-semibold text-slate-300">
                  Reason for Edit Request
                </label>
                <ThemedSelect
                  size="sm"
                  className="w-56"
                  value=""
                  placeholder="Quick reason..."
                  onChange={(val) => {
                    if (val) setReasonText(val);
                  }}
                  options={PRESET_REASONS.map((preset) => ({ value: preset, label: preset }))}
                />
              </div>
              <textarea
                id="review-reason"
                rows={2}
                value={reasonText}
                onChange={(e) => setReasonText(e.target.value)}
                placeholder="Type what needs to be fixed..."
                className="w-full px-3 py-2 rounded-xl glass-input text-sm"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => markProviderReviewed(selected.id)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{selected.adminReviewed ? 'Verified ✓' : 'Verify & Keep Live'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!showNoteBox) {
                  setShowNoteBox(true);
                  return;
                }
                requestProviderChanges(selected.id, reasonText || PRESET_REASONS[0]);
                setShowNoteBox(false);
                setReasonText('');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{showNoteBox ? 'Send Edit Request' : 'Request Edit'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                toggleProviderStatus(selected.id, selected.status === 'suspended' ? 'active' : 'suspended')
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs sm:text-sm transition-colors"
            >
              <XCircle className="w-4 h-4" />
              <span>{selected.status === 'suspended' ? 'Restore Live' : 'Suspend'}</span>
            </button>
          </div>
        </div>
        </>
        )}
      </div>

      {/* Full-Screen Photo Lightbox (portaled above admin header/theme CSS) */}
      {lightbox && lightbox.items[lightbox.index] && createPortal(
        <div
          className="fixed inset-0 flex flex-col items-center justify-center p-4 sm:p-8"
          style={{
            zIndex: 9999,
            backgroundColor: 'rgba(18, 6, 16, 0.94)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Full screen photo viewer"
          onClick={() => setLightbox(null)}
        >
          {/* Top Bar */}
          <div
            className="w-full max-w-6xl flex items-center justify-between gap-3 pb-4 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="font-heading font-bold text-base sm:text-lg truncate capitalize text-white">
                {lightbox.items[lightbox.index].label}
              </p>
              {lightbox.items.length > 1 && (
                <p className="text-xs font-medium text-white/75 mt-0.5">
                  {lightbox.index + 1} / {lightbox.items.length}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {/^https?:\/\//i.test(lightbox.items[lightbox.index].src) && (
                <a
                  href={lightbox.items[lightbox.index].src}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-semibold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Original</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white transition-colors"
                aria-label="Close full screen viewer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Image Stage */}
          <div
            className="relative flex-1 w-full max-w-6xl flex items-center justify-center min-h-0"
            onClick={(e) => e.stopPropagation()}
          >
            {lightbox.items.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightbox((prev) =>
                    prev
                      ? { ...prev, index: (prev.index - 1 + prev.items.length) % prev.items.length }
                      : null
                  )
                }
                className="absolute left-1 sm:left-3 z-10 inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 border border-white/20 text-white shadow-lg transition-colors"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <img
              src={lightbox.items[lightbox.index].src}
              alt={lightbox.items[lightbox.index].label}
              className="animate-modal-pop max-h-[82vh] max-w-[90vw] rounded-2xl object-contain shadow-2xl border border-white/10"
            />

            {lightbox.items.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightbox((prev) =>
                    prev ? { ...prev, index: (prev.index + 1) % prev.items.length } : null
                  )
                }
                className="absolute right-1 sm:right-3 z-10 inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 border border-white/20 text-white shadow-lg transition-colors"
                aria-label="Next photo"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
