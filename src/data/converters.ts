import type { DocumentData, QueryDocumentSnapshot, Timestamp } from 'firebase/firestore';
import type { Lesson, Payment, Student } from '../domain/types';

type Snapshot = QueryDocumentSnapshot<DocumentData>;

// Firestore зберігає Timestamp, доменні функції працюють із Date.
const toDate = (value: unknown) => (value as Timestamp).toDate();

export function toStudent(snapshot: Snapshot): Student {
  const data = snapshot.data();
  return { ...(data as Student), id: snapshot.id, createdAt: toDate(data.createdAt) };
}

export function toLesson(snapshot: Snapshot): Lesson {
  const data = snapshot.data();
  return { ...(data as Lesson), id: snapshot.id, startAt: toDate(data.startAt) };
}

export function toPayment(snapshot: Snapshot): Payment {
  const data = snapshot.data();
  return { ...(data as Payment), id: snapshot.id, createdAt: toDate(data.createdAt) };
}
