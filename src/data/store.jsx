import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import { auth, firestore, googleProvider } from '../lib/firebase';
import { hasDevanagari, translateToMarathi } from '../lib/translate';
import { invalidateLiveAdsCache } from './repositories/adsJobsRepo';
import { isWeddingEventsService } from '../lib/weddingEventsConfig';
import { INITIAL_DB } from './seedData';
import { normalizePhotoSlots } from '../lib/photoSlotsConfig';

const ADMIN_EMAIL = 'admin@gmail.com';
const ADMIN_ACCOUNT = {
  id: 'adm_1',
  name: 'Admin',
  email: ADMIN_EMAIL,
  role: 'super_admin',
  roleLabel: 'Admin',
  active: true,
};
const SETTINGS_DOC_ID = 'platform';
const MAX_BATCH_OPS = 450;

const SERVICES_COLLECTION = 'services';
const SERVICE_SECTION_DOC = {
  home: { id: 'home', order: 1, section: 'home', title: 'Home Services', titleMr: 'घरगुती सेवा' },
  wedding: { id: 'wedding', order: 2, section: 'wedding', title: 'Wedding & Events', titleMr: 'लग्न आणि इव्हेंट्स' },
};
function getServiceSectionBucket(cat) {
  if (!cat) return 'home';
  const s = String(cat.section || '').trim().toLowerCase();
  if (s === 'wedding' || s === 'wedding_events') return 'wedding';
  if (s === 'home' || s === 'home_services') return 'home';
  return isWeddingEventsService(cat) ? 'wedding' : 'home';
}
function getServiceItemRef(cat, idOverride) {
  const bucket = getServiceSectionBucket(cat);
  const id = idOverride || cat.id;
  return doc(firestore, SERVICES_COLLECTION, bucket, 'items', id);
}
function clearServicesCache() {
  try {
    localStorage.removeItem('apnocity_cache_services_v1');
  } catch {
    // ignore storage errors
  }
}
const COLLECTION_NAMES = [
  'locations',
  'categories',
  'categoryFields',
  'providers',
  'jobAds',
  'subscriptionPlans',
  'payments',
  'users',
  'callLogs',
  'admins',
];
const FIRESTORE_COLLECTION = { categories: SERVICES_COLLECTION };
const getCollectionName = (key) => FIRESTORE_COLLECTION[key] || key;

const CATEGORY_TYPE_LABELS = {
  service_profile: { en: 'Service Professional', mr: 'सेवा व्यावसायिक' },
  vehicle_service: { en: 'Vehicle & Transport', mr: 'वाहन आणि प्रवास सेवा' },
  job_ad: { en: 'Jobs & Vacancies', mr: 'नोकऱ्या आणि जाहिराती' },
};

const byDescIso = (field) => (a, b) => String(b[field] || '').localeCompare(String(a[field] || ''));
const byAscNum = (field, fallbackField = null) => (a, b) =>
  (a[field] ?? (fallbackField ? a[fallbackField] : 999) ?? 999) -
  (b[field] ?? (fallbackField ? b[fallbackField] : 999) ?? 999);

const SORT_COMPARATORS = {
  locations: byAscNum('order'),
  categories: (a, b) => {
    const diff = (a.order ?? a.sortOrder ?? 999) - (b.order ?? b.sortOrder ?? 999);
    if (diff !== 0) return diff;
    return String(a.nameEn || '').localeCompare(String(b.nameEn || ''));
  },
  categoryFields: byAscNum('order'),
  providers: byDescIso('createdAt'),
  jobAds: byDescIso('createdAt'),
  subscriptionPlans: byAscNum('order', 'durationDays'),
  payments: byDescIso('createdAt'),
  users: byDescIso('createdAt'),
  callLogs: (a, b) =>
    String(b.createdAt?.toDate ? b.createdAt.toDate().toISOString() : b.createdAt || b.timestamp || '').localeCompare(
      String(a.createdAt?.toDate ? a.createdAt.toDate().toISOString() : a.createdAt || a.timestamp || '')
    ),
  admins: (a, b) => String(a.id || '').localeCompare(String(b.id || '')),
};

export const StoreContext = createContext(null);

function makeId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

async function resolveMarathiField(enText, candidateMr, prevEnText, prevMrText, maxLen = 0) {
  const en = String(enText || '').trim();
  if (!en) return '';
  const cand = String(candidateMr || '').trim();
  const unchanged = prevEnText !== undefined && String(prevEnText).trim() === en;
  if (cand && hasDevanagari(cand) && (unchanged || prevEnText === undefined)) {
    return maxLen > 0 ? cand.slice(0, maxLen) : cand;
  }
  const prevMr = String(prevMrText || '').trim();
  if (unchanged && prevMr && hasDevanagari(prevMr)) {
    return maxLen > 0 ? prevMr.slice(0, maxLen) : prevMr;
  }
  return translateToMarathi(en, maxLen);
}

function slugify(value) {
  const cleaned = String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'item';
}

function resolveDistrictId(locations, level, id, parentId) {
  if (level === 'district') return id;
  let cursor = locations.find((l) => l.id === parentId) || null;
  let guard = 0;
  while (cursor && cursor.level !== 'district' && cursor.parentId && guard < 5) {
    cursor = locations.find((l) => l.id === cursor.parentId) || null;
    guard += 1;
  }
  return cursor?.districtId || cursor?.id || parentId || 'loc_sangli';
}

/**
 * Recursively strips `undefined` values so Firestore set/update calls never reject.
 */
function sanitizeForFirestore(value) {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForFirestore(item));
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        clean[k] = sanitizeForFirestore(v);
      }
    }
    return clean;
  }
  return value;
}

/**
 * Commits Firestore batch operations in safe chunks under the 500-op limit.
 */
async function commitInBatches(operations) {
  for (let i = 0; i < operations.length; i += MAX_BATCH_OPS) {
    const slice = operations.slice(i, i + MAX_BATCH_OPS);
    const batch = writeBatch(firestore);
    for (const op of slice) {
      if (op.type === 'set') {
        batch.set(op.ref, sanitizeForFirestore(op.data), op.options || {});
      } else if (op.type === 'update') {
        batch.update(op.ref, sanitizeForFirestore(op.data));
      } else if (op.type === 'delete') {
        batch.delete(op.ref);
      }
    }
    await batch.commit();
  }
}

export function buildSeedOperations() {
  const ops = [
    {
      type: 'set',
      ref: doc(firestore, 'settings', SETTINGS_DOC_ID),
      data: INITIAL_DB.settings,
    },
  ];
  for (const colName of COLLECTION_NAMES) {
    const items = INITIAL_DB[colName] || [];
    for (const item of items) {
      ops.push({
        type: 'set',
        ref: doc(firestore, getCollectionName(colName), item.id),
        data: item,
      });
    }
  }
  return ops;
}

function formatFirebaseError(err) {
  if (!err) return 'Unknown Firestore error';
  return err.code ? `${err.code}: ${err.message}` : String(err.message || err);
}

function normalizeStringList(val) {
  return Array.isArray(val) ? val : [];
}

