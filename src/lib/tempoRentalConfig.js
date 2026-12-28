export const TEMPO_RENTAL_SERVICE_ID = 'srv_tempo_rental';

export const TEMPO_VEHICLE_TYPE_OPTIONS = [
  'Chhota Hathi',
  'Pickup',
  'Tata Ace',
  'Tempo',
  'Truck',
  'Other',
];

export const TEMPO_VEHICLE_SIZE_OPTIONS = ['Small', 'Medium', 'Large'];

export const TEMPO_PHOTO_SLOTS = [
  { key: 'front', label: 'Vehicle Photo 1 (Front View)', shortLabel: 'Front View' },
  { key: 'rear', label: 'Vehicle Photo 2 (Rear View)', shortLabel: 'Rear View' },
  { key: 'side', label: 'Vehicle Photo 3 (Side View)', shortLabel: 'Side View' },
  { key: 'deck', label: 'Vehicle Photo 4 (Loading Deck / Interior)', shortLabel: 'Loading Deck' },
];

export function isTempoRentalService(serviceOrId) {
  if (!serviceOrId) return false;
  if (typeof serviceOrId === 'string') {
    const s = serviceOrId.toLowerCase();
    return (
      s === TEMPO_RENTAL_SERVICE_ID ||
      s.includes('tempo') ||
      s.includes('goods_transport') ||
      s.includes('shifting')
    );
  }
  const id = String(serviceOrId.id || '').toLowerCase();
  const slug = String(serviceOrId.slug || '').toLowerCase();
  const name = String(serviceOrId.nameEn || serviceOrId.name || '').toLowerCase();
  return (
    id === TEMPO_RENTAL_SERVICE_ID ||
    slug === 'tempo_rental_service' ||
    id.includes('tempo') ||
    slug.includes('tempo') ||
    name.includes('tempo') ||
    name.includes('goods transport') ||
    name.includes('shifting')
  );
}

/**
 * Canonical dynamic field schema for Tempo — Goods Transport & Shifting.
 * Used by both the Admin Panel (CategoriesModule) and the User App registration form.
 */
export const TEMPO_RENTAL_CANONICAL_FIELDS = [
  {
    key: 'vehicle_type',
    labelEn: 'Vehicle Type',
    fieldType: 'dropdown',
    required: true,
    showOnCard: true,
    options: [
      { en: 'Chhota Hathi', mr: 'छोटा हत्ती' },
      { en: 'Pickup', mr: 'पिकअप' },
      { en: 'Tata Ace', mr: 'टाटा एस' },
      { en: 'Tempo', mr: 'टेम्पो' },
      { en: 'Truck', mr: 'ट्रक' },
      { en: 'Other', mr: 'इतर' },
    ],
  },
  {
    key: 'vehicle_brand_model',
    labelEn: 'Vehicle Brand & Model Name',
    fieldType: 'text',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. Tata Ace Gold / Mahindra Bolero Pickup',
    options: [],
  },
  {
    key: 'load_capacity',
    labelEn: 'Load Capacity (KG / Ton)',
    fieldType: 'text',
    required: true,
    showOnCard: true,
    placeholderEn: 'e.g. 1000 KG / 1.5 Ton',
    options: [],
  },
  {
    key: 'vehicle_size',
    labelEn: 'Vehicle Size',
    fieldType: 'dropdown',
    required: true,
    showOnCard: true,
    options: [
      { en: 'Small', mr: 'लहान' },
      { en: 'Medium', mr: 'मध्यम' },
      { en: 'Large', mr: 'मोठा' },
    ],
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
    key: 'local_city_transport',
    labelEn: 'Local City Transport Available',
    fieldType: 'boolean',
    required: true,
    showOnCard: true,
    options: [],
  },
  {
    key: 'outstation_transport',
    labelEn: 'Outstation Transport Available',
    fieldType: 'boolean',
    required: true,
    showOnCard: true,
    options: [],
  },
  {
    key: 'loading_unloading_service',
    labelEn: 'Loading & Unloading Service Available',
    fieldType: 'boolean',
    required: true,
    showOnCard: true,
    options: [],
  },
  {
    key: 'house_shifting_service',
    labelEn: 'House Shifting Service Available',
    fieldType: 'boolean',
    required: true,
    showOnCard: true,
    options: [],
  },
  {
    key: 'commercial_goods_transport',
    labelEn: 'Shop & Commercial Goods Transport Available',
    fieldType: 'boolean',
    required: true,
    showOnCard: true,
    options: [],
  },
  {
    key: 'vehicle_photos',
    labelEn: 'Vehicle Photos (4 Photos)',
    fieldType: 'multi_photo',
    required: true,
    showOnCard: false,
    options: [],
  },
];
