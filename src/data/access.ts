import { collection, deleteDoc, doc, setDoc, Timestamp, type DocumentData, type QueryDocumentSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useQueryData } from './useQueryData';

const allowedUsers = collection(db, 'allowedUsers');

export interface AllowedEmail {
  email: string;
  addedBy?: string;
  addedAt?: Date;
}

const toAllowed = (snapshot: QueryDocumentSnapshot<DocumentData>): AllowedEmail => {
  const data = snapshot.data();
  return {
    email: snapshot.id,
    addedBy: data.addedBy as string | undefined,
    addedAt: data.addedAt ? (data.addedAt as Timestamp).toDate() : undefined,
  };
};

export function useAllowedEmails() {
  return useQueryData(allowedUsers, toAllowed);
}

/** email must already be normalized. */
export async function allowEmail(email: string, addedBy: string): Promise<void> {
  await setDoc(doc(allowedUsers, email), { addedBy, addedAt: Timestamp.now() });
}

export async function revokeEmail(email: string): Promise<void> {
  await deleteDoc(doc(allowedUsers, email));
}
