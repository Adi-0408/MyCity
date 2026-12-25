import type { EmergencyHelpline, LocationItem, PlatformSettings, ServiceCategory } from '@/types/models';

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  adDailyRate: 100,
  adDurationDays: 1,
  adDurationOptions: [1, 2, 5, 7, 15, 30],
  gstRate: 14,
  supportHours: '9:00 AM – 8:00 PM • Mon – Sun',
  supportWhatsapp: '919800012345',
  supportPhone: '+91 98000 12345',
  supportEmail: 'support@mycitysangli.in',
};

/**
 * Built-in 8 Indian Emergency Helplines matching the ApnoCity Flutter APK.
 * Used automatically whenever emergencyHelplines is empty or offline.
 */
export const FALLBACK_EMERGENCY_HELPLINES: EmergencyHelpline[] = [
  {
    id: 'em_112',
    title: 'National Emergency (All-in-One)',
    titleMr: 'राष्ट्रीय आपत्कालीन सेवा (सर्वसमावेशक)',
    titleHi: 'राष्ट्रीय आपातकालीन सेवा (सभी एक साथ)',
    subtitle: 'Police, Fire & Medical emergency dispatch',
    subtitleMr: 'पोलीस, अग्निशमन आणि वैद्यकीय आपत्कालीन सेवा',
    subtitleHi: 'पुलिस, अग्निशमन और चिकित्सा आपातकालीन सेवा',
    number: '112',
    city: 'all',
    icon: 'ShieldAlert',
    color: '#DC2626',
    order: 1,
    isActive: true,
  },
  {
    id: 'em_108',
    title: 'Ambulance & Medical',
    titleMr: 'रुग्णवाहिका आणि वैद्यकीय सेवा',
    titleHi: 'एम्बुलेंस और चिकित्सा सेवा',
    subtitle: 'Free 24x7 emergency ambulance service',
    subtitleMr: 'मोफत २४×७ आपत्कालीन रुग्णवाहिका सेवा',
    subtitleHi: 'निःशुल्क 24×7 आपातकालीन एम्बुलेंस सेवा',
    number: '108',
    city: 'all',
    icon: 'Ambulance',
    color: '#EA580C',
    order: 2,
    isActive: true,
  },
  {
    id: 'em_100',
    title: 'Police Control Room',
    titleMr: 'पोलीस नियंत्रण कक्ष',
    titleHi: 'पुलिस नियंत्रण कक्ष',
    subtitle: 'Immediate law enforcement & safety help',
    subtitleMr: 'तात्काळ सुरक्षा आणि पोलीस मदत',
    subtitleHi: 'तत्काल सुरक्षा और पुलिस सहायता',
    number: '100',
    city: 'all',
    icon: 'Siren',
    color: '#1D4ED8',
    order: 3,
    isActive: true,
  },
  {
    id: 'em_101',
    title: 'Fire Brigade',
    titleMr: 'अग्निशमन दल',
    titleHi: 'अग्निशमन दल',
    subtitle: 'Fire accidents & rescue operations',
    subtitleMr: 'आग दुर्घटना आणि बचाव कार्य',
    subtitleHi: 'आग दुर्घटना और बचाव कार्य',
    number: '101',
    city: 'all',
    icon: 'Flame',
    color: '#B91C1C',
    order: 4,
    isActive: true,
  },
  {
    id: 'em_1091',
    title: 'Women Helpline',
    titleMr: 'महिला हेल्पलाइन',
    titleHi: 'महिला हेल्पलाइन',
    subtitle: '24x7 safety & distress assistance for women',
    subtitleMr: 'महिलांसाठी २४×७ सुरक्षा आणि मदत सेवा',
    subtitleHi: 'महिलाओं के लिए 24×7 सुरक्षा और सहायता',
    number: '1091',
    city: 'all',
    icon: 'HeartHandshake',
    color: '#BE185D',
    order: 5,
    isActive: true,
  },
  {
    id: 'em_1912',
    title: 'Electricity Fault (MSEDCL)',
    titleMr: 'वीज बिघाड (महावितरण)',
    titleHi: 'बिजली खराबी (महावितरण)',
    subtitle: 'Power outage, wire fault & transformer complaints',
    subtitleMr: 'वीज खंडित, तार बिघाड व ट्रान्सफॉर्मर तक्रार',
    subtitleHi: 'बिजली कटौती, तार खराबी और ट्रांसफार्मर शिकायत',
    number: '1912',
    city: 'all',
    icon: 'Zap',
    color: '#D97706',
    order: 6,
    isActive: true,
  },
  {
    id: 'em_1930',
    title: 'Cyber Crime Helpline',
    titleMr: 'सायबर गुन्हे हेल्पलाइन',
    titleHi: 'साइबर अपराध हेल्पलाइन',
    subtitle: 'UPI fraud, online scam & financial cyber reports',
    subtitleMr: 'यूपीआय फसवणूक, ऑनलाइन घोटाळे आणि सायबर तक्रार',
    subtitleHi: 'यूपीआई धोखाधड़ी, ऑनलाइन ठगी और साइबर रिपोर्ट',
    number: '1930',
    city: 'all',
    icon: 'Lock',
    color: '#4338CA',
    order: 7,
    isActive: true,
  },
  {
    id: 'em_1098',
    title: 'Childline India',
    titleMr: 'चाइल्डलाइन भारत',
    titleHi: 'चाइल्डलाइन भारत',
    subtitle: 'Child protection & emergency support',
    subtitleMr: 'बाल संरक्षण आणि आपत्कालीन मदत',
    subtitleHi: 'बाल संरक्षण और आपातकालीन सहायता',
    number: '1098',
    city: 'all',
    icon: 'Baby',
    color: '#059669',
    order: 8,
    isActive: true,
  },
];

