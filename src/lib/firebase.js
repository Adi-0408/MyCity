import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getStorage } from 'firebase/storage';
import { getAnalytics, isSupported } from 'firebase/analytics';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCrBVAekSoCeCEgEWbn6p8yxW2TOED32Uk',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'mycity-89136.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'mycity-89136',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'mycity-89136.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '708287462571',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:708287462571:web:94b6270863ecb0c9ed8bee',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-G06TYM2TM0',
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function createFirestoreInstance() {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return getFirestore(app);
  }
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    // Safe fallback during Vite HMR re-evaluation or restricted browser contexts
    return getFirestore(app);
  }
}

export const firestore = createFirestoreInstance();
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

/**
 * Initialize Firebase Analytics only in browser environments where it is supported.
 */
export const analyticsPromise =
  typeof window !== 'undefined' && firebaseConfig.measurementId
    ? isSupported()
        .then((supported) => (supported ? getAnalytics(app) : null))
        .catch(() => null)
    : Promise.resolve(null);
