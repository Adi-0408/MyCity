import { create } from 'zustand';
import type { User } from 'firebase/auth';
import { STORAGE_KEYS } from '@/lib/firestorePaths';
import { DEFAULT_PLATFORM_SETTINGS, FALLBACK_LOCATIONS } from '@/data/defaults';
import {
  fetchLocations,
  fetchPlatformSettings,
  fetchServices,
} from '@/data/repositories/catalogRepo';
import { fetchLiveJobAds } from '@/data/repositories/adsJobsRepo';
import { syncFavoriteIds } from '@/data/repositories/userRepo';
import { getAppCopy } from '@/i18n/appTranslations';
import type {
  AppLanguage,
  AppThemeMode,
  JobAdRecord,
  LocationItem,
  PlatformSettings,
  ProviderRecord,
  SavedSeekerInfo,
  ServiceCategory,
  UserProfile,
} from '@/types/models';

function readStorage(key: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  try {
    return window.localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // no-op
  }
}

function readSeekerInfo(): SavedSeekerInfo {
  if (typeof window === 'undefined') {
    return { applicantName: '', applicantPhone: '', experience: 'Fresher' };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.seekerInfo);
    if (!raw) return { applicantName: '', applicantPhone: '', experience: 'Fresher' };
    const parsed = JSON.parse(raw) as Partial<SavedSeekerInfo>;
    return {
      applicantName: parsed.applicantName || '',
      applicantPhone: parsed.applicantPhone || '',
      experience: parsed.experience || 'Fresher',
    };
  } catch {
    return { applicantName: '', applicantPhone: '', experience: 'Fresher' };
  }
}

export interface ToastItem {
  id: string;
  message: string;
  variant: 'success' | 'error' | 'info';
}

interface AppStoreState {
  // Preferences (persisted to exact APK localStorage keys)
  selectedCity: string;
  lang: AppLanguage;
  themeMode: AppThemeMode;
  setCity: (city: string) => void;
  setLang: (lang: AppLanguage) => void;
  setThemeMode: (mode: AppThemeMode) => void;

  // Auth & Single Shared User Profile
  authReady: boolean;
  authUser: User | null;
  userProfile: UserProfile | null;
  setAuthState: (user: User | null, profile: UserProfile | null, ready?: boolean) => void;
  setUserProfile: (profile: UserProfile | null) => void;

  // Favorites (hydrated from users/{uid}, cleared on logout)
  favoriteProviders: string[];
  favoriteAds: string[];
  toggleFavoriteProvider: (providerId: string) => Promise<boolean>;
  toggleFavoriteAd: (adId: string) => Promise<boolean>;

  // Cached catalog & shared entity pools (avoid refetching on Favorites/Providers)
  services: ServiceCategory[];
  locations: LocationItem[];
  settings: PlatformSettings;
  liveAds: JobAdRecord[];
  catalogLoaded: boolean;
  catalogLoading: boolean;
  providersCache: Record<string, ProviderRecord>;
  adsCache: Record<string, JobAdRecord>;
  loadCatalog: (forceRefresh?: boolean) => Promise<void>;
  loadLiveAds: (forceRefresh?: boolean) => Promise<JobAdRecord[]>;
  cacheProviders: (items: ProviderRecord[]) => void;
  cacheAds: (items: JobAdRecord[]) => void;

  // Job seeker quick-apply persistence
  seekerInfo: SavedSeekerInfo;
  saveSeekerInfo: (info: SavedSeekerInfo) => void;

  // Global toast notifications
  toasts: ToastItem[];
  pushToast: (message: string, variant?: ToastItem['variant']) => void;
  dismissToast: (id: string) => void;
}

const initialLang = ((): AppLanguage => {
  const saved = readStorage(STORAGE_KEYS.appLanguage, 'en');
  return saved === 'mr' || saved === 'hi' ? saved : 'en';
})();

const initialTheme = ((): AppThemeMode => {
  const saved = readStorage(STORAGE_KEYS.appThemeMode, 'light');
  return saved === 'dark' || saved === 'system' ? saved : 'light';
})();

