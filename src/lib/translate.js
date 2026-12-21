const CACHE_KEY = 'mycity_mr_cache_v1';
const DEVANAGARI_RE = /[\u0900-\u097F]/;

/**
 * Fast local English -> Marathi dictionary for common apnocity categories,
 * Sangli-region towns, form labels, and plan/job terms.
 */
const EXACT_DICTIONARY = {
  plumber: 'प्लंबर',
  electrician: 'इलेक्ट्रिशियन',
  painter: 'पेंटर',
  driver: 'ड्रायव्हर',
  tempo: 'टेम्पो सेवा',
  carpenter: 'सुतार',
  mechanic: 'मेकॅनिक',
  tutor: 'शिकवणी शिक्षक',
  cook: 'स्वयंपाकी',
  'ac & fridge repair': 'एसी आणि फ्रीज दुरुस्ती',
  'ac repair': 'एसी दुरुस्ती',
  'jobs & vacancies': 'नोकऱ्या',
  'new service': 'नवीन सेवा',
  'service professional': 'सेवा व्यावसायिक',
  'vehicle & transport': 'वाहन आणि प्रवास सेवा',
  'experience (years)': 'अनुभव (वर्षे)',
  'work hours / day': 'कामाची वेळ',
  gender: 'लिंग',
  male: 'पुरुष',
  female: 'महिला',
  other: 'इतर',
  'day / night availability': 'दिवस / रात्र उपलब्धता',
  'day only': 'फक्त दिवस',
  'day & night': 'दिवस आणि रात्र',
  'food preference (veg / non-veg)': 'शाकाहारी / मांसाहारी',
  veg: 'शाकाहारी',
  'non-veg': 'मांसाहारी',
  'house wiring support': 'घरगुती वायरिंग काम',
  'driving experience': 'ड्रायव्हिंग अनुभव',
  'kilometres driven': 'एकूण किमी चालवलेले',
  'car name & seater': 'गाडीचे नाव आणि सीटर',
  'local / outstation': 'लोकल / आऊटस्टेशन',
  'local & outstation': 'लोकल आणि आऊटस्टेशन',
  'local only': 'फक्त लोकल',
  'vehicle / car photo': 'गाडीचा फोटो',
  'tempo model & capacity': 'टेम्पो मॉडेल व क्षमता',
  'tempo photo': 'टेम्पोचा फोटो',
  'modular kitchen & furniture': 'मॉड्युलर किचन व फर्निचर',
  sangli: 'सांगली',
  miraj: 'मिरज',
  kupwad: 'कुपवाड',
  palus: 'पलूस',
  tasgaon: 'तासगाव',
  islampur: 'इस्लामपूर',
  bhilawadi: 'भिलवडी',
  brahmanal: 'ब्रम्हनाळ',
  madhavnagar: 'माधवनगर',
  karad: 'कराड',
  satara: 'सातारा',
  pune: 'पुणे',
  vita: 'विटा',
  'kavathe mahankal': 'कवठे महांकाळ',
  'all towns': 'सर्व शहरे',
  'monthly plan': 'मासिक प्लॅन',
  '6-month plan': '६ महिने प्लॅन',
  'annual pro plan': 'वार्षिक प्लॅन',
  'full time': 'पूर्ण वेळ',
  'part time': 'अर्धवेळ',
  'explore now': 'पहा',
  'browse pros': 'व्यावसायिक पहा',
  'post job ad': 'जाहिरात टाका',
};

const memoryCache = new Map();
const inFlightRequests = new Map();

function loadPersistentCache() {
  if (typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string' && v) memoryCache.set(k, v);
      }
    }
  } catch {
    // Ignore storage access errors
  }
}

function savePersistentCache(key, value) {
  memoryCache.set(key, value);
  if (typeof localStorage === 'undefined') return;
  try {
    const obj = {};
    for (const [k, v] of memoryCache.entries()) {
      obj[k] = v;
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore storage quota errors
  }
}

loadPersistentCache();

export function hasDevanagari(text) {
  return DEVANAGARI_RE.test(String(text || ''));
}

export function lookupCachedMarathi(text) {
  const clean = String(text || '').trim();
  if (!clean) return '';
  if (hasDevanagari(clean)) return clean;

  const dictHit = EXACT_DICTIONARY[clean.toLowerCase()];
  if (dictHit) return dictHit;

  if (memoryCache.has(clean)) return memoryCache.get(clean);
  return null;
}

/**
 * Splits long text into chunks under maxChunkLen so GET translation requests stay safe.
 */
function chunkText(text, maxChunkLen = 900) {
  if (text.length <= maxChunkLen) return [text];
  const chunks = [];
  let remaining = text;
  while (remaining.length > maxChunkLen) {
    let splitIdx = remaining.lastIndexOf('\n', maxChunkLen);
    if (splitIdx < maxChunkLen * 0.4) splitIdx = remaining.lastIndexOf('. ', maxChunkLen);
    if (splitIdx < maxChunkLen * 0.4) splitIdx = remaining.lastIndexOf(' ', maxChunkLen);
    if (splitIdx <= 0) splitIdx = maxChunkLen;
    chunks.push(remaining.slice(0, splitIdx + 1).trim());
    remaining = remaining.slice(splitIdx + 1).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}

async function fetchGoogleTranslateEnToMr(text) {
  const chunks = chunkText(text);
  const translatedChunks = [];

  for (const chunk of chunks) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 4000) : null;
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=mr&dt=t&q=${encodeURIComponent(
        chunk
      )}`;
      const res = await fetch(url, controller ? { signal: controller.signal } : undefined);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const translated = Array.isArray(data?.[0]) ? data[0].map((part) => part?.[0] || '').join('') : '';
      if (!translated) throw new Error('Empty translation payload');
      translatedChunks.push(translated.trim());
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  return translatedChunks.join(' ').trim();
}

/**
 * Translates English text to Marathi using local dictionary, cache, and Google Translate,
 * falling back cleanly to the source text if offline.
 */
export async function translateToMarathi(text, maxLen = 0) {
  const clean = String(text || '').trim();
  if (!clean) return '';

  const clamp = (val) => (maxLen > 0 ? val.slice(0, maxLen) : val);

  const cached = lookupCachedMarathi(clean);
  if (cached !== null) return clamp(cached);

  if (inFlightRequests.has(clean)) {
    const pendingResult = await inFlightRequests.get(clean);
    return clamp(pendingResult);
  }

  const requestPromise = (async () => {
    try {
      const translated = await fetchGoogleTranslateEnToMr(clean);
      if (translated) {
        savePersistentCache(clean, translated);
        return translated;
      }
    } catch {
      // Offline or blocked: fall back to dictionary word replacements or clean source text
    }
    return clean;
  })().finally(() => {
    inFlightRequests.delete(clean);
  });

  inFlightRequests.set(clean, requestPromise);
  const finalResult = await requestPromise;
  return clamp(finalResult);
}
