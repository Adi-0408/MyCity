import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth, firestore } from '../lib/firebase';
import { hasDevanagari, translateToMarathi } from '../lib/translate';
import { INITIAL_DB, SCHEMA_DOCS } from './seedData';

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
  'auditLogs',
];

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
  categories: byAscNum('order'),
  categoryFields: byAscNum('order'),
  providers: byDescIso('createdAt'),
  jobAds: byDescIso('createdAt'),
  subscriptionPlans: byAscNum('order', 'durationDays'),
  payments: byDescIso('createdAt'),
  users: byDescIso('createdAt'),
  callLogs: byDescIso('timestamp'),
  admins: (a, b) => String(a.id || '').localeCompare(String(b.id || '')),
  auditLogs: byDescIso('timestamp'),
};

const StoreContext = createContext(null);
let seedInFlightPromise = null;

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
    ...SCHEMA_DOCS.map((schemaDoc) => ({
      type: 'set',
      ref: doc(firestore, 'schemaDocs', schemaDoc.id),
      data: schemaDoc,
    })),
  ];
  for (const colName of COLLECTION_NAMES) {
    const items = INITIAL_DB[colName] || [];
    for (const item of items) {
      ops.push({
        type: 'set',
        ref: doc(firestore, colName, item.id),
        data: item,
      });
    }
  }
  return ops;
}

async function seedFirestoreIfEmpty() {
  if (seedInFlightPromise) return seedInFlightPromise;
  seedInFlightPromise = (async () => {
    const [settingsSnap, catsSnap] = await Promise.all([
      getDoc(doc(firestore, 'settings', SETTINGS_DOC_ID)),
      getDocs(query(collection(firestore, 'categories'), where('status', '==', 'published'), limit(1))),
    ]);
    if (!settingsSnap.exists() && catsSnap.empty) {
      await commitInBatches(buildSeedOperations());
      return true;
    }
    return false;
  })().finally(() => {
    seedInFlightPromise = null;
  });
  return seedInFlightPromise;
}