export const useAppStore = create<AppStoreState>((set, get) => ({
  selectedCity: readStorage(STORAGE_KEYS.selectedCity, 'All Cities'),
  lang: initialLang,
  themeMode: initialTheme,

  setCity: (city) => {
    const clean = city.trim() || 'All Cities';
    writeStorage(STORAGE_KEYS.selectedCity, clean);
    set({ selectedCity: clean });
  },

  setLang: (lang) => {
    writeStorage(STORAGE_KEYS.appLanguage, lang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
    set({ lang });
  },

  setThemeMode: (themeMode) => {
    writeStorage(STORAGE_KEYS.appThemeMode, themeMode);
    set({ themeMode });
  },

  authReady: false,
  authUser: null,
  userProfile: null,

  setAuthState: (user, profile, ready = true) => {
    set({
      authReady: ready,
      authUser: user,
      userProfile: profile,
      favoriteProviders: profile ? profile.favoriteProviders : [],
      favoriteAds: profile ? profile.favoriteAds : [],
    });
  },

  setUserProfile: (profile) => {
    set({
      userProfile: profile,
      favoriteProviders: profile ? profile.favoriteProviders : [],
      favoriteAds: profile ? profile.favoriteAds : [],
    });
  },

  favoriteProviders: [],
  favoriteAds: [],

  toggleFavoriteProvider: async (providerId) => {
    const { authUser, favoriteProviders, userProfile, pushToast, lang } = get();
    const copy = getAppCopy(lang);
    if (!authUser) {
      pushToast(copy.common.signInSaveProvider, 'info');
      return false;
    }
    const exists = favoriteProviders.includes(providerId);
    const next = exists
      ? favoriteProviders.filter((id) => id !== providerId)
      : [...favoriteProviders, providerId];
    set({
      favoriteProviders: next,
      userProfile: userProfile ? { ...userProfile, favoriteProviders: next } : null,
    });
    try {
      await syncFavoriteIds(authUser.uid, 'favoriteProviders', next);
      return true;
    } catch {
      // Rollback on failure
      set({
        favoriteProviders,
        userProfile: userProfile ? { ...userProfile, favoriteProviders } : null,
      });
      pushToast(copy.common.couldNotSaveProviders, 'error');
      return false;
    }
  },

  toggleFavoriteAd: async (adId) => {
    const { authUser, favoriteAds, userProfile, pushToast, lang } = get();
    const copy = getAppCopy(lang);
    if (!authUser) {
      pushToast(copy.common.signInSaveAd, 'info');
      return false;
    }
    const exists = favoriteAds.includes(adId);
    const next = exists ? favoriteAds.filter((id) => id !== adId) : [...favoriteAds, adId];
    set({
      favoriteAds: next,
      userProfile: userProfile ? { ...userProfile, favoriteAds: next } : null,
    });
    try {
      await syncFavoriteIds(authUser.uid, 'favoriteAds', next);
      return true;
    } catch {
      set({
        favoriteAds,
        userProfile: userProfile ? { ...userProfile, favoriteAds } : null,
      });
      pushToast(copy.common.couldNotSaveAds, 'error');
      return false;
    }
  },

  services: [],
  locations: FALLBACK_LOCATIONS,
  settings: DEFAULT_PLATFORM_SETTINGS,
  liveAds: [],
  catalogLoaded: false,
  catalogLoading: false,
  providersCache: {},
  adsCache: {},

  loadCatalog: async (forceRefresh = false) => {
    if (get().catalogLoading && !forceRefresh) return;
    if (get().catalogLoaded && !forceRefresh) return;
    set({ catalogLoading: true });
    try {
      const [services, locations, settings] = await Promise.all([
        fetchServices(forceRefresh),
        fetchLocations(forceRefresh),
        fetchPlatformSettings(forceRefresh),
      ]);
      set({
        services,
        locations,
        settings,
        catalogLoaded: true,
        catalogLoading: false,
      });
    } catch {
      set({ catalogLoading: false, catalogLoaded: true });
    }
  },

  loadLiveAds: async (forceRefresh = false) => {
    try {
      const res = await fetchLiveJobAds({ forceRefresh });
      const nextCache = { ...get().adsCache };
      res.items.forEach((ad) => {
        nextCache[ad.id] = ad;
      });
      set({ liveAds: res.items, adsCache: nextCache });
      return res.items;
    } catch {
      return get().liveAds;
    }
  },

  cacheProviders: (items) => {
    if (items.length === 0) return;
    const next = { ...get().providersCache };
    items.forEach((p) => {
      next[p.id] = p;
    });
    set({ providersCache: next });
  },

  cacheAds: (items) => {
    if (items.length === 0) return;
    const next = { ...get().adsCache };
    items.forEach((a) => {
      next[a.id] = a;
    });
    set({ adsCache: next });
  },

  seekerInfo: readSeekerInfo(),
  saveSeekerInfo: (info) => {
    writeStorage(STORAGE_KEYS.seekerInfo, JSON.stringify(info));
    set({ seekerInfo: info });
  },

  toasts: [],
  pushToast: (message, variant = 'info') => {
    const id = `tst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({ toasts: [...state.toasts.slice(-3), { id, message, variant }] }));
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        get().dismissToast(id);
      }, 3600);
    }
  },
  dismissToast: (id) => {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },
}));
