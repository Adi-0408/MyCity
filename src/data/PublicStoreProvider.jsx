import { useEffect, useState } from 'react';
import { StoreContext } from './store';
import { INITIAL_DB } from './seedData';
import { fetchPlatformSettings, fetchServices } from './repositories/catalogRepo';
import { fetchLiveJobAds } from './repositories/adsJobsRepo';

/**
 * Lightweight read-only StoreProvider for the Landing Page (/).
 * Uses aggressive TTL-cached getDocs/getDoc with ZERO onSnapshot listeners,
 * keeping public landing page Firestore reads near zero.
 */
export function PublicStoreProvider({ children }) {
  const [db, setDb] = useState(() => ({
    ...INITIAL_DB,
    registrationPayments: [],
    adPayments: [],
  }));
  const [dbStatus, setDbStatus] = useState('connecting');

  useEffect(() => {
    let active = true;
    Promise.all([fetchServices(), fetchPlatformSettings(), fetchLiveJobAds()])
      .then(([services, settings, adsRes]) => {
        if (!active) return;
        setDb((prev) => ({
          ...prev,
          categories: services.length > 0 ? services : prev.categories,
          settings: { ...prev.settings, ...settings },
          jobAds: adsRes.items.length > 0 ? adsRes.items : prev.jobAds,
        }));
        setDbStatus('connected');
      })
      .catch(() => {
        if (active) setDbStatus('connected');
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <StoreContext.Provider value={{ db, dbStatus, dbError: null, writeError: null }}>
      {children}
    </StoreContext.Provider>
  );
}