export const FALLBACK_LOCATIONS: LocationItem[] = [
  { id: 'loc_sangli', name: 'Sangli', nameEn: 'Sangli', nameMr: 'सांगली', nameHi: 'सांगली', type: 'district', order: 1, active: true },
  { id: 'loc_miraj', name: 'Miraj', nameEn: 'Miraj', nameMr: 'मिरज', nameHi: 'मिरज', type: 'town', parentId: 'loc_sangli', order: 2, active: true },
  { id: 'loc_kupwad', name: 'Kupwad', nameEn: 'Kupwad', nameMr: 'कुपवाड', nameHi: 'कुपवाड', type: 'town', parentId: 'loc_sangli', order: 3, active: true },
  { id: 'loc_palus', name: 'Palus', nameEn: 'Palus', nameMr: 'पलूस', nameHi: 'पलूस', type: 'town', parentId: 'loc_sangli', order: 4, active: true },
  { id: 'loc_tasgaon', name: 'Tasgaon', nameEn: 'Tasgaon', nameMr: 'तासगाव', nameHi: 'तासगाव', type: 'town', parentId: 'loc_sangli', order: 5, active: true },
  { id: 'loc_islampur', name: 'Islampur', nameEn: 'Islampur', nameMr: 'इस्लामपूर', nameHi: 'इस्लामपुर', type: 'town', parentId: 'loc_sangli', order: 6, active: true },
  { id: 'loc_karad', name: 'Karad', nameEn: 'Karad', nameMr: 'कराड', nameHi: 'कराड', type: 'district', order: 7, active: true },
  { id: 'loc_satara', name: 'Satara', nameEn: 'Satara', nameMr: 'सातारा', nameHi: 'सतारा', type: 'district', order: 8, active: true },
  { id: 'loc_pune', name: 'Pune', nameEn: 'Pune', nameMr: 'पुणे', nameHi: 'पुणे', type: 'district', order: 9, active: true },
];

/**
 * Maps service slugs/names to APK-extracted real photography under /assets/apnocity/.
 * Used ONLY when a Firestore service document has no custom iconUrl / imageUrl.
 */
const SERVICE_PHOTO_MAP: Array<[RegExp, string]> = [
  [/electric/i, '/assets/apnocity/cat_electrician.jpg'],
  [/plumb/i, '/assets/apnocity/cat_plumber.jpg'],
  [/carpent|wood/i, '/assets/apnocity/cat_carpenter.jpg'],
  [/paint/i, '/assets/apnocity/cat_painter.jpg'],
  [/pop|ceiling/i, '/assets/apnocity/cat_pop_worker.jpg'],
  [/driver|cab|auto/i, '/assets/apnocity/cat_driver.jpg'],
  [/tempo|transport|goods/i, '/assets/apnocity/cat_tempo.jpg'],
  [/jcb|excavat/i, '/assets/apnocity/cat_jcb_rental.jpg'],
  [/cctv|camera|security/i, '/assets/apnocity/cat_cctv_technician.jpg'],
  [/solar/i, '/assets/apnocity/cat_solar_installer.jpg'],
  [/garden|lawn/i, '/assets/apnocity/cat_gardener.jpg'],
  [/tree|cut/i, '/assets/apnocity/cat_tree_cutting.jpg'],
  [/house|clean|maid/i, '/assets/apnocity/cat_housekeeping.jpg'],
  [/baby|care|nanny/i, '/assets/apnocity/cat_baby_caregiver.jpg'],
  [/food|tiffin|cook|homemade/i, '/assets/apnocity/cat_homemade_food.jpg'],
  [/job|vacanc|hiring/i, '/assets/apnocity/cat_jobs.jpg'],
];

export function resolveServiceFallbackImage(service: Pick<ServiceCategory, 'id' | 'slug' | 'nameEn'>): string | null {
  const hay = `${service.id || ''} ${service.slug || ''} ${service.nameEn || ''}`;
  for (const [regex, path] of SERVICE_PHOTO_MAP) {
    if (regex.test(hay)) return path;
  }
  return null;
}

