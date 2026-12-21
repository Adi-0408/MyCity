/**
 * Central editable configuration for apnocity.
 * Update counters, prices, links, contact details, and placeholder content here.
 */
export const CONFIG = {
  brand: {
    name: 'apnocity',
    nameMr: 'अपनोसिटी',
    region: 'Sangli, Maharashtra',
    madeIn: 'Made in Sangli',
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
    { key: 'plumber', en: 'Plumber', mr: 'प्लंबर' },
    { key: 'electrician', en: 'Electrician', mr: 'इलेक्ट्रिशियन' },
    { key: 'painter', en: 'Painter', mr: 'पेंटर' },
    { key: 'driver', en: 'Driver', mr: 'ड्रायव्हर' },
    { key: 'tempo', en: 'Tempo', mr: 'टेम्पो सेवा' },
  ],
  professionMarqueeRow2: [
    { key: 'carpenter', en: 'Carpenter', mr: 'सुतार' },
    { key: 'mechanic', en: 'Mechanic', mr: 'मेकॅनिक' },
    { key: 'tutor', en: 'Tutor', mr: 'शिकवणी शिक्षक' },
    { key: 'cook', en: 'Cook', mr: 'स्वयंपाकी' },
    { key: 'acRepair', en: 'AC & Fridge Repair', mr: 'एसी आणि फ्रीज दुरुस्ती' },
  ],

  // Districts shown in Jobs & Vacancies section (matches sketch)
  jobDistricts: [
    { id: 'loc_sangli', en: 'Sangli', mr: 'सांगली' },
    { id: 'loc_pune', en: 'Pune', mr: 'पुणे' },
    { id: 'loc_satara', en: 'Satara', mr: 'सातारा' },
    { id: 'loc_karad', en: 'Karad', mr: 'कराड' },
  ],

  // TODO: Placeholder testimonials with fictional sample names — replace with real user quotes
  testimonials: [
    {
      id: 't1',
      nameEn: 'Rohan Kulkarni (Placeholder)',
      nameMr: 'रोहन कुलकर्णी (नमुना नाव)',
      roleEn: 'Homeowner, Vishrambag, Sangli',
      roleMr: 'ग्राहक, विश्रामबाग, सांगली',
      quoteEn:
        'Found a verified plumber in 2 minutes on Sunday morning. Called directly without paying any broker commission.',
      quoteMr:
        'रविवारी सकाळी २ मिनिटांत व्हेरिफाय प्लंबर मिळाला. कोणताही मध्यस्थ न घेता थेट कॉल करून काम झाले.',
    },
    {
      id: 't2',
      nameEn: 'Mahesh Jadhav (Placeholder)',
      nameMr: 'महेश जाधव (नमुना नाव)',
      roleEn: 'Painter & Contractor, Miraj',
      roleMr: 'पेंटर आणि कंत्राटदार, मिरज',
      quoteEn:
        'After Aadhaar approval on apnocity, I get regular painting calls from Miraj, Kupwad and Palus.',
      quoteMr:
        'अपनोसिटीवर आधार पडताळणीनंतर मला मिरज, कुपवाड आणि पलूसमधून नियमित कामाचे कॉल येतात.',
    },
    {
      id: 't3',
      nameEn: 'Sneha Patil (Placeholder)',
      nameMr: 'स्नेहा पाटील (नमुना नाव)',
      roleEn: 'Showroom Manager, Karad',
      roleMr: 'शोरूम व्यवस्थापक, कराड',
      quoteEn:
        'Posted 3 vacancies in 5 minutes with a 5-day ad. Candidates called and messaged on WhatsApp the very next morning.',
      quoteMr:
        '५ दिवसांच्या जाहिरातीत ३ पदांसाठी भरती टाकली. दुसऱ्याच दिवशी सकाळी कॉल आणि व्हॉट्सअॅपवर प्रतिसाद आला.',
    },
  ],
};
