import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { CACHE_TTL_MS, FIRESTORE_PATHS, STORAGE_KEYS } from '@/lib/firestorePaths';
import { withTtlCache } from '@/lib/ttlCache';
import {
  DEFAULT_PLATFORM_SETTINGS,
  FALLBACK_EMERGENCY_HELPLINES,
  FALLBACK_LOCATIONS,
} from '@/data/defaults';
import { normalizeAdDurationOptions } from '@/lib/pricingUtils';
import type {
  CategoryField,
  EmergencyHelpline,
  LocationItem,
  PlatformSettings,
  ServiceCategory,
} from '@/types/models';

function normalizeServiceDoc(id: string, raw: Partial<ServiceCategory>, defaultSection?: string): ServiceCategory {
  return {
    ...raw,
    id,
    nameEn: raw.nameEn || 'Service',
    section: raw.section || defaultSection || 'home',
    subscriptionPrice: Number(raw.subscriptionPrice ?? 0) || 0,
  } as ServiceCategory;
}

export async function fetchServices(forceRefresh = false): Promise<ServiceCategory[]> {
  return withTtlCache(
    STORAGE_KEYS.cacheServices,
    CACHE_TTL_MS.services,
    async () => {
      const [homeSnap, weddingSnap, flatSnap] = await Promise.all([
        getDocs(collection(firestore, ...FIRESTORE_PATHS.servicesHomeItems)).catch(() => null),
        getDocs(collection(firestore, ...FIRESTORE_PATHS.servicesWeddingItems)).catch(() => null),
        getDocs(collection(firestore, FIRESTORE_PATHS.services)),
      ]);

      const merged = new Map<string, ServiceCategory>();

      // Flat legacy docs first (skip container docs 'home' & 'wedding')
      flatSnap.docs.forEach((d) => {
        if (d.id === 'home' || d.id === 'wedding') return;
        merged.set(d.id, normalizeServiceDoc(d.id, d.data() as Partial<ServiceCategory>));
      });

      // Organized subcollection docs take precedence
      homeSnap?.docs.forEach((d) => {
        merged.set(d.id, normalizeServiceDoc(d.id, d.data() as Partial<ServiceCategory>, 'home'));
      });
      weddingSnap?.docs.forEach((d) => {
        merged.set(d.id, normalizeServiceDoc(d.id, d.data() as Partial<ServiceCategory>, 'wedding'));
      });

      return Array.from(merged.values())
        .filter((s) => {
          if (s.isActive === false) return false;
          if (s.status && !['published', 'active', 'live'].includes(s.status.toLowerCase())) {
            return false;
          }
          return true;
        })
        .sort((a, b) => {
          const diff = (a.order ?? a.sortOrder ?? 999) - (b.order ?? b.sortOrder ?? 999);
          if (diff !== 0) return diff;
          return String(a.nameEn || '').localeCompare(String(b.nameEn || ''));
        });
    },
    { forceRefresh }
  );
}

/**
 * Fetches a single service document directly from Firestore
 * checking `services/home/items`, `services/wedding/items`, and flat `services/{serviceId}`.
 */
export async function fetchServiceById(serviceId: string): Promise<ServiceCategory | null> {
  if (!serviceId || serviceId === 'home' || serviceId === 'wedding') return null;
  const [homeDoc, weddingDoc, flatDoc] = await Promise.all([
    getDoc(doc(firestore, ...FIRESTORE_PATHS.servicesHomeItems, serviceId)).catch(() => null),
    getDoc(doc(firestore, ...FIRESTORE_PATHS.servicesWeddingItems, serviceId)).catch(() => null),
    getDoc(doc(firestore, FIRESTORE_PATHS.services, serviceId)),
  ]);
  if (weddingDoc?.exists()) {
    return normalizeServiceDoc(weddingDoc.id, weddingDoc.data() as Partial<ServiceCategory>, 'wedding');
  }
  if (homeDoc?.exists()) {
    return normalizeServiceDoc(homeDoc.id, homeDoc.data() as Partial<ServiceCategory>, 'home');
  }
  if (flatDoc.exists()) {
    return normalizeServiceDoc(flatDoc.id, flatDoc.data() as Partial<ServiceCategory>);
  }
  return null;
}

