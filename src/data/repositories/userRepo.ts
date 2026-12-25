import {
  EmailAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { firestore, googleProvider } from '@/lib/firebase';
import { FIRESTORE_PATHS } from '@/lib/firestorePaths';
import type { UserProfile } from '@/types/models';

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  if (!uid) return null;
  const snap = await getDoc(doc(firestore, FIRESTORE_PATHS.users, uid));
  if (!snap.exists()) return null;
  const raw = snap.data() as Partial<UserProfile>;
  return {
    uid: raw.uid || uid,
    name: raw.name || 'ApnoCity User',
    email: raw.email || '',
    role: raw.role || 'customer',
    city: raw.city || 'Sangli',
    phone: String(raw.phone || ''),
    address: raw.address || '',
    serviceCategoryId: raw.serviceCategoryId || '',
    isPaid: raw.isPaid ?? true,
    paymentStatus: raw.paymentStatus || 'free',
    profilePhotoPath: raw.profilePhotoPath || '',
    shopPhotoPath: raw.shopPhotoPath || '',
    shopName: raw.shopName || '',
    workTime: raw.workTime || '',
    favoriteProviders: Array.isArray(raw.favoriteProviders) ? raw.favoriteProviders : [],
    favoriteAds: Array.isArray(raw.favoriteAds) ? raw.favoriteAds : [],
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export async function createOrHydrateUserProfile(
  user: User,
  defaults: {
    name?: string;
    phone?: string;
    address?: string;
    city?: string;
  } = {}
): Promise<UserProfile> {
  const existing = await fetchUserProfile(user.uid);
  if (existing) return existing;

  const now = new Date().toISOString();
  const profile: UserProfile = {
    uid: user.uid,
    name: defaults.name?.trim() || user.displayName?.trim() || user.email?.split('@')[0] || 'ApnoCity User',
    email: user.email || '',
    role: 'customer',
    city: defaults.city || 'Sangli',
    phone: defaults.phone || '',
    address: defaults.address?.trim() || '',
    isPaid: true,
    paymentStatus: 'free',
    profilePhotoPath: user.photoURL || '',
    shopPhotoPath: '',
    shopName: '',
    workTime: '',
    favoriteProviders: [],
    favoriteAds: [],
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(doc(firestore, FIRESTORE_PATHS.users, user.uid), profile);
  return profile;
}

/**
 * Diff-only updateDoc on users/{uid} + writeBatch sync to user's providers docs.
 */
export async function updateUserProfileAndSyncProviders(
  original: UserProfile,
  next: Partial<
    Pick<
      UserProfile,
      'name' | 'phone' | 'city' | 'address' | 'shopName' | 'workTime' | 'profilePhotoPath'
    >
  >
): Promise<UserProfile> {
  const userPatch: Record<string, unknown> = {};
  const fields: Array<keyof typeof next> = [
    'name',
    'phone',
    'city',
    'address',
    'shopName',
    'workTime',
    'profilePhotoPath',
  ];

  for (const field of fields) {
    if (next[field] !== undefined && next[field] !== original[field]) {
      userPatch[field] = next[field];
    }
  }

  if (Object.keys(userPatch).length === 0) return original;

  const now = new Date().toISOString();
  userPatch.updatedAt = now;

  const providerSnap = await getDocs(
    query(collection(firestore, FIRESTORE_PATHS.providers), where('userId', '==', original.uid))
  );

  const batch = writeBatch(firestore);
  batch.update(doc(firestore, FIRESTORE_PATHS.users, original.uid), userPatch);

  if (!providerSnap.empty) {
    const providerPatch: Record<string, unknown> = { updatedAt: now };
    if (userPatch.name !== undefined) {
      providerPatch.name = userPatch.name;
      providerPatch.fullName = userPatch.name;
    }
    if (userPatch.phone !== undefined) {
      providerPatch.phone = userPatch.phone;
      providerPatch.whatsapp = userPatch.phone;
    }
    if (userPatch.city !== undefined) {
      providerPatch.townNameEn = userPatch.city;
      providerPatch.districtId = userPatch.city;
    }
    if (userPatch.address !== undefined) providerPatch.address = userPatch.address;
    if (userPatch.shopName !== undefined) providerPatch.shopName = userPatch.shopName;
    if (userPatch.workTime !== undefined) providerPatch.workTime = userPatch.workTime;
    if (userPatch.profilePhotoPath !== undefined) {
      providerPatch.profilePhotoPath = userPatch.profilePhotoPath;
    }

    providerSnap.docs.forEach((pDoc) => {
      batch.update(pDoc.ref, providerPatch);
    });
  }

  await batch.commit();
  return { ...original, ...next, updatedAt: now };
}

export async function syncFavoriteIds(
  uid: string,
  field: 'favoriteProviders' | 'favoriteAds',
  ids: string[]
): Promise<void> {
  await updateDoc(doc(firestore, FIRESTORE_PATHS.users, uid), {
    [field]: ids,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Permanent account deletion with clean re-authentication for email/password and Google users.
 * Deletes user's providers, jobAds, users/{uid}, and Firebase Auth account.
 */
export async function deleteAccountCompletely(user: User, password?: string): Promise<void> {
  const providerIds = user.providerData.map((p) => p.providerId);
  const usesPassword = providerIds.includes('password');
  const usesGoogle = providerIds.includes('google.com');

  if (usesPassword) {
    if (!user.email || !password) {
      throw new Error('Please enter your password to confirm account deletion.');
    }
    const credential = EmailAuthProvider.credential(user.email, password);
    await reauthenticateWithCredential(user, credential);
  } else if (usesGoogle) {
    await reauthenticateWithPopup(user, googleProvider);
  }

  const [providersSnap, adsSnap] = await Promise.all([
    getDocs(query(collection(firestore, FIRESTORE_PATHS.providers), where('userId', '==', user.uid))),
    getDocs(query(collection(firestore, FIRESTORE_PATHS.jobAds), where('userId', '==', user.uid))),
  ]);

  // Also collect all review subcollection docs under each owned provider
  const reviewSnaps = await Promise.all(
    providersSnap.docs.map((pDoc) =>
      getDocs(
        collection(
          firestore,
          FIRESTORE_PATHS.providers,
          pDoc.id,
          FIRESTORE_PATHS.providerReviewsSubcollection
        )
      ).catch(() => null)
    )
  );
  const reviewRefs = reviewSnaps.flatMap((snap) => (snap ? snap.docs.map((d) => d.ref) : []));

  const refsToDelete = [
    ...reviewRefs,
    ...providersSnap.docs.map((d) => d.ref),
    ...adsSnap.docs.map((d) => d.ref),
    doc(firestore, FIRESTORE_PATHS.users, user.uid),
  ];

  // Commit in chunks under Firestore's 500-op batch limit
  for (let i = 0; i < refsToDelete.length; i += 400) {
    const batch = writeBatch(firestore);
    refsToDelete.slice(i, i + 400).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }

  await deleteUser(user);
}
