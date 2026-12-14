import { addDoc, collection, doc, orderBy, query, Timestamp, updateDoc, where } from 'firebase/firestore';
import { useMemo } from 'react';
import type { Student } from '../domain/types';
import { db } from '../lib/firebase';
import { toLesson, toPayment, toStudent } from './converters';
import { useQueryData } from './useQueryData';

export type StudentInput = Pick<
  Student,
  'name' | 'contact' | 'link' | 'chatLink' | 'note' | 'pricing' | 'defaultDurationMin'
>;

const studentsCollection = collection(db, 'students');

export function useStudents() {
  const all = useMemo(() => query(studentsCollection), []);
  return useQueryData(all, toStudent);
}

export function useStudentLessons(studentId: string) {
  const lessons = useMemo(
    () =>
      query(
        collection(db, 'lessons'),
        where('studentIds', 'array-contains', studentId),
        orderBy('startAt'),
      ),
    [studentId],
  );
  return useQueryData(lessons, toLesson);
}

export function useStudentPayments(studentId: string) {
  const payments = useMemo(
    () => query(collection(db, 'payments'), where('studentId', '==', studentId), orderBy('paidOn')),
    [studentId],
  );
  return useQueryData(payments, toPayment);
}

export async function createStudent(input: StudentInput): Promise<void> {
  await addDoc(studentsCollection, {
    ...input,
    currency: 'UAH',
    archived: false,
    createdAt: Timestamp.now(),
  });
}

export async function updateStudent(
  id: string,
  changes: Partial<StudentInput & Pick<Student, 'archived'>>,
): Promise<void> {
  await updateDoc(doc(studentsCollection, id), changes);
}
