import { collection, deleteDoc, doc, query, setDoc, Timestamp, where } from 'firebase/firestore';
import { useMemo } from 'react';
import type { ReminderRow } from '../domain/todayReminders';
import { db } from '../lib/firebase';
import { useQueryData } from './useQueryData';

const sentCollection = collection(db, 'remindersSent');

// Must be one and the same function: useQueryData subscribes again when it changes.
const toKey = (snapshot: { id: string }) => snapshot.id;

/** Keys of the reminders already sent on a date. null while loading. */
export function useSentKeys(date: string): Set<string> | null {
  const sent = useMemo(() => query(sentCollection, where('date', '==', date)), [date]);
  const result = useQueryData(sent, toKey);
  return useMemo(() => (result.data ? new Set(result.data) : null), [result.data]);
}

export async function markSent(row: ReminderRow): Promise<void> {
  await setDoc(doc(sentCollection, row.key), {
    date: row.date,
    lessonId: row.lessonId,
    studentId: row.studentId,
    sentAt: Timestamp.now(),
  });
}

export async function unmarkSent(key: string): Promise<void> {
  await deleteDoc(doc(sentCollection, key));
}
