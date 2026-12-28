export const CAR_RENTAL_SERVICE_ID = 'srv_car_rental';

export const SEATING_CAPACITY_OPTIONS = [
  '4 Seater',
  '5 Seater',
  '6 Seater',
  '7 Seater',
  '8 Seater',
];

export const CAR_PHOTO_SLOTS = [
  { key: 'front', label: 'Car Photo 1 (Front View)', shortLabel: 'Front View' },
  { key: 'rear', label: 'Car Photo 2 (Rear View)', shortLabel: 'Rear View' },
  { key: 'side', label: 'Car Photo 3 (Side View)', shortLabel: 'Side View' },
  { key: 'interior', label: 'Car Photo 4 (Interior View)', shortLabel: 'Interior View' },
];

export function isCarRentalService(serviceOrId) {
  if (!serviceOrId) return false;
  if (typeof serviceOrId === 'string') {
    const s = serviceOrId.toLowerCase();
    return s === CAR_RENTAL_SERVICE_ID || s.includes('car_rental') || s.includes('four_wheeler');
  }
  const id = String(serviceOrId.id || '').toLowerCase();
  const slug = String(serviceOrId.slug || '').toLowerCase();
  const name = String(serviceOrId.nameEn || serviceOrId.name || '').toLowerCase();
  return (
    id === CAR_RENTAL_SERVICE_ID ||
    slug === 'car_rental_service' ||
    id.includes('car_rental') ||
    slug.includes('car_rental') ||
    name.includes('car rental') ||
    name.includes('four wheeler') ||
    name.includes('4 wheeler')
  );
}

/**
 * Canonical dynamic field schema for Four Wheeler Rental / Car Rental.
 * Used by both the Admin Panel (CategoriesModule) and the User App registration form.
 */
export const CAR_RENTAL_CANONICAL_FIELDS = [
  {
    key: 'driving_experience_years',
    labelEn: 'Driving Experience (Years)',
    fieldType: 'number',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. 5',
    options: [],
  },
  {
    key: 'car_brand_model',
    labelEn: 'Car Brand & Model Name',
    fieldType: 'text',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. Maruti Ertiga ZXi / Toyota Innova Crysta',
    options: [],
  },
  {
    key: 'seating_capacity',
    labelEn: 'Seating Capacity',
    fieldType: 'dropdown',
    required: true,
    showOnCard: true,
    placeholderEn: 'Select or enter seating capacity',
    options: [
      { en: '4 Seater', mr: '4 सीटर' },
      { en: '5 Seater', mr: '5 सीटर' },
      { en: '6 Seater', mr: '6 सीटर' },
      { en: '7 Seater', mr: '7 सीटर' },
      { en: '8 Seater', mr: '8 सीटर' },
    ],
  },
  {
    key: 'longest_trip_travelled',
    labelEn: 'Longest Trip Travelled (Destination / City Name)',
    fieldType: 'text',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. Goa, Mumbai, Shirdi, Tirupati',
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
    key: 'outstation_travel_available',
    labelEn: 'Outstation Travel Available',
    fieldType: 'boolean',
    required: true,
    showOnCard: true,
    options: [],
  },
  {
    key: 'outside_maharashtra_travel',
    labelEn: 'Outside Maharashtra Travel',
    fieldType: 'boolean',
    required: true,
    showOnCard: true,
    options: [],
  },
  {
    key: 'car_photos',
    labelEn: 'Car Photos (4 Photos)',
    fieldType: 'multi_photo',
    required: true,
    showOnCard: false,
    options: [],
  },
];
