import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2, MapPin, Search, ShieldCheck } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { getRegistrationLabels } from '@/i18n/registrationTranslations';
import { getLocationDisplayName } from '@/i18n/localizeHelpers';
import { fetchCategoryFields, fetchServiceById } from '@/data/repositories/catalogRepo';
import { registerServiceProvider } from '@/data/repositories/providerRepo';
import { formatINR, getServiceRegistrationPrice } from '@/lib/pricingUtils';
import { getPhoneError, sanitizePhoneInput } from '@/lib/phoneUtils';
import { lookupIndianPincode, type PincodeInfo } from '@/lib/pincodeLookup';
import { getServiceDisplayName } from '@/lib/searchFilterUtils';
import {
  CAR_PHOTO_SLOTS,
  CAR_RENTAL_CANONICAL_FIELDS,
  SEATING_CAPACITY_OPTIONS,
  isCarRentalService,
} from '@/lib/carRentalConfig';
import {
  TEMPO_PHOTO_SLOTS,
  TEMPO_RENTAL_CANONICAL_FIELDS,
  TEMPO_VEHICLE_SIZE_OPTIONS,
  TEMPO_VEHICLE_TYPE_OPTIONS,
  isTempoRentalService,
} from '@/lib/tempoRentalConfig';
import {
  GENDER_OPTIONS,
  HOUSEKEEPING_CANONICAL_FIELDS,
  HOUSEKEEPING_WORK_OPTIONS,
  isHousekeepingService,
} from '@/lib/housekeepingConfig';
import {
  BABY_AGE_GROUP_OPTIONS,
  BABY_CAREGIVER_CANONICAL_FIELDS,
  BABY_CARE_WORK_OPTIONS,
  CAREGIVER_WORK_TYPE_OPTIONS,
  isBabyCaregiverService,
} from '@/lib/babyCaregiverConfig';
import {
  SENIOR_CAREGIVER_CANONICAL_FIELDS,
  SENIOR_CARE_WORK_OPTIONS,
  SENIOR_CARE_WORK_TYPE_OPTIONS,
  isSeniorCaregiverService,
} from '@/lib/seniorCaregiverConfig';
import {
  TRADE_SERVICE_CANONICAL_FIELDS,
  WORKING_DAY_SHORT,
  WORK_PHOTO_SLOTS,
  isTradeService,
} from '@/lib/tradeServiceConfig';
import type { CategoryField, CategoryFieldOption, ServiceCategory } from '@/types/models';
import { PhoneInput } from '@/components/app/PhoneInput';
import { ImageUploadField } from '@/components/app/ImageUploadField';
import { RazorpayCheckoutModal } from '@/components/app/RazorpayCheckoutModal';
import { WeddingEventForm } from '@/components/app/WeddingEventForm';
import { ModalDialog } from '@/components/app/ModalDialog';
import { getWeddingEventConfig, getRequiredPhotoCount } from '@/lib/weddingEventsConfig';
import { getTermsText, getTermsTitle } from '@/lib/legalTerms';
import { getPhotoSlotLabel, normalizePhotoSlots } from '@/lib/photoSlotsConfig';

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
  const L = getRegistrationLabels(lang);

  const cachedService = useMemo(
    () => services.find((s) => s.id === serviceId) || null,
    [services, serviceId]
  );
  const [liveService, setLiveService] = useState<ServiceCategory | null>(null);
  const service = liveService && liveService.id === serviceId ? liveService : cachedService;
  const weddingConfig = useMemo(
    () => getWeddingEventConfig(service || serviceId),
    [service, serviceId]
  );
  const [pendingWeddingPayload, setPendingWeddingPayload] = useState<{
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
  } | null>(null);

  // CRITICAL PER-SERVICE SUBSCRIPTION PRICE: read strictly from services/{serviceId}
  const subscriptionPrice = getServiceRegistrationPrice(service);
  const isFree = subscriptionPrice === 0;
  const isCarRental = useMemo(
    () => isCarRentalService(service || serviceId),
    [service, serviceId]
  );
  const effectiveCarPhotoSlots = useMemo(() => {
    const custom = normalizePhotoSlots(service?.photoSlots);
    if (custom.length > 0) {
      return custom.map((s, idx) => ({
        key: `car_slot_${idx}`,
        label: getPhotoSlotLabel(s, lang) || s.labelEn,
        required: s.required,
      }));
    }
    return CAR_PHOTO_SLOTS.map((s) => ({ ...s, required: true }));
  }, [service?.photoSlots, lang]);
  const effectiveTempoPhotoSlots = useMemo(() => {
    const custom = normalizePhotoSlots(service?.photoSlots);
    if (custom.length > 0) {
      return custom.map((s, idx) => ({
        key: `tempo_slot_${idx}`,
        label: getPhotoSlotLabel(s, lang) || s.labelEn,
        required: s.required,
      }));
    }
    return TEMPO_PHOTO_SLOTS.map((s) => ({ ...s, required: true }));
  }, [service?.photoSlots, lang]);
  const isTempoRental = useMemo(
    () => !isCarRental && isTempoRentalService(service || serviceId),
    [isCarRental, service, serviceId]
  );
  const isHousekeeping = useMemo(
    () => !isCarRental && !isTempoRental && isHousekeepingService(service || serviceId),
    [isCarRental, isTempoRental, service, serviceId]
  );
  const isBabyCaregiver = useMemo(
    () =>
      !isCarRental &&
      !isTempoRental &&
      !isHousekeeping &&
      isBabyCaregiverService(service || serviceId),
    [isCarRental, isTempoRental, isHousekeeping, service, serviceId]
  );
  const isSeniorCaregiver = useMemo(
    () =>
      !isCarRental &&
      !isTempoRental &&
      !isHousekeeping &&
      !isBabyCaregiver &&
      isSeniorCaregiverService(service || serviceId),
    [isCarRental, isTempoRental, isHousekeeping, isBabyCaregiver, service, serviceId]
  );
  const isTrade = useMemo(
    () =>
      !isCarRental &&
      !isTempoRental &&
      !isHousekeeping &&
      !isBabyCaregiver &&
      !isSeniorCaregiver &&
      isTradeService(service || serviceId),
    [isCarRental, isTempoRental, isHousekeeping, isBabyCaregiver, isSeniorCaregiver, service, serviceId]
  );
  const isVehicleProfile = isCarRental || isTempoRental;
  const isCareProfile = isHousekeeping || isBabyCaregiver || isSeniorCaregiver;
  const hasTermsStep = isVehicleProfile || isCareProfile || isTrade;
  const hasExperienceField = isCarRental || isBabyCaregiver || isSeniorCaregiver || isTrade;
  const carRentalKeySet = useMemo(
    () => new Set(CAR_RENTAL_CANONICAL_FIELDS.map((f) => f.key)),
    []
  );
  const tempoRentalKeySet = useMemo(
    () => new Set(TEMPO_RENTAL_CANONICAL_FIELDS.map((f) => f.key)),
    []
  );
  const housekeepingKeySet = useMemo(
    () => new Set(HOUSEKEEPING_CANONICAL_FIELDS.map((f) => f.key)),
    []
  );
  const babyCaregiverKeySet = useMemo(
    () => new Set(BABY_CAREGIVER_CANONICAL_FIELDS.map((f) => f.key)),
    []
  );
  const seniorCaregiverKeySet = useMemo(
    () => new Set(SENIOR_CAREGIVER_CANONICAL_FIELDS.map((f) => f.key)),
    []
  );
  const tradeKeySet = useMemo(
    () => new Set(TRADE_SERVICE_CANONICAL_FIELDS.map((f) => f.key)),
    []
  );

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
  const [aadhaarPhoto, setAadhaarPhoto] = useState(userProfile?.aadhaarPhotoUrl || '');
  const [extraValues, setExtraValues] = useState<Record<string, unknown>>({});

  // Car Rental / Four Wheeler specific fields
  const [carBrandModel, setCarBrandModel] = useState('');
  const [seatingMode, setSeatingMode] = useState<string>('');
  const [seatingManual, setSeatingManual] = useState('');
  const [longestTrip, setLongestTrip] = useState('');
  const [serviceAreas, setServiceAreas] = useState('');
  const [outstationTravel, setOutstationTravel] = useState<boolean | null>(null);
  const [outsideMaharashtra, setOutsideMaharashtra] = useState<boolean | null>(null);
  const [carPhotos, setCarPhotos] = useState<string[]>(['', '', '', '']);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  // Tempo / Goods Transport & Shifting specific fields
  const [tempoVehicleType, setTempoVehicleType] = useState('');
  const [tempoVehicleTypeOther, setTempoVehicleTypeOther] = useState('');
  const [tempoBrandModel, setTempoBrandModel] = useState('');
  const [loadCapacity, setLoadCapacity] = useState('');
  const [vehicleSize, setVehicleSize] = useState('');
  const [localCityTransport, setLocalCityTransport] = useState<boolean | null>(null);
  const [outstationTransport, setOutstationTransport] = useState<boolean | null>(null);
  const [loadingUnloading, setLoadingUnloading] = useState<boolean | null>(null);
  const [houseShifting, setHouseShifting] = useState<boolean | null>(null);
  const [commercialGoods, setCommercialGoods] = useState<boolean | null>(null);
  const [tempoPhotos, setTempoPhotos] = useState<string[]>(['', '', '', '']);

  // Housekeeping specific fields
  const [hkGender, setHkGender] = useState('');
  const [hkAge, setHkAge] = useState('');
  const [hkWorkDetails, setHkWorkDetails] = useState<string[]>([]);
  const [hkWorkOther, setHkWorkOther] = useState('');

  // Baby Caregiver specific fields
  const [babyAgeGroups, setBabyAgeGroups] = useState<string[]>([]);
  const [workType, setWorkType] = useState('');

  // Trade / Skilled Service (15 services) specific fields
  const [tradePincode, setTradePincode] = useState('');
  const [tradePincodeInfo, setTradePincodeInfo] = useState<PincodeInfo | null>(null);
  const [tradePincodeLoading, setTradePincodeLoading] = useState(false);
  const [tradeCity, setTradeCity] = useState(
    selectedCity !== 'All Cities' ? selectedCity : userProfile?.city || ''
  );
  const [taluka, setTaluka] = useState('');
  const [village, setVillage] = useState('');
  const [area, setArea] = useState('');
  const [stateName, setStateName] = useState('Maharashtra');
  const [workDetailsText, setWorkDetailsText] = useState('');
  const [workingDaysPreset, setWorkingDaysPreset] = useState<string[]>([]);
  const requiredWorkPhotoCount = useMemo(
    () => getRequiredPhotoCount(service || serviceId || ''),
    [service, serviceId]
  );
  const dynamicWorkPhotoSlots = useMemo(
    () =>
      Array.from({ length: requiredWorkPhotoCount }, (_, i) => ({
        key: `work_photo_${i + 1}`,
        label: WORK_PHOTO_SLOTS[i]?.label || `Work Photo ${i + 1}`,
      })),
    [requiredWorkPhotoCount]
  );
  const [workPhotos, setWorkPhotos] = useState<string[]>(() =>
    Array.from({ length: requiredWorkPhotoCount }, () => '')
  );

  useEffect(() => {
    setWorkPhotos((prev) => {
      if (prev.length === requiredWorkPhotoCount) return prev;
      if (prev.length > requiredWorkPhotoCount) return prev.slice(0, requiredWorkPhotoCount);
      return [...prev, ...Array.from({ length: requiredWorkPhotoCount - prev.length }, () => '')];
    });
  }, [requiredWorkPhotoCount]);

  // Auto-fill City, Taluka, Village & State when a 6-digit pincode is entered
  const runTradePincodeLookup = async (raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (clean.length !== 6) return;
    setTradePincodeLoading(true);
    try {
      const info = await lookupIndianPincode(clean);
      setTradePincodeInfo(info);
      if (info) {
        if (info.district) setTradeCity(info.district);
        if (info.city) setTaluka(info.city);
        if (info.state) setStateName(info.state);
        if (info.villages.length > 0) setVillage(info.villages[0]);
      }
    } finally {
      setTradePincodeLoading(false);
    }
  };

  useEffect(() => {
    const clean = tradePincode.replace(/\D/g, '');
    if (clean.length !== 6) {
      setTradePincodeInfo(null);
      return;
    }
    void runTradePincodeLookup(clean);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tradePincode]);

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
    const waErr = getPhoneError(whatsapp, { required: isVehicleProfile, label: copy.register.whatsapp, lang });
    if (waErr) {
      setError(waErr);
      return false;
    }
    if (isCarRental) {
      if (!profilePhoto.trim()) {
        setError('Driver Profile Photo is required.');
        return false;
      }
      if (!experience.trim()) {
        setError('Driving Experience (Years) is required.');
        return false;
      }
      if (!carBrandModel.trim()) {
        setError('Car Brand & Model Name is required.');
        return false;
      }
      const resolvedSeating = seatingMode === 'manual' ? seatingManual.trim() : seatingMode;
      if (!resolvedSeating) {
        setError('Seating Capacity is required.');
        return false;
      }
      if (!longestTrip.trim()) {
        setError('Longest Trip Travelled (Destination / City Name) is required.');
        return false;
      }
      if (!address.trim()) {
        setError('Full Address is required.');
        return false;
      }
      if (!serviceAreas.trim()) {
        setError('Service Areas is required.');
        return false;
      }
      if (outstationTravel === null) {
        setError('Please select whether Outstation Travel is available (Yes / No).');
        return false;
      }
      if (outsideMaharashtra === null) {
        setError('Please select whether Outside Maharashtra Travel is available (Yes / No).');
        return false;
      }
      const missingPhotoIdx = effectiveCarPhotoSlots.findIndex(
        (slot, idx) => slot.required && !(carPhotos[idx] || '').trim()
      );
      if (missingPhotoIdx !== -1) {
        setError(`Please upload required car photo (${effectiveCarPhotoSlots[missingPhotoIdx].label} is missing).`);
        return false;
      }
      if (!termsAccepted) {
        setError('Please accept the Terms & Conditions to continue.');
        return false;
      }
    }
    if (isTempoRental) {
      if (!profilePhoto.trim()) {
        setError('Owner / Driver Profile Photo is required.');
        return false;
      }
      const resolvedVehType =
        tempoVehicleType === 'Other' ? tempoVehicleTypeOther.trim() : tempoVehicleType;
      if (!resolvedVehType) {
        setError('Vehicle Type is required.');
        return false;
      }
      if (!tempoBrandModel.trim()) {
        setError('Vehicle Brand & Model Name is required.');
        return false;
      }
      if (!loadCapacity.trim()) {
        setError('Load Capacity (KG / Ton) is required.');
        return false;
      }
      if (!vehicleSize) {
        setError('Vehicle Size (Small / Medium / Large) is required.');
        return false;
      }
      if (!address.trim()) {
        setError('Full Address is required.');
        return false;
      }
      if (!serviceAreas.trim()) {
        setError('Service Areas is required.');
        return false;
      }
      if (localCityTransport === null) {
        setError('Please select Local City Transport availability (Yes / No).');
        return false;
      }
      if (outstationTransport === null) {
        setError('Please select Outstation Transport availability (Yes / No).');
        return false;
      }
      if (loadingUnloading === null) {
        setError('Please select Loading & Unloading Service availability (Yes / No).');
        return false;
      }
      if (houseShifting === null) {
        setError('Please select House Shifting Service availability (Yes / No).');
        return false;
      }
      if (commercialGoods === null) {
        setError('Please select Shop & Commercial Goods Transport availability (Yes / No).');
        return false;
      }
      const missingTempoIdx = effectiveTempoPhotoSlots.findIndex(
        (slot, idx) => slot.required && !(tempoPhotos[idx] || '').trim()
      );
      if (missingTempoIdx !== -1) {
        setError(`Please upload required vehicle photo (${effectiveTempoPhotoSlots[missingTempoIdx].label} is missing).`);
        return false;
      }
      if (!termsAccepted) {
        setError('Please accept the Terms & Conditions to continue.');
        return false;
      }
    }
    if (isHousekeeping) {
      if (!profilePhoto.trim()) {
        setError('Profile Photo is required.');
        return false;
      }
      if (!hkGender) {
        setError('Please select Gender.');
        return false;
      }
      const parsedAge = Number(hkAge);
      if (!hkAge.trim() || !Number.isFinite(parsedAge) || parsedAge < 18 || parsedAge > 90) {
        setError('Please enter a valid Age (18–90).');
        return false;
      }
      if (hkWorkDetails.length === 0) {
        setError('Please select at least one work detail.');
        return false;
      }
      if (hkWorkDetails.includes('Other') && !hkWorkOther.trim()) {
        setError('Please specify the "Other" work detail.');
        return false;
      }
      if (!serviceAreas.trim()) {
        setError('Service Areas is required.');
        return false;
      }
      if (!address.trim()) {
        setError('Full Address is required.');
        return false;
      }
      if (!termsAccepted) {
        setError('Please accept the Terms & Conditions to continue.');
        return false;
      }
    }
    if (isBabyCaregiver) {
      if (!profilePhoto.trim()) {
        setError('Profile Photo is required.');
        return false;
      }
      if (!hkGender) {
        setError('Please select Gender.');
        return false;
      }
      const parsedAge = Number(hkAge);
      if (!hkAge.trim() || !Number.isFinite(parsedAge) || parsedAge < 18 || parsedAge > 90) {
        setError('Please enter a valid Age (18–90).');
        return false;
      }
      if (!experience.trim()) {
        setError('Work Experience (Years) is required.');
        return false;
      }
      if (hkWorkDetails.length === 0) {
        setError('Please select at least one work detail.');
        return false;
      }
      if (hkWorkDetails.includes('Other') && !hkWorkOther.trim()) {
        setError('Please specify the "Other" work detail.');
        return false;
      }
      if (babyAgeGroups.length === 0) {
        setError('Please select at least one Age Group of Babies.');
        return false;
      }
      if (!workType) {
        setError('Please select Work Type (Full-Time / Part-Time).');
        return false;
      }
      if (!serviceAreas.trim()) {
        setError('Service Areas is required.');
        return false;
      }
      if (!address.trim()) {
        setError('Full Address is required.');
        return false;
      }
      if (!termsAccepted) {
        setError('Please accept the Terms & Conditions to continue.');
        return false;
      }
    }
    if (isSeniorCaregiver) {
      if (!profilePhoto.trim()) {
        setError('Profile Photo is required.');
        return false;
      }
      if (!hkGender) {
        setError('Please select Gender.');
        return false;
      }
      const parsedAge = Number(hkAge);
      if (!hkAge.trim() || !Number.isFinite(parsedAge) || parsedAge < 18 || parsedAge > 90) {
        setError('Please enter a valid Age (18–90).');
        return false;
      }
      if (!experience.trim()) {
        setError('Work Experience (Years) is required.');
        return false;
      }
      if (hkWorkDetails.length === 0) {
        setError('Please select at least one work detail.');
        return false;
      }
      if (hkWorkDetails.includes('Other') && !hkWorkOther.trim()) {
        setError('Please specify the "Other" work detail.');
        return false;
      }
      if (!workType) {
        setError('Please select Work Type (Full-Time / Part-Time / 24-Hour Care).');
        return false;
      }
      if (!serviceAreas.trim()) {
        setError('Service Areas is required.');
        return false;
      }
      if (!address.trim()) {
        setError('Full Address is required.');
        return false;
      }
      if (!termsAccepted) {
        setError('Please accept the Terms & Conditions to continue.');
        return false;
      }
    }
    if (isTrade) {
      if (!profilePhoto.trim()) {
        setError('Profile Photo is required.');
        return false;
      }
      if (!address.trim()) {
        setError('Address is required.');
        return false;
      }
      if (!tradeCity.trim()) {
        setError('City is required.');
        return false;
      }
      if (!taluka.trim()) {
        setError('Taluka is required.');
        return false;
      }
      if (!village.trim()) {
        setError('Village is required.');
        return false;
      }
      if (!area.trim()) {
        setError('Area is required.');
        return false;
      }
      if (!stateName.trim()) {
        setError('State is required.');
        return false;
      }
      if (!serviceAreas.trim()) {
        setError('Service Areas is required.');
        return false;
      }
      if (!workDetailsText.trim()) {
        setError('Work Details is required.');
        return false;
      }
      if (!experience.trim()) {
        setError('Work Experience is required.');
        return false;
      }
      if (!workTime.trim()) {
        setError('Working Hours is required.');
        return false;
      }
      if (workingDaysPreset.length === 0) {
        setError('Please select at least one Working Day.');
        return false;
      }
      const missingWorkIdx = workPhotos.findIndex((p) => !p.trim());
      if (missingWorkIdx !== -1) {
        setError(
          `Please upload all ${requiredWorkPhotoCount} work photos (${dynamicWorkPhotoSlots[missingWorkIdx]?.label || `Photo ${missingWorkIdx + 1}`} is missing).`
        );
        return false;
      }
      if (!termsAccepted) {
        setError('Please accept the Terms & Conditions to continue.');
        return false;
      }
    }
    for (const f of fields) {
      const key = f.fieldKey || f.key || f.id;
      if (isCarRental && carRentalKeySet.has(key)) continue;
      if (isTempoRental && tempoRentalKeySet.has(key)) continue;
      if (isHousekeeping && housekeepingKeySet.has(key)) continue;
      if (isBabyCaregiver && babyCaregiverKeySet.has(key)) continue;
      if (isSeniorCaregiver && seniorCaregiverKeySet.has(key)) continue;
      if (isTrade && tradeKeySet.has(key)) continue;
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
    const aadhaarFieldVal = Object.entries(extraValues).find(
      ([k, v]) => /aadhaar|aadhar/i.test(k) && String(v || '').trim()
    )?.[1];
    if (!aadhaarPhoto.trim() && !String(aadhaarFieldVal || '').trim()) {
      setError(
        lang === 'mr'
          ? 'आधार कार्ड फोटो अपलोड करणे अनिवार्य आहे.'
          : lang === 'hi'
          ? 'आधार कार्ड फोटो अपलोड करना अनिवार्य है।'
          : 'Aadhaar Card photo is required for all services.'
      );
      return false;
    }
    return true;
  };

  const finalizeRegistration = async (paymentId?: string, paymentMethod?: string) => {
    if (!authUser || !service) return;
    setSubmitting(true);
    setError(null);
    try {
      const resolvedSeating =
        seatingMode === 'manual' ? seatingManual.trim() : seatingMode;
      const resolvedVehType =
        tempoVehicleType === 'Other' ? tempoVehicleTypeOther.trim() : tempoVehicleType;
      const mergedExtraFields: Record<string, unknown> = {
        ...extraValues,
        ...(isCarRental
          ? {
              driving_experience_years: experience.trim(),
              car_brand_model: carBrandModel.trim(),
              seating_capacity: resolvedSeating,
              longest_trip_travelled: longestTrip.trim(),
              service_areas: serviceAreas.trim(),
              outstation_travel_available: Boolean(outstationTravel),
              outside_maharashtra_travel: Boolean(outsideMaharashtra),
              car_photos: carPhotos.filter(Boolean),
              terms_accepted: termsAccepted,
              verification_status: 'pending',
              profile_status: 'active',
            }
          : {}),
        ...(isTempoRental
          ? {
              vehicle_type: resolvedVehType,
              vehicle_brand_model: tempoBrandModel.trim(),
              load_capacity: loadCapacity.trim(),
              vehicle_size: vehicleSize,
              service_areas: serviceAreas.trim(),
              local_city_transport: Boolean(localCityTransport),
              outstation_transport: Boolean(outstationTransport),
              loading_unloading_service: Boolean(loadingUnloading),
              house_shifting_service: Boolean(houseShifting),
              commercial_goods_transport: Boolean(commercialGoods),
              vehicle_photos: tempoPhotos.filter(Boolean),
              terms_accepted: termsAccepted,
              verification_status: 'pending',
              profile_status: 'active',
            }
          : {}),
        ...(isHousekeeping
          ? {
              gender: hkGender,
              age: hkAge.trim(),
              work_details: hkWorkDetails,
              ...(hkWorkDetails.includes('Other') && hkWorkOther.trim()
                ? { work_details_other: hkWorkOther.trim() }
                : {}),
              service_areas: serviceAreas.trim(),
              terms_accepted: termsAccepted,
              profile_status: 'active',
            }
          : {}),
        ...(isBabyCaregiver
          ? {
              gender: hkGender,
              age: hkAge.trim(),
              work_experience_years: experience.trim(),
              work_details: hkWorkDetails,
              ...(hkWorkDetails.includes('Other') && hkWorkOther.trim()
                ? { work_details_other: hkWorkOther.trim() }
                : {}),
              baby_age_group: babyAgeGroups,
              work_type: workType,
              service_areas: serviceAreas.trim(),
              terms_accepted: termsAccepted,
              profile_status: 'active',
            }
          : {}),
        ...(isSeniorCaregiver
          ? {
              gender: hkGender,
              age: hkAge.trim(),
              work_experience_years: experience.trim(),
              work_details: hkWorkDetails,
              ...(hkWorkDetails.includes('Other') && hkWorkOther.trim()
                ? { work_details_other: hkWorkOther.trim() }
                : {}),
              work_type: workType,
              service_areas: serviceAreas.trim(),
              terms_accepted: termsAccepted,
              profile_status: 'active',
            }
          : {}),
        ...(isTrade
          ? {
              ...(tradePincode.replace(/\D/g, '').length === 6
                ? { pincode: tradePincode.replace(/\D/g, '') }
                : {}),
              city: tradeCity.trim(),
              taluka: taluka.trim(),
              village: village.trim(),
              area: area.trim(),
              state: stateName.trim(),
              service_areas: serviceAreas.trim(),
              work_details: workDetailsText.trim(),
              work_experience: experience.trim(),
              working_hours: workTime.trim(),
              working_days: workingDaysPreset.join(', '),
              work_photos: workPhotos.filter(Boolean),
              terms_accepted: termsAccepted,
              verification_status: 'pending',
              profile_status: 'active',
            }
          : {}),
      };
      const resolvedAadhaar =
        aadhaarPhoto.trim() ||
        String(
          Object.entries(extraValues).find(
            ([k, v]) => /aadhaar|aadhar/i.test(k) && String(v || '').trim()
          )?.[1] || ''
        ).trim();
      await registerServiceProvider({
        userId: authUser.uid,
        service,
        subscriptionAmount: isFree ? 0 : subscriptionPrice,
        razorpayPaymentId: paymentId,
        paymentMethod,
        shopName:
          shopName.trim() ||
          (isCarRental ? carBrandModel.trim() : isTempoRental ? tempoBrandModel.trim() : fullName.trim()) ||
          fullName.trim(),
        fullName: fullName.trim(),
        phone,
        whatsapp: whatsapp || phone,
        districtId,
        address,
        workTime,
        experience,
        profilePhotoPath: profilePhoto,
        aadhaarPhotoUrl: resolvedAadhaar,
        shopPhotoPath:
          shopPhoto ||
          (isCarRental
            ? carPhotos[0] || ''
            : isTempoRental
            ? tempoPhotos[0] || ''
            : isTrade
            ? workPhotos[0] || ''
            : ''),
        ...(isCarRental
          ? {
              carPhotoUrls: carPhotos.filter(Boolean),
              carBrandModel: carBrandModel.trim(),
              seatingCapacity: resolvedSeating,
              drivingExperienceYears: experience.trim(),
              longestTripTravelled: longestTrip.trim(),
              serviceAreas: serviceAreas.trim(),
              outstationTravelAvailable: Boolean(outstationTravel),
              outsideMaharashtraTravel: Boolean(outsideMaharashtra),
              termsAccepted,
            }
          : {}),
        ...(isTempoRental
          ? {
              vehiclePhotoUrls: tempoPhotos.filter(Boolean),
              vehicleType: resolvedVehType,
              vehicleBrandModel: tempoBrandModel.trim(),
              loadCapacity: loadCapacity.trim(),
              vehicleSize,
              serviceAreas: serviceAreas.trim(),
              localCityTransport: Boolean(localCityTransport),
              outstationTransport: Boolean(outstationTransport),
              loadingUnloadingService: Boolean(loadingUnloading),
              houseShiftingService: Boolean(houseShifting),
              commercialGoodsTransport: Boolean(commercialGoods),
              termsAccepted,
            }
          : {}),
        ...(isHousekeeping
          ? {
              gender: hkGender,
              age: hkAge.trim(),
              workDetails: hkWorkDetails,
              ...(hkWorkDetails.includes('Other') && hkWorkOther.trim()
                ? { workDetailsOther: hkWorkOther.trim() }
                : {}),
              serviceAreas: serviceAreas.trim(),
              termsAccepted,
            }
          : {}),
        ...(isBabyCaregiver
          ? {
              gender: hkGender,
              age: hkAge.trim(),
              drivingExperienceYears: experience.trim(),
              workDetails: hkWorkDetails,
              ...(hkWorkDetails.includes('Other') && hkWorkOther.trim()
                ? { workDetailsOther: hkWorkOther.trim() }
                : {}),
              babyAgeGroup: babyAgeGroups,
              workType,
              serviceAreas: serviceAreas.trim(),
              termsAccepted,
            }
          : {}),
        ...(isSeniorCaregiver
          ? {
              gender: hkGender,
              age: hkAge.trim(),
              drivingExperienceYears: experience.trim(),
              workDetails: hkWorkDetails,
              ...(hkWorkDetails.includes('Other') && hkWorkOther.trim()
                ? { workDetailsOther: hkWorkOther.trim() }
                : {}),
              workType,
              serviceAreas: serviceAreas.trim(),
              termsAccepted,
            }
          : {}),
        ...(isTrade
          ? {
              workPhotoUrls: workPhotos.filter(Boolean),
              city: tradeCity.trim(),
              taluka: taluka.trim(),
              village: village.trim(),
              area: area.trim(),
              state: stateName.trim(),
              serviceAreas: serviceAreas.trim(),
              workDetailsText: workDetailsText.trim(),
              workingDays: workingDaysPreset.join(', '),
              termsAccepted,
            }
          : {}),
        extraFields: {
          ...mergedExtraFields,
          aadhaar_card: resolvedAadhaar,
        },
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
    <div className="w-full max-w-5xl mx-auto pt-2 pb-10 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/join-service"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--app-surface)] border border-[var(--app-border)] text-xs font-semibold text-[var(--app-muted)] hover:text-[var(--app-heading)] hover:border-[#ee6244]/40 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {copy.register.backCategories}
        </Link>
      </div>

      {/* Service Header + CRITICAL Per-Service Plan Card */}
      <div className="app-hero-banner rounded-[24px] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 shadow-[0_18px_40px_-18px_rgba(61,14,49,0.45)]">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/75">
            {copy.register.badge}
          </p>
          <h1 className="app-editorial font-bold text-2xl sm:text-3xl text-white">
            {service ? getServiceDisplayName(service, lang) : copy.common.loading}
          </h1>
        </div>

        {isFree ? (
          <div className="px-5 py-3 rounded-2xl bg-[#e3efe0] border border-[#c5dfc0] text-[#255320] text-center">
            <span className="block font-heading font-extrabold text-xl leading-none">
              {copy.home.freeBadge}
            </span>
            <span className="block text-[10px] font-bold uppercase mt-1">
              {copy.register.noCheckoutNeeded}
            </span>
          </div>
        ) : (
          <div className="px-5 py-3 rounded-2xl bg-white/14 border border-white/25 text-white text-right backdrop-blur-sm">
            <span className="block font-heading font-extrabold text-2xl leading-none">
              {formatINR(subscriptionPrice)}
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-white/80 mt-1">
              {isTrade ? L.shopSetupFee : hasTermsStep ? L.subscriptionFee : copy.register.perServicePlan}
            </span>
          </div>
        )}
      </div>

      {weddingConfig && service ? (
        <WeddingEventForm
          config={weddingConfig}
          service={service}
          subscriptionPrice={subscriptionPrice}
          isFree={isFree}
          submitting={submitting}
          onValidatedSubmit={(payload) => {
            if (!authUser) {
              pushToast(copy.register.signInFirst, 'info');
              navigate('/login');
              return;
            }
            if (isFree) {
              setSubmitting(true);
              registerServiceProvider({
                userId: authUser.uid,
                service,
                subscriptionAmount: 0,
                shopName: payload.shopName,
                fullName: payload.fullName,
                phone: payload.phone,
                whatsapp: payload.whatsapp,
                districtId: payload.districtId,
                address: payload.address,
                workTime: '',
                experience: payload.experience,
                profilePhotoPath: payload.profilePhotoPath,
                shopPhotoPath: payload.shopPhotoPath,
                aadhaarPhotoUrl: payload.aadhaarPhotoUrl,
                termsAccepted: Boolean(payload.extraFields.terms_accepted),
                extraFields: payload.extraFields,
              })
                .then(() => {
                  if (userProfile) {
                    setUserProfile({
                      ...userProfile,
                      role: 'service',
                      serviceCategoryId: service.id,
                      shopName: payload.shopName,
                      isPaid: true,
                      paymentStatus: 'free',
                      profilePhotoPath: payload.profilePhotoPath || userProfile.profilePhotoPath,
                      shopPhotoPath: payload.shopPhotoPath || userProfile.shopPhotoPath,
                    });
                  }
                  pushToast(copy.register.submitSuccess, 'success');
                  navigate('/profile');
                })
                .catch((err) => {
                  setError(err instanceof Error ? err.message : copy.register.registrationError);
                })
                .finally(() => setSubmitting(false));
            } else {
              setPendingWeddingPayload(payload);
              setCheckoutOpen(true);
            }
          }}
        />
      ) : (
      <form onSubmit={handleSubmit} className="app-card rounded-[24px] p-5 sm:p-8 space-y-6">
        <div className="space-y-4">
          <h2 className="font-heading font-bold text-sm text-[var(--app-heading)] pb-2 border-b border-[var(--app-border)]">
            {L.basicContact}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className={isTrade || isCareProfile ? 'space-y-1.5 sm:col-span-2' : 'space-y-1.5'}>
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

            {!isTrade && !isCareProfile && (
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
            )}

            <PhoneInput label={copy.register.phone} value={phone} onChange={setPhone} required />
            <PhoneInput
              label={copy.register.whatsapp}
              value={whatsapp}
              onChange={setWhatsapp}
              required={isVehicleProfile}
            />

            {!isTrade && (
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
            )}

          <div className="space-y-1.5">
            <label htmlFor="reg-time" className="block text-xs font-semibold text-[var(--app-heading)]">
              {copy.register.workingHours}{' '}
              {isTrade && <span className="text-[#ee6244]">*</span>}
            </label>
            <input
              id="reg-time"
              type="text"
              required={isTrade}
              value={workTime}
              onChange={(e) => setWorkTime(e.target.value)}
              placeholder={copy.register.workingHoursPlaceholder}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-exp" className="block text-xs font-semibold text-[var(--app-heading)]">
              {isCarRental
                ? L.drivingExpYears
                : isBabyCaregiver || isSeniorCaregiver
                ? L.workExpYears
                : isTrade
                ? L.workExperience
                : copy.register.experience}{' '}
              {hasExperienceField && <span className="text-[#ee6244]">*</span>}
            </label>
            <input
              id="reg-exp"
              type={hasExperienceField && !isTrade ? 'number' : 'text'}
              min={hasExperienceField && !isTrade ? 0 : undefined}
              required={hasExperienceField}
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder={
                isTrade
                  ? 'e.g. 5 Years'
                  : hasExperienceField
                  ? 'e.g. 5'
                  : copy.register.experiencePlaceholder
              }
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            />
          </div>

          <div className={isTrade ? 'space-y-1.5 sm:col-span-2' : 'space-y-1.5'}>
            <label htmlFor="reg-addr" className="block text-xs font-semibold text-[var(--app-heading)]">
              {hasTermsStep ? L.fullAddress : copy.register.address}{' '}
              {hasTermsStep && <span className="text-[#ee6244]">*</span>}
            </label>
            <input
              id="reg-addr"
              type="text"
              required={hasTermsStep}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={copy.register.addressPlaceholder}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            />
          </div>
          </div>
        </div>

        {/* Dedicated Four Wheeler Rental / Car Rental Profile Details */}
        {isCarRental && (
          <div className="space-y-4 pt-3 border-t border-[var(--app-border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading font-bold text-sm text-[var(--app-heading)]">
                {L.carRentalSection}
              </h2>
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide">
                <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-700 dark:text-amber-300">
                  {L.verificationPending}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[var(--app-sage-bg)] border border-[var(--app-sage-border)] text-[var(--app-sage)]">
                  {L.profileActive}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="car-brand-model" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.carBrandModel} <span className="text-[#ee6244]">*</span>
                </label>
                <input
                  id="car-brand-model"
                  type="text"
                  required
                  value={carBrandModel}
                  onChange={(e) => setCarBrandModel(e.target.value)}
                  placeholder="e.g. Maruti Ertiga ZXi / Toyota Innova Crysta"
                  className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <label className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.seatingCapacity} <span className="text-[#ee6244]">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {SEATING_CAPACITY_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSeatingMode(opt)}
                      className={`px-3.5 py-2 rounded-full border text-xs font-bold transition-colors ${
                        seatingMode === opt
                          ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                          : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)] hover:border-[#ee6244]/50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSeatingMode('manual')}
                    className={`px-3.5 py-2 rounded-full border text-xs font-bold transition-colors ${
                      seatingMode === 'manual'
                        ? 'bg-[#ee6244] border-[#ee6244] text-white'
                        : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)] hover:border-[#ee6244]/50'
                    }`}
                  >
                    {L.manualEntry}
                  </button>
                </div>
                {seatingMode === 'manual' && (
                  <input
                    type="text"
                    required
                    value={seatingManual}
                    onChange={(e) => setSeatingManual(e.target.value)}
                    placeholder="Enter seating capacity (e.g. 9 Seater, 12 Seater)"
                    className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium mt-1"
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="car-longest-trip" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.longestTrip} <span className="text-[#ee6244]">*</span>
                </label>
                <input
                  id="car-longest-trip"
                  type="text"
                  required
                  value={longestTrip}
                  onChange={(e) => setLongestTrip(e.target.value)}
                  placeholder="e.g. Goa, Mumbai, Shirdi, Tirupati"
                  className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="car-service-areas" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.serviceAreas} <span className="text-[#ee6244]">*</span>
                </label>
                <input
                  id="car-service-areas"
                  type="text"
                  required
                  value={serviceAreas}
                  onChange={(e) => setServiceAreas(e.target.value)}
                  placeholder="e.g. Sangli, Miraj, Kupwad, Kolhapur"
                  className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.outstationTravel} <span className="text-[#ee6244]">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: L.yes, value: true },
                    { label: L.no, value: false },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setOutstationTravel(opt.value)}
                      className={`py-2.5 rounded-[12px] border text-xs font-bold transition-colors ${
                        outstationTravel === opt.value
                          ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                          : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.outsideMaharashtra} <span className="text-[#ee6244]">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: L.yes, value: true },
                    { label: L.no, value: false },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setOutsideMaharashtra(opt.value)}
                      className={`py-2.5 rounded-[12px] border text-xs font-bold transition-colors ${
                        outsideMaharashtra === opt.value
                          ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                          : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4 Car Photo Slots */}
            <div className="space-y-2.5 pt-2">
              <p className="text-xs font-semibold text-[var(--app-heading)]">
                {L.carPhotos4} <span className="text-[#ee6244]">*</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {effectiveCarPhotoSlots.map((slot, idx) => (
                  <ImageUploadField
                    key={slot.key}
                    label={`${slot.label}${slot.required ? ' *' : ''}`}
                    required={slot.required}
                    value={carPhotos[idx] || ''}
                    onChange={(url) =>
                      setCarPhotos((prev) => {
                        const next = [...prev];
                        next[idx] = url;
                        return next;
                      })
                    }
                    aspectClass="h-32"
                    uploadFolder="provider"
                    uploadLabel="vehicle_photo"
                    categoryId={serviceId}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Dedicated Tempo — Goods Transport & Shifting Profile Details */}
        {isTempoRental && (
          <div className="space-y-4 pt-3 border-t border-[var(--app-border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading font-bold text-sm text-[var(--app-heading)]">
                {L.tempoSection}
              </h2>
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide">
                <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-700 dark:text-amber-300">
                  {L.verificationPending}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[var(--app-sage-bg)] border border-[var(--app-sage-border)] text-[var(--app-sage)]">
                  {L.profileActive}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Vehicle Type */}
              <div className="space-y-2 sm:col-span-2">
                <label className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.vehicleType} <span className="text-[#ee6244]">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {TEMPO_VEHICLE_TYPE_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setTempoVehicleType(opt)}
                      className={`px-3.5 py-2 rounded-full border text-xs font-bold transition-colors ${
                        tempoVehicleType === opt
                          ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                          : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)] hover:border-[#ee6244]/50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {tempoVehicleType === 'Other' && (
                  <input
                    type="text"
                    required
                    value={tempoVehicleTypeOther}
                    onChange={(e) => setTempoVehicleTypeOther(e.target.value)}
                    placeholder="Specify vehicle type"
                    className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium mt-1"
                  />
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="tempo-brand-model" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.vehicleBrandModel} <span className="text-[#ee6244]">*</span>
                </label>
                <input
                  id="tempo-brand-model"
                  type="text"
                  required
                  value={tempoBrandModel}
                  onChange={(e) => setTempoBrandModel(e.target.value)}
                  placeholder="e.g. Tata Ace Gold / Mahindra Bolero Pickup"
                  className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="tempo-load-capacity" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.loadCapacity} <span className="text-[#ee6244]">*</span>
                </label>
                <input
                  id="tempo-load-capacity"
                  type="text"
                  required
                  value={loadCapacity}
                  onChange={(e) => setLoadCapacity(e.target.value)}
                  placeholder="e.g. 1000 KG / 1.5 Ton"
                  className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.vehicleSize} <span className="text-[#ee6244]">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {TEMPO_VEHICLE_SIZE_OPTIONS.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setVehicleSize(sz)}
                      className={`py-2.5 rounded-[12px] border text-xs font-bold transition-colors ${
                        vehicleSize === sz
                          ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                          : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="tempo-service-areas" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.serviceAreas} <span className="text-[#ee6244]">*</span>
                </label>
                <input
                  id="tempo-service-areas"
                  type="text"
                  required
                  value={serviceAreas}
                  onChange={(e) => setServiceAreas(e.target.value)}
                  placeholder="e.g. Sangli, Miraj, Kupwad, Kolhapur"
                  className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                />
              </div>

              {[
                { label: L.localCityTransport, val: localCityTransport, set: setLocalCityTransport },
                { label: L.outstationTransport, val: outstationTransport, set: setOutstationTransport },
                { label: L.loadingUnloading, val: loadingUnloading, set: setLoadingUnloading },
                { label: L.houseShifting, val: houseShifting, set: setHouseShifting },
                { label: L.commercialGoods, val: commercialGoods, set: setCommercialGoods },
              ].map((item) => (
                <div key={item.label} className="space-y-2">
                  <label className="block text-xs font-semibold text-[var(--app-heading)]">
                    {item.label} <span className="text-[#ee6244]">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: 'Yes', value: true },
                      { label: 'No', value: false },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => item.set(opt.value)}
                        className={`py-2.5 rounded-[12px] border text-xs font-bold transition-colors ${
                          item.val === opt.value
                            ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                            : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* 4 Vehicle Photo Slots */}
            <div className="space-y-2.5 pt-2">
              <p className="text-xs font-semibold text-[var(--app-heading)]">
                {L.vehiclePhotos4} <span className="text-[#ee6244]">*</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {effectiveTempoPhotoSlots.map((slot, idx) => (
                  <ImageUploadField
                    key={slot.key}
                    label={`${slot.label}${slot.required ? ' *' : ''}`}
                    required={slot.required}
                    value={tempoPhotos[idx] || ''}
                    onChange={(url) =>
                      setTempoPhotos((prev) => {
                        const next = [...prev];
                        next[idx] = url;
                        return next;
                      })
                    }
                    aspectClass="h-32"
                    uploadFolder="provider"
                    uploadLabel="vehicle_photo"
                    categoryId={serviceId}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Dedicated Housekeeping / Baby Caregiver Service Profile Details */}
        {isCareProfile && (
          <div className="space-y-4 pt-3 border-t border-[var(--app-border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading font-bold text-sm text-[var(--app-heading)]">
                {isBabyCaregiver
                  ? L.babyCareSection
                  : isSeniorCaregiver
                  ? L.seniorCareSection
                  : L.housekeepingSection}
              </h2>
              <span className="px-2.5 py-1 rounded-full bg-[var(--app-sage-bg)] border border-[var(--app-sage-border)] text-[var(--app-sage)] text-[10px] font-bold uppercase tracking-wide">
                {L.profileActive}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Gender */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.gender} <span className="text-[#ee6244]">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {GENDER_OPTIONS.map((g) => (
                    <button
                      key={g.en}
                      type="button"
                      onClick={() => setHkGender(g.en)}
                      className={`py-2.5 rounded-[12px] border text-xs font-bold transition-colors ${
                        hkGender === g.en
                          ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                          : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)]'
                      }`}
                    >
                      {lang === 'mr' ? g.mr : g.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* Age */}
              <div className="space-y-1.5">
                <label htmlFor="hk-age" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.age} <span className="text-[#ee6244]">*</span>
                </label>
                <input
                  id="hk-age"
                  type="number"
                  min={18}
                  max={90}
                  required
                  value={hkAge}
                  onChange={(e) => setHkAge(e.target.value)}
                  placeholder="e.g. 28"
                  className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                />
              </div>

              {/* Work Details (Multiple Selection with Tick Marks) */}
              <div className="space-y-2 sm:col-span-2">
                <label className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.workDetailsMulti} <span className="text-[#ee6244]">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(isBabyCaregiver
                    ? BABY_CARE_WORK_OPTIONS
                    : isSeniorCaregiver
                    ? SENIOR_CARE_WORK_OPTIONS
                    : HOUSEKEEPING_WORK_OPTIONS
                  ).map((opt) => {
                      const checked = hkWorkDetails.includes(opt.en);
                      return (
                        <label
                          key={opt.key}
                          className={`flex items-center gap-2.5 p-3 rounded-[12px] border text-xs font-semibold cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#3d0e31]/10 dark:bg-[#3d0e31]/40 border-[#3d0e31] text-[var(--app-heading)]'
                              : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)] hover:border-[#ee6244]/40'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setHkWorkDetails((prev) =>
                                prev.includes(opt.en)
                                  ? prev.filter((item) => item !== opt.en)
                                  : [...prev, opt.en]
                              )
                            }
                            className="w-4 h-4 accent-[#ee6244] shrink-0"
                          />
                          <span>
                            {opt.en}{' '}
                            <span className="text-[var(--app-muted)] font-normal">({opt.mr})</span>
                          </span>
                        </label>
                      );
                    }
                  )}
                </div>
                {hkWorkDetails.includes('Other') && (
                  <input
                    type="text"
                    required
                    value={hkWorkOther}
                    onChange={(e) => setHkWorkOther(e.target.value)}
                    placeholder="Please specify other work detail"
                    className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium mt-1"
                  />
                )}
              </div>

              {/* Baby Caregiver: Age Group of Babies & Work Type */}
              {isBabyCaregiver && (
                <>
                  <div className="space-y-2 sm:col-span-2">
                    <label className="block text-xs font-semibold text-[var(--app-heading)]">
                      {L.babyAgeGroup} <span className="text-[#ee6244]">*</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {BABY_AGE_GROUP_OPTIONS.map((grp) => {
                        const active = babyAgeGroups.includes(grp.en);
                        return (
                          <button
                            key={grp.en}
                            type="button"
                            onClick={() =>
                              setBabyAgeGroups((prev) =>
                                prev.includes(grp.en)
                                  ? prev.filter((item) => item !== grp.en)
                                  : [...prev, grp.en]
                              )
                            }
                            className={`px-3.5 py-2 rounded-full border text-xs font-bold transition-colors ${
                              active
                                ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                                : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)] hover:border-[#ee6244]/50'
                            }`}
                          >
                            {active ? '✓ ' : ''}
                            {lang === 'mr' ? grp.mr : grp.en}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 sm:col-span-2">
                    <label className="block text-xs font-semibold text-[var(--app-heading)]">
                      {L.workType} <span className="text-[#ee6244]">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {CAREGIVER_WORK_TYPE_OPTIONS.map((wt) => (
                        <button
                          key={wt.en}
                          type="button"
                          onClick={() => setWorkType(wt.en)}
                          className={`py-2.5 rounded-[12px] border text-xs font-bold transition-colors ${
                            workType === wt.en
                              ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                              : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)]'
                          }`}
                        >
                          {lang === 'mr' ? wt.mr : wt.en}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Senior & Patient Caregiver: Work Type */}
              {isSeniorCaregiver && (
                <div className="space-y-2 sm:col-span-2">
                  <label className="block text-xs font-semibold text-[var(--app-heading)]">
                    {L.workType} <span className="text-[#ee6244]">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {SENIOR_CARE_WORK_TYPE_OPTIONS.map((wt) => (
                      <button
                        key={wt.en}
                        type="button"
                        onClick={() => setWorkType(wt.en)}
                        className={`py-2.5 rounded-[12px] border text-xs font-bold transition-colors ${
                          workType === wt.en
                            ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                            : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)]'
                        }`}
                      >
                        {lang === 'mr' ? wt.mr : wt.en}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Service Areas */}
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="hk-service-areas" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.serviceAreas} <span className="text-[#ee6244]">*</span>
                </label>
                <input
                  id="hk-service-areas"
                  type="text"
                  required
                  value={serviceAreas}
                  onChange={(e) => setServiceAreas(e.target.value)}
                  placeholder="e.g. Sangli, Miraj, Kupwad"
                  className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                />
              </div>
            </div>
          </div>
        )}

        {/* Dedicated Trade / Skilled Service (15 Services) Profile Details */}
        {isTrade && (
          <div className="space-y-4 pt-3 border-t border-[var(--app-border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading font-bold text-sm text-[var(--app-heading)]">
                {L.tradeSection}
              </h2>
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide">
                <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-700 dark:text-amber-300">
                  {L.verificationPending}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[var(--app-sage-bg)] border border-[var(--app-sage-border)] text-[var(--app-sage)]">
                  {L.profileActivityActive}
                </span>
              </div>
            </div>

            {/* Pincode Auto-fill */}
            <div className="space-y-2">
              <label htmlFor="trade-pincode" className="block text-xs font-semibold text-[var(--app-heading)]">
                Pincode (Auto-fills City, Taluka, Village &amp; State)
              </label>
              <div className="relative flex items-center">
                <MapPin className="w-4 h-4 text-[#ee6244] absolute left-3.5 pointer-events-none" />
                <input
                  id="trade-pincode"
                  type="tel"
                  inputMode="numeric"
                  maxLength={6}
                  value={tradePincode}
                  onChange={(e) => setTradePincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit pincode (e.g. 416416)"
                  className="app-input w-full min-h-[44px] pl-10 pr-10 text-sm font-medium"
                />
                <button
                  type="button"
                  onClick={() => void runTradePincodeLookup(tradePincode)}
                  disabled={tradePincodeLoading || tradePincode.replace(/\D/g, '').length !== 6}
                  aria-label="Lookup pincode"
                  className="absolute right-2.5 p-1.5 rounded-full text-[#3d0e31] dark:text-[#f06343] hover:bg-[var(--app-soft)] disabled:opacity-40"
                >
                  {tradePincodeLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                </button>
              </div>
              {tradePincodeInfo && (
                <div className="px-3.5 py-2.5 rounded-2xl bg-[#efeaf0] dark:bg-[#5d1d4a]/25 border border-[#dfd5e1] dark:border-white/10 space-y-1.5 text-xs">
                  <p className="font-bold text-[#3d0e31] dark:text-white">
                    {tradePincodeInfo.displayLabel} ({tradePincodeInfo.pincode})
                  </p>
                  {tradePincodeInfo.villages.length > 1 && (
                    <div className="flex flex-wrap gap-1.5">
                      {tradePincodeInfo.villages.map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setVillage(v)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                            village === v
                              ? 'bg-[#3d0e31] border-[#3d0e31] text-white dark:bg-[#ee6244] dark:border-[#ee6244]'
                              : 'bg-white/85 dark:bg-white/10 border-[#dfd5e1] dark:border-white/15 text-[#3d0e31] dark:text-white/90 hover:border-[#ee6244]/50'
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="trade-city" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.city} <span className="text-[#ee6244]">*</span>
                </label>
                <input
                  id="trade-city"
                  type="text"
                  required
                  value={tradeCity}
                  onChange={(e) => setTradeCity(e.target.value)}
                  placeholder="e.g. Sangli"
                  className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="trade-taluka" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.taluka} <span className="text-[#ee6244]">*</span>
                </label>
                <input
                  id="trade-taluka"
                  type="text"
                  required
                  value={taluka}
                  onChange={(e) => setTaluka(e.target.value)}
                  placeholder="e.g. Miraj"
                  className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="trade-village" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.village} <span className="text-[#ee6244]">*</span>
                </label>
                <input
                  id="trade-village"
                  type="text"
                  required
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="e.g. Kupwad"
                  className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="trade-area" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.area} <span className="text-[#ee6244]">*</span>
                </label>
                <input
                  id="trade-area"
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Vishrambag"
                  className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="trade-state" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.state} <span className="text-[#ee6244]">*</span>
                </label>
                <input
                  id="trade-state"
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="Maharashtra"
                  className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="trade-service-areas" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.serviceAreas} <span className="text-[#ee6244]">*</span>
                </label>
                <input
                  id="trade-service-areas"
                  type="text"
                  required
                  value={serviceAreas}
                  onChange={(e) => setServiceAreas(e.target.value)}
                  placeholder="e.g. Sangli, Miraj, Kupwad, Kolhapur"
                  className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="trade-work-details" className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.workDetails} <span className="text-[#ee6244]">*</span>
                </label>
                <textarea
                  id="trade-work-details"
                  rows={3}
                  required
                  value={workDetailsText}
                  onChange={(e) => setWorkDetailsText(e.target.value)}
                  placeholder="Describe the services you provide, tools/specialties, and typical jobs"
                  className="app-input w-full p-3 text-sm font-medium"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <label className="block text-xs font-semibold text-[var(--app-heading)]">
                  {L.daysLabel} <span className="text-[#ee6244]">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {WORKING_DAY_SHORT.map((day) => {
                    const active = workingDaysPreset.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() =>
                          setWorkingDaysPreset((prev) =>
                            prev.includes(day)
                              ? prev.filter((d) => d !== day)
                              : [...prev, day]
                          )
                        }
                        className={`px-3.5 py-2 rounded-full border text-xs font-bold transition-colors ${
                          active
                            ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                            : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)] hover:border-[#ee6244]/50'
                        }`}
                      >
                        {active ? '✓ ' : ''}
                        {day}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setWorkingDaysPreset([...WORKING_DAY_SHORT])}
                    className="px-3.5 py-2 rounded-full border border-dashed border-[#ee6244]/60 text-[11px] font-bold text-[#ee6244] hover:bg-[#fbeee6] transition-colors"
                  >
                    {L.selectAll}
                  </button>
                </div>
              </div>
            </div>

            {/* Work Photo Slots */}
            <div className="space-y-2.5 pt-2">
              <p className="text-xs font-semibold text-[var(--app-heading)]">
                {requiredWorkPhotoCount === 4
                  ? L.workPhotos4
                  : `Work Photos (${requiredWorkPhotoCount} Photos)`}{' '}
                <span className="text-[#ee6244]">*</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {dynamicWorkPhotoSlots.map((slot, idx) => (
                  <ImageUploadField
                    key={slot.key}
                    label={slot.label}
                    value={workPhotos[idx]}
                    onChange={(url) =>
                      setWorkPhotos((prev) => {
                        const next = [...prev];
                        next[idx] = url;
                        return next;
                      })
                    }
                    aspectClass="h-32"
                    uploadFolder="provider"
                    uploadLabel="work_photo"
                    categoryId={serviceId}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Dynamic fields loaded from categoryFields */}
        {loadingFields ? (
          <div className="flex items-center gap-2 text-xs text-[var(--app-muted)] py-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#ee6244]" />
            {copy.register.loadingFields}
          </div>
        ) : (
          fields.filter((f) => {
            const key = f.fieldKey || f.key || f.id;
            if (isCarRental && carRentalKeySet.has(key)) return false;
            if (isTempoRental && tempoRentalKeySet.has(key)) return false;
            if (isHousekeeping && housekeepingKeySet.has(key)) return false;
            if (isBabyCaregiver && babyCaregiverKeySet.has(key)) return false;
            if (isSeniorCaregiver && seniorCaregiverKeySet.has(key)) return false;
            if (isTrade && tradeKeySet.has(key)) return false;
            return true;
          }).length > 0 && (
            <div className="space-y-4 pt-3 border-t border-[var(--app-border)]">
              <h2 className="font-heading font-bold text-sm text-[var(--app-heading)]">
                {copy.register.additionalDetails}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {fields
                  .filter((f) => {
                    const key = f.fieldKey || f.key || f.id;
                    if (isCarRental && carRentalKeySet.has(key)) return false;
                    if (isTempoRental && tempoRentalKeySet.has(key)) return false;
                    if (isHousekeeping && housekeepingKeySet.has(key)) return false;
                    if (isBabyCaregiver && babyCaregiverKeySet.has(key)) return false;
                    if (isSeniorCaregiver && seniorCaregiverKeySet.has(key)) return false;
                    if (isTrade && tradeKeySet.has(key)) return false;
                    return true;
                  })
                  .map((field) => {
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

                  if (fType === 'boolean') {
                    return (
                      <div key={field.id} className="space-y-1.5">
                        <label className="block text-xs font-semibold text-[var(--app-heading)]">
                          {label} {required && <span className="text-[#ee6244]">*</span>}
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { txt: L.yes, v: true },
                            { txt: L.no, v: false },
                          ].map((opt) => (
                            <button
                              key={opt.txt}
                              type="button"
                              onClick={() =>
                                setExtraValues((prev) => ({ ...prev, [key]: opt.v }))
                              }
                              className={`py-2.5 rounded-[12px] border text-xs font-bold transition-colors ${
                                val === opt.v
                                  ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                                  : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)]'
                              }`}
                            >
                              {opt.txt}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  if (fType === 'photo' || fType === 'document') {
                    const isAadhaarField = /aadhaar|aadhar/i.test(key);
                    return (
                      <ImageUploadField
                        key={field.id}
                        label={`${label}${required ? ' *' : ''}`}
                        value={typeof val === 'string' ? val : ''}
                        onChange={(url) =>
                          setExtraValues((prev) => ({ ...prev, [key]: url }))
                        }
                        aspectClass="h-32"
                        uploadFolder={isAadhaarField ? 'kyc' : 'provider'}
                        uploadLabel={
                          isAadhaarField
                            ? /back/i.test(key)
                              ? 'aadhaar_back'
                              : 'aadhaar_front'
                            : 'service_attachment'
                        }
                        categoryId={serviceId}
                      />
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
            label={
              isCarRental
                ? L.driverProfilePhoto
                : isTempoRental
                ? L.ownerDriverProfilePhoto
                : isCareProfile || isTrade
                ? L.profilePhoto
                : copy.register.profilePhotoOptional
            }
            value={profilePhoto}
            onChange={setProfilePhoto}
            aspectClass="h-32"
            uploadFolder="profile"
            uploadLabel="profile_photo"
            categoryId={serviceId}
          />
          {!hasTermsStep && (
            <ImageUploadField
              label={copy.register.shopPhotoOptional}
              value={shopPhoto}
              onChange={setShopPhoto}
              aspectClass="h-32"
              uploadFolder="provider"
              uploadLabel="shop_photo"
              categoryId={serviceId}
            />
          )}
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
            aspectClass="h-32"
            uploadFolder="kyc"
            uploadLabel="aadhaar_front"
            categoryId={serviceId}
          />
        </div>

        {/* Terms & Conditions */}
        {hasTermsStep && (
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
                : `${isTrade ? L.shopSetupFee : copy.register.paidHeading}: ${formatINR(subscriptionPrice)}`}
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
            {isHousekeeping
              ? isFree
                ? L.createProfile
                : `${L.createProfile} (${formatINR(subscriptionPrice)})`
              : isFree
              ? copy.register.registerFree
              : `${copy.register.payAndRegister} (${formatINR(subscriptionPrice)})`}
          </span>
        </button>
      </form>
      )}

      <RazorpayCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title={service ? getServiceDisplayName(service, lang) : copy.register.badge}
        description={copy.register.perServicePlan}
        baseAmount={subscriptionPrice}
        gstAmount={0}
        totalAmount={subscriptionPrice}
        onSuccess={async (paymentId, paymentMethod) => {
          if (weddingConfig && pendingWeddingPayload && authUser && service) {
            setSubmitting(true);
            try {
              await registerServiceProvider({
                userId: authUser.uid,
                service,
                subscriptionAmount: subscriptionPrice,
                razorpayPaymentId: paymentId,
                paymentMethod,
                shopName: pendingWeddingPayload.shopName,
                fullName: pendingWeddingPayload.fullName,
                phone: pendingWeddingPayload.phone,
                whatsapp: pendingWeddingPayload.whatsapp,
                districtId: pendingWeddingPayload.districtId,
                address: pendingWeddingPayload.address,
                workTime: '',
                experience: pendingWeddingPayload.experience,
                profilePhotoPath: pendingWeddingPayload.profilePhotoPath,
                shopPhotoPath: pendingWeddingPayload.shopPhotoPath,
                aadhaarPhotoUrl: pendingWeddingPayload.aadhaarPhotoUrl,
                termsAccepted: Boolean(pendingWeddingPayload.extraFields.terms_accepted),
                extraFields: pendingWeddingPayload.extraFields,
              });
              if (userProfile) {
                setUserProfile({
                  ...userProfile,
                  role: 'service',
                  serviceCategoryId: service.id,
                  shopName: pendingWeddingPayload.shopName,
                  isPaid: true,
                  paymentStatus: 'paid',
                  profilePhotoPath:
                    pendingWeddingPayload.profilePhotoPath || userProfile.profilePhotoPath,
                  shopPhotoPath: pendingWeddingPayload.shopPhotoPath || userProfile.shopPhotoPath,
                });
              }
              setCheckoutOpen(false);
              setPendingWeddingPayload(null);
              pushToast(copy.register.submitSuccess, 'success');
              navigate('/profile');
            } catch (err) {
              setError(err instanceof Error ? err.message : copy.register.registrationError);
            } finally {
              setSubmitting(false);
            }
          } else {
            await finalizeRegistration(paymentId, paymentMethod);
          }
        }}
      />
    </div>
  );
}
