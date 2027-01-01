export type AppLanguage = 'en' | 'mr' | 'hi';
export type AppThemeMode = 'light' | 'dark' | 'system';
export type UserRole = 'customer' | 'service' | 'admin';

export interface FirestoreTimestampLike {
  toDate?: () => Date;
  toMillis?: () => number;
  seconds?: number;
}

export type DateValue = string | number | Date | FirestoreTimestampLike | null | undefined;

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  city: string;
  phone: string;
  address: string;
  serviceCategoryId?: string;
  isPaid?: boolean;
  paymentStatus?: string;
  profilePhotoPath?: string;
  shopPhotoPath?: string;
  aadhaarPhotoUrl?: string;
  aadhaarPhotoPath?: string;
  shopName?: string;
  workTime?: string;
  favoriteProviders: string[];
  favoriteAds: string[];
  createdAt?: DateValue;
  updatedAt?: DateValue;
}

export interface PhotoSlot {
  labelEn: string;
  labelMr: string;
  labelHi: string;
  required: boolean;
}

export interface ServiceCategory {
  id: string;
  slug?: string;
  nameEn: string;
  nameMr?: string;
  nameHi?: string;
  descriptionEn?: string;
  descriptionMr?: string;
  descriptionHi?: string;
  icon?: string;
  iconUrl?: string;
  imageUrl?: string;
  color?: string;
  section?: 'home_services' | 'wedding_events' | string;
  type?: 'service_profile' | 'vehicle_service' | 'job_ad' | string;
  order?: number;
  sortOrder?: number;
  isActive?: boolean;
  status?: string;
  subscriptionPrice?: number;
  pricePerDay?: number;
  requiredPhotos?: number;
  maxPhotos?: number;
  photoSlots?: PhotoSlot[];
  aadhaarRequired?: boolean;
  requireProfilePhoto?: boolean;
  requireVehiclePhoto?: boolean;
  keywords?: string[];
}

export interface CategoryFieldOption {
  en: string;
  mr?: string;
  hi?: string;
}

export interface CategoryField {
  id: string;
  categoryId?: string;
  serviceId?: string;
  fieldKey?: string;
  key?: string;
  label?: string;
  labelEn?: string;
  labelMr?: string;
  labelHi?: string;
  placeholderEn?: string;
  placeholderMr?: string;
  helpTextEn?: string;
  helpTextMr?: string;
  fieldType: 'text' | 'textarea' | 'number' | 'select' | 'dropdown' | 'radio' | 'checkbox' | 'multiselect' | 'date' | 'phone' | string;
  options?: Array<string | CategoryFieldOption>;
  isRequired?: boolean;
  required?: boolean;
  showOnCard?: boolean;
  order?: number;
}

export interface LocationItem {
  id: string;
  name: string;
  nameEn?: string;
  nameMr?: string;
  nameHi?: string;
  type?: 'district' | 'town' | 'taluka' | 'village' | string;
  level?: 'district' | 'taluka' | 'village' | string;
  parentId?: string | null;
  districtId?: string;
  order?: number;
  active?: boolean;
  showInTownTabs?: boolean;
  showInJobsPicker?: boolean;
}

export interface ProviderRecord {
  id: string;
  userId: string;
  categoryId: string;
  categoryName?: string;
  categoryNameEn?: string;
  categoryNameMr?: string;
  shopName?: string;
  name?: string;
  fullName?: string;
  ownerName?: string;
  workTime?: string;
  phone: string;
  whatsapp?: string;
  mobile?: string;
  districtId?: string;
  townNameEn?: string;
  address?: string;
  city?: string;
  experience?: string;
  isVerified?: boolean;
  aadhaarVerified?: boolean;
  aadhaarImageUrl?: string;
  verified?: boolean;
  verificationStatus?: 'pending' | 'verified' | 'rejected' | string;
  profileStatus?: 'active' | 'inactive' | string;
  isLive?: boolean;
  isAvailable?: boolean;
  status?: string;
  rating?: number;
  reviewCount?: number;
  subscriptionAmount?: number;
  paymentStatus?: string;
  razorpayPaymentId?: string;
  profilePhotoPath?: string;
  shopPhotoPath?: string;
  aadhaarPhotoUrl?: string;
  aadhaarPhotoPath?: string;
  photoUrl?: string;
  carPhotoUrls?: string[];
  carPhotos?: string[];
  carBrandModel?: string;
  seatingCapacity?: string;
  drivingExperienceYears?: string;
  longestTripTravelled?: string;
  serviceAreas?: string;
  outstationTravelAvailable?: boolean;
  outsideMaharashtraTravel?: boolean;
  vehiclePhotoUrls?: string[];
  vehiclePhotos?: string[];
  vehicleType?: string;
  vehicleBrandModel?: string;
  loadCapacity?: string;
  vehicleSize?: string;
  localCityTransport?: boolean;
  outstationTransport?: boolean;
  loadingUnloadingService?: boolean;
  houseShiftingService?: boolean;
  commercialGoodsTransport?: boolean;
  gender?: string;
  age?: string;
  workDetails?: string[];
  workDetailsOther?: string;
  babyAgeGroup?: string[];
  workType?: string;
  workPhotoUrls?: string[];
  workPhotos?: string[];
  taluka?: string;
  village?: string;
  area?: string;
  state?: string;
  workDetailsText?: string;
  workingDays?: string;
  termsAccepted?: boolean;
  termsAcceptedAt?: DateValue;
  extraFields?: Record<string, unknown>;
  answers?: Record<string, unknown>;
  createdAt?: DateValue;
  updatedAt?: DateValue;
}

