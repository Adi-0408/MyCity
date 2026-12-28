export const HOUSEKEEPING_SERVICE_ID = 'srv_housekeeping';

export const GENDER_OPTIONS = [
  { en: 'Female', mr: 'महिला' },
  { en: 'Male', mr: 'पुरुष' },
  { en: 'Other', mr: 'इतर' },
];

export const HOUSEKEEPING_WORK_OPTIONS = [
  { key: 'sweeping', en: 'Sweeping', mr: 'झाडू मारणे' },
  { key: 'mopping', en: 'Mopping', mr: 'फरशी पुसणे' },
  { key: 'dishwashing', en: 'Dishwashing', mr: 'भांडी घासणे' },
  { key: 'laundry', en: 'Laundry', mr: 'कपडे धुणे' },
  { key: 'clothes_ironing', en: 'Clothes Ironing', mr: 'कपड्यांना इस्त्री करणे' },
  { key: 'bathroom_cleaning', en: 'Bathroom Cleaning', mr: 'बाथरूम साफ करणे' },
  { key: 'kitchen_cleaning', en: 'Kitchen Cleaning', mr: 'किचन साफ करणे' },
  { key: 'dusting', en: 'Dusting', mr: 'घरातील धूळ साफ करणे' },
  { key: 'full_house_cleaning', en: 'Full House Cleaning', mr: 'संपूर्ण घराची स्वच्छता' },
  { key: 'other', en: 'Other', mr: 'इतर (कृपया नमूद करा)' },
];

export function isHousekeepingService(serviceOrId) {
  if (!serviceOrId) return false;
  if (typeof serviceOrId === 'string') {
    const s = serviceOrId.toLowerCase();
    return s === HOUSEKEEPING_SERVICE_ID || s.includes('housekeeping') || s.includes('house_keep');
  }
  const id = String(serviceOrId.id || '').toLowerCase();
  const slug = String(serviceOrId.slug || '').toLowerCase();
  const name = String(serviceOrId.nameEn || serviceOrId.name || '').toLowerCase();
  return (
    id === HOUSEKEEPING_SERVICE_ID ||
    id.includes('housekeeping') ||
    slug.includes('housekeeping') ||
    name.includes('housekeeping') ||
    name.includes('house keeping')
  );
}

/**
 * Canonical dynamic field schema for Housekeeping Service.
 * Used by both the Admin Panel (CategoriesModule) and the User App registration form.
 */
export const HOUSEKEEPING_CANONICAL_FIELDS = [
  {
    key: 'gender',
    labelEn: 'Gender',
    fieldType: 'dropdown',
    required: true,
    showOnCard: true,
    options: GENDER_OPTIONS,
  },
  {
    key: 'age',
    labelEn: 'Age',
    fieldType: 'number',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. 28',
    options: [],
  },
  {
    key: 'work_details',
    labelEn: 'Work Details',
    fieldType: 'multiselect',
    required: true,
    showOnCard: true,
    options: HOUSEKEEPING_WORK_OPTIONS.map((o) => ({ en: o.en, mr: o.mr })),
  },
  {
    key: 'service_areas',
    labelEn: 'Service Areas',
    fieldType: 'text',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. Sangli, Miraj, Kupwad',
    options: [],
  },
];