function buildAuditEntry(action, actor, targetCollection = '', targetId = '') {
  return {
    id: makeId('aud'),
    actorEmail: actor?.email || 'system@mycitysangli.in',
    actorRole: actor?.role || 'system',
    action,
    targetCollection,
    targetId,
    timestamp: new Date().toISOString(),
  };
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
  jobAds: (d) => ({
    ...d,
    companyName: d.companyName || d.title || 'Local Business',
    place: d.place || d.city || '',
    positions: normalizeStringList(d.positions),
    status: d.status || 'live',
  }),
  payments: (d) => {
    const amount = Number(d.amount ?? 0);
    const gst = Number(d.gst ?? 0);
    const total = Number(d.total ?? amount + gst);
    return {
      ...d,
      userName: d.userName || d.userId || 'App User',
      purpose: d.purpose || d.type || 'registration',
      referenceId: d.referenceId || d.userId || '',
      categoryOrAd:
        d.categoryOrAd ||
        (d.type === 'registration'
          ? `App Registration (${d.role || 'customer'})`
          : d.type || 'Platform Payment'),
      gatewayId: d.gatewayId || d.id,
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
  const [db, setDb] = useState(INITIAL_DB);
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

    const init = async () => {
      setDbStatus('connecting');
      setDbError(null);

      try {
        const seededNow = await seedFirestoreIfEmpty();
        if (!active) return;
        seededConfirmed = true;
        if (seededNow) {
          setDbStatus('seeding');
        }
      } catch (err) {
        if (!active) return;
        // Fallback: if Firestore rules require authentication, attempt anonymous session once
        if (err?.code === 'permission-denied' && !auth.currentUser) {
          try {
            await signInAnonymously(auth);
            const seededAfterAuth = await seedFirestoreIfEmpty().catch(() => false);
            if (seededAfterAuth) seededConfirmed = true;
          } catch (authErr) {
            if (!active) return;
            setDbStatus('error');
            setDbError(formatFirebaseError(authErr || err));
          }
        } else {
          setDbStatus('error');
          setDbError(formatFirebaseError(err));
        }
      }

      if (!active) return;
      attachSettings();

      if (adminUser) {
        for (const colName of COLLECTION_NAMES) {
          const colRef = collection(firestore, colName);
          const q = colName === 'auditLogs' ? query(colRef, orderBy('timestamp', 'desc'), limit(80)) : colRef;
          attachCollection(colName, q);
        }
      } else {
        attachCollection('categories', query(collection(firestore, 'categories'), where('status', '==', 'published')));
        attachCollection('jobAds', query(collection(firestore, 'jobAds'), where('status', 'in', ['live', 'scheduled'])));
      }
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
        const audit = buildAuditEntry(
          `Inspected paid submission for ${target.name} (${target.subscriptionPlanName || 'Subscription'} ₹${target.subscriptionAmount || 199} Paid ✓)`,
          actor,
          'providers',
          providerId
        );
        await commitInBatches([
          {
            type: 'update',
            ref: doc(firestore, 'providers', providerId),
            data: {
              status: 'active',
              isLive: true,
              paymentStatus: 'paid',
              adminReviewed: true,
              aadhaarVerified: true,
              aadhaarVerificationNote: `Aadhaar verified post-live by ${actor?.email || 'admin'}.`,
              rejectReason: '',
              approvedBy: actor?.email || 'admin',
              approvedAt: new Date().toISOString(),
            },
          },
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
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
        const audit = buildAuditEntry(
          `Rejected provider ${target.name}: ${reason || 'No reason'}`,
          adminUserRef.current,
          'providers',
          providerId
        );
        await commitInBatches([
          {
            type: 'update',
            ref: doc(firestore, 'providers', providerId),
            data: {
              status: 'rejected',
              isLive: false,
              aadhaarVerificationNote: reason || 'Rejected during post-live verification.',
              rejectReason: reason || 'Incomplete verification',
            },
          },
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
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
        const audit = buildAuditEntry(
          `Requested changes from ${target.name}: ${note}`,
          adminUserRef.current,
          'providers',
          providerId
        );
        await commitInBatches([
          {
            type: 'update',
            ref: doc(firestore, 'providers', providerId),
            data: {
              status: 'changes_requested',
              isLive: false,
              aadhaarVerificationNote: `Changes requested: ${note}`,
              rejectReason: note,
            },
          },
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
        ]);
      }),
    [runDbWrite]
  );

  const toggleProviderStatus = useCallback(
    (providerId, status) =>
      runDbWrite(async () => {
        const target = dbRef.current.providers.find((p) => p.id === providerId);
        if (!target) return;
        const audit = buildAuditEntry(
          `Changed provider ${target.name} status to ${status}`,
          adminUserRef.current,
          'providers',
          providerId
        );
        await commitInBatches([
          {
            type: 'update',
            ref: doc(firestore, 'providers', providerId),
            data: {
              status,
              isLive: status === 'active' && target.paymentStatus === 'paid',
            },
          },
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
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

  const logAadhaarView = useCallback(
    (providerId) =>
      runDbWrite(async () => {
        const target = dbRef.current.providers.find((p) => p.id === providerId);
        if (!target) return;
        const audit = buildAuditEntry(
          `Viewed private Aadhaar document for ${target.name} (${target.aadhaarMasked})`,
          adminUserRef.current,
          'providers',
          providerId
        );
        await commitInBatches([{ type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit }]);
      }),
    [runDbWrite]
  );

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
        const audit = buildAuditEntry(
          `${exists ? 'Updated' : 'Created'} category "${nextCategory.nameEn}" (${nextCategory.status})`,
          adminUserRef.current,
          'categories',
          catId
        );

        const ops = [
          { type: 'set', ref: doc(firestore, 'categories', catId), data: nextCategory },
          ...obsoleteFields.map((f) => ({ type: 'delete', ref: doc(firestore, 'categoryFields', f.id) })),
          ...cleanedFields.map((f) => ({ type: 'set', ref: doc(firestore, 'categoryFields', f.id), data: f })),
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
        ];
        await commitInBatches(ops);
      });

      return catId;
    },
    [runDbWrite]
  );

  const toggleCategoryStatus = useCallback(
    (categoryId, status) =>
      runDbWrite(async () => {
        const audit = buildAuditEntry(
          `Set category ${categoryId} status -> ${status}`,
          adminUserRef.current,
          'categories',
          categoryId
        );
        await commitInBatches([
          { type: 'update', ref: doc(firestore, 'categories', categoryId), data: { status } },
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
        ]);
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
        const audit = buildAuditEntry(
          `Deleted category "${target.nameEn}" (${fieldsToRemove.length} form fields removed)`,
          adminUserRef.current,
          'categories',
          categoryId
        );

        const ops = [
          { type: 'delete', ref: doc(firestore, 'categories', categoryId) },
          ...childCats.map((c) => ({
            type: 'update',
            ref: doc(firestore, 'categories', c.id),
            data: { parentId: null },
          })),
          ...fieldsToRemove.map((f) => ({ type: 'delete', ref: doc(firestore, 'categoryFields', f.id) })),
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
        ];
        await commitInBatches(ops);
      }),
    [runDbWrite]
  );

  const saveSubscriptionPlan = useCallback(
    (plan) =>
      runDbWrite(async () => {
        const id = plan.id || makeId('plan');
        const prevPlan = (dbRef.current.subscriptionPlans || []).find((p) => p.id === id) || null;
        const exists = Boolean(prevPlan);
        const nameEn = String(plan.nameEn || '').trim().slice(0, 100);
        if (!nameEn) return;
        const durationDays = Math.min(3650, Math.max(1, Math.round(Number(plan.durationDays) || 30)));
        const price = Math.min(1000000, Math.max(1, Number(plan.price) || 1));
        const badge = String(plan.badge ?? '').trim().slice(0, 40);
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
          order,
          active: Boolean(plan.active ?? true),
        };
        const audit = buildAuditEntry(
          `${exists ? 'Updated' : 'Added'} subscription plan "${nextPlan.nameEn}" (₹${nextPlan.price}, ${nextPlan.durationDays}d)`,
          adminUserRef.current,
          'subscriptionPlans',
          id
        );
        await commitInBatches([
          { type: 'set', ref: doc(firestore, 'subscriptionPlans', id), data: nextPlan },
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
        ]);
      }),
    [runDbWrite]
  );

  const deleteSubscriptionPlan = useCallback(
    (planId) =>
      runDbWrite(async () => {
        const target = (dbRef.current.subscriptionPlans || []).find((p) => p.id === planId);
        if (!target) return;
        const audit = buildAuditEntry(
          `Deleted subscription plan "${target.nameEn}" (₹${target.price})`,
          adminUserRef.current,
          'subscriptionPlans',
          planId
        );
        await commitInBatches([
          { type: 'delete', ref: doc(firestore, 'subscriptionPlans', planId) },
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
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
        const audit = buildAuditEntry(
          `${exists ? 'Updated' : 'Added'} location ${nextLoc.nameEn} (${nextLoc.level})`,
          adminUserRef.current,
          'locations',
          id
        );
        await commitInBatches([
          { type: 'set', ref: doc(firestore, 'locations', id), data: nextLoc },
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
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

  // Job Ads
  const updateJobAdStatus = useCallback(
    (adId, status, extra = {}) =>
      runDbWrite(async () => {
        const target = dbRef.current.jobAds.find((a) => a.id === adId);
        if (!target) return;
        const audit = buildAuditEntry(
          `Updated job ad "${target.companyName}" -> ${status}`,
          adminUserRef.current,
          'jobAds',
          adId
        );
        await commitInBatches([
          { type: 'update', ref: doc(firestore, 'jobAds', adId), data: { status, ...extra } },
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
        ]);
      }),
    [runDbWrite]
  );

  const deleteJobAd = useCallback(
    (adId) =>
      runDbWrite(async () => {
        const target = dbRef.current.jobAds.find((a) => a.id === adId);
        if (!target) return;
        const audit = buildAuditEntry(
          `Deleted job ad "${target.companyName}"`,
          adminUserRef.current,
          'jobAds',
          adId
        );
        await commitInBatches([
          { type: 'delete', ref: doc(firestore, 'jobAds', adId) },
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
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
        const audit = buildAuditEntry(
          `Created job ad for ${newAd.companyName}`,
          adminUserRef.current,
          'jobAds',
          id
        );
        await commitInBatches([
          { type: 'set', ref: doc(firestore, 'jobAds', id), data: newAd },
          { type: 'set', ref: doc(firestore, 'payments', payEntry.id), data: payEntry },
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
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
        const audit = buildAuditEntry(
          `${nextStatus === 'blocked' ? 'Blocked' : 'Unblocked'} user ${target.name}`,
          adminUserRef.current,
          'users',
          userId
        );
        await commitInBatches([
          { type: 'update', ref: doc(firestore, 'users', userId), data: { status: nextStatus } },
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
        ]);
      }),
    [runDbWrite]
  );

  // Payments & Refunds
  const issueRefund = useCallback(
    (paymentId, reason) =>
      runDbWrite(async () => {
        const target = dbRef.current.payments.find((p) => p.id === paymentId);
        if (!target || target.status === 'refunded') return;
        const audit = buildAuditEntry(
          `Issued refund of ₹${target.total} to ${target.userName} (${reason || 'Admin refund'})`,
          adminUserRef.current,
          'payments',
          paymentId
        );
        await commitInBatches([
          {
            type: 'update',
            ref: doc(firestore, 'payments', paymentId),
            data: { status: 'refunded', refundReason: reason || 'Admin initiated refund' },
          },
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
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

        const audit = buildAuditEntry(
          `Updated platform settings (${Object.keys(nextPartial).join(', ')})`,
          adminUserRef.current,
          'settings',
          SETTINGS_DOC_ID
        );
        await commitInBatches([
          {
            type: 'set',
            ref: doc(firestore, 'settings', SETTINGS_DOC_ID),
            data: nextPartial,
            options: { merge: true },
          },
          { type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit },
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
        const audit = buildAuditEntry(
          `Published home banner "${banner.titleEn}"`,
          adminUserRef.current,
          'settings',
          SETTINGS_DOC_ID
        );
        await commitInBatches([{ type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit }]);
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
        const audit = buildAuditEntry(
          `Sent push campaign "${campaign.title}" to ${campaign.audience}`,
          adminUserRef.current,
          'settings',
          SETTINGS_DOC_ID
        );
        await commitInBatches([{ type: 'set', ref: doc(firestore, 'auditLogs', audit.id), data: audit }]);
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
            const snap = await getDocs(collection(firestore, colName));
            snap.forEach((docSnap) => {
              if (seedIdsByCol[colName].has(docSnap.id)) return;
              const data = docSnap.data();
              // Preserve live mobile-app customer accounts and registration payments
              if (colName === 'users' && data?.uid) return;
              if (colName === 'payments' && data?.userId && data?.type === 'registration') return;
              deleteOps.push({ type: 'delete', ref: doc(firestore, colName, docSnap.id) });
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
        logoutAdmin,
        approveProvider,
        markProviderReviewed,
        rejectProvider,
        requestProviderChanges,
        toggleProviderStatus,
        toggleProviderFeatured,
        logAadhaarView,
        saveCategory,
        toggleCategoryStatus,
        deleteCategory,
        saveSubscriptionPlan,
        deleteSubscriptionPlan,
        saveLocation,
        toggleLocationActive,
        updateJobAdStatus,
        deleteJobAd,
        createJobAd,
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
