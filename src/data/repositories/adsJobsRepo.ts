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
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { CACHE_TTL_MS, FIRESTORE_PATHS, LIVE_AD_STATUSES } from '@/lib/firestorePaths';
import { addDaysIsoDate, isAdLiveAndActive, toMillis } from '@/lib/dateUtils';
import type { JobAdRecord, JobApplicationRecord, UserRole } from '@/types/models';

export const ADS_PAGE_SIZE = 20;

let cachedLiveAds: { savedAt: number; items: JobAdRecord[] } | null = null;

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeJobAd(docSnap: { id: string; data: () => DocumentData }): JobAdRecord {
  const raw = docSnap.data() as Partial<JobAdRecord> & Record<string, unknown>;
  const firstArrayImg = Array.isArray(raw.images)
    ? raw.images.find((v): v is string => typeof v === 'string' && Boolean(v.trim()))
    : Array.isArray(raw.photos)
    ? raw.photos.find((v): v is string => typeof v === 'string' && Boolean(v.trim()))
    : '';
  const photo =
    raw.photoUrl ||
    raw.imageUrl ||
    raw.bannerUrl ||
    raw.adImageUrl ||
    raw.adPhotoUrl ||
    raw.posterUrl ||
    raw.image ||
    raw.photo ||
    raw.shopPhotoUrl ||
    raw.mediaUrl ||
    firstArrayImg ||
    '';
  const cleanPhoto = typeof photo === 'string' ? photo.trim() : '';
  return {
    ...raw,
    id: docSnap.id,
    userId: raw.userId || '',
    companyName: raw.companyName || 'Local Business',
    phone: String(raw.phone || ''),
    whatsapp: String(raw.whatsapp || raw.phone || ''),
    photoUrl: cleanPhoto,
    imageUrl: cleanPhoto,
    status: raw.status || 'pending_approval',
    isActive: raw.isActive,
  };
}

