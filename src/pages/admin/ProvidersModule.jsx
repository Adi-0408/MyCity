import { useState } from 'react';
import {
  Search,
  ShieldCheck,
  Ban,
  CheckCircle,
  Eye,
  X,
  Phone,
  MessageCircle,
  MapPin,
  CreditCard,
  Calendar,
  ImageOff,
  ExternalLink,
  Clock,
  Store,
  Shield,
} from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import { ThemedSelect } from '../../components/common/ThemedSelect';
import { useDialogFocus } from '../../components/admin/useDialogFocus';
import {
  getProviderAnswers,
  resolveProviderCategory,
  resolveProviderTown,
} from '../../components/admin/providerLookup';

function isDisplayableImage(val) {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return /^https?:\/\/.+/i.test(trimmed) || /^data:image\/[a-zA-Z0-9.+-]+;base64,.+/.test(trimmed);
}

function formatDate(val) {
  if (!val) return '—';
  const raw = typeof val === 'string' ? val : val?.toDate ? val.toDate().toISOString() : '';
  if (!raw) return '—';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatAnswerLabel(key) {
  return String(key || '')
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function extractProviderPhotos(provider) {
  if (!provider) return [];
  const photos = [];
  const seen = new Set();
  const push = (key, label, src) => {
    if (typeof src !== 'string') return;
    const trimmed = src.trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    photos.push({ key, label, src: trimmed });
  };
  push('profile', 'Driver / Profile Photo', provider.profilePhotoUrl || provider.profilePhotoPath || provider.photoUrl || '');
  push('shop', 'Shop / Work Photo', provider.shopPhotoUrl || provider.shopPhotoPath || '');
  push('vehicle', 'Vehicle Photo', provider.vehiclePhotoUrl || provider.vehiclePhotoPath || '');
  const carSlotLabels = ['Front View', 'Rear View', 'Side View', 'Interior View'];
  const carPhotoList = Array.isArray(provider.carPhotoUrls)
    ? provider.carPhotoUrls
    : Array.isArray(provider.carPhotos)
    ? provider.carPhotos
    : Array.isArray(provider.extraFields?.car_photos)
    ? provider.extraFields.car_photos
    : Array.isArray(provider.answers?.car_photos)
    ? provider.answers.car_photos
    : [];
  carPhotoList.forEach((url, idx) => {
    push(`car_${idx}`, `Car Photo ${idx + 1} (${carSlotLabels[idx] || 'Photo'})`, url);
  });
  const vehicleSlotLabels = ['Front View', 'Rear View', 'Side View', 'Loading Deck'];
  const vehiclePhotoList = Array.isArray(provider.vehiclePhotoUrls)
    ? provider.vehiclePhotoUrls
    : Array.isArray(provider.vehiclePhotos)
    ? provider.vehiclePhotos
    : Array.isArray(provider.extraFields?.vehicle_photos)
    ? provider.extraFields.vehicle_photos
    : Array.isArray(provider.answers?.vehicle_photos)
    ? provider.answers.vehicle_photos
    : [];
  vehiclePhotoList.forEach((url, idx) => {
    push(`veh_${idx}`, `Vehicle Photo ${idx + 1} (${vehicleSlotLabels[idx] || 'Photo'})`, url);
  });
  const workPhotoList = Array.isArray(provider.workPhotoUrls)
    ? provider.workPhotoUrls
    : Array.isArray(provider.workPhotos)
    ? provider.workPhotos
    : Array.isArray(provider.extraFields?.work_photos)
    ? provider.extraFields.work_photos
    : Array.isArray(provider.answers?.work_photos)
    ? provider.answers.work_photos
    : [];
  workPhotoList.forEach((url, idx) => {
    push(`work_${idx}`, `Work Photo ${idx + 1}`, url);
  });
  push('aadhaar', 'Aadhaar / ID Proof', provider.aadhaarPhotoUrl || provider.aadhaarUrl || '');
  const answers = getProviderAnswers(provider);
  Object.entries(answers).forEach(([k, v]) => {
    if (typeof v === 'string' && isDisplayableImage(v)) {
      push(`ans_${k}`, formatAnswerLabel(k), v);
    } else if (Array.isArray(v)) {
      v.forEach((item, idx) => {
        if (typeof item === 'string' && isDisplayableImage(item)) {
          push(`ans_${k}_${idx}`, `${formatAnswerLabel(k)} #${idx + 1}`, item);
        }
      });
    }
  });
  return photos;
}

function getVerificationStatus(provider) {
  if (!provider) return 'pending';
  const raw = String(provider.verificationStatus || '').toLowerCase();
  if (raw === 'verified' || raw === 'rejected' || raw === 'pending') return raw;
  if (provider.isVerified || provider.aadhaarVerified || provider.verified) return 'verified';
  return 'pending';
}

function verificationBadgeClass(status) {
  if (status === 'verified') return 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30';
  if (status === 'rejected') return 'bg-rose-500/20 text-rose-300 border border-rose-400/30';
  return 'bg-amber-500/20 text-amber-200 border border-amber-400/30';
}

export function ProvidersModule() {
  const { db, toggleProviderStatus, updateProviderVerificationStatus } = useMyCityStore();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [townFilter, setTownFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [failedPhotoKeys, setFailedPhotoKeys] = useState({});
  const detailDialogRef = useDialogFocus(!!selectedProvider, () => setSelectedProvider(null));

  const openProviderModal = (provider) => {
    setFailedPhotoKeys({});
    setSelectedProvider(provider);
  };

  const filtered = db.providers.filter((p) => {
    const { category, categoryLabel } = resolveProviderCategory(db.categories, p);
    const { town, townLabel } = resolveProviderTown(db.locations, p);
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (p.name || '').toLowerCase().includes(q) ||
      categoryLabel.toLowerCase().includes(q) ||
      townLabel.toLowerCase().includes(q) ||
      (p.phone || '').includes(search.trim()) ||
      (p.address || '').toLowerCase().includes(q);
    const matchCat = catFilter === 'all' || p.categoryId === catFilter || category?.id === catFilter;
    const matchTown = townFilter === 'all' || p.townId === townFilter || town?.id === townFilter;
    const matchStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchSearch && matchCat && matchTown && matchStatus;
  });

  const statusBadge = (status) => {
    switch (status) {
      case 'active':
        return 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30';
      case 'changes_requested':
        return 'bg-amber-500/20 text-amber-200 border border-amber-400/30';
      case 'rejected':
      case 'suspended':
        return 'bg-rose-500/20 text-rose-300 border border-rose-400/30';
      default:
        return 'bg-white/10 text-slate-300';
    }
  };

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="glass-card rounded-[20px] p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="relative min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search profession, name, mobile, place..."
            className="w-full min-w-0 pl-9 pr-3 py-2 rounded-xl glass-input text-sm"
          />
        </div>

        <ThemedSelect
          value={catFilter}
          onChange={setCatFilter}
          ariaLabel="Filter by category"
          options={[
            { value: 'all', label: 'All Categories' },
            ...db.categories
              .filter((c) => c.type !== 'job_ad')
              .map((c) => ({ value: c.id, label: c.nameEn })),
          ]}
        />

        <ThemedSelect
          value={townFilter}
          onChange={setTownFilter}
          ariaLabel="Filter by town"
          options={[
            { value: 'all', label: 'All Towns' },
            ...db.locations.map((l) => ({
              value: l.id,
              label: `${l.nameEn} (${l.level})`,
            })),
          ]}
        />

        <ThemedSelect
          value={statusFilter}
          onChange={setStatusFilter}
          ariaLabel="Filter by status"
          options={[
            { value: 'all', label: 'All Statuses' },
            { value: 'active', label: 'Live in App (Paid)' },
            { value: 'changes_requested', label: 'Edit Flagged' },
            { value: 'suspended', label: 'Suspended' },
          ]}
        />
      </div>

      {/* Mobile Card List (no horizontal scrolling) */}
      <div className="md:hidden space-y-3">
        {filtered.map((p) => {
          const { categoryLabel } = resolveProviderCategory(db.categories, p);
          const { townLabel } = resolveProviderTown(db.locations, p);
          const answers = getProviderAnswers(p);
          const detailsSummary =
            Object.entries(answers)
              .filter(
                ([k, v]) =>
                  k !== 'aadhaar_card' &&
                  k !== 'paymentDocId' &&
                  !Array.isArray(v) &&
                  !(typeof v === 'string' && isDisplayableImage(v))
              )
              .slice(0, 2)
              .map(([k, v]) => `${formatAnswerLabel(k)}: ${typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v}`)
              .join(' • ') || p.address;

          return (
            <div key={p.id} className="glass-card rounded-[18px] p-4 space-y-3">
              {/* Top Row: Category + Status */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-white flex items-center gap-1.5">
                    <span className="truncate">{categoryLabel}</span>
                    {p.aadhaarVerified && (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" title="Verified" />
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 break-words">
                    {p.name && p.name.trim().toLowerCase() !== 'service provider' ? `${p.name} • ` : ''}
                    {p.phone}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${statusBadge(
                    p.status
                  )}`}
                >
                  {p.status === 'active'
                    ? p.adminReviewed
                      ? 'Live • Inspected'
                      : 'Live (Instant)'
                    : p.status.replace('_', ' ')}
                </span>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-2.5 text-xs pt-2 border-t border-white/[0.08]">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Location</p>
                  <p className="font-semibold text-white truncate mt-0.5">{townLabel}</p>
                  <p className="text-[11px] text-slate-400 truncate">{detailsSummary}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Subscription</p>
                  <p className="font-semibold text-emerald-300 mt-0.5 whitespace-nowrap">
                    ₹{p.subscriptionAmount || 199} Paid ✓
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {p.subscriptionExpiresAt ? `Till ${p.subscriptionExpiresAt}` : p.subscriptionPlanName || 'Active'}
                  </p>
                </div>
              </div>

              {/* Bottom Row: Aadhaar + Actions */}
              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/[0.08]">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Aadhaar</p>
                  <p className="font-mono text-xs text-slate-200 whitespace-nowrap">{p.aadhaarMasked || '—'}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openProviderModal(p)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.07] hover:bg-white/15 border border-white/15 text-slate-100 text-xs font-semibold whitespace-nowrap min-h-[38px]"
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" /> View
                  </button>
                  {p.status === 'active' ? (
                    <button
                      type="button"
                      onClick={() => toggleProviderStatus(p.id, 'suspended')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 text-xs font-semibold whitespace-nowrap min-h-[38px]"
                    >
                      <Ban className="w-3.5 h-3.5 shrink-0" /> Suspend
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleProviderStatus(p.id, 'active')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 text-xs font-semibold whitespace-nowrap min-h-[38px]"
                    >
                      <CheckCircle className="w-3.5 h-3.5 shrink-0" /> Activate
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="glass-card rounded-[18px] py-8 px-4 text-center text-xs text-slate-400">
            No providers match the selected filters.
          </div>
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block glass-card rounded-[22px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-white/[0.04] text-slate-300 border-b border-white/10">
              <tr>
                <th className="py-3 px-4 font-semibold">Provider</th>
                <th className="py-3 px-4 font-semibold">Location &amp; Added Details</th>
                <th className="py-3 px-4 font-semibold">Subscription Paid</th>
                <th className="py-3 px-4 font-semibold">Aadhaar</th>
                <th className="py-3 px-4 font-semibold">App Visibility</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {filtered.map((p) => {
                const { categoryLabel } = resolveProviderCategory(db.categories, p);
                const { townLabel } = resolveProviderTown(db.locations, p);
                const answers = getProviderAnswers(p);
                return (
                  <tr key={p.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white flex items-center gap-1.5">
                        <span>{categoryLabel}</span>
                        {p.aadhaarVerified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" title="Verified" />}
                      </div>
                      <div className="text-xs text-slate-400">
                        {p.name && p.name.trim().toLowerCase() !== 'service provider' ? `${p.name} • ` : ''}{p.phone} • {p.address}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-semibold text-white">
                        {townLabel}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate max-w-[210px]">
                        {Object.entries(answers)
                          .filter(
                            ([k, v]) =>
                              k !== 'aadhaar_card' &&
                              k !== 'paymentDocId' &&
                              !Array.isArray(v) &&
                              !(typeof v === 'string' && isDisplayableImage(v))
                          )
                          .slice(0, 2)
                          .map(([k, v]) => `${formatAnswerLabel(k)}: ${typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v}`)
                          .join(' • ') || p.address}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <p className="font-semibold text-emerald-300 whitespace-nowrap">
                        {p.subscriptionPlanName || 'Monthly Plan'} • ₹{p.subscriptionAmount || 199} Paid ✓
                      </p>
                      <p className="text-[11px] text-slate-400 whitespace-nowrap">
                        {p.subscriptionExpiresAt ? `Valid till ${p.subscriptionExpiresAt}` : 'Active subscription'}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-300 whitespace-nowrap">{p.aadhaarMasked}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${statusBadge(
                          p.status
                        )}`}
                      >
                        {p.status === 'active'
                          ? p.adminReviewed
                            ? 'Live • Inspected'
                            : 'Live (Instant)'
                          : p.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openProviderModal(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/15 border border-white/15 text-slate-100 text-xs font-semibold whitespace-nowrap shrink-0"
                        >
                          <Eye className="w-3.5 h-3.5 shrink-0" /> View
                        </button>
                        {p.status === 'active' ? (
                          <button
                            type="button"
                            onClick={() => toggleProviderStatus(p.id, 'suspended')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 text-xs font-semibold whitespace-nowrap shrink-0"
                          >
                            <Ban className="w-3.5 h-3.5 shrink-0" /> Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleProviderStatus(p.id, 'active')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 text-xs font-semibold whitespace-nowrap shrink-0"
                          >
                            <CheckCircle className="w-3.5 h-3.5 shrink-0" /> Activate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No providers match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Provider Details & Photos Modal */}
      {selectedProvider && (() => {
        const { categoryLabel } = resolveProviderCategory(db.categories, selectedProvider);
        const { townLabel } = resolveProviderTown(db.locations, selectedProvider);
        const photos = extractProviderPhotos(selectedProvider);
        const answers = getProviderAnswers(selectedProvider);
        const verificationStatus = getVerificationStatus(selectedProvider);
        const carBrandModel = selectedProvider.carBrandModel || answers.car_brand_model;
        const seatingCapacity = selectedProvider.seatingCapacity || answers.seating_capacity;
        const drivingExp = selectedProvider.drivingExperienceYears || answers.driving_experience_years || selectedProvider.experience;
        const longestTrip = selectedProvider.longestTripTravelled || answers.longest_trip_travelled;
        const serviceAreas = selectedProvider.serviceAreas || answers.service_areas;
        const outstationVal =
          selectedProvider.outstationTravelAvailable ?? answers.outstation_travel_available;
        const outsideMhVal =
          selectedProvider.outsideMaharashtraTravel ?? answers.outside_maharashtra_travel;
        const hasCarDetails = Boolean(
          carBrandModel || seatingCapacity || longestTrip || serviceAreas || outstationVal !== undefined || outsideMhVal !== undefined
        );
        const vehicleType = selectedProvider.vehicleType || answers.vehicle_type;
        const vehicleBrandModel = selectedProvider.vehicleBrandModel || answers.vehicle_brand_model;
        const loadCapacity = selectedProvider.loadCapacity || answers.load_capacity;
        const vehicleSize = selectedProvider.vehicleSize || answers.vehicle_size;
        const localCityTransport =
          selectedProvider.localCityTransport ?? answers.local_city_transport;
        const outstationTransport =
          selectedProvider.outstationTransport ?? answers.outstation_transport;
        const loadingUnloading =
          selectedProvider.loadingUnloadingService ?? answers.loading_unloading_service;
        const houseShifting =
          selectedProvider.houseShiftingService ?? answers.house_shifting_service;
        const commercialGoods =
          selectedProvider.commercialGoodsTransport ?? answers.commercial_goods_transport;
        const hasTempoDetails = Boolean(
          vehicleType ||
            vehicleBrandModel ||
            loadCapacity ||
            vehicleSize ||
            localCityTransport !== undefined ||
            outstationTransport !== undefined ||
            loadingUnloading !== undefined ||
            houseShifting !== undefined ||
            commercialGoods !== undefined
        );
        const hkGender = selectedProvider.gender || answers.gender;
        const hkAge = selectedProvider.age || answers.age;
        const hkWorkDetails = Array.isArray(selectedProvider.workDetails)
          ? selectedProvider.workDetails
          : Array.isArray(answers.work_details)
          ? answers.work_details
          : [];
        const hkWorkOther = selectedProvider.workDetailsOther || answers.work_details_other;
        const babyAgeGroup = Array.isArray(selectedProvider.babyAgeGroup)
          ? selectedProvider.babyAgeGroup
          : Array.isArray(answers.baby_age_group)
          ? answers.baby_age_group
          : [];
        const workType = selectedProvider.workType || answers.work_type;
        const isBabyCareProvider =
          String(selectedProvider.categoryId || '').toLowerCase().includes('baby_care') ||
          babyAgeGroup.length > 0;
        const isSeniorCareProvider =
          String(selectedProvider.categoryId || '').toLowerCase().includes('elderly_care') ||
          String(selectedProvider.categoryId || '').toLowerCase().includes('senior_care') ||
          String(selectedProvider.categoryId || '').toLowerCase().includes('patient_care');
        const hasHousekeepingDetails = Boolean(
          hkGender || hkAge || hkWorkDetails.length > 0 || babyAgeGroup.length > 0 || workType
        );
        const tradeCity = selectedProvider.city || answers.city;
        const tradeTaluka = selectedProvider.taluka || answers.taluka;
        const tradeVillage = selectedProvider.village || answers.village;
        const tradeArea = selectedProvider.area || answers.area;
        const tradeState = selectedProvider.state || answers.state;
        const tradeWorkDetails =
          selectedProvider.workDetailsText ||
          (typeof answers.work_details === 'string' ? answers.work_details : '');
        const tradeWorkingDays = selectedProvider.workingDays || answers.working_days;
        const tradeWorkingHours = selectedProvider.workTime || answers.working_hours;
        const hasTradeDetails = Boolean(
          tradeTaluka ||
            tradeVillage ||
            tradeArea ||
            tradeState ||
            tradeWorkDetails ||
            tradeWorkingDays
        );
        const detailEntries = Object.entries(answers).filter(
          ([k, v]) =>
            k !== 'paymentDocId' &&
            k !== 'aadhaar_card' &&
            k !== 'car_photos' &&
            k !== 'vehicle_photos' &&
            k !== 'work_photos' &&
            k !== 'work_details' &&
            k !== 'baby_age_group' &&
            !Array.isArray(v) &&
            v !== null &&
            v !== undefined &&
            String(v).trim() !== '' &&
            !isDisplayableImage(String(v))
        );
        return (
          <div
            ref={detailDialogRef}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="provider-detail-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedProvider(null);
            }}
          >
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto thin-scroll glass-panel rounded-[22px] sm:rounded-[24px] p-5 sm:p-6 space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 id="provider-detail-title" className="font-heading font-bold text-lg text-white">
                      {selectedProvider.name && selectedProvider.name.trim().toLowerCase() !== 'service provider'
                        ? selectedProvider.name
                        : categoryLabel}
                    </h3>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${verificationBadgeClass(verificationStatus)}`}>
                      <ShieldCheck className="w-3 h-3" /> Verification: {verificationStatus}
                    </span>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${statusBadge(selectedProvider.status)}`}>
                      {selectedProvider.status === 'active'
                        ? 'Profile: Active'
                        : selectedProvider.status === 'suspended'
                        ? 'Profile: Inactive / Suspended'
                        : selectedProvider.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-amber-300 font-semibold mt-1">{categoryLabel}</p>
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5 break-all">ID: {selectedProvider.id}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProvider(null)}
                  className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 shrink-0"
                  aria-label="Close provider details"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Photos Section */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Photos</h4>
                {photos.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {photos.map((photo) => {
                      const canRender = isDisplayableImage(photo.src) && !failedPhotoKeys[photo.key];
                      return (
                        <div
                          key={photo.key}
                          className="rounded-2xl bg-white/[0.04] border border-white/10 overflow-hidden flex flex-col"
                        >
                          <div className="aspect-[4/3] bg-black/30 flex items-center justify-center overflow-hidden">
                            {canRender ? (
                              <img
                                src={photo.src}
                                alt={photo.label}
                                className="w-full h-full object-cover"
                                onError={() =>
                                  setFailedPhotoKeys((prev) => ({ ...prev, [photo.key]: true }))
                                }
                              />
                            ) : (
                              <div className="flex flex-col items-center gap-1.5 text-slate-400 p-4 text-center">
                                <ImageOff className="w-6 h-6" />
                                <span className="text-[11px]">
                                  {isDisplayableImage(photo.src)
                                    ? 'Could not load image'
                                    : 'Stored as local/storage path (not a web URL)'}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-200 truncate">{photo.label}</span>
                            {canRender && /^https?:\/\//i.test(photo.src) && (
                              <a
                                href={photo.src}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FFB800] hover:underline shrink-0"
                              >
                                Open <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-dashed border-white/15 text-xs text-slate-400 text-center">
                    No photos uploaded by this provider yet.
                  </div>
                )}
              </div>

              {/* Contact & Business Details */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Provider Details</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                      <Phone className="w-3 h-3" /> Phone
                    </p>
                    <p className="text-slate-100 font-semibold">{selectedProvider.phone || '—'}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                      <MessageCircle className="w-3 h-3" /> WhatsApp
                    </p>
                    <p className="text-slate-100 font-semibold">{selectedProvider.whatsapp || selectedProvider.phone || '—'}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5 sm:col-span-2">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> Town &amp; Address
                    </p>
                    <p className="text-slate-100 font-semibold">
                      {townLabel}
                      {selectedProvider.address ? ` • ${selectedProvider.address}` : ''}
                    </p>
                  </div>

                  {selectedProvider.shopName && (
                    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                        <Store className="w-3 h-3" /> Shop Name
                      </p>
                      <p className="text-slate-100 font-semibold">{selectedProvider.shopName}</p>
                    </div>
                  )}

                  {selectedProvider.workTime && (
                    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Work Time
                      </p>
                      <p className="text-slate-100 font-semibold">{selectedProvider.workTime}</p>
                    </div>
                  )}

                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                      <Shield className="w-3 h-3" /> Aadhaar
                    </p>
                    <p className="text-slate-100 font-mono font-semibold">{selectedProvider.aadhaarMasked || '—'}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                      <CreditCard className="w-3 h-3" /> Subscription
                    </p>
                    <p className="text-emerald-300 font-semibold">
                      {selectedProvider.subscriptionPlanName || 'Monthly Plan'} • ₹{selectedProvider.subscriptionAmount || 199} Paid ✓
                    </p>
                    {selectedProvider.subscriptionExpiresAt && (
                      <p className="text-[11px] text-slate-400">Valid till {selectedProvider.subscriptionExpiresAt}</p>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5 sm:col-span-2">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Joined / Updated
                    </p>
                    <p className="text-slate-100 font-semibold">
                      {formatDate(selectedProvider.createdAt || selectedProvider.updatedAt)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Car Rental / Vehicle Profile Details */}
              {hasCarDetails && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Four Wheeler / Car Rental Profile Details
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {carBrandModel && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Car Brand &amp; Model</p>
                        <p className="text-slate-100 font-semibold">{String(carBrandModel)}</p>
                      </div>
                    )}
                    {seatingCapacity && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Seating Capacity</p>
                        <p className="text-slate-100 font-semibold">{String(seatingCapacity)}</p>
                      </div>
                    )}
                    {drivingExp && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Driving Experience</p>
                        <p className="text-slate-100 font-semibold">{String(drivingExp)} yrs</p>
                      </div>
                    )}
                    {longestTrip && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Longest Trip Travelled</p>
                        <p className="text-slate-100 font-semibold">{String(longestTrip)}</p>
                      </div>
                    )}
                    {serviceAreas && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5 sm:col-span-2">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Service Areas</p>
                        <p className="text-slate-100 font-semibold">{String(serviceAreas)}</p>
                      </div>
                    )}
                    {outstationVal !== undefined && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Outstation Travel Available</p>
                        <p className="text-slate-100 font-semibold">{outstationVal === true || outstationVal === 'Yes' ? 'Yes' : 'No'}</p>
                      </div>
                    )}
                    {outsideMhVal !== undefined && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Outside Maharashtra Travel</p>
                        <p className="text-slate-100 font-semibold">{outsideMhVal === true || outsideMhVal === 'Yes' ? 'Yes' : 'No'}</p>
                      </div>
                    )}
                    {selectedProvider.termsAccepted && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Terms &amp; Conditions</p>
                        <p className="text-emerald-300 font-semibold">Accepted ✓</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tempo / Goods Transport & Shifting Profile Details */}
              {hasTempoDetails && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Tempo — Goods Transport &amp; Shifting Profile Details
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {vehicleType && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Vehicle Type</p>
                        <p className="text-slate-100 font-semibold">{String(vehicleType)}</p>
                      </div>
                    )}
                    {vehicleBrandModel && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Vehicle Brand &amp; Model</p>
                        <p className="text-slate-100 font-semibold">{String(vehicleBrandModel)}</p>
                      </div>
                    )}
                    {loadCapacity && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Load Capacity</p>
                        <p className="text-slate-100 font-semibold">{String(loadCapacity)}</p>
                      </div>
                    )}
                    {vehicleSize && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Vehicle Size</p>
                        <p className="text-slate-100 font-semibold">{String(vehicleSize)}</p>
                      </div>
                    )}
                    {serviceAreas && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5 sm:col-span-2">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Service Areas</p>
                        <p className="text-slate-100 font-semibold">{String(serviceAreas)}</p>
                      </div>
                    )}
                    {localCityTransport !== undefined && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Local City Transport</p>
                        <p className="text-slate-100 font-semibold">{localCityTransport === true || localCityTransport === 'Yes' ? 'Yes' : 'No'}</p>
                      </div>
                    )}
                    {outstationTransport !== undefined && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Outstation Transport</p>
                        <p className="text-slate-100 font-semibold">{outstationTransport === true || outstationTransport === 'Yes' ? 'Yes' : 'No'}</p>
                      </div>
                    )}
                    {loadingUnloading !== undefined && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Loading &amp; Unloading</p>
                        <p className="text-slate-100 font-semibold">{loadingUnloading === true || loadingUnloading === 'Yes' ? 'Yes' : 'No'}</p>
                      </div>
                    )}
                    {houseShifting !== undefined && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">House Shifting</p>
                        <p className="text-slate-100 font-semibold">{houseShifting === true || houseShifting === 'Yes' ? 'Yes' : 'No'}</p>
                      </div>
                    )}
                    {commercialGoods !== undefined && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Shop &amp; Commercial Goods</p>
                        <p className="text-slate-100 font-semibold">{commercialGoods === true || commercialGoods === 'Yes' ? 'Yes' : 'No'}</p>
                      </div>
                    )}
                    {selectedProvider.termsAccepted && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Terms &amp; Conditions</p>
                        <p className="text-emerald-300 font-semibold">Accepted ✓</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Housekeeping / Baby Caregiver Profile Details */}
              {hasHousekeepingDetails && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {isBabyCareProvider
                      ? 'Baby Caregiver Profile Details'
                      : isSeniorCareProvider
                      ? 'Senior & Patient Caregiver Profile Details'
                      : 'Housekeeping Service Profile Details'}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {hkGender && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Gender</p>
                        <p className="text-slate-100 font-semibold">{String(hkGender)}</p>
                      </div>
                    )}
                    {hkAge && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Age</p>
                        <p className="text-slate-100 font-semibold">{String(hkAge)} yrs</p>
                      </div>
                    )}
                    {workType && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Work Type</p>
                        <p className="text-slate-100 font-semibold">{String(workType)}</p>
                      </div>
                    )}
                    {babyAgeGroup.length > 0 && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Age Group of Babies</p>
                        <div className="flex flex-wrap gap-1.5">
                          {babyAgeGroup.map((item, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200 text-[10px] font-semibold"
                            >
                              {String(item)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {serviceAreas && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5 sm:col-span-2">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Service Areas</p>
                        <p className="text-slate-100 font-semibold">{String(serviceAreas)}</p>
                      </div>
                    )}
                    {hkWorkDetails.length > 0 && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5 sm:col-span-2">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Work Details</p>
                        <div className="flex flex-wrap gap-1.5">
                          {hkWorkDetails.map((item, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold"
                            >
                              ✓ {String(item)}
                            </span>
                          ))}
                        </div>
                        {hkWorkOther && (
                          <p className="text-[11px] text-slate-300 pt-1">
                            <strong>Other:</strong> {String(hkWorkOther)}
                          </p>
                        )}
                      </div>
                    )}
                    {selectedProvider.termsAccepted && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Terms &amp; Conditions</p>
                        <p className="text-emerald-300 font-semibold">Accepted ✓</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Trade / Skilled Service Profile Details */}
              {hasTradeDetails && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Service Location &amp; Work Details
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {tradeCity && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">City</p>
                        <p className="text-slate-100 font-semibold">{String(tradeCity)}</p>
                      </div>
                    )}
                    {tradeTaluka && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Taluka</p>
                        <p className="text-slate-100 font-semibold">{String(tradeTaluka)}</p>
                      </div>
                    )}
                    {tradeVillage && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Village</p>
                        <p className="text-slate-100 font-semibold">{String(tradeVillage)}</p>
                      </div>
                    )}
                    {tradeArea && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Area</p>
                        <p className="text-slate-100 font-semibold">{String(tradeArea)}</p>
                      </div>
                    )}
                    {tradeState && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">State</p>
                        <p className="text-slate-100 font-semibold">{String(tradeState)}</p>
                      </div>
                    )}
                    {serviceAreas && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Service Areas</p>
                        <p className="text-slate-100 font-semibold">{String(serviceAreas)}</p>
                      </div>
                    )}
                    {tradeWorkingHours && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Working Hours</p>
                        <p className="text-slate-100 font-semibold">{String(tradeWorkingHours)}</p>
                      </div>
                    )}
                    {tradeWorkingDays && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Days</p>
                        <p className="text-slate-100 font-semibold">{String(tradeWorkingDays)}</p>
                      </div>
                    )}
                    {tradeWorkDetails && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5 sm:col-span-2">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Work Details</p>
                        <p className="text-slate-100 font-semibold break-words">{String(tradeWorkDetails)}</p>
                      </div>
                    )}
                    {selectedProvider.termsAccepted && (
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Terms &amp; Conditions</p>
                        <p className="text-emerald-300 font-semibold">Accepted ✓</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Extra Form Answers */}
              {detailEntries.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Submitted Form Details</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {detailEntries.map(([k, v]) => (
                      <div key={k} className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                          {formatAnswerLabel(k)}
                        </p>
                        <p className="text-slate-100 font-semibold break-words">
                          {typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="space-y-3 pt-3 border-t border-white/10">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                    Verification Status:
                  </span>
                  {['pending', 'verified', 'rejected'].map((vs) => (
                    <button
                      key={vs}
                      type="button"
                      onClick={() => {
                        updateProviderVerificationStatus(selectedProvider.id, vs);
                        setSelectedProvider((prev) =>
                          prev
                            ? {
                                ...prev,
                                verificationStatus: vs,
                                isVerified: vs === 'verified',
                                aadhaarVerified: vs === 'verified',
                              }
                            : null
                        );
                      }}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold capitalize border transition-colors ${
                        verificationStatus === vs
                          ? vs === 'verified'
                            ? 'bg-emerald-500 text-white border-emerald-500'
                            : vs === 'rejected'
                            ? 'bg-rose-500 text-white border-rose-500'
                            : 'bg-amber-400 text-slate-950 border-amber-400'
                          : 'bg-white/[0.05] text-slate-200 border-white/15 hover:bg-white/10'
                      }`}
                    >
                      {vs}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2">
                  {selectedProvider.status === 'active' ? (
                    <button
                      type="button"
                      onClick={() => {
                        toggleProviderStatus(selectedProvider.id, 'suspended');
                        setSelectedProvider((prev) =>
                          prev ? { ...prev, status: 'suspended', profileStatus: 'inactive' } : null
                        );
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 text-xs font-bold"
                    >
                      <Ban className="w-3.5 h-3.5" /> Set Inactive / Suspend
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        toggleProviderStatus(selectedProvider.id, 'active');
                        setSelectedProvider((prev) =>
                          prev ? { ...prev, status: 'active', profileStatus: 'active' } : null
                        );
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 text-xs font-bold"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Set Active
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedProvider(null)}
                    className="px-5 py-2.5 rounded-full border border-white/15 text-xs font-bold text-slate-200 hover:bg-white/10"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