const COLLECTION_NORMALIZERS = {
  categories: (d) => ({
    ...d,
    nameEn: d.nameEn || 'Category',
    nameMr: d.nameMr ?? d.nameEn ?? '',
    status: d.status || 'published',
  }),
  providers: (d) => ({
    ...d,
    name: d.name || 'Service Provider',
    nameMr: d.nameMr ?? '',
    phone: String(d.phone || ''),
    address: d.address || d.city || '',
    answers: d.answers && typeof d.answers === 'object' ? d.answers : {},
    aadhaarMasked: d.aadhaarMasked || 'XXXX-XXXX-0000',
    status: d.status || 'active',
  }),
  jobAds: (d) => {
    const rawPositions = d.positions;
    const normalizedPositions = Array.isArray(rawPositions)
      ? rawPositions
      : typeof rawPositions === 'string' && rawPositions.trim()
      ? [{ role: rawPositions.trim(), vacancies: 1 }]
      : [];
    const baseAmount = Number(d.baseAmount ?? d.amount ?? 0);
    const gstAmount = Number(d.gstAmount ?? d.gst ?? 0);
    const totalAmount = Number(d.totalAmount ?? d.total ?? baseAmount + gstAmount);
    const createdAtIso =
      typeof d.createdAt === 'string'
        ? d.createdAt
        : d.createdAt?.toDate
        ? d.createdAt.toDate().toISOString()
        : typeof d.createdAt?.seconds === 'number'
        ? new Date(d.createdAt.seconds * 1000).toISOString()
        : '';
    const createdDate = createdAtIso.length >= 10 ? createdAtIso.slice(0, 10) : '';
    const candidateImage = d.imageUrl || d.photoUrl || d.image || d.bannerUrl || '';
    const rawStatus = String(d.status || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    const normalizedStatus =
      !rawStatus
        ? d.isActive === false
          ? 'pending_approval'
          : 'live'
        : ['pending', 'pending_approval', 'under_review', 'awaiting_approval', 'submitted'].includes(rawStatus)
        ? 'pending_approval'
        : ['approved', 'active'].includes(rawStatus)
        ? 'live'
        : rawStatus;
    return {
      ...d,
      companyName: d.companyName || d.shopName || d.businessName || d.title || 'Local Business',
      place: d.place || d.city || '',
      imageUrl: typeof candidateImage === 'string' ? candidateImage.trim() : '',
      positions: normalizedPositions,
      baseAmount,
      gstAmount,
      totalAmount,
      createdAt: createdAtIso || d.createdAt || '',
      startDate: d.startDate || createdDate,
      status: normalizedStatus,
    };
  },
  payments: (d) => {
    const hasBase = d.baseAmount !== undefined && d.baseAmount !== null;
    const gst = Number(d.gst ?? d.gstAmount ?? 0);
    const rawAmount = Number(d.amount ?? 0);
    const amount = hasBase ? Number(d.baseAmount) : rawAmount;
    const total =
      d.total !== undefined && d.total !== null
        ? Number(d.total)
        : hasBase && rawAmount > 0 && Math.abs(rawAmount - (Number(d.baseAmount) + gst)) < 0.01
        ? rawAmount
        : amount + gst;
    return {
      ...d,
      userName: d.userName || d.name || d.companyName || d.shopName || d.userId || 'App User',
      purpose: d.purpose || d.type || 'registration',
      referenceId: d.referenceId || d.userId || '',
      categoryOrAd:
        d.categoryOrAd ||
        (d.type === 'registration'
          ? `Service Registration${d.categoryName ? ` • ${d.categoryName}` : ''}`
          : d.companyName
          ? `Business Ad • ${d.companyName}`
          : d.type || 'Platform Payment'),
      gatewayId: d.gatewayId || d.razorpayPaymentId || d.id,
      amount,
      gst,
      total,
      status: d.status || 'paid',
      createdAt: d.createdAt || d.paidAt || '',
    };
  },
  users: (d) => ({
    ...d,
    name: d.name || 'App User',
    email: d.email || '',
    phone: String(d.phone || ''),
    address: d.address || d.city || d.townNameEn || 'Sangli',
    role: d.role || 'customer',
    status: d.status || 'active',
    source: d.source || 'app',
    createdAt: d.createdAt || d.paidAt || d.updatedAt || '',
  }),
};

function normalizeCollectionDocs(colName, rawDocs) {
  const normalizer = COLLECTION_NORMALIZERS[colName];
  return normalizer ? rawDocs.map(normalizer) : rawDocs;
}

function resolvePaymentUserNames(payments, users) {
  const usersById = new Map((users || []).map((u) => [u.id, u]));
  return payments.map((p) => {
    if (p.userId && (!p.userName || p.userName === p.userId || p.userName === 'App User')) {
      const linked = usersById.get(p.userId);
      if (linked?.name) {
        return { ...p, userName: linked.name };
      }
    }
    return p;
  });
}

function sortCollectionItems(colName, docs) {
  const comparator = SORT_COMPARATORS[colName];
  return comparator ? [...docs].sort(comparator) : docs;
}

export function StoreProvider({ children }) {
  const [db, setDb] = useState(() => ({
    ...INITIAL_DB,
    registrationPayments: [],
    adPayments: [],
    jobApplications: [],
  }));
  const [adminUser, setAdminUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [dbStatus, setDbStatus] = useState('connecting');
  const [dbError, setDbError] = useState(null);
  const [writeError, setWriteError] = useState(null);

  const dbRef = useRef(db);
  dbRef.current = db;

  const adminUserRef = useRef(adminUser);
  adminUserRef.current = adminUser;

  useEffect(() => onAuthStateChanged(auth, (user) => {
    setAdminUser(user?.email?.toLowerCase() === ADMIN_EMAIL && !user.isAnonymous ? ADMIN_ACCOUNT : null);
    setAuthReady(true);
  }, () => setAuthReady(true)), []);

  // Subscribe to Firestore collections in real time (public subset on landing, full dataset for signed-in admins)
  useEffect(() => {
    let active = true;
    const unsubscribes = [];
    let seededConfirmed = false;

    const handleSnapshotError = (err) => {
      if (!active) return;
      setDbStatus('error');
      setDbError(formatFirebaseError(err));
    };

    const attachCollection = (colName, q) => {
      const unsub = onSnapshot(
        q,
        (snapshot) => {
          if (!active) return;
          if (snapshot.empty && !seededConfirmed) return;
          const rawItems = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
          const normalized = sortCollectionItems(colName, normalizeCollectionDocs(colName, rawItems));
          setDb((prev) => {
            if (colName === 'payments') {
              return { ...prev, payments: resolvePaymentUserNames(normalized, prev.users) };
            }
            if (colName === 'users') {
              return {
                ...prev,
                users: normalized,
                payments: resolvePaymentUserNames(prev.payments, normalized),
              };
            }
            return { ...prev, [colName]: normalized };
          });
          setDbStatus('connected');
          setDbError(null);
        },
        handleSnapshotError
      );
      unsubscribes.push(unsub);
    };

    const attachSettings = () => {
      const unsub = onSnapshot(
        doc(firestore, 'settings', SETTINGS_DOC_ID),
        (snap) => {
          if (!active) return;
          if (!snap.exists()) return;
          seededConfirmed = true;
          setDb((prev) => ({
            ...prev,
            settings: { ...INITIAL_DB.settings, ...snap.data() },
          }));
          setDbStatus('connected');
          setDbError(null);
        },
        handleSnapshotError
      );
      unsubscribes.push(unsub);
    };

    const jobSourcesRef = { jobAds: [], jobVacancies: [] };

    const attachJobCollection = (colName) => {
      const unsub = onSnapshot(
        collection(firestore, colName),
        (snapshot) => {
          if (!active) return;
          const rawItems = snapshot.docs.map((d) => ({
            ...d.data(),
            id: d.id,
            _collectionName: colName,
          }));
          jobSourcesRef[colName] = normalizeCollectionDocs('jobAds', rawItems);
          const merged = sortCollectionItems('jobAds', [
            ...jobSourcesRef.jobAds,
            ...jobSourcesRef.jobVacancies,
          ]);
          setDb((prev) => ({ ...prev, jobAds: merged }));
          setDbStatus('connected');
          setDbError(null);
        },
        handleSnapshotError
      );
      unsubscribes.push(unsub);
    };

    const init = () => {
      setDbStatus('connecting');
      setDbError(null);
      seededConfirmed = true;

      if (!adminUser) {
        setDbStatus('connected');
        return;
      }

      attachSettings();

      for (const colName of COLLECTION_NAMES) {
        if (colName === 'jobAds' || colName === 'categories') continue;
        attachCollection(colName, collection(firestore, getCollectionName(colName)));
      }
      attachJobCollection('jobAds');
      attachJobCollection('jobVacancies');

      // Hierarchical services: services/home/items & services/wedding/items
      // (with flat root services/{id} merged as legacy fallback, skipping container docs)
      const serviceSources = { flat: [], home: [], wedding: [] };
      const flushServices = () => {
        const merged = new Map();
        serviceSources.flat.forEach((item) => merged.set(item.id, item));
        serviceSources.home.forEach((item) => merged.set(item.id, item));
        serviceSources.wedding.forEach((item) => merged.set(item.id, item));
        const normalized = sortCollectionItems(
          'categories',
          normalizeCollectionDocs('categories', Array.from(merged.values()))
        );
        setDb((prev) => ({ ...prev, categories: normalized }));
        setDbStatus('connected');
        setDbError(null);
      };
      const attachServiceSource = (sourceKey, pathSegments, defaultSection) => {
        const unsub = onSnapshot(
          collection(firestore, ...pathSegments),
          (snapshot) => {
            if (!active) return;
            serviceSources[sourceKey] = snapshot.docs
              .filter((d) => !(sourceKey === 'flat' && (d.id === 'home' || d.id === 'wedding')))
              .map((d) => {
                const data = d.data() || {};
                return {
                  ...data,
                  id: d.id,
                  section: defaultSection || data.section || getServiceSectionBucket({ ...data, id: d.id }),
                };
              });
            flushServices();
          },
          () => {
            // Keep non-fatal if subcollection has no records yet
          }
        );
        unsubscribes.push(unsub);
      };
      attachServiceSource('flat', [SERVICES_COLLECTION], null);
      attachServiceSource('home', [SERVICES_COLLECTION, 'home', 'items'], 'home');
      attachServiceSource('wedding', [SERVICES_COLLECTION, 'wedding', 'items'], 'wedding');

      // Organized Flutter payment subcollections
      const attachPaymentSubcollection = (stateKey, pathSegments, defaultType) => {
        const unsub = onSnapshot(
          collection(firestore, ...pathSegments),
          (snapshot) => {
            if (!active) return;
            const rawItems = snapshot.docs.map((d) => ({
              ...d.data(),
              id: d.id,
              type: d.data()?.type || defaultType,
              _collectionPath: pathSegments.join('/'),
            }));
            const normalized = sortCollectionItems('payments', normalizeCollectionDocs('payments', rawItems));
            setDb((prev) => ({
              ...prev,
              [stateKey]: resolvePaymentUserNames(normalized, prev.users),
            }));
            setDbStatus('connected');
            setDbError(null);
          },
          () => {
            // Keep non-fatal if subcollection has no records/rules yet
          }
        );
        unsubscribes.push(unsub);
      };

      attachPaymentSubcollection(
        'registrationPayments',
        ['payments', 'registration_payments', 'records'],
        'registration'
      );
      attachPaymentSubcollection(
        'adPayments',
        ['payments', 'ads_payments', 'records'],
        'job_ad'
      );

      // Real-time listener for jobApplications collection (admin approval -> publish to jobAds)
      const unsubJobApps = onSnapshot(
        collection(firestore, 'jobApplications'),
        (snapshot) => {
          if (!active) return;
          const items = snapshot.docs
            .map((d) => {
              const raw = d.data() || {};
              const createdAtIso =
                typeof raw.createdAt === 'string'
                  ? raw.createdAt
                  : raw.createdAt?.toDate
                  ? raw.createdAt.toDate().toISOString()
                  : typeof raw.createdAt?.seconds === 'number'
                  ? new Date(raw.createdAt.seconds * 1000).toISOString()
                  : '';
              const rawStatus = String(raw.status || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
              const normalizedStatus =
                !rawStatus ||
                ['pending', 'pending_approval', 'submitted', 'under_review', 'awaiting_approval', 'new'].includes(rawStatus)
                  ? 'pending_approval'
                  : ['approved', 'live', 'accepted', 'published'].includes(rawStatus)
                  ? 'approved'
                  : rawStatus;
              return {
                ...raw,
                id: d.id,
                createdAt: createdAtIso || raw.createdAt || '',
                status: normalizedStatus,
              };
            })
            .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
          setDb((prev) => ({ ...prev, jobApplications: items }));
        },
        () => {
          // Non-fatal if rules or collection unavailable
        }
      );
      unsubscribes.push(unsubJobApps);
    };

    init();

    return () => {
      active = false;
      unsubscribes.forEach((fn) => fn());
    };
  }, [adminUser?.id]);

  const clearWriteError = useCallback(() => setWriteError(null), []);

  const runDbWrite = useCallback(async (operationFn) => {
    setWriteError(null);
    try {
      const result = await operationFn();
      return { ok: true, result };
    } catch (err) {
      const message = formatFirebaseError(err);
      setWriteError(message);
      return { ok: false, error: message };
    }
  }, []);

  // Auth actions
  const loginAdmin = useCallback(async (email, password) => {
    if (String(email || '').trim().toLowerCase() !== ADMIN_EMAIL || !password) {
      return { ok: false, error: 'Invalid admin email or password.' };
    }
    try {
      const credential = await signInWithEmailAndPassword(auth, ADMIN_EMAIL, password);
      if (credential.user.email?.toLowerCase() !== ADMIN_EMAIL || credential.user.isAnonymous) {
        await signOut(auth);
        return { ok: false, error: 'This account is not authorized for admin access.' };
      }
      setAdminUser(ADMIN_ACCOUNT);
      return { ok: true, user: ADMIN_ACCOUNT };
    } catch {
      return { ok: false, error: 'Invalid admin email or password.' };
    }
  }, []);

  const loginAdminWithGoogle = useCallback(async () => {
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      if (credential.user.email?.toLowerCase() !== ADMIN_EMAIL || credential.user.isAnonymous) {
        await signOut(auth);
        return { ok: false, error: 'This Google account is not authorized for admin access.' };
      }
      setAdminUser(ADMIN_ACCOUNT);
      return { ok: true, user: ADMIN_ACCOUNT };
    } catch (err) {
      if (err?.code === 'auth/popup-closed-by-user') {
        return { ok: false, error: 'Google sign-in was cancelled.' };
      }
      return { ok: false, error: 'Google sign-in failed. Please try again.' };
    }
  }, []);

  const logoutAdmin = useCallback(() => {
    setAdminUser(null);
    signOut(auth).catch(() => {});
  }, []);

  // Provider workflow: goes live immediately on payment; admin inspects paid details & added service post-live
  const markProviderReviewed = useCallback(
    (providerId) =>
      runDbWrite(async () => {
        const target = dbRef.current.providers.find((p) => p.id === providerId);
        if (!target) return;
        const actor = adminUserRef.current;
        const now = new Date().toISOString();
        await commitInBatches([
          {
            type: 'update',
            ref: doc(firestore, 'providers', providerId),
            data: {
              status: 'active',
              profileStatus: 'active',
              isLive: true,
              isAvailable: true,
              paymentStatus: target.paymentStatus === 'free' ? 'free' : 'paid',
              adminReviewed: true,
              isVerified: true,
              verified: true,
              verificationStatus: 'verified',
              aadhaarVerified: true,
              aadhaarVerificationNote: `Aadhaar verified post-live by ${actor?.email || 'admin'}.`,
              rejectReason: '',
              approvedBy: actor?.email || 'admin',
              approvedAt: now,
              updatedAt: now,
            },
          },
        ]);
      }),
    [runDbWrite]
  );

  const approveProvider = markProviderReviewed;

  const rejectProvider = useCallback(
    (providerId, reason) =>
      runDbWrite(async () => {
        const target = dbRef.current.providers.find((p) => p.id === providerId);
        if (!target) return;
        await commitInBatches([
          {
            type: 'update',
            ref: doc(firestore, 'providers', providerId),
            data: {
              status: 'rejected',
              profileStatus: 'inactive',
              isLive: false,
              isVerified: false,
              verified: false,
              aadhaarVerified: false,
              verificationStatus: 'rejected',
              aadhaarVerificationNote: reason || 'Rejected during post-live verification.',
              rejectReason: reason || 'Incomplete verification',
              updatedAt: new Date().toISOString(),
            },
          },
        ]);
      }),
    [runDbWrite]
  );

  const requestProviderChanges = useCallback(
    (providerId, reason) =>
      runDbWrite(async () => {
        const target = dbRef.current.providers.find((p) => p.id === providerId);
        if (!target) return;
        const note = reason || 'Please re-upload documents';
        await commitInBatches([
          {
            type: 'update',
            ref: doc(firestore, 'providers', providerId),
            data: {
              status: 'changes_requested',
              isLive: false,
              isVerified: false,
              verified: false,
              verificationStatus: 'pending',
              aadhaarVerificationNote: `Changes requested: ${note}`,
              rejectReason: note,
              updatedAt: new Date().toISOString(),
            },
          },
        ]);
      }),
    [runDbWrite]
  );

  const toggleProviderStatus = useCallback(
    (providerId, status) =>
      runDbWrite(async () => {
        const target = dbRef.current.providers.find((p) => p.id === providerId);
        if (!target) return;
        const isActive = status === 'active';
        const isSettled =
          target.paymentStatus === 'paid' ||
          target.paymentStatus === 'free' ||
          Number(target.subscriptionAmount || 0) === 0;
        await commitInBatches([
          {
            type: 'update',
            ref: doc(firestore, 'providers', providerId),
            data: {
              status,
              profileStatus: isActive ? 'active' : 'inactive',
              isLive: isActive && isSettled,
              isAvailable: isActive,
              updatedAt: new Date().toISOString(),
            },
          },
        ]);
      }),
    [runDbWrite]
  );

  const updateProviderVerificationStatus = useCallback(
    (providerId, verificationStatus) =>
      runDbWrite(async () => {
        const target = dbRef.current.providers.find((p) => p.id === providerId);
        if (!target) return;
        const normalized =
          verificationStatus === 'verified'
            ? 'verified'
            : verificationStatus === 'rejected'
            ? 'rejected'
            : 'pending';
        await commitInBatches([
          {
            type: 'update',
            ref: doc(firestore, 'providers', providerId),
            data: {
              verificationStatus: normalized,
              isVerified: normalized === 'verified',
              aadhaarVerified: normalized === 'verified',
              verified: normalized === 'verified',
              adminReviewed: normalized !== 'pending',
              updatedAt: new Date().toISOString(),
            },
          },
        ]);
      }),
    [runDbWrite]
  );

  const toggleProviderFeatured = useCallback(
    (providerId) =>
      runDbWrite(async () => {
        const target = dbRef.current.providers.find((p) => p.id === providerId);
        if (!target) return;
        await updateDoc(doc(firestore, 'providers', providerId), { featured: !target.featured });
      }),
    [runDbWrite]
  );

  const logAadhaarView = useCallback(() => Promise.resolve({ ok: true }), []);

  // Categories & Dynamic Fields
  const saveCategory = useCallback(
    (category, fields) => {
      const prevCategories = dbRef.current.categories;
      const prevFields = dbRef.current.categoryFields;
      const prevCat = category.id ? prevCategories.find((c) => c.id === category.id) : null;
      const exists = Boolean(prevCat);
      const catId = category.id || makeId('cat');
      const catType = category.type || 'service_profile';
      const typeLabel = CATEGORY_TYPE_LABELS[catType] || CATEGORY_TYPE_LABELS.service_profile;

      runDbWrite(async () => {
        const descriptionEn =
          category.descriptionEn ?? `${category.nameEn} services and verified professionals near you.`;
        const [nameMr, descriptionMr] = await Promise.all([
          resolveMarathiField(category.nameEn, category.nameMr, prevCat?.nameEn, prevCat?.nameMr, 120),
          resolveMarathiField(
            descriptionEn,
            category.descriptionMr,
            prevCat?.descriptionEn,
            prevCat?.descriptionMr,
            500
          ),
        ]);

        const cleanedPhotoSlots = normalizePhotoSlots(category.photoSlots);
        const resolvedMaxPhotos =
          cleanedPhotoSlots.length > 0
            ? cleanedPhotoSlots.length
            : catType === 'job_ad'
            ? 0
            : Math.max(4, Number(category.maxPhotos || 0), Number(category.requiredPhotos || 0));
        const nextCategory = {
          ...category,
          id: catId,
          slug: category.slug || slugify(category.nameEn),
          nameMr,
          descriptionEn,
          descriptionMr,
          serviceTypeLabelEn: category.serviceTypeLabelEn || typeLabel.en,
          serviceTypeLabelMr: category.serviceTypeLabelMr || typeLabel.mr,
          billingUnit: catType === 'job_ad' ? 'per_day' : 'per_month',
          requireProfilePhoto: category.requireProfilePhoto ?? catType !== 'job_ad',
          requireVehiclePhoto: category.requireVehiclePhoto ?? catType === 'vehicle_service',
          photoSlots: cleanedPhotoSlots,
          maxPhotos: resolvedMaxPhotos,
          keywords:
            Array.isArray(category.keywords) && category.keywords.length > 0
              ? category.keywords.map((k) => String(k).trim().toLowerCase().slice(0, 60)).filter(Boolean).slice(0, 25)
              : [category.nameEn, nameMr]
                  .filter(Boolean)
                  .map((k) => String(k).trim().toLowerCase().slice(0, 60))
                  .filter(Boolean),
          schemaVersion: (category.schemaVersion || 0) + 1,
        };

        const cleanedFields = await Promise.all(
          (fields || []).map(async (f, idx) => {
            const prevField = f.id ? prevFields.find((pf) => pf.id === f.id) : null;
            const placeholderEn = f.placeholderEn ?? `Enter ${f.labelEn || 'value'}`;
            const helpTextEn = f.helpTextEn ?? '';
            const [labelMr, placeholderMr, helpTextMr, translatedOptions] = await Promise.all([
              resolveMarathiField(f.labelEn, f.labelMr, prevField?.labelEn, prevField?.labelMr, 120),
              resolveMarathiField(
                placeholderEn,
                f.placeholderMr,
                prevField?.placeholderEn,
                prevField?.placeholderMr,
                200
              ),
              helpTextEn
                ? resolveMarathiField(helpTextEn, f.helpTextMr, prevField?.helpTextEn, prevField?.helpTextMr, 300)
                : Promise.resolve(''),
              Promise.all(
                (f.options || []).map(async (opt) => ({
                  en: opt.en,
                  mr: opt.mr && hasDevanagari(opt.mr) ? opt.mr : await translateToMarathi(opt.en, 80),
                }))
              ),
            ]);

            return {
              ...f,
              id: f.id || makeId(`cf_${catId}_${idx}`),
              categoryId: catId,
              labelMr,
              placeholderEn,
              placeholderMr,
              helpTextEn,
              helpTextMr,
              options: translatedOptions,
              order: idx + 1,
            };
          })
        );

        const nextFieldIds = new Set(cleanedFields.map((f) => f.id));
        const obsoleteFields = prevFields.filter((f) => f.categoryId === catId && !nextFieldIds.has(f.id));
        const bucket = getServiceSectionBucket(nextCategory);
        const defaultOrder =
          typeof nextCategory.order === 'number'
            ? nextCategory.order
            : prevCat?.order ??
              prevCategories.filter((c) => c && c.id !== 'home' && c.id !== 'wedding' && getServiceSectionBucket(c) === bucket).length + 1;
        nextCategory.order = defaultOrder;
        nextCategory.sortOrder = typeof nextCategory.sortOrder === 'number' ? nextCategory.sortOrder : defaultOrder;
        const otherBucket = bucket === 'wedding' ? 'home' : 'wedding';
        const prevBucket = prevCat ? getServiceSectionBucket(prevCat) : null;
        const parentMeta = SERVICE_SECTION_DOC[bucket];
        const ops = [
          {
            type: 'set',
            ref: doc(firestore, SERVICES_COLLECTION, bucket),
            data: { ...parentMeta, updatedAt: new Date().toISOString() },
            options: { merge: true },
          },
          {
            type: 'set',
            ref: doc(firestore, SERVICES_COLLECTION, bucket, 'items', catId),
            data: { ...nextCategory, section: bucket },
          },
          ...(prevBucket && prevBucket !== bucket
            ? [{ type: 'delete', ref: doc(firestore, SERVICES_COLLECTION, otherBucket, 'items', catId) }]
            : []),
          ...obsoleteFields.map((f) => ({ type: 'delete', ref: doc(firestore, 'categoryFields', f.id) })),
          ...cleanedFields.map((f) => ({ type: 'set', ref: doc(firestore, 'categoryFields', f.id), data: f })),
        ];
        await commitInBatches(ops);
        clearServicesCache();
      });

      return catId;
    },
    [runDbWrite]
  );

  const toggleCategoryStatus = useCallback(
    (categoryId, status) =>
      runDbWrite(async () => {
        const target = dbRef.current.categories.find((c) => c.id === categoryId) || { id: categoryId };
        await commitInBatches([
          { type: 'set', ref: getServiceItemRef(target, categoryId), data: { status }, options: { merge: true } },
        ]);
        clearServicesCache();
      }),
    [runDbWrite]
  );

  const reorderCategories = useCallback(
    (sectionBucket, orderedIds) =>
      runDbWrite(async () => {
        const bucket = sectionBucket === 'wedding' ? 'wedding' : 'home';
        const ids = Array.isArray(orderedIds) ? orderedIds.filter(Boolean) : [];
        if (ids.length === 0) return { count: 0 };
        const now = new Date().toISOString();
        const ops = ids.map((id, idx) => ({
          type: 'set',
          ref: doc(firestore, SERVICES_COLLECTION, bucket, 'items', id),
          data: {
            order: idx + 1,
            sortOrder: idx + 1,
            section: bucket,
            updatedAt: now,
          },
          options: { merge: true },
        }));
        await commitInBatches(ops);
        clearServicesCache();
        return { count: ids.length };
      }),
    [runDbWrite]
  );

  const deleteCategory = useCallback(
    (categoryId) =>
      runDbWrite(async () => {
        const target = dbRef.current.categories.find((c) => c.id === categoryId);
        if (!target || target.type === 'job_ad') return;
        const fieldsToRemove = dbRef.current.categoryFields.filter((f) => f.categoryId === categoryId);
        const childCats = dbRef.current.categories.filter((c) => c.parentId === categoryId);
        const ops = [
          { type: 'delete', ref: doc(firestore, SERVICES_COLLECTION, 'home', 'items', categoryId) },
          { type: 'delete', ref: doc(firestore, SERVICES_COLLECTION, 'wedding', 'items', categoryId) },
          { type: 'delete', ref: doc(firestore, SERVICES_COLLECTION, categoryId) },
          ...childCats.map((c) => ({
            type: 'set',
            ref: getServiceItemRef(c, c.id),
            data: { parentId: null },
            options: { merge: true },
          })),
          ...fieldsToRemove.map((f) => ({ type: 'delete', ref: doc(firestore, 'categoryFields', f.id) })),
        ];
        await commitInBatches(ops);
        clearServicesCache();
      }),
    [runDbWrite]
  );

  /**
   * Moves any flat legacy docs in `services/{id}` (except `home` and `wedding`)
   * into `services/home/items/{id}` or `services/wedding/items/{id}` and deletes the flat copies.
   */
  const migrateServicesToHierarchy = useCallback(
    () =>
      runDbWrite(async () => {
        const now = new Date().toISOString();
        const flatSnap = await getDocs(collection(firestore, SERVICES_COLLECTION));
        const ops = [
          {
            type: 'set',
            ref: doc(firestore, SERVICES_COLLECTION, 'home'),
            data: { ...SERVICE_SECTION_DOC.home, updatedAt: now },
            options: { merge: true },
          },
          {
            type: 'set',
            ref: doc(firestore, SERVICES_COLLECTION, 'wedding'),
            data: { ...SERVICE_SECTION_DOC.wedding, updatedAt: now },
            options: { merge: true },
          },
        ];
        let movedCount = 0;
        flatSnap.docs.forEach((d) => {
          if (d.id === 'home' || d.id === 'wedding') return;
          const data = d.data() || {};
          const bucket = getServiceSectionBucket({ ...data, id: d.id });
          ops.push({
            type: 'set',
            ref: doc(firestore, SERVICES_COLLECTION, bucket, 'items', d.id),
            data: { ...data, id: d.id, section: bucket, updatedAt: now },
            options: { merge: true },
          });
          ops.push({
            type: 'delete',
            ref: doc(firestore, SERVICES_COLLECTION, d.id),
          });
          movedCount += 1;
        });
        await commitInBatches(ops);
        clearServicesCache();
        return { movedCount };
      }),
    [runDbWrite]
  );

  const saveSubscriptionPlan = useCallback(
    (plan) =>
      runDbWrite(async () => {
        const id = plan.id || makeId('plan');
        const prevPlan = (dbRef.current.subscriptionPlans || []).find((p) => p.id === id) || null;
        const exists = Boolean(prevPlan);
        const durationDays = Math.min(3650, Math.max(1, Math.round(Number(plan.durationDays) || 30)));
        const price = Math.min(1000000, Math.max(1, Number(plan.price) || 1));
        const nameEn = (String(plan.nameEn || '').trim() || `${durationDays}-Day Plan`).slice(0, 100);
        const badge = String(plan.badge ?? '').trim().slice(0, 40);
        const targetProviderId = plan.targetProviderId ? String(plan.targetProviderId).trim().slice(0, 128) : null;
        const matchedProvider = targetProviderId
          ? (dbRef.current.providers || []).find((p) => p.id === targetProviderId) || null
          : null;
        const targetProviderName = targetProviderId
          ? String(matchedProvider?.name || plan.targetProviderName || targetProviderId).trim().slice(0, 120)
          : '';
        const appliesTo = targetProviderId ? 'specific' : 'all';
        const order = Math.min(
          1000,
          Math.max(0, Math.round(Number(plan.order ?? (dbRef.current.subscriptionPlans || []).length + 1) || 0))
        );
        const defaultPrevDesc = prevPlan
          ? `Active provider listing for ${prevPlan.durationDays} days across your town.`
          : '';
        const rawDescEn = String(plan.descriptionEn ?? '').trim();
        const descriptionEn = (
          !rawDescEn || (prevPlan && rawDescEn === defaultPrevDesc && prevPlan.durationDays !== durationDays)
            ? `Active provider listing for ${durationDays} days across your town.`
            : rawDescEn
        ).slice(0, 500);
        const featuresEn =
          Array.isArray(plan.featuresEn) && plan.featuresEn.length > 0
            ? plan.featuresEn.map((f) => String(f || '').trim().slice(0, 150)).filter(Boolean).slice(0, 15)
            : ['Instant live listing on payment', 'Direct call & WhatsApp leads'];

        const [nameMr, descriptionMr, translatedFeaturesMr] = await Promise.all([
          resolveMarathiField(nameEn, plan.nameMr, prevPlan?.nameEn, prevPlan?.nameMr, 100),
          resolveMarathiField(
            descriptionEn,
            plan.descriptionMr,
            prevPlan?.descriptionEn,
            prevPlan?.descriptionMr,
            500
          ),
          Array.isArray(plan.featuresMr) &&
          plan.featuresMr.length === featuresEn.length &&
          plan.featuresMr.some(hasDevanagari)
            ? Promise.resolve(plan.featuresMr)
            : Promise.all(featuresEn.map((f) => translateToMarathi(f, 150))),
        ]);

        const featuresMr = featuresEn.map((orig, i) => {
          const trItem = String(translatedFeaturesMr[i] || '').trim().slice(0, 150);
          return trItem || orig;
        });

        const nextPlan = {
          id,
          nameEn,
          nameMr,
          descriptionEn,
          descriptionMr,
          featuresEn,
          featuresMr,
          durationDays,
          price,
          gstIncluded: Boolean(plan.gstIncluded ?? true),
          badge,
          appliesTo,
          targetProviderId,
          targetProviderName,
          order,
          active: Boolean(plan.active ?? true),
        };
        await commitInBatches([
          { type: 'set', ref: doc(firestore, 'subscriptionPlans', id), data: nextPlan },
        ]);
      }),
    [runDbWrite]
  );

  const deleteSubscriptionPlan = useCallback(
    (planId) =>
      runDbWrite(async () => {
        const target = (dbRef.current.subscriptionPlans || []).find((p) => p.id === planId);
        if (!target) return;
        await commitInBatches([
          { type: 'delete', ref: doc(firestore, 'subscriptionPlans', planId) },
        ]);
      }),
    [runDbWrite]
  );

  // Locations
  const saveLocation = useCallback(
    (loc) =>
      runDbWrite(async () => {
        const id = loc.id || makeId('loc');
        const prevLoc = dbRef.current.locations.find((l) => l.id === id) || null;
        const exists = Boolean(prevLoc);
        const districtId = loc.districtId || resolveDistrictId(dbRef.current.locations, loc.level, id, loc.parentId);
        const descriptionEn = loc.descriptionEn ?? `${loc.nameEn} (${loc.level}) service coverage area`;

        const [nameMr, descriptionMr] = await Promise.all([
          resolveMarathiField(loc.nameEn, loc.nameMr, prevLoc?.nameEn, prevLoc?.nameMr, 120),
          resolveMarathiField(
            descriptionEn,
            loc.descriptionMr,
            prevLoc?.descriptionEn,
            prevLoc?.descriptionMr,
            300
          ),
        ]);

        const nextLoc = {
          ...loc,
          id,
          slug: loc.slug || slugify(loc.nameEn),
          nameMr,
          districtId,
          pincode: loc.pincode ?? '',
          descriptionEn,
          descriptionMr,
          order: loc.order ?? dbRef.current.locations.length + 1,
        };
        await commitInBatches([
          { type: 'set', ref: doc(firestore, 'locations', id), data: nextLoc },
        ]);
      }),
    [runDbWrite]
  );

  const toggleLocationActive = useCallback(
    (locId) =>
      runDbWrite(async () => {
        const target = dbRef.current.locations.find((l) => l.id === locId);
        if (!target) return;
        await updateDoc(doc(firestore, 'locations', locId), { active: !target.active });
      }),
    [runDbWrite]
  );

  // Job Ads & Job Vacancies
  const updateJobAdStatus = useCallback(
    (adId, status, extra = {}) =>
      runDbWrite(async () => {
        const target = dbRef.current.jobAds.find((a) => a.id === adId);
        if (!target) return;
        const targetCollection = target._collectionName || 'jobAds';
        await commitInBatches([
          {
            type: 'update',
            ref: doc(firestore, targetCollection, adId),
            data: {
              status,
              ...(status === 'live' || status === 'rejected' ? { adminReviewed: true } : {}),
              ...extra,
            },
          },
        ]);
        invalidateLiveAdsCache();
      }),
    [runDbWrite]
  );

  const approveJobApplication = useCallback(
    (app, adminMessage = '') =>
      runDbWrite(async () => {
        if (!app?.id) return;
        const now = new Date().toISOString();
        const adId = app.publishedAdId || makeId('ad_app');
        const durationDays = Math.max(1, Number(app.days || 30));
        const endDateObj = new Date();
        endDateObj.setDate(endDateObj.getDate() + durationDays);
        const startDate = now.slice(0, 10);
        const endDate = endDateObj.toISOString().slice(0, 10);

        const companyName = String(
          app.companyName || app.shopName || app.businessName || app.title || app.applicantName || 'Job Listing'
        ).trim();
        const place = String(
          app.place || app.city || app.village || app.area || app.location || app.districtNameEn || 'Sangli'
        ).trim();
        const phone = String(app.phone || app.applicantPhone || app.mobile || '').trim();
        const whatsapp = String(app.whatsapp || phone).trim();
        const jobType = String(app.jobType || app.field || app.category || 'Full time').trim();
        const experience = String(app.experience || '').trim();
        const payRange = String(app.payRange || app.salary || app.salaryRange || '').trim();
        const descriptionEn = String(app.descriptionEn || app.description || app.note || '').trim();
        const photoUrl = String(app.photoUrl || app.imageUrl || app.bannerUrl || app.image || '').trim();
        const rawPositions = app.positions || app.role || app.position || '';
        const positions = Array.isArray(rawPositions)
          ? rawPositions
          : typeof rawPositions === 'string' && rawPositions.trim()
          ? rawPositions
              .split(',')
              .map((s) => ({ role: s.trim(), vacancies: 1 }))
              .filter((p) => p.role)
          : [];

        const liveAdData = sanitizeForFirestore({
          id: adId,
          userId: app.userId || '',
          companyName,
          ownerName: String(app.ownerName || app.applicantName || companyName).trim(),
          districtId: app.districtId || 'loc_sangli',
          districtNameEn: app.districtNameEn || place,
          place,
          phone,
          whatsapp,
          payRange,
          jobType,
          experience,
          positions,
          totalVacancies: positions.reduce((sum, p) => sum + Number(p.vacancies || 1), 0) || 1,
          descriptionEn,
          photoUrl,
          imageUrl: photoUrl,
          days: durationDays,
          baseAmount: Number(app.baseAmount || 0),
          gstAmount: Number(app.gstAmount || 0),
          totalAmount: Number(app.totalAmount || 0),
          startDate: app.startDate || startDate,
          endDate: app.endDate && String(app.endDate) >= startDate ? app.endDate : endDate,
          paymentStatus: app.paymentStatus || 'free',
          status: 'live',
          isActive: true,
          adminReviewed: true,
          adminMessage: String(adminMessage || '').trim(),
          adminNote: String(adminMessage || '').trim(),
          rejectionReason: '',
          sourceApplicationId: app.id,
          createdAt: now,
          updatedAt: now,
          reviewedAt: now,
        });

        await commitInBatches([
          {
            type: 'set',
            ref: doc(firestore, 'jobAds', adId),
            data: liveAdData,
            options: { merge: true },
          },
          {
            type: 'update',
            ref: doc(firestore, 'jobApplications', app.id),
            data: {
              status: 'approved',
              adminReviewed: true,
              publishedAdId: adId,
              adminMessage: String(adminMessage || '').trim(),
              rejectionReason: '',
              reviewedAt: now,
              updatedAt: now,
            },
          },
        ]);
        invalidateLiveAdsCache();
        return adId;
      }),
    [runDbWrite]
  );

  const rejectJobApplication = useCallback(
    (appId, reason = '') =>
      runDbWrite(async () => {
        if (!appId) return;
        const now = new Date().toISOString();
        await commitInBatches([
          {
            type: 'update',
            ref: doc(firestore, 'jobApplications', appId),
            data: {
              status: 'rejected',
              adminReviewed: true,
              rejectionReason: String(reason || 'Application did not meet guidelines.').trim(),
              reviewedAt: now,
              updatedAt: now,
            },
          },
        ]);
      }),
    [runDbWrite]
  );

  const deleteJobApplication = useCallback(
    (appId) =>
      runDbWrite(async () => {
        if (!appId) return;
        await commitInBatches([
          { type: 'delete', ref: doc(firestore, 'jobApplications', appId) },
        ]);
      }),
    [runDbWrite]
  );

  const deleteJobAd = useCallback(
    (adId) =>
      runDbWrite(async () => {
        const target = dbRef.current.jobAds.find((a) => a.id === adId);
        if (!target) return;
        const targetCollection = target._collectionName || 'jobAds';
        await commitInBatches([
          { type: 'delete', ref: doc(firestore, targetCollection, adId) },
        ]);
      }),
    [runDbWrite]
  );

  const createJobAd = useCallback(
    (ad) =>
      runDbWrite(async () => {
        const id = makeId('ad');
        const now = new Date().toISOString();
        const gatewayId = ad.gatewayId || `pay_Rzp${Math.floor(100000 + Math.random() * 899999)}`;
        const district = dbRef.current.locations.find((l) => l.id === ad.districtId);
        const descriptionEn =
          ad.descriptionEn ||
          `${ad.jobType} hiring at ${ad.companyName} (${ad.place}). Call or WhatsApp ${ad.phone} to apply directly.`;

        const [companyNameMr, placeMr, descriptionMr, normalizedPositions] = await Promise.all([
          ad.companyNameMr && hasDevanagari(ad.companyNameMr)
            ? Promise.resolve(ad.companyNameMr)
            : translateToMarathi(ad.companyName, 150),
          ad.placeMr && hasDevanagari(ad.placeMr)
            ? Promise.resolve(ad.placeMr)
            : translateToMarathi(ad.place, 150),
          ad.descriptionMr && hasDevanagari(ad.descriptionMr)
            ? Promise.resolve(ad.descriptionMr)
            : translateToMarathi(descriptionEn, 1000),
          Promise.all(
            (ad.positions || []).map(async (p) => ({
              role: p.role,
              roleMr: p.roleMr && hasDevanagari(p.roleMr) ? p.roleMr : await translateToMarathi(p.role, 100),
              vacancies: Number(p.vacancies || 1),
            }))
          ),
        ]);
        const totalVacancies = normalizedPositions.reduce((sum, p) => sum + (p.vacancies || 0), 0);

        const newAd = {
          ...ad,
          id,
          companyNameMr,
          placeMr,
          districtNameEn: ad.districtNameEn || district?.nameEn || 'Sangli',
          districtNameMr: ad.districtNameMr || district?.nameMr || 'सांगली',
          educationRequired: ad.educationRequired || '10th / 12th / Relevant Experience',
          workHours: ad.workHours || '9:30 AM – 6:30 PM',
          descriptionEn,
          descriptionMr,
          positions: normalizedPositions,
          totalVacancies,
          paymentStatus: 'paid',
          gatewayId,
          status: ad.status || 'pending_approval',
          adminReviewed: ad.adminReviewed ?? false,
          createdAt: now,
        };

        const gstRatePercent = dbRef.current.settings?.gstRate ?? 14;
        const payEntry = {
          id: makeId('pay'),
          userName: newAd.companyName,
          purpose: 'job_ad',
          referenceId: id,
          categoryOrAd: `${newAd.days}-Day Job Ad (${newAd.place})`,
          currency: 'INR',
          paymentMethod: 'UPI / Razorpay',
          amount: newAd.baseAmount,
          gstRatePercent,
          gst: newAd.gstAmount,
          total: newAd.totalAmount,
          gatewayId,
          status: 'paid',
          refundReason: '',
          notes: `${newAd.days}-day job advertisement in ${newAd.place}`,
          createdAt: now,
        };
        await commitInBatches([
          { type: 'set', ref: doc(firestore, 'jobAds', id), data: newAd },
          { type: 'set', ref: doc(firestore, 'payments', payEntry.id), data: payEntry },
        ]);
      }),
    [runDbWrite]
  );

  // Customers & App Users
  const toggleUserStatus = useCallback(
    (userId) =>
      runDbWrite(async () => {
        const target = dbRef.current.users.find((u) => u.id === userId);
        if (!target) return;
        const nextStatus = target.status === 'blocked' ? 'active' : 'blocked';
        await commitInBatches([
          { type: 'update', ref: doc(firestore, 'users', userId), data: { status: nextStatus } },
        ]);
      }),
    [runDbWrite]
  );

  // Payments & Refunds (supports organized subcollections + legacy payments collection)
  const issueRefund = useCallback(
    (paymentId, reason, collectionPath = 'payments') =>
      runDbWrite(async () => {
        const allPayments = [
          ...(dbRef.current.registrationPayments || []),
          ...(dbRef.current.adPayments || []),
          ...(dbRef.current.payments || []),
        ];
        const target = allPayments.find((p) => p.id === paymentId);
        if (!target || target.status === 'refunded') return;
        const pathToUse = target._collectionPath || collectionPath || 'payments';
        const segments = pathToUse.split('/').filter(Boolean);
        await commitInBatches([
          {
            type: 'update',
            ref: doc(firestore, ...segments, paymentId),
            data: { status: 'refunded', refundReason: reason || 'Admin initiated refund' },
          },
        ]);
      }),
    [runDbWrite]
  );

  // Settings, CMS & Admin Staff
  const updateSettings = useCallback(
    (partial) =>
      runDbWrite(async () => {
        const prevSettings = dbRef.current.settings || {};
        const nextPartial = { ...partial };

        const tasks = [];
        if ('termsEn' in partial && !('termsMr' in partial)) {
          tasks.push(
            resolveMarathiField(
              partial.termsEn,
              prevSettings.termsMr,
              prevSettings.termsEn,
              prevSettings.termsMr,
              20000
            ).then((mr) => {
              nextPartial.termsMr = mr;
            })
          );
        }
        if ('privacyEn' in partial && !('privacyMr' in partial)) {
          tasks.push(
            resolveMarathiField(
              partial.privacyEn,
              prevSettings.privacyMr,
              prevSettings.privacyEn,
              prevSettings.privacyMr,
              20000
            ).then((mr) => {
              nextPartial.privacyMr = mr;
            })
          );
        }
        if (tasks.length) await Promise.all(tasks);

        await commitInBatches([
          {
            type: 'set',
            ref: doc(firestore, 'settings', SETTINGS_DOC_ID),
            data: nextPartial,
            options: { merge: true },
          },
        ]);
      }),
    [runDbWrite]
  );

  const addBanner = useCallback(
    (banner) =>
      runDbWrite(async () => {
        const subtitleEn = banner.subtitleEn || `Live announcement for ${banner.town || 'All Towns'}.`;
        const ctaLabelEn = banner.ctaLabelEn || 'Explore Now';
        const [titleMr, subtitleMr, ctaLabelMr] = await Promise.all([
          banner.titleMr && hasDevanagari(banner.titleMr)
            ? Promise.resolve(banner.titleMr)
            : translateToMarathi(banner.titleEn, 200),
          banner.subtitleMr && hasDevanagari(banner.subtitleMr)
            ? Promise.resolve(banner.subtitleMr)
            : translateToMarathi(subtitleEn, 400),
          banner.ctaLabelMr && hasDevanagari(banner.ctaLabelMr)
            ? Promise.resolve(banner.ctaLabelMr)
            : translateToMarathi(ctaLabelEn, 80),
        ]);

        const settingsRef = doc(firestore, 'settings', SETTINGS_DOC_ID);
        await runTransaction(firestore, async (tx) => {
          const snap = await tx.get(settingsRef);
          const current = snap.exists() ? snap.data() : INITIAL_DB.settings;
          const existingBanners = current.banners || [];
          const matchedTown = (dbRef.current.locations || []).find(
            (l) => l.nameEn.toLowerCase() === String(banner.town || '').toLowerCase()
          );
          const nextBanner = {
            id: makeId('ban'),
            titleEn: banner.titleEn,
            titleMr: titleMr || banner.titleEn,
            subtitleEn,
            subtitleMr,
            town: banner.town || 'All Towns',
            townId: matchedTown?.id || null,
            ctaLabelEn,
            ctaLabelMr: ctaLabelMr || 'पहा',
            targetRoute: banner.targetRoute || '/categories',
            order: existingBanners.length + 1,
            active: true,
          };
          tx.set(
            settingsRef,
            sanitizeForFirestore({ ...current, banners: [nextBanner, ...existingBanners] }),
            { merge: true }
          );
        });
      }),
    [runDbWrite]
  );

  const toggleBanner = useCallback(
    (bannerId) =>
      runDbWrite(async () => {
        const settingsRef = doc(firestore, 'settings', SETTINGS_DOC_ID);
        await runTransaction(firestore, async (tx) => {
          const snap = await tx.get(settingsRef);
          if (!snap.exists()) return;
          const current = snap.data();
          const nextBanners = (current.banners || []).map((b) =>
            b.id === bannerId ? { ...b, active: !b.active } : b
          );
          tx.update(settingsRef, { banners: nextBanners });
        });
      }),
    [runDbWrite]
  );

  const sendNotification = useCallback(
    (campaign) =>
      runDbWrite(async () => {
        const settingsRef = doc(firestore, 'settings', SETTINGS_DOC_ID);
        await runTransaction(firestore, async (tx) => {
          const snap = await tx.get(settingsRef);
          const current = snap.exists() ? snap.data() : INITIAL_DB.settings;
          const matchedTown = (dbRef.current.locations || []).find(
            (l) => l.nameEn.toLowerCase() === String(campaign.town || '').toLowerCase()
          );
          const nextNotif = {
            id: makeId('not'),
            title: campaign.title,
            body: campaign.body || campaign.title,
            audience: campaign.audience || 'All Users',
            town: campaign.town || 'All',
            townId: matchedTown?.id || null,
            sentAt: new Date().toISOString(),
          };
          const nextNotifications = [nextNotif, ...(current.notifications || [])];
          tx.set(
            settingsRef,
            sanitizeForFirestore({ ...current, notifications: nextNotifications }),
            { merge: true }
          );
        });
      }),
    [runDbWrite]
  );

  const resetDemoDatabase = useCallback(
    () =>
      runDbWrite(async () => {
        setDbStatus('seeding');
        const seedIdsByCol = Object.fromEntries(
          COLLECTION_NAMES.map((col) => [col, new Set((INITIAL_DB[col] || []).map((item) => item.id))])
        );

        const deleteOps = [];
        await Promise.all(
          COLLECTION_NAMES.map(async (colName) => {
            const fsCol = getCollectionName(colName);
            const snap = await getDocs(collection(firestore, fsCol));
            snap.forEach((docSnap) => {
              if (seedIdsByCol[colName].has(docSnap.id)) return;
              const data = docSnap.data();
              // Preserve live mobile-app customer accounts and registration payments
              if (colName === 'users' && data?.uid) return;
              if (colName === 'payments' && data?.userId && data?.type === 'registration') return;
              deleteOps.push({ type: 'delete', ref: doc(firestore, fsCol, docSnap.id) });
            });
          })
        );

        await commitInBatches([...deleteOps, ...buildSeedOperations()]);
        setDbStatus('connected');
      }),
    [runDbWrite]
  );

  return (
    <StoreContext.Provider
      value={{
        db,
        dbStatus,
        dbError,
        writeError,
        clearWriteError,
        adminUser,
        loginAdmin,
        loginAdminWithGoogle,
        logoutAdmin,
        approveProvider,
        markProviderReviewed,
        rejectProvider,
        requestProviderChanges,
        toggleProviderStatus,
        updateProviderVerificationStatus,
        toggleProviderFeatured,
        logAadhaarView,
        saveCategory,
        toggleCategoryStatus,
        reorderCategories,
        deleteCategory,
        migrateServicesToHierarchy,
        saveSubscriptionPlan,
        deleteSubscriptionPlan,
        saveLocation,
        toggleLocationActive,
        updateJobAdStatus,
        deleteJobAd,
        createJobAd,
        approveJobApplication,
        rejectJobApplication,
        deleteJobApplication,
        toggleUserStatus,
        issueRefund,
        updateSettings,
        addBanner,
        toggleBanner,
        sendNotification,
        authReady,
        resetDemoDatabase,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useMyCityStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useMyCityStore must be used inside StoreProvider');
  return ctx;
}
