import type { PhotoSlot } from '@/types/models';

export const TEMPO_PHOTO_SLOTS: PhotoSlot[] = [
  { labelEn: 'Outside Front', labelMr: 'समोरून/बाहेरून', labelHi: 'बाहर से (आगे)', required: true },
  { labelEn: 'Outside Side/Back', labelMr: 'मागून/बाजूने', labelHi: 'पीछे/साइड से', required: true },
  { labelEn: 'Inside Loading Area', labelMr: 'आतली जागा 1', labelHi: 'अंदर की जगह 1', required: true },
  { labelEn: 'Inside View', labelMr: 'आतली जागा 2', labelHi: 'अंदर की जगह 2', required: true },
];

export const CAR_RENTAL_PHOTO_SLOTS: PhotoSlot[] = [
  { labelEn: 'Car Front', labelMr: 'कार बाहेरून (समोर)', labelHi: 'कार आगे से', required: true },
  { labelEn: 'Car Back/Side', labelMr: 'कार मागून/बाजू', labelHi: 'कार पीछे/साइड', required: true },
  { labelEn: 'Interior Seats', labelMr: 'आतले सीट्स', labelHi: 'अंदर की सीटें', required: true },
  { labelEn: 'Dashboard / Boot Space', labelMr: 'डॅशबोर्ड / बूट स्पेस', labelHi: 'डैशबोर्ड / डिक्की', required: true },
];

export const BEAUTY_PARLOUR_PHOTO_SLOTS: PhotoSlot[] = [
  { labelEn: 'Parlour Outside/Inside', labelMr: 'पार्लरचे दुकान', labelHi: 'पार्लर शॉप', required: true },
  { labelEn: 'Bridal Makeup 1', labelMr: 'ब्रायडल मेकअप 1', labelHi: 'ब्राइडल मेकअप 1', required: true },
  { labelEn: 'Makeup / Hairstyle 2', labelMr: 'मेकअप / हेअरस्टाइल 2', labelHi: 'मेकअप / हेयरस्टाइल 2', required: true },
  { labelEn: 'Work Sample', labelMr: 'वर्क सॅम्पल', labelHi: 'वर्क सैंपल', required: true },
];

export const CATERING_HOTEL_PHOTO_SLOTS: PhotoSlot[] = [
  { labelEn: 'Kitchen / Hygiene', labelMr: 'किचन / स्वच्छता', labelHi: 'किचन / स्वच्छता', required: true },
  { labelEn: 'Food Sample / Thali', labelMr: 'जेवण / थाळी', labelHi: 'भोजन / थाली', required: true },
  { labelEn: 'Packing / Setup', labelMr: 'पॅकिंग / सेटअप', labelHi: 'पैकिंग / सेटअप', required: true },
  { labelEn: 'Menu / Card', labelMr: 'मेनू / कार्ड', labelHi: 'मेनू / कार्ड', required: true },
];

export const MARRIAGE_HALL_DECOR_PHOTO_SLOTS: PhotoSlot[] = [
  { labelEn: 'Main Stage / Hall', labelMr: 'मुख्य स्टेज / हॉल', labelHi: 'मुख्य स्टेज / हॉल', required: true },
  { labelEn: 'Seating Area', labelMr: 'आसनव्यवस्था', labelHi: 'बैठने की व्यवस्था', required: true },
  { labelEn: 'Entrance / Decor', labelMr: 'प्रवेशद्वार / डेकोर', labelHi: 'प्रवेश द्वार / डेकोर', required: true },
  { labelEn: 'Parking / Outside', labelMr: 'पार्किंग / बाहेरचा भाग', labelHi: 'पार्किंग / बाहर का हिस्सा', required: true },
];

export function normalizePhotoSlots(raw: unknown): PhotoSlot[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const labelEn = String(obj.labelEn || '').trim();
      const labelMr = String(obj.labelMr || '').trim();
      const labelHi = String(obj.labelHi || '').trim();
      if (!labelEn && !labelMr && !labelHi) return null;
      return {
        labelEn: labelEn || labelMr || labelHi,
        labelMr,
        labelHi,
        required: obj.required !== false,
      };
    })
    .filter((x): x is PhotoSlot => x !== null);
}

export function getDefaultPhotoSlotsForService(service: {
  id?: string;
  slug?: string;
  nameEn?: string;
} | null | undefined): PhotoSlot[] {
  if (!service) return [];
  const key = `${service.id || ''} ${service.slug || ''} ${service.nameEn || ''}`.toLowerCase();

  if (key.includes('tempo')) return TEMPO_PHOTO_SLOTS.map((s) => ({ ...s }));
  if (key.includes('car_rental') || key.includes('car rental')) {
    return CAR_RENTAL_PHOTO_SLOTS.map((s) => ({ ...s }));
  }
  if (key.includes('beauty') || key.includes('parlour') || key.includes('makeup')) {
    return BEAUTY_PARLOUR_PHOTO_SLOTS.map((s) => ({ ...s }));
  }
  if (
    key.includes('catering') ||
    key.includes('hotel') ||
    key.includes('tiffin') ||
    key.includes('homemade_food')
  ) {
    return CATERING_HOTEL_PHOTO_SLOTS.map((s) => ({ ...s }));
  }
  if (
    key.includes('marriage') ||
    key.includes('hall') ||
    key.includes('lawn') ||
    key.includes('decor')
  ) {
    return MARRIAGE_HALL_DECOR_PHOTO_SLOTS.map((s) => ({ ...s }));
  }
  return [];
}

export function getPhotoSlotLabel(slot: PhotoSlot | undefined, lang: string): string {
  if (!slot) return '';
  if (lang === 'mr' && slot.labelMr) return slot.labelMr;
  if (lang === 'hi' && slot.labelHi) return slot.labelHi;
  return slot.labelEn || slot.labelMr || slot.labelHi || '';
}
