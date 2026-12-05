import { collection, query } from 'firebase/firestore';
import { useMemo } from 'react';
import { db } from '../lib/firebase';
import { toLesson, toPayment } from './converters';
import { useQueryData } from './useQueryData';

/** Усі уроки та платежі — для підсумків по всіх учнях. */
export function useAllMoney() {
  const lessonsQuery = useMemo(() => query(collection(db, 'lessons')), []);
  const paymentsQuery = useMemo(() => query(collection(db, 'payments')), []);
  return {
    lessons: useQueryData(lessonsQuery, toLesson),
    payments: useQueryData(paymentsQuery, toPayment),
  };
}
