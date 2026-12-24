import { useState } from 'react';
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
} from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import { canViewAadhaar } from '../../components/admin/adminPermissions';
import {
  getProviderAnswers,
  resolveProviderCategory,
  resolveProviderTown,
} from '../../components/admin/providerLookup';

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
  const [filterMode, setFilterMode] = useState('unreviewed'); // 'unreviewed' | 'all'
  const queue = db.providers.filter((p) => (filterMode === 'unreviewed' ? !p.adminReviewed : true));

  const [selectedId, setSelectedId] = useState(queue[0]?.id || null);
  const [revealedIds, setRevealedIds] = useState({});
  const [showNoteBox, setShowNoteBox] = useState(false);
  const [reasonText, setReasonText] = useState('');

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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Submissions List */}
      <div className="lg:col-span-4 glass-card rounded-[22px] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="font-heading font-bold text-sm text-white">Submissions ({queue.length})</h2>
          <div className="inline-flex rounded-full bg-white/[0.06] border border-white/10 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setFilterMode('unreviewed')}
              className={`px-2.5 py-1 rounded-full font-bold ${
                filterMode === 'unreviewed' ? 'coral-pill-glow text-white' : 'text-slate-300'
              }`}
            >
              New ({db.providers.filter((p) => !p.adminReviewed).length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-2.5 py-1 rounded-full font-bold ${
                filterMode === 'all' ? 'coral-pill-glow text-white' : 'text-slate-300'
              }`}
            >
              All ({db.providers.length})
            </button>
          </div>
        </div>

        <div className="space-y-2 max-h-[70vh] overflow-y-auto thin-scroll pr-1">
          {queue.length === 0 ? (
            <div className="p-6 rounded-2xl border border-dashed border-white/10 text-center space-y-1.5">
              <p className="text-xs font-semibold text-slate-300">
                {filterMode === 'unreviewed' ? 'No new submissions' : 'No submissions yet'}
              </p>
              <p className="text-[11px] text-slate-500">
                {filterMode === 'unreviewed'
                  ? 'Paid providers waiting for review will appear here.'
                  : 'Submissions from the mobile app will appear here.'}
              </p>
            </div>
          ) : (
            queue.map((item) => {
              const { categoryLabel: itemCatLabel } = resolveProviderCategory(db.categories, item);
              const { townLabel: itemTownLabel } = resolveProviderTown(db.locations, item);
              const active = selected?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setReasonText('');
                    setShowNoteBox(false);
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all ${
                    active
                      ? 'coral-pill-glow border-transparent text-white'
                      : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08] text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading font-bold text-sm">{itemCatLabel}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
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
                  <p className={`text-xs mt-1 ${active ? 'text-white/85' : 'text-slate-400'}`}>
                    Service Provider • {itemTownLabel} • ₹{item.subscriptionAmount ?? 199}
                  </p>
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
            <div className="w-14 h-14 rounded-2xl coral-pill-glow text-white flex items-center justify-center font-heading font-bold text-lg shrink-0">
              {(selected.name || 'SP')
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)}
            </div>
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

        {/* Submitted Details + Aadhaar */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div className="min-w-0 overflow-hidden p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5">
            <h3 className="font-heading font-bold text-sm text-white">Submitted Details</h3>
            {selected.bioEn && (
              <p className="text-xs text-slate-300 leading-relaxed border-b border-white/10 pb-2 break-words [overflow-wrap:anywhere]">
                {selected.bioEn}
              </p>
            )}
            <dl className="space-y-2 text-xs">
              {fields.map((f) => {
                const rawVal = selectedAnswers[f.key];
                if (rawVal === undefined || rawVal === '') return null;
                const display = typeof rawVal === 'boolean' ? (rawVal ? 'Yes' : 'No') : rawVal;
                return (
                  <div key={f.id} className="grid grid-cols-[minmax(0,40%)_minmax(0,1fr)] gap-3 border-b border-white/10 pb-1.5 items-start">
                    <dt className="text-slate-400 break-words">{f.labelEn}</dt>
                    <dd className="min-w-0 font-semibold text-white text-right break-all [overflow-wrap:anywhere]">
                      {String(display)}
                    </dd>
                  </div>
                );
              })}
              {extraEntries.map(([key, val]) => {
                const label = key
                  .replace(/_/g, ' ')
                  .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
                  .replace(/\s+/g, ' ')
                  .trim();
                return (
                  <div key={key} className="grid grid-cols-[minmax(0,40%)_minmax(0,1fr)] gap-3 border-b border-white/10 pb-1.5 items-start">
                    <dt className="text-slate-400 capitalize break-words">{label}</dt>
                    <dd className="min-w-0 font-semibold text-white text-right break-all [overflow-wrap:anywhere]">
                      {String(val)}
                    </dd>
                  </div>
                );
              })}
              {fields.every((f) => !selectedAnswers[f.key]) && extraEntries.length === 0 && (
                <p className="text-slate-400">No extra details submitted.</p>
              )}
            </dl>
            {category?.type === 'vehicle_service' && (
              <div className="mt-2 p-3 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center gap-3 text-xs text-sky-200 min-w-0">
                <Car className="w-5 h-5 text-sky-400 shrink-0" />
                <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                  {selectedAnswers.carNameSeater || 'Vehicle photo attached'}
                </span>
              </div>
            )}
          </div>

          <div className="min-w-0 overflow-hidden p-4 rounded-2xl bg-black/30 border border-white/10 space-y-3">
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
                        <a
                          href={aadhaarFrontUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="block rounded-lg overflow-hidden border border-slate-200 bg-slate-50 hover:opacity-95"
                        >
                          <img
                            src={aadhaarFrontUrl}
                            alt={`Aadhaar card for ${selected.name || 'provider'}`}
                            className="w-full max-h-56 object-contain bg-slate-50"
                          />
                        </a>
                      </div>
                    )}

                    {aadhaarBackUrl && (
                      <div className="space-y-1.5 pt-2 border-t border-slate-200">
                        <p className="text-[11px] font-semibold text-slate-600">Aadhaar Back Image</p>
                        <a
                          href={aadhaarBackUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="block rounded-lg overflow-hidden border border-slate-200 bg-slate-50 hover:opacity-95"
                        >
                          <img
                            src={aadhaarBackUrl}
                            alt={`Aadhaar back side for ${selected.name || 'provider'}`}
                            className="w-full max-h-56 object-contain bg-slate-50"
                          />
                        </a>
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
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) setReasonText(e.target.value);
                  }}
                  className="px-2.5 py-1 rounded-lg glass-input text-xs"
                >
                  <option value="" className="bg-slate-900">Quick reason...</option>
                  {PRESET_REASONS.map((preset) => (
                    <option key={preset} value={preset} className="bg-slate-900">
                      {preset}
                    </option>
                  ))}
                </select>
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
    </div>
  );
}
