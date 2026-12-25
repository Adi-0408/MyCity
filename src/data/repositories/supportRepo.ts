import { doc, setDoc } from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { FIRESTORE_PATHS } from '@/lib/firestorePaths';
import type { SupportTicket } from '@/types/models';

export async function submitSupportTicket(input: {
  userId: string;
  userEmail: string;
  subject: string;
  message: string;
  contactPhone: string;
}): Promise<SupportTicket> {
  const id = `tkt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const ticket: SupportTicket = {
    id,
    userId: input.userId,
    userEmail: input.userEmail,
    subject: input.subject.trim(),
    message: input.message.trim(),
    contactPhone: input.contactPhone,
    status: 'open',
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(firestore, FIRESTORE_PATHS.supportTickets, id), ticket);
  return ticket;
}