export const FALLBACK_AD_IMAGES = [
  '/assets/apnocity/ad_electronics.jpg',
  '/assets/apnocity/ad_mart.jpg',
  '/assets/apnocity/ad_motors.jpg',
  '/assets/apnocity/ad_showroom.jpg',
] as const;

export const HELP_FAQS = [
  {
    q: {
      en: 'How do I book or contact a local service expert?',
      mr: 'मी स्थानिक सेवा तज्ञ कसे बुक करू किंवा संपर्क साधू?',
      hi: 'मैं किसी स्थानीय सेवा विशेषज्ञ को कैसे बुक या संपर्क करूँ?',
    },
    a: {
      en: 'Choose any service category on the Home screen, browse local pros in your city, and tap Call, WhatsApp, or Book Service to track it inside Bookings.',
      mr: 'होम स्क्रीनवरून कोणतीही सेवा निवडा, तुमच्या शहरातील व्यावसायिक पहा आणि थेट कॉल, व्हॉट्सअॅप किंवा बुक सर्व्हिसवर टॅप करा.',
      hi: 'होम स्क्रीन से कोई भी सेवा चुनें, अपने शहर के विशेषज्ञ देखें और कॉल, व्हाट्सऐप या बुक सर्विस पर टैप करें।',
    },
  },
  {
    q: {
      en: 'How do I post a Business Advertisement or Job Vacancy?',
      mr: 'व्यवसाय जाहिरात किंवा नोकरी भरती कशी पोस्ट करावी?',
      hi: 'व्यवसाय विज्ञापन या नौकरी की रिक्ति कैसे पोस्ट करें?',
    },
    a: {
      en: 'Open "Post Business Ad" from Home or Profile, add your shop/job details and photo, pick duration, and submit. Admin reviews every ad before it goes live.',
      mr: 'होम किंवा प्रोफाइलमधून "जाहिरात पोस्ट करा" उघडा, माहिती व फोटो भरा आणि सबमिट करा. अॅडमिनच्या मंजुरीनंतर जाहिरात लाईव्ह होते.',
      hi: 'होम या प्रोफ़ाइल से "विज्ञापन पोस्ट करें" खोलें, विवरण और फ़ोटो जोड़ें और सबमिट करें। एडमिन की स्वीकृति के बाद विज्ञापन लाइव होता है।',
    },
  },
  {
    q: {
      en: 'Why is my Business Ad showing "Pending Approval"?',
      mr: 'माझी जाहिरात "मंजुरी प्रलंबित" का दिसत आहे?',
      hi: 'मेरा विज्ञापन "अनुमोदन लंबित" क्यों दिखा रहा है?',
    },
    a: {
      en: 'Every submitted ad is reviewed by Admin for accuracy and safety before appearing publicly. Track Pending, Live, or Rejected status in Profile → My Advertisements.',
      mr: 'सुरक्षिततेसाठी प्रत्येक जाहिरात अॅडमिन तपासतो. प्रोफाइल → माझ्या जाहिराती येथे स्थिती पहा.',
      hi: 'सुरक्षा और गुणवत्ता के लिए हर विज्ञापन की समीक्षा एडमिन करता है। प्रोफ़ाइल → मेरे विज्ञापन में स्थिति देखें।',
    },
  },
  {
    q: {
      en: 'Is registering as a Service Partner free or paid?',
      mr: 'सेवा भागीदार म्हणून नोंदणी मोफत आहे की सशुल्क?',
      hi: 'सेवा भागीदार के रूप में पंजीकरण निःशुल्क है या सशुल्क?',
    },
    a: {
      en: 'Pricing depends on the service category you select. Categories priced at ₹0 show a FREE badge and register immediately; others show the exact fee before checkout.',
      mr: 'शुल्क तुम्ही निवडलेल्या सेवा श्रेणीवर अवलंबून असते. ₹0 असलेल्या सेवांसाठी FREE बॅज दिसतो आणि नोंदणी लगेच होते.',
      hi: 'शुल्क आपकी चुनी हुई सेवा श्रेणी पर निर्भर करता है। ₹0 वाली सेवाएं FREE हैं और तुरंत पंजीकृत होती हैं।',
    },
  },
  {
    q: {
      en: 'How do I report an issue with a provider or listing?',
      mr: 'व्यावसायिक किंवा जाहिरातीबद्दल तक्रार कशी नोंदवायची?',
      hi: 'किसी सेवा प्रदाता या विज्ञापन की शिकायत कैसे दर्ज करें?',
    },
    a: {
      en: 'Use the Support Ticket form below or message ApnoCity Support directly on WhatsApp with the listing name and phone number.',
      mr: 'खालील सपोर्ट तिकीट फॉर्म वापरा किंवा थेट व्हॉट्सअॅपवर अपनोसिटी सपोर्टशी संपर्क साधा.',
      hi: 'नीचे दिए सपोर्ट टिकट फ़ॉर्म का उपयोग करें या सीधे व्हाट्सऐप पर अपनोसिटी सपोर्ट को संदेश भेजें।',
    },
  },
] as const;