export interface ProviderReview {
  id: string;
  providerId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt?: DateValue;
}

export interface JobPositionItem {
  role: string;
  roleMr?: string;
  vacancies?: number;
}

export type JobAdStatus =
  | 'pending_approval'
  | 'live'
  | 'scheduled'
  | 'active'
  | 'approved'
  | 'inactive'
  | 'rejected'
  | 'expired'
  | string;

export interface JobAdRecord {
  id: string;
  userId: string;
  companyName: string;
  companyNameMr?: string;
  ownerName?: string;
  districtId?: string;
  districtNameEn?: string;
  place?: string;
  placeMr?: string;
  phone: string;
  whatsapp?: string;
  payRange?: string;
  jobType?: 'Full time' | 'Part time' | string;
  experience?: string;
  positions?: string | JobPositionItem[];
  totalVacancies?: number;
  days?: number;
  baseAmount?: number;
  gstAmount?: number;
  totalAmount?: number;
  startDate?: string;
  endDate?: string;
  photoUrl?: string;
  imageUrl?: string;
  descriptionEn?: string;
  descriptionMr?: string;
  paymentStatus?: string;
  razorpayPaymentId?: string;
  status: JobAdStatus;
  isActive?: boolean;
  rejectionReason?: string;
  adminNote?: string;
  adminMessage?: string;
  openMode?: 'section' | 'specific';
  createdAt?: DateValue;
  updatedAt?: DateValue;
}

export interface JobApplicationRecord {
  id: string;
  adId: string;
  companyName: string;
  userId?: string;
  applicantName: string;
  applicantPhone: string;
  experience?: string;
  note?: string;
  createdAt: string;
}

export type BookingStatus =
  | 'requested'
  | 'accepted'
  | 'rejected'
  | 'called'
  | 'on_the_way'
  | 'completed'
  | 'cancelled'
  | string;

export interface BookingRecord {
  id: string;
  customerUid: string;
  customerName: string;
  customerPhone: string;
  providerId: string;
  providerUid: string;
  providerName: string;
  providerPhone: string;
  categoryId: string;
  categoryName: string;
  city: string;
  scheduledDate: string;
  scheduledSlot: string;
  issueNote: string;
  providerNote?: string;
  bookingType: 'booking' | 'call';
  status: BookingStatus;
  createdAt?: DateValue;
  updatedAt?: DateValue;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  adId?: string;
  type: 'registration' | 'job_ad' | string;
  role: UserRole;
  amount: number;
  baseAmount: number;
  gstAmount: number;
  days?: number;
  paymentMethod: string;
  razorpayPaymentId: string;
  status: 'paid';
  companyName?: string;
  shopName?: string;
  categoryId?: string;
  categoryName?: string;
  phone: string;
  createdAt: string;
}

export interface EmergencyHelpline {
  id: string;
  title: string;
  titleMr?: string;
  titleHi?: string;
  subtitle?: string;
  subtitleMr?: string;
  subtitleHi?: string;
  number: string;
  city?: string;
  icon?: string;
  color?: string;
  order?: number;
  isActive?: boolean;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userEmail: string;
  subject: string;
  message: string;
  contactPhone: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed' | string;
  createdAt: string;
}

export interface CallLogRecord {
  id: string;
  providerId: string;
  providerPhone: string;
  categoryId: string;
  createdAt: string;
}

export interface PlatformSettings {
  adDailyRate: number;
  adDurationDays: number;
  adDurationOptions?: number[];
  gstRate: number;
  supportHours: string;
  supportWhatsapp: string;
  supportPhone: string;
  supportEmail?: string;
  termsEn?: string;
  termsMr?: string;
  privacyEn?: string;
  privacyMr?: string;
}

export type SearchScope = 'all' | 'services' | 'jobs';
export type SearchSort =
  | 'default'
  | 'price_asc'
  | 'price_desc'
  | 'km_asc'
  | 'km_desc';

export interface SearchFilterState {
  query: string;
  scope: SearchScope;
  selectedServiceIds: string[];
  sort: SearchSort;
  maxPrice: number | null;
  maxKm: number | null;
  jobType: 'all' | 'Full time' | 'Part time';
  experience: 'all' | 'Fresher' | '1-2 yrs' | '3+ yrs';
}

export interface SavedSeekerInfo {
  applicantName: string;
  applicantPhone: string;
  experience: string;
}
