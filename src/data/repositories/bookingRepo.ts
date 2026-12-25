import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { FIRESTORE_PATHS } from '@/lib/firestorePaths';
import { toMillis, todayIsoDate } from '@/lib/dateUtils';
import type { BookingRecord, BookingStatus, ProviderRecord, UserProfile } from '@/types/models';

const BOOKINGS_LIMIT = 30;
const CALLS_LIMIT = 50;

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Scoped real-time listener strictly for the active /bookings page.
 * Always unsubscribe on unmount.
 */
export function subscribeBookingsByRole(
  mode: 'customer' | 'provider',
  uid: string,
  onUpdate: (items: BookingRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const colRef = collection(firestore, FIRESTORE_PATHS.bookings);
  const field = mode === 'customer' ? 'customerUid' : 'providerUid';
  let fallbackUnsub: Unsubscribe | null = null;

  const mainUnsub = onSnapshot(
    query(colRef, where(field, '==', uid), orderBy('createdAt', 'desc'), limit(BOOKINGS_LIMIT)),
    (snap) => {
      onUpdate(snap.docs.map((d) => ({ ...(d.data() as BookingRecord), id: d.id })));
    },
    (err) => {
      fallbackUnsub = onSnapshot(
        query(colRef, where(field, '==', uid), limit(BOOKINGS_LIMIT)),
        (snap) => {
          onUpdate(
            snap.docs
              .map((d) => ({ ...(d.data() as BookingRecord), id: d.id }))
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

export async function createServiceBooking(input: {
  customerUid: string;
  customerName: string;
  customerPhone: string;
  provider: ProviderRecord;
  city: string;
  scheduledDate: string;
  scheduledSlot: string;
  issueNote: string;
}): Promise<BookingRecord> {
  const id = makeId('bkg');
  const now = new Date().toISOString();
  const record: BookingRecord = {
    id,
    customerUid: input.customerUid,
    customerName: input.customerName.trim() || 'Customer',
    customerPhone: input.customerPhone,
    providerId: input.provider.id,
    providerUid: input.provider.userId || input.provider.id,
    providerName:
      input.provider.shopName || input.provider.name || input.provider.fullName || 'Service Partner',
    providerPhone: input.provider.phone,
    categoryId: input.provider.categoryId,
    categoryName: input.provider.categoryName || input.provider.categoryNameEn || 'Service',
    city: input.city || input.provider.townNameEn || input.provider.districtId || '',
    scheduledDate: input.scheduledDate,
    scheduledSlot: input.scheduledSlot,
    issueNote: input.issueNote.trim(),
    providerNote: '',
    bookingType: 'booking',
    status: 'requested',
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(doc(firestore, FIRESTORE_PATHS.bookings, id), record);
  return record;
}

/**
 * Scoped real-time listener strictly for the active /calls page.
 * Queries existing customerUid/providerUid + createdAt indexes (no extra composite index needed)
 * and filters to bookingType === 'call' client-side. Always unsubscribe on unmount.
 */
export function subscribeCallsByRole(
  mode: 'customer' | 'provider',
  uid: string,
  onUpdate: (items: BookingRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const colRef = collection(firestore, FIRESTORE_PATHS.bookings);
  const field = mode === 'customer' ? 'customerUid' : 'providerUid';
  let fallbackUnsub: Unsubscribe | null = null;

  const extractCalls = (docs: Array<{ id: string; data: () => unknown }>) =>
    docs
      .map((d) => ({ ...(d.data() as BookingRecord), id: d.id }))
      .filter((item) => item.bookingType === 'call' || item.status === 'called')
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

  const mainUnsub = onSnapshot(
    query(colRef, where(field, '==', uid), orderBy('createdAt', 'desc'), limit(CALLS_LIMIT)),
    (snap) => {
      onUpdate(extractCalls(snap.docs));
    },
    (err) => {
      fallbackUnsub = onSnapshot(
        query(colRef, where(field, '==', uid), limit(CALLS_LIMIT)),
        (snap) => {
          onUpdate(extractCalls(snap.docs));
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

/**
 * Every direct Call click logs to callLogs AND creates a bookingType: 'call', status: 'called'
 * entry in bookings (when customer identity is available).
 */
export async function logProviderCall(
  provider: ProviderRecord,
  userProfile: UserProfile | null,
  city: string
): Promise<void> {
  const now = new Date().toISOString();
  const callLogId = makeId('call');
  const batch = writeBatch(firestore);

  batch.set(doc(firestore, FIRESTORE_PATHS.callLogs, callLogId), {
    id: callLogId,
    providerId: provider.id,
    providerPhone: provider.phone,
    categoryId: provider.categoryId,
    createdAt: now,
  });

  if (userProfile?.uid) {
    const bookingId = makeId('bkg');
    const bookingRecord: BookingRecord = {
      id: bookingId,
      customerUid: userProfile.uid,
      customerName: userProfile.name || 'Customer',
      customerPhone: userProfile.phone || '',
      providerId: provider.id,
      providerUid: provider.userId || provider.id,
      providerName: provider.shopName || provider.name || provider.fullName || 'Service Partner',
      providerPhone: provider.phone,
      categoryId: provider.categoryId,
      categoryName: provider.categoryName || provider.categoryNameEn || 'Service',
      city: city || userProfile.city || '',
      scheduledDate: todayIsoDate(),
      scheduledSlot: 'Direct Call',
      issueNote: 'Initiated direct phone call',
      providerNote: '',
      bookingType: 'call',
      status: 'called',
      createdAt: now,
      updatedAt: now,
    };
    batch.set(doc(firestore, FIRESTORE_PATHS.bookings, bookingId), bookingRecord);
  }

  await batch.commit();
}

export async function updateBookingStatus(
  bookingId: string,
  status: BookingStatus,
  providerNote?: string
): Promise<void> {
  const patch: Record<string, unknown> = {
    status,
    updatedAt: new Date().toISOString(),
  };
  if (providerNote !== undefined) {
    patch.providerNote = providerNote.trim();
  }
  await updateDoc(doc(firestore, FIRESTORE_PATHS.bookings, bookingId), patch);
}