export interface PaginatedJobAds {
  items: JobAdRecord[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export async function fetchLiveJobAds(
  options: {
    forceRefresh?: boolean;
    cursor?: QueryDocumentSnapshot<DocumentData> | null;
    pageSize?: number;
  } = {}
): Promise<PaginatedJobAds> {
  const pageSize = options.pageSize ?? ADS_PAGE_SIZE;

  if (
    !options.cursor &&
    !options.forceRefresh &&
    cachedLiveAds &&
    Date.now() - cachedLiveAds.savedAt < CACHE_TTL_MS.publicAdsSoft
  ) {
    return { items: cachedLiveAds.items, lastDoc: null, hasMore: false };
  }

  const colRef = collection(firestore, FIRESTORE_PATHS.jobAds);
  const statuses = [...LIVE_AD_STATUSES];

  try {
    const constraints = options.cursor
      ? [
          where('status', 'in', statuses),
          orderBy('createdAt', 'desc'),
          startAfter(options.cursor),
          limit(pageSize),
        ]
      : [where('status', 'in', statuses), orderBy('createdAt', 'desc'), limit(pageSize)];
    const snap = await getDocs(query(colRef, ...constraints));
    const items = snap.docs.map(normalizeJobAd).filter(isAdLiveAndActive);
    if (!options.cursor) {
      cachedLiveAds = { savedAt: Date.now(), items };
    }
    return {
      items,
      lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      hasMore: snap.docs.length === pageSize,
    };
  } catch {
    // Graceful fallback if composite index is still building
    const fallbackSnap = await getDocs(
      query(colRef, where('status', 'in', statuses), limit(pageSize))
    );
    const items = fallbackSnap.docs
      .map(normalizeJobAd)
      .filter(isAdLiveAndActive)
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    if (!options.cursor) {
      cachedLiveAds = { savedAt: Date.now(), items };
    }
    return {
      items,
      lastDoc: null,
      hasMore: false,
    };
  }
}

export function invalidateLiveAdsCache(): void {
  cachedLiveAds = null;
}

export async function fetchJobAdById(adId: string): Promise<JobAdRecord | null> {
  if (!adId) return null;
  const snap = await getDoc(doc(firestore, FIRESTORE_PATHS.jobAds, adId));
  if (!snap.exists()) return null;
  return normalizeJobAd(snap);
}

/**
 * Scoped real-time listener strictly for Profile -> My Advertisements.
 * Always unsubscribe on unmount.
 */
export function subscribeMyJobAds(
  userId: string,
  onUpdate: (ads: JobAdRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const colRef = collection(firestore, FIRESTORE_PATHS.jobAds);
  let fallbackUnsub: Unsubscribe | null = null;

  const mainUnsub = onSnapshot(
    query(colRef, where('userId', '==', userId), orderBy('createdAt', 'desc'), limit(20)),
    (snap) => {
      onUpdate(snap.docs.map(normalizeJobAd));
    },
    (err) => {
      // Fallback if index is still building
      fallbackUnsub = onSnapshot(
        query(colRef, where('userId', '==', userId), limit(20)),
        (snap) => {
          onUpdate(
            snap.docs
              .map(normalizeJobAd)
              .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt))
          );
        },
        (fbErr) => onError?.(fbErr || err)
      );
    }
  );

  return () => {
    mainUnsub();
    fallbackUnsub?.();
  };
}

export interface SubmitBusinessAdInput {
  userId: string;
  role: UserRole;
  companyName: string;
  ownerName: string;
  districtId: string;
  place: string;
  phone: string;
  whatsapp: string;
  payRange: string;
  jobType: 'Full time' | 'Part time';
  experience: string;
  positions: string;
  days: number;
  baseAmount: number;
  gstAmount: number;
  totalAmount: number;
  photoDataUrl: string;
  paymentMethod: string;
  razorpayPaymentId: string;
}

/**
 * MANDATORY ADMIN APPROVAL:
 * Never publishes directly to `live`. Always saves jobAds/{adId} with:
 * status: 'pending_approval', isActive: false, paymentStatus: 'paid',
 * and writes payment record to payments/ads_payments/records/{recordId}.
 */
export async function submitBusinessAd(input: SubmitBusinessAdInput): Promise<JobAdRecord> {
  const adId = makeId('ad');
  const payRecordId = makeId('pay');
  const now = new Date().toISOString();
  const endDate = addDaysIsoDate(input.days);
  const photo = input.photoDataUrl.trim();

  const adDoc: JobAdRecord = {
    id: adId,
    userId: input.userId,
    companyName: input.companyName.trim(),
    ownerName: input.ownerName.trim(),
    districtId: input.districtId,
    districtNameEn: input.districtId,
    place: input.place.trim(),
    phone: input.phone,
    whatsapp: input.whatsapp || input.phone,
    payRange: input.payRange.trim(),
    jobType: input.jobType,
    experience: input.experience.trim(),
    positions: input.positions.trim(),
    days: input.days,
    baseAmount: input.baseAmount,
    gstAmount: input.gstAmount,
    totalAmount: input.totalAmount,
    startDate: now.slice(0, 10),
    endDate,
    photoUrl: photo,
    imageUrl: photo,
    paymentStatus: 'paid',
    razorpayPaymentId: input.razorpayPaymentId,
    status: 'pending_approval',
    isActive: false,
    rejectionReason: '',
    adminNote: '',
    createdAt: now,
    updatedAt: now,
  };

  const batch = writeBatch(firestore);
  batch.set(doc(firestore, FIRESTORE_PATHS.jobAds, adId), adDoc);
  batch.set(doc(firestore, ...FIRESTORE_PATHS.paymentsAdsRecords, payRecordId), {
    id: payRecordId,
    userId: input.userId,
    adId,
    type: 'business_ad',
    role: input.role,
    gateway: 'razorpay_demo',
    amount: input.totalAmount,
    baseAmount: input.baseAmount,
    gstAmount: input.gstAmount,
    days: input.days,
    paymentMethod: input.paymentMethod,
    razorpayPaymentId: input.razorpayPaymentId,
    status: 'paid',
    companyName: input.companyName.trim(),
    phone: input.phone,
    createdAt: now,
  });

  await batch.commit();
  return adDoc;
}

export async function submitJobApplication(input: {
  adId: string;
  companyName: string;
  userId?: string;
  applicantName: string;
  applicantPhone: string;
  experience?: string;
  note?: string;
}): Promise<JobApplicationRecord> {
  const id = makeId('app');
  const record: JobApplicationRecord = {
    id,
    adId: input.adId,
    companyName: input.companyName,
    ...(input.userId ? { userId: input.userId } : {}),
    applicantName: input.applicantName.trim(),
    applicantPhone: input.applicantPhone,
    experience: (input.experience || '').trim(),
    note: (input.note || '').trim(),
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(firestore, FIRESTORE_PATHS.jobApplications, id), record);
  return record;
}
