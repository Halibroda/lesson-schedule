import { addDoc, collection, deleteDoc, doc, Timestamp } from 'firebase/firestore';
import type { Payment } from '../domain/types';
import { db } from '../lib/firebase';

const payments = collection(db, 'payments');

export type PaymentInput = Pick<Payment, 'studentId' | 'amountMinor' | 'paidOn' | 'note'>;

export async function createPayment(input: PaymentInput): Promise<void> {
  await addDoc(payments, { ...input, currency: 'UAH', createdAt: Timestamp.now() });
}

export async function deletePayment(id: string): Promise<void> {
  await deleteDoc(doc(payments, id));
}
