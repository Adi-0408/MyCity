/**
 * Central editable configuration for apnocity.
 * Update counters, prices, links, contact details, and placeholder content here.
 */
export const CONFIG = {
  brand: {
    name: 'apnocity',
    nameMr: 'apnocity',
    nameHi: 'apnocity',
    region: 'Sangli, Maharashtra',
    regionMr: 'सांगली, महाराष्ट्र',
    regionHi: 'सांगली, महाराष्ट्र',
    madeIn: 'Made in Sangli',
    madeInMr: 'सांगलीत निर्मित',
    madeInHi: 'सांगली में निर्मित',
  },

  // TODO: Replace placeholder contact details before production launch
  contact: {
    phone: '+91 98000 12345',
    phoneHref: 'tel:+919800012345',
    email: 'support@mycitysangli.in',
    whatsappNumber: '919800012345',
  },

  // TODO: Replace placeholder store links once apps are published
  storeLinks: {
    googlePlay: '#download-android',
    appStore: '#download-ios',
  },

  // TODO: Replace placeholder counters with live production metrics
  stats: [
    { id: 'providers', value: 1250, suffix: '+', labelKey: 'stats.providers' },
    { id: 'towns', value: 45, suffix: '+', labelKey: 'stats.towns' },
    { id: 'categories', value: 18, suffix: '', labelKey: 'stats.categories' },
    { id: 'jobs', value: 320, suffix: '+', labelKey: 'stats.jobs' },
  ],

  // Pricing defaults matching the Business Panel sketch (1D: 100, 2D: 200, 5D: 500 + GST)
  adPricing: {
    dailyRate: 100,
    daySteps: [1, 2, 5],
    defaultGstPercent: 14, // Sketch shows 500 + 70 GST = 570; editable in Admin Panel
  },

  // Profession marquee rows (also merges dynamically with published admin categories)
  professionMarqueeRow1: [
    { key: 'plumber', en: 'Plumber', mr: 'प्लंबर', hi: 'प्लंबर' },
    { key: 'electrician', en: 'Electrician', mr: 'इलेक्ट्रिशियन', hi: 'इलेक्ट्रीशियन' },
    { key: 'painter', en: 'Painter', mr: 'पेंटर', hi: 'पेंटर' },
    { key: 'driver', en: 'Driver', mr: 'ड्रायव्हर', hi: 'ड्राइवर' },
    { key: 'tempo', en: 'Tempo', mr: 'टेम्पो सेवा', hi: 'टेम्पो सेवा' },
  ],
  professionMarqueeRow2: [
    { key: 'carpenter', en: 'Carpenter', mr: 'सुतार', hi: 'बढ़ई' },
    { key: 'mechanic', en: 'Mechanic', mr: 'मेकॅनिक', hi: 'मैकेनिक' },
    { key: 'tutor', en: 'Tutor', mr: 'शिकवणी शिक्षक', hi: 'ट्यूशन शिक्षक' },
    { key: 'cook', en: 'Cook', mr: 'स्वयंपाकी', hi: 'रसोइया' },
    { key: 'acRepair', en: 'AC & Fridge Repair', mr: 'एसी आणि फ्रीज दुरुस्ती', hi: 'एसी और फ्रिज मरम्मत' },
  ],

  // Districts shown in Jobs & Vacancies section (matches sketch)
  jobDistricts: [
    { id: 'loc_sangli', en: 'Sangli', mr: 'सांगली', hi: 'सांगली' },
    { id: 'loc_pune', en: 'Pune', mr: 'पुणे', hi: 'पुणे' },
    { id: 'loc_satara', en: 'Satara', mr: 'सातारा', hi: 'सतारा' },
    { id: 'loc_karad', en: 'Karad', mr: 'कराड', hi: 'कराड' },
  ],

  // TODO: Placeholder testimonials with fictional sample names — replace with real user quotes
  testimonials: [
    {
      id: 't1',
      nameEn: 'Rohan Kulkarni (Sample)',
      nameMr: 'रोहन कुलकर्णी (नमुना नाव)',
      nameHi: 'रोहन कुलकर्णी (नमूना नाम)',
      roleEn: 'Homeowner, Vishrambag, Sangli',
      roleMr: 'ग्राहक, विश्रामबाग, सांगली',
      roleHi: 'ग्राहक, विश्रामबाग, सांगली',
      quoteEn:
        'Found a verified plumber in 2 minutes on Sunday morning. Called directly without paying any broker commission.',
      quoteMr:
        'रविवारी सकाळी २ मिनिटांत पडताळलेला प्लंबर मिळाला. कोणताही मध्यस्थ न घेता थेट कॉल करून काम झाले.',
      quoteHi:
        'रविवार सुबह 2 मिनट में सत्यापित प्लंबर मिल गया। बिना किसी बिचौलिए के सीधे कॉल करके काम हो गया।',
    },
    {
      id: 't2',
      nameEn: 'Mahesh Jadhav (Sample)',
      nameMr: 'महेश जाधव (नमुना नाव)',
      nameHi: 'महेश जाधव (नमूना नाम)',
      roleEn: 'Painter & Contractor, Miraj',
      roleMr: 'पेंटर आणि कंत्राटदार, मिरज',
      roleHi: 'पेंटर और ठेकेदार, मिरज',
      quoteEn:
        'After Aadhaar verification on apnocity, I get regular painting calls from Miraj, Kupwad and Palus.',
      quoteMr:
        'apnocity वर आधार पडताळणीनंतर मला मिरज, कुपवाड आणि पलूसमधून नियमित कामाचे कॉल येतात.',
      quoteHi:
        'apnocity पर आधार सत्यापन के बाद मुझे मिरज, कुपवाड और पलूस से नियमित काम के कॉल आते हैं।',
    },
    {
      id: 't3',
      nameEn: 'Sneha Patil (Sample)',
      nameMr: 'स्नेहा पाटील (नमुना नाव)',
      nameHi: 'स्नेहा पाटील (नमूना नाम)',
      roleEn: 'Showroom Manager, Karad',
      roleMr: 'शोरूम व्यवस्थापक, कराड',
      roleHi: 'शोरूम प्रबंधक, कराड',
      quoteEn:
        'Posted 3 vacancies in 5 minutes with a 5-day ad. Candidates called and messaged on WhatsApp the very next morning.',
      quoteMr:
        '५ दिवसांच्या जाहिरातीत ३ पदांसाठी भरती टाकली. दुसऱ्याच दिवशी सकाळी कॉल आणि व्हॉट्सअॅपवर प्रतिसाद आला.',
      quoteHi:
        '5 दिन के विज्ञापन में 3 पदों की भर्ती डाली। अगली ही सुबह कॉल और व्हाट्सऐप पर जवाब आ गया।',
    },
  ],
};
