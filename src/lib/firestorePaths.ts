/**
 * Single source of truth for all ApnoCity Firestore collection and document paths.
 * Matches the ApnoCity Flutter APK (com.mycity.mycity) and Admin Portal 1:1.
 */
export const FIRESTORE_PATHS = {
  users: 'users',
  services: 'services',
  servicesHomeItems: ['services', 'home', 'items'] as const,
  servicesWeddingItems: ['services', 'wedding', 'items'] as const,
  categoryFields: 'categoryFields',
  locations: 'locations',
  providers: 'providers',
  providerReviewsSubcollection: 'reviews',
  jobAds: 'jobAds',
  jobApplications: 'jobApplications',
  bookings: 'bookings',
  paymentsRegistrationRecords: ['payments', 'registration_payments', 'records'] as const,
  paymentsAdsRecords: ['payments', 'ads_payments', 'records'] as const,
  emergencyHelplines: 'emergencyHelplines',
  supportTickets: 'supportTickets',
  callLogs: 'callLogs',
  settingsCollection: 'settings',
  settingsPlatformDocId: 'platform',
} as const;

export const LIVE_AD_STATUSES = ['live', 'scheduled', 'active', 'approved'] as const;

export const STORAGE_KEYS = {
  selectedCity: 'selected_city',
  appLanguage: 'app_language',
  appThemeMode: 'app_theme_mode',
  seekerInfo: 'apnocity_seeker_info_v1',
  cacheServices: 'apnocity_cache_services_v1',
  cacheLocations: 'apnocity_cache_locations_v1',
  cacheSettings: 'apnocity_cache_settings_v1',
  cacheHelplines: 'apnocity_cache_helplines_v1',
  cacheCatFieldsPrefix: 'apnocity_cache_catfields_v1_',
} as const;

export const CACHE_TTL_MS = {
  services: 2 * 60 * 1000, // 2 minutes so price edits in Firestore reflect promptly
  locations: 60 * 60 * 1000, // 60 minutes
  settings: 30 * 60 * 1000, // 30 minutes
  categoryFields: 30 * 60 * 1000, // 30 minutes per category
  helplines: 60 * 60 * 1000, // 60 minutes
  publicAdsSoft: 5 * 60 * 1000, // 5 minutes in-memory soft TTL
} as const;
