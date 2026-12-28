export const SENIOR_CAREGIVER_SERVICE_ID = 'srv_elderly_caregiver';

export const SENIOR_CARE_WORK_OPTIONS = [
  { key: 'elderly_care', en: 'Elderly Care', mr: 'वृद्ध व्यक्तींची काळजी' },
  { key: 'patient_care', en: 'Patient Care', mr: 'रुग्णांची देखभाल' },
  { key: 'bedridden_patient_care', en: 'Bedridden Patient Care', mr: 'अंथरुणाला खिळलेल्या रुग्णांची काळजी' },
  { key: 'personal_hygiene_care', en: 'Personal Hygiene Care', mr: 'वैयक्तिक स्वच्छता व देखभाल' },
  { key: 'bathing_assistance', en: 'Bathing Assistance', mr: 'अंघोळीसाठी मदत' },
  { key: 'feeding_assistance', en: 'Feeding Assistance', mr: 'जेवण भरवण्यासाठी मदत' },
  { key: 'mobility_assistance', en: 'Mobility Assistance', mr: 'चालणे व हालचालींसाठी मदत' },
  { key: 'medicine_reminder', en: 'Medicine Reminder', mr: 'औषधे घेण्याची आठवण करून देणे' },
  { key: 'other', en: 'Other', mr: 'इतर काम' },
];

export const SENIOR_CARE_WORK_TYPE_OPTIONS = [
  { en: 'Full-Time', mr: 'पूर्ण वेळ' },
  { en: 'Part-Time', mr: 'अर्धवेळ' },
  { en: '24-Hour Care', mr: '२४ तास सेवा' },
];

export function isSeniorCaregiverService(serviceOrId) {
  if (!serviceOrId) return false;
  if (typeof serviceOrId === 'string') {
    const s = serviceOrId.toLowerCase();
    return (
      s === SENIOR_CAREGIVER_SERVICE_ID ||
      s.includes('elderly_care') ||
      s.includes('senior_care') ||
      s.includes('patient_care')
    );
  }
  const id = String(serviceOrId.id || '').toLowerCase();
  const slug = String(serviceOrId.slug || '').toLowerCase();
  const name = String(serviceOrId.nameEn || serviceOrId.name || '').toLowerCase();
  return (
    id === SENIOR_CAREGIVER_SERVICE_ID ||
    id.includes('elderly_care') ||
    id.includes('senior_care') ||
    id.includes('patient_care') ||
    slug.includes('elderly_care') ||
    name.includes('elderly care') ||
    name.includes('senior') ||
    name.includes('patient care')
  );
}

/**
 * Canonical dynamic field schema for Senior & Patient Caregivers.
 * Used by both the Admin Panel (CategoriesModule) and the User App registration form.
 */
export const SENIOR_CAREGIVER_CANONICAL_FIELDS = [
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
    placeholderEn: 'e.g. 32',
    options: [],
  },
  {
    key: 'work_experience_years',
    labelEn: 'Work Experience (Years)',
    fieldType: 'number',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. 5',
    options: [],
  },
  {
    key: 'work_details',
    labelEn: 'Work Details',
    fieldType: 'multiselect',
    required: true,
    showOnCard: true,
    options: SENIOR_CARE_WORK_OPTIONS.map((o) => ({ en: o.en, mr: o.mr })),
  },
  {
    key: 'work_type',
    labelEn: 'Work Type',
    fieldType: 'dropdown',
    required: true,
    showOnCard: true,
    options: SENIOR_CARE_WORK_TYPE_OPTIONS,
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
