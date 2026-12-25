import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type QueryDocumentSnapshot,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { FIRESTORE_PATHS } from '@/lib/firestorePaths';
import { toMillis } from '@/lib/dateUtils';
import type { ProviderRecord, ProviderReview, ServiceCategory } from '@/types/models';

export const PROVIDERS_PAGE_SIZE = 20;
export const REVIEWS_PAGE_SIZE = 15;

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeProvider(docSnap: { id: string; data: () => DocumentData }): ProviderRecord {
  const raw = docSnap.data() as Partial<ProviderRecord>;
  return {
    ...raw,
    id: docSnap.id,
    userId: raw.userId || '',
    categoryId: raw.categoryId || '',
    phone: String(raw.phone || raw.mobile || ''),
    whatsapp: String(raw.whatsapp || raw.phone || ''),
    isVerified: Boolean(raw.isVerified || raw.aadhaarVerified || raw.verified),
    isLive: raw.isLive !== false,
    isAvailable: raw.isAvailable !== false,
    rating: Number(raw.rating ?? 0) || 0,
    reviewCount: Number(raw.reviewCount ?? 0) || 0,
    subscriptionAmount: Number(raw.subscriptionAmount ?? 0) || 0,
    extraFields:
      raw.extraFields && typeof raw.extraFields === 'object'
        ? raw.extraFields
        : raw.answers && typeof raw.answers === 'object'
        ? raw.answers
        : {},
  };
}