export async function fetchLocations(forceRefresh = false): Promise<LocationItem[]> {
  return withTtlCache(
    STORAGE_KEYS.cacheLocations,
    CACHE_TTL_MS.locations,
    async () => {
      try {
        const snap = await getDocs(collection(firestore, FIRESTORE_PATHS.locations));
        const items = snap.docs.map((d) => {
          const raw = d.data() as Partial<LocationItem>;
          return {
            ...raw,
            id: d.id,
            name: raw.name || raw.nameEn || d.id,
            nameEn: raw.nameEn || raw.name || d.id,
            type: raw.type || (raw.level === 'district' ? 'district' : 'town'),
          } as LocationItem;
        });
        const active = items
          .filter((l) => l.active !== false)
          .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
        return active.length > 0 ? active : FALLBACK_LOCATIONS;
      } catch {
        return FALLBACK_LOCATIONS;
      }
    },
    { forceRefresh }
  );
}

export async function fetchPlatformSettings(forceRefresh = false): Promise<PlatformSettings> {
  return withTtlCache(
    STORAGE_KEYS.cacheSettings,
    CACHE_TTL_MS.settings,
    async () => {
      try {
        const snap = await getDoc(
          doc(firestore, FIRESTORE_PATHS.settingsCollection, FIRESTORE_PATHS.settingsPlatformDocId)
        );
        if (!snap.exists()) return DEFAULT_PLATFORM_SETTINGS;
        const data = snap.data() as Partial<PlatformSettings>;
        return {
          ...DEFAULT_PLATFORM_SETTINGS,
          ...data,
          adDailyRate: Number(data.adDailyRate ?? DEFAULT_PLATFORM_SETTINGS.adDailyRate) || 100,
          adDurationDays: Math.max(1, Number(data.adDurationDays ?? 1) || 1),
          adDurationOptions: normalizeAdDurationOptions(data.adDurationOptions),
          gstRate: Math.min(100, Math.max(0, Number(data.gstRate ?? DEFAULT_PLATFORM_SETTINGS.gstRate))),
        };
      } catch {
        return DEFAULT_PLATFORM_SETTINGS;
      }
    },
    { forceRefresh }
  );
}

export async function fetchCategoryFields(
  categoryId: string,
  forceRefresh = false
): Promise<CategoryField[]> {
  if (!categoryId) return [];
  return withTtlCache(
    `${STORAGE_KEYS.cacheCatFieldsPrefix}${categoryId}`,
    CACHE_TTL_MS.categoryFields,
    async () => {
      const colRef = collection(firestore, FIRESTORE_PATHS.categoryFields);
      const q1 = query(colRef, where('categoryId', '==', categoryId));
      let snap = await getDocs(q1);
      if (snap.empty) {
        // Compatibility with docs keyed by serviceId instead of categoryId
        const q2 = query(colRef, where('serviceId', '==', categoryId));
        snap = await getDocs(q2);
      }
      return snap.docs
        .map((d) => {
          const raw = d.data() as Partial<CategoryField>;
          return {
            ...raw,
            id: d.id,
            fieldKey: raw.fieldKey || raw.key || d.id,
            label: raw.label || raw.labelEn || raw.key || 'Field',
            fieldType: raw.fieldType || 'text',
            isRequired: Boolean(raw.isRequired ?? raw.required ?? false),
            order: Number(raw.order ?? 999),
          } as CategoryField;
        })
        .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
    },
    { forceRefresh }
  );
}

export interface HelplinesResult {
  items: EmergencyHelpline[];
  isFallback: boolean;
}

export async function fetchEmergencyHelplines(forceRefresh = false): Promise<HelplinesResult> {
  return withTtlCache(
    STORAGE_KEYS.cacheHelplines,
    CACHE_TTL_MS.helplines,
    async () => {
      try {
        const snap = await getDocs(collection(firestore, FIRESTORE_PATHS.emergencyHelplines));
        const active = snap.docs
          .map((d) => {
            const raw = d.data() as Partial<EmergencyHelpline>;
            return {
              ...raw,
              id: d.id,
              title: raw.title || 'Helpline',
              number: String(raw.number || ''),
              city: raw.city || 'all',
              order: Number(raw.order ?? 999),
              isActive: raw.isActive !== false,
            } as EmergencyHelpline;
          })
          .filter((h) => h.isActive !== false && h.number.trim().length > 0)
          .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

        if (active.length === 0) {
          return { items: FALLBACK_EMERGENCY_HELPLINES, isFallback: true };
        }
        return { items: active, isFallback: false };
      } catch {
        return { items: FALLBACK_EMERGENCY_HELPLINES, isFallback: true };
      }
    },
    { forceRefresh }
  );
}
