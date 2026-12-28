export const TRADE_SERVICE_IDS = [
  'srv_electrician',
  'srv_plumber',
  'srv_carpenter',
  'srv_painter',
  'srv_pop_worker',
  'srv_cctv_technician',
  'srv_ac_technician',
  'srv_gas_geyser_technician',
  'srv_refrigerator_technician',
  'srv_ro_water_purifier',
  'srv_solar_installer',
  'srv_jcb_rental',
  'srv_garden_maintenance',
  'srv_tree_cutting',
  'srv_locksmith',
];

const TRADE_KEYWORDS = [
  'electrician',
  'plumber',
  'carpenter',
  'painter',
  'pop worker',
  'pop_worker',
  'cctv',
  'ac technician',
  'ac_technician',
  'air conditioner',
  'gas geyser',
  'gas_geyser',
  'geyser',
  'refrigerator',
  'fridge',
  'water purifier',
  'ro water',
  'solar',
  'jcb',
  'garden',
  'tree cutting',
  'tree_cutting',
  'locksmith',
];

export const WORK_PHOTO_SLOTS = [
  { key: 'work_1', label: 'Work Photo 1', shortLabel: 'Work 1' },
  { key: 'work_2', label: 'Work Photo 2', shortLabel: 'Work 2' },
  { key: 'work_3', label: 'Work Photo 3', shortLabel: 'Work 3' },
  { key: 'work_4', label: 'Work Photo 4', shortLabel: 'Work 4' },
];

export const WORKING_DAYS_OPTIONS = [
  'Mon - Sat',
  'All 7 Days',
  'Mon - Fri',
  'Weekends Only',
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
];

export const WORKING_DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function isTradeService(serviceOrId) {
  if (!serviceOrId) return false;
  if (typeof serviceOrId === 'string') {
    const s = serviceOrId.toLowerCase();
    return TRADE_SERVICE_IDS.includes(s) || TRADE_KEYWORDS.some((kw) => s.includes(kw));
  }
  const id = String(serviceOrId.id || '').toLowerCase();
  const slug = String(serviceOrId.slug || '').toLowerCase();
  const name = String(serviceOrId.nameEn || serviceOrId.name || '').toLowerCase();
  return (
    TRADE_SERVICE_IDS.includes(id) ||
    TRADE_KEYWORDS.some((kw) => id.includes(kw) || slug.includes(kw) || name.includes(kw))
  );
}

/**
 * Canonical dynamic field schema for the 15 Skilled Trade / Home & Field Services.
 * Used by both the Admin Panel (CategoriesModule) and the User App registration form.
 */
export const TRADE_SERVICE_CANONICAL_FIELDS = [
  {
    key: 'city',
    labelEn: 'City',
    fieldType: 'text',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. Sangli',
    options: [],
  },
  {
    key: 'taluka',
    labelEn: 'Taluka',
    fieldType: 'text',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. Miraj',
    options: [],
  },
  {
    key: 'village',
    labelEn: 'Village',
    fieldType: 'text',
    required: true,
    showOnCard: false,
    placeholderEn: 'e.g. Kupwad',
    options: [],
  },
  {
    key: 'area',
    labelEn: 'Area',
    fieldType: 'text',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. Vishrambag',
    options: [],
  },
  {
    key: 'state',
    labelEn: 'State',
    fieldType: 'text',
    required: true,
    showOnCard: false,
    placeholderEn: 'Maharashtra',
    options: [],
  },
  {
    key: 'service_areas',
    labelEn: 'Service Areas',
    fieldType: 'text',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. Sangli, Miraj, Kupwad, Kolhapur',
    options: [],
  },
  {
    key: 'work_details',
    labelEn: 'Work Details',
    fieldType: 'text',
    required: true,
    showOnCard: true,
    placeholderEn: 'Describe the work and services you offer',
    options: [],
  },
  {
    key: 'work_experience',
    labelEn: 'Work Experience',
    fieldType: 'text',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. 5 Years',
    options: [],
  },
  {
    key: 'working_hours',
    labelEn: 'Working Hours',
    fieldType: 'text',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. 9:00 AM - 8:00 PM',
    options: [],
  },
  {
    key: 'working_days',
    labelEn: 'Days',
    fieldType: 'dropdown',
    required: true,
    showOnCard: true,
    options: [
      { en: 'Mon - Sat', mr: 'सोम - शनि' },
      { en: 'All 7 Days', mr: 'आठवड्याचे ७ दिवस' },
      { en: 'Mon - Fri', mr: 'सोम - शुक्र' },
      { en: 'Weekends Only', mr: 'फक्त शनिवार - रविवार' },
    ],
  },
  {
    key: 'work_photos',
    labelEn: 'Work Photos (4 Photos)',
    fieldType: 'multi_photo',
    required: true,
    showOnCard: false,
    options: [],
  },
];
