export const BABY_CAREGIVER_SERVICE_ID = 'srv_baby_caregiver';

export const BABY_CARE_WORK_OPTIONS = [
  { key: 'newborn_baby_care', en: 'Newborn Baby Care', mr: 'नवजात बाळांची काळजी' },
  { key: 'infant_care', en: 'Infant Care', mr: 'लहान बाळांची काळजी' },
  { key: 'feeding_assistance', en: 'Feeding Assistance', mr: 'बाळाला दूध / खाऊ देणे' },
  { key: 'bathing_hygiene', en: 'Bathing & Hygiene', mr: 'बाळाला अंघोळ घालणे व स्वच्छता' },
  { key: 'diaper_changing', en: 'Diaper Changing', mr: 'डायपर बदलणे' },
  { key: 'baby_massage', en: 'Baby Massage', mr: 'बाळाची मालिश' },
  { key: 'sleep_care', en: 'Sleep Care', mr: 'बाळाच्या झोपेची काळजी' },
  { key: 'other', en: 'Other', mr: 'इतर काम' },
];

export const BABY_AGE_GROUP_OPTIONS = [
  { en: '0–6 Months', mr: '०–६ महिने' },
  { en: '6–12 Months', mr: '६–१२ महिने' },
  { en: '1–2 Years', mr: '१–२ वर्षे' },
  { en: '2–5 Years', mr: '२–५ वर्षे' },
];

export const CAREGIVER_WORK_TYPE_OPTIONS = [
  { en: 'Full-Time', mr: 'पूर्ण वेळ' },
  { en: 'Part-Time', mr: 'अर्धवेळ' },
];

export function isBabyCaregiverService(serviceOrId) {
  if (!serviceOrId) return false;
  if (typeof serviceOrId === 'string') {
    const s = serviceOrId.toLowerCase();
    return s === BABY_CAREGIVER_SERVICE_ID || s.includes('baby_care') || s.includes('babycare');
  }
  const id = String(serviceOrId.id || '').toLowerCase();
  const slug = String(serviceOrId.slug || '').toLowerCase();
  const name = String(serviceOrId.nameEn || serviceOrId.name || '').toLowerCase();
  return (
    id === BABY_CAREGIVER_SERVICE_ID ||
    id.includes('baby_care') ||
    slug.includes('baby_care') ||
    name.includes('baby care') ||
    name.includes('babysit')
  );
}

/**
 * Canonical dynamic field schema for Baby Caregivers.
 * Used by both the Admin Panel (CategoriesModule) and the User App registration form.
 */
export const BABY_CAREGIVER_CANONICAL_FIELDS = [
  {
    key: 'gender',
    labelEn: 'Gender',
    fieldType: 'dropdown',
    required: true,
    showOnCard: true,
    options: [
      { en: 'Female', mr: 'महिला' },
      { en: 'Male', mr: 'पुरुष' },
      { en: 'Other', mr: 'इतर' },
    ],
  },
  {
    key: 'age',
    labelEn: 'Age',
    fieldType: 'number',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. 30',
    options: [],
  },
  {
    key: 'work_experience_years',
    labelEn: 'Work Experience (Years)',
    fieldType: 'number',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. 4',
    options: [],
  },
  {
    key: 'work_details',
    labelEn: 'Work Details',
    fieldType: 'multiselect',
    required: true,
    showOnCard: true,
    options: BABY_CARE_WORK_OPTIONS.map((o) => ({ en: o.en, mr: o.mr })),
  },
  {
    key: 'baby_age_group',
    labelEn: 'Age Group of Babies',
    fieldType: 'multiselect',
    required: true,
    showOnCard: true,
    options: BABY_AGE_GROUP_OPTIONS,
  },
  {
    key: 'work_type',
    labelEn: 'Work Type',
    fieldType: 'dropdown',
    required: true,
    showOnCard: true,
    options: CAREGIVER_WORK_TYPE_OPTIONS,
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
