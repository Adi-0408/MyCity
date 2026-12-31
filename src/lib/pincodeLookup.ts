export interface PincodeInfo {
  pincode: string;
  city: string;
  district: string;
  state: string;
  villages: string[];
  displayLabel: string;
}

const pincodeCache = new Map<string, PincodeInfo | null>();

/**
 * Resolves a 6-digit Indian pincode to its post offices / villages, city (taluka/block), and district
 * using the public India Post API, with in-memory caching.
 */
export async function lookupIndianPincode(rawPincode: string): Promise<PincodeInfo | null> {
  const pincode = rawPincode.replace(/\D/g, '');
  if (pincode.length !== 6) return null;

  if (pincodeCache.has(pincode)) {
    return pincodeCache.get(pincode) ?? null;
  }

  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
    if (!res.ok) {
      pincodeCache.set(pincode, null);
      return null;
    }
    const data = (await res.json()) as Array<{
      Status?: string;
      PostOffice?: Array<{
        Name?: string;
        Block?: string;
        District?: string;
        State?: string;
        Division?: string;
      }>;
    }>;

    const entry = Array.isArray(data) ? data[0] : null;
    const offices = entry?.Status === 'Success' && Array.isArray(entry.PostOffice) ? entry.PostOffice : [];

    if (offices.length === 0) {
      pincodeCache.set(pincode, null);
      return null;
    }

    const villageSet = new Set<string>();
    let city = '';
    let district = '';
    let state = '';

    for (const po of offices) {
      const name = String(po.Name || '').trim();
      const block = String(po.Block || '').trim();
      const dist = String(po.District || '').trim();
      const st = String(po.State || '').trim();

      if (name && name.toLowerCase() !== 'na') villageSet.add(name);
      if (!city && block && block.toLowerCase() !== 'na') city = block;
      if (!district && dist && dist.toLowerCase() !== 'na') district = dist;
      if (!state && st && st.toLowerCase() !== 'na') state = st;
    }

    const villages = Array.from(villageSet);
    const exactDistrictOffice = villages.find(
      (v) => district && v.toLowerCase() === district.toLowerCase()
    );
    const primary = exactDistrictOffice || district || city || villages[0] || '';
    const parts: string[] = [];
    if (primary) parts.push(primary);
    if (city && !parts.some((p) => p.toLowerCase() === city.toLowerCase())) parts.push(city);
    if (district && !parts.some((p) => p.toLowerCase() === district.toLowerCase())) {
      parts.push(district);
    }
    if (state && !parts.some((p) => p.toLowerCase() === state.toLowerCase())) {
      parts.push(state);
    }

    const info: PincodeInfo = {
      pincode,
      city: exactDistrictOffice || city || district,
      district,
      state,
      villages,
      displayLabel: parts.join(', '),
    };

    pincodeCache.set(pincode, info);
    return info;
  } catch {
    return null;
  }
}