export interface PaginatedProviders {
  items: ProviderRecord[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export async function fetchProvidersByCategory(
  categoryId: string,
  options: { cursor?: QueryDocumentSnapshot<DocumentData> | null; pageSize?: number } = {}
): Promise<PaginatedProviders> {
  const pageSize = options.pageSize ?? PROVIDERS_PAGE_SIZE;
  const colRef = collection(firestore, FIRESTORE_PATHS.providers);

  try {
    const constraints = options.cursor
      ? [
          where('categoryId', '==', categoryId),
          orderBy('createdAt', 'desc'),
          startAfter(options.cursor),
          limit(pageSize),
        ]
      : [where('categoryId', '==', categoryId), orderBy('createdAt', 'desc'), limit(pageSize)];
    const snap = await getDocs(query(colRef, ...constraints));
    const items = snap.docs.map(normalizeProvider);
    return {
      items,
      lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      hasMore: snap.docs.length === pageSize,
    };
  } catch {
    // Graceful fallback if composite index is still building
    const fallbackSnap = await getDocs(
      query(colRef, where('categoryId', '==', categoryId), limit(pageSize))
    );
    const items = fallbackSnap.docs
      .map(normalizeProvider)
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    return {
      items,
      lastDoc: null,
      hasMore: false,
    };
  }
}

export async function fetchProviderById(providerId: string): Promise<ProviderRecord | null> {
  if (!providerId) return null;
  const snap = await getDoc(doc(firestore, FIRESTORE_PATHS.providers, providerId));
  if (!snap.exists()) return null;
  return normalizeProvider(snap);
}

export async function fetchProvidersByUser(userId: string): Promise<ProviderRecord[]> {
  if (!userId) return [];
  const snap = await getDocs(
    query(collection(firestore, FIRESTORE_PATHS.providers), where('userId', '==', userId), limit(20))
  );
  return snap.docs.map(normalizeProvider);
}

/**
 * Real-time subscription to a signed-in user's own service provider listings
 * so registrations, edits, and status changes sync live with the mobile app & admin panel.
 */
export function subscribeProvidersByUser(
  userId: string,
  onUpdate: (items: ProviderRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(firestore, FIRESTORE_PATHS.providers), where('userId', '==', userId), limit(20)),
    (snap) => {
      onUpdate(snap.docs.map(normalizeProvider));
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function fetchProviderReviews(providerId: string): Promise<ProviderReview[]> {
  if (!providerId) return [];
  const reviewsRef = collection(
    firestore,
    FIRESTORE_PATHS.providers,
    providerId,
    FIRESTORE_PATHS.providerReviewsSubcollection
  );
  try {
    const snap = await getDocs(query(reviewsRef, orderBy('createdAt', 'desc'), limit(REVIEWS_PAGE_SIZE)));
    return snap.docs.map((d) => ({ ...(d.data() as ProviderReview), id: d.id }));
  } catch {
    const snap = await getDocs(query(reviewsRef, limit(REVIEWS_PAGE_SIZE)));
    return snap.docs
      .map((d) => ({ ...(d.data() as ProviderReview), id: d.id }))
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  }
}

export async function submitProviderReview(input: {
  providerId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  currentRating: number;
  currentReviewCount: number;
}): Promise<{ review: ProviderReview; nextRating: number; nextCount: number }> {
  const reviewId = makeId('rev');
  const now = new Date().toISOString();
  const safeRating = Math.min(5, Math.max(1, Math.round(input.rating)));
  const review: ProviderReview = {
    id: reviewId,
    providerId: input.providerId,
    userId: input.userId,
    userName: input.userName.trim() || 'ApnoCity User',
    rating: safeRating,
    comment: input.comment.trim(),
    createdAt: now,
  };

  const nextCount = Math.max(0, input.currentReviewCount) + 1;
  const total = input.currentRating * Math.max(0, input.currentReviewCount) + safeRating;
  const nextRating = Math.round((total / nextCount) * 10) / 10;

  const batch = writeBatch(firestore);
  batch.set(
    doc(
      firestore,
      FIRESTORE_PATHS.providers,
      input.providerId,
      FIRESTORE_PATHS.providerReviewsSubcollection,
      reviewId
    ),
    review
  );
  batch.update(doc(firestore, FIRESTORE_PATHS.providers, input.providerId), {
    rating: nextRating,
    reviewCount: nextCount,
    updatedAt: now,
  });
  await batch.commit();

  return { review, nextRating, nextCount };
}

export interface RegisterServiceInput {
  userId: string;
  service: ServiceCategory;
  subscriptionAmount: number;
  razorpayPaymentId?: string;
  paymentMethod?: string;
  shopName: string;
  fullName: string;
  phone: string;
  whatsapp: string;
  districtId: string;
  address: string;
  workTime: string;
  experience: string;
  profilePhotoPath?: string;
  shopPhotoPath?: string;
  extraFields: Record<string, unknown>;
}

export async function registerServiceProvider(input: RegisterServiceInput): Promise<ProviderRecord> {
  const providerId = makeId('prv');
  const now = new Date().toISOString();
  const isPaidFlow = input.subscriptionAmount > 0;
  const paymentId = isPaidFlow ? input.razorpayPaymentId || makeId('pay_rzp') : '';

  const batch = writeBatch(firestore);

  if (isPaidFlow) {
    const recordId = makeId('pay');
    // Upsert canonical parent bucket doc for Flutter/Console consistency
    batch.set(
      doc(firestore, 'payments', 'registration_payments'),
      { title: 'Registration Payments', type: 'registration', updatedAt: now },
      { merge: true }
    );
    batch.set(doc(firestore, ...FIRESTORE_PATHS.paymentsRegistrationRecords, recordId), {
      id: recordId,
      userId: input.userId,
      type: 'registration',
      role: 'service',
      amount: input.subscriptionAmount,
      baseAmount: input.subscriptionAmount,
      gstAmount: 0,
      days: 30,
      paymentMethod: input.paymentMethod || 'UPI / Razorpay Demo',
      razorpayPaymentId: paymentId,
      status: 'paid',
      categoryId: input.service.id,
      categoryName: input.service.nameEn,
      shopName: input.shopName,
      name: input.fullName,
      phone: input.phone,
      createdAt: now,
    });
  }

  const providerDoc: ProviderRecord = {
    id: providerId,
    userId: input.userId,
    categoryId: input.service.id,
    categoryName: input.service.nameEn,
    categoryNameEn: input.service.nameEn,
    categoryNameMr: input.service.nameMr || input.service.nameEn,
    shopName: input.shopName.trim(),
    name: input.fullName.trim(),
    fullName: input.fullName.trim(),
    workTime: input.workTime.trim(),
    phone: input.phone,
    whatsapp: input.whatsapp || input.phone,
    districtId: input.districtId,
    townNameEn: input.districtId,
    address: input.address.trim(),
    experience: input.experience.trim(),
    isVerified: false,
    aadhaarVerified: false,
    isLive: true,
    isAvailable: true,
    status: 'active',
    rating: 0,
    reviewCount: 0,
    subscriptionAmount: isPaidFlow ? input.subscriptionAmount : 0,
    paymentStatus: isPaidFlow ? 'paid' : 'free',
    razorpayPaymentId: paymentId,
    profilePhotoPath: input.profilePhotoPath || '',
    shopPhotoPath: input.shopPhotoPath || '',
    photoUrl: input.shopPhotoPath || input.profilePhotoPath || '',
    extraFields: input.extraFields,
    answers: input.extraFields,
    createdAt: now,
    updatedAt: now,
  };

  batch.set(doc(firestore, FIRESTORE_PATHS.providers, providerId), providerDoc);

  batch.update(doc(firestore, FIRESTORE_PATHS.users, input.userId), {
    role: 'service',
    serviceCategoryId: input.service.id,
    shopName: input.shopName.trim(),
    workTime: input.workTime.trim(),
    isPaid: true,
    paymentStatus: isPaidFlow ? 'paid' : 'free',
    updatedAt: now,
  });

  await batch.commit();
  return providerDoc;
}

export async function toggleProviderAvailability(providerId: string, isAvailable: boolean): Promise<void> {
  await updateDoc(doc(firestore, FIRESTORE_PATHS.providers, providerId), {
    isAvailable,
    updatedAt: new Date().toISOString(),
  });
}

export async function createOrReplaceDummyDocCheck(): Promise<typeof setDoc> {
  return setDoc;
}
