import type { AppLanguage, EmergencyHelpline, LocationItem } from '@/types/models';

export function getLocationDisplayName(loc: LocationItem, lang: AppLanguage): string {
  if (lang === 'mr' && loc.nameMr?.trim()) return loc.nameMr.trim();
  if (lang === 'hi' && loc.nameHi?.trim()) return loc.nameHi.trim();
  if (lang === 'hi' && loc.nameMr?.trim()) return loc.nameMr.trim();
  return loc.nameEn || loc.name;
}

export function localizeCityText(
  cityName: string | undefined,
  locations: LocationItem[],
  lang: AppLanguage
): string {
  const raw = String(cityName || '').trim();
  if (!raw || raw.toLowerCase() === 'all' || raw.toLowerCase() === 'all cities') {
    if (lang === 'mr') return 'सर्व शहरे';
    if (lang === 'hi') return 'सभी शहर';
    return 'All Cities';
  }
  if (lang === 'en') return raw;
  const match = locations.find((l) => {
    const en = (l.nameEn || l.name || '').toLowerCase();
    return en === raw.toLowerCase() || l.id.toLowerCase() === raw.toLowerCase();
  });
  return match ? getLocationDisplayName(match, lang) : raw;
}

export function getLocationTypeLabel(type: string | undefined, lang: AppLanguage): string {
  const t = String(type || 'city').toLowerCase();
  if (lang === 'mr') {
    if (t === 'district') return 'जिल्हा';
    if (t === 'taluka') return 'तालुका';
    if (t === 'village') return 'गाव';
    return 'शहर';
  }
  if (lang === 'hi') {
    if (t === 'district') return 'ज़िला';
    if (t === 'taluka') return 'तहसील';
    if (t === 'village') return 'गाँव';
    return 'शहर';
  }
  if (t === 'district') return 'District';
  if (t === 'taluka') return 'Taluka';
  if (t === 'village') return 'Village';
  return 'City';
}

export function getJobTypeLabel(jobType: string | undefined, lang: AppLanguage): string {
  const raw = String(jobType || '').trim().toLowerCase();
  if (raw.includes('part')) {
    return lang === 'mr' ? 'अर्धवेळ' : lang === 'hi' ? 'पार्ट टाइम' : 'Part time';
  }
  if (raw.includes('full')) {
    return lang === 'mr' ? 'पूर्णवेळ' : lang === 'hi' ? 'फुल टाइम' : 'Full time';
  }
  if (!raw) {
    return lang === 'mr' ? 'व्यवसाय जाहिरात' : lang === 'hi' ? 'व्यवसाय विज्ञापन' : 'Business Ad';
  }
  return jobType || '';
}

export function getExperienceLabel(exp: string | undefined, lang: AppLanguage): string {
  const raw = String(exp || '').trim().toLowerCase();
  if (!raw) return lang === 'mr' ? 'कोणताही' : lang === 'hi' ? 'कोई भी' : 'Any';
  if (raw.includes('fresh')) {
    return lang === 'mr' ? 'नवशिका' : lang === 'hi' ? 'नया / फ्रेशर' : 'Fresher';
  }
  if (raw.includes('1') && raw.includes('2')) {
    return lang === 'mr' ? '१–२ वर्षे' : lang === 'hi' ? '1–2 वर्ष' : '1–2 yrs';
  }
  if (raw.includes('3+')) {
    return lang === 'mr' ? '३+ वर्षे' : lang === 'hi' ? '3+ वर्ष' : '3+ yrs';
  }
  return exp || '';
}

export function getBookingStatusLabel(status: string, lang: AppLanguage): string {
  const s = String(status || '').toLowerCase();
  const map: Record<string, Record<AppLanguage, string>> = {
    requested: { en: 'Requested', mr: 'विनंती पाठवली', hi: 'अनुरोध भेजा गया' },
    accepted: { en: 'Accepted', mr: 'स्वीकारले', hi: 'स्वीकृत' },
    rejected: { en: 'Rejected', mr: 'नाकारले', hi: 'अस्वीकृत' },
    called: { en: 'Called', mr: 'कॉल केला', hi: 'कॉल किया गया' },
    on_the_way: { en: 'On the Way', mr: 'मार्गावर आहे', hi: 'रास्ते में' },
    completed: { en: 'Completed', mr: 'पूर्ण झाले', hi: 'पूरा हुआ' },
    cancelled: { en: 'Cancelled', mr: 'रद्द केले', hi: 'रद्द किया गया' },
  };
  return map[s]?.[lang] || s.replace(/_/g, ' ');
}

export function getSlotLabel(slot: string, lang: AppLanguage): string {
  if (slot === 'Direct Call') {
    return lang === 'mr' ? 'थेट कॉल' : lang === 'hi' ? 'सीधी कॉल' : 'Direct Call';
  }
  if (lang === 'en') return slot;
  return slot
    .replace(/AM/g, lang === 'mr' ? 'स.' : 'सुबह')
    .replace(/PM/g, lang === 'mr' ? 'दु./सायं.' : 'दोप./शाम');
}

export function getHelplineTitle(h: EmergencyHelpline, lang: AppLanguage): string {
  if (lang === 'mr' && h.titleMr) return h.titleMr;
  if (lang === 'hi' && h.titleHi) return h.titleHi;
  return h.title;
}

export function getHelplineSubtitle(h: EmergencyHelpline, lang: AppLanguage): string {
  if (lang === 'mr' && h.subtitleMr) return h.subtitleMr;
  if (lang === 'hi' && h.subtitleHi) return h.subtitleHi;
  return h.subtitle || '';
}
