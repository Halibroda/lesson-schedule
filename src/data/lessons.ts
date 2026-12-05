import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  Timestamp,
  where,
  writeBatch,
  type DocumentData,
  type DocumentReference,
} from 'firebase/firestore';
import { useMemo } from 'react';
import { changeImpacts, type StudentData } from '../domain/change';
import { chargesForStudent } from '../domain/charges';
import { kyivDate } from '../domain/dates';
import { buildLedger } from '../domain/ledger';
import {
  changeSeries,
  endOfWeek,
  extendSeries,
  horizonDate,
  stopSeries,
  type SeriesChange,
} from '../domain/schedule';
import { applyPriceChange } from '../domain/series';
import type { Lesson, Series } from '../domain/types';
import { db } from '../lib/firebase';
import { toLesson, toPayment } from './converters';
import type { PaymentInput } from './payments';
import { useQueryData } from './useQueryData';

const lessonsCollection = collection(db, 'lessons');
const seriesCollection = collection(db, 'series');

// ID зберігається як назва документа; порожні необов'язкові поля Firestore не приймає.
function lessonData({ seriesId, originalDate, startAt, ...lesson }: Lesson) {
  const rest: Partial<Lesson> = { ...lesson };
  delete rest.id;
  return {
    ...rest,
    ...(seriesId ? { seriesId, originalDate } : {}),
    startAt: Timestamp.fromDate(startAt),
  };
}

function seriesData({ endDate, ...series }: Series) {
  const rest: Partial<Series> = { ...series };
  delete rest.id;
  return { ...rest, ...(endDate ? { endDate } : {}) };
}

export function useLessonsBetween(from: Date, to: Date) {
  const range = useMemo(
    () => query(lessonsCollection, where('startAt', '>=', from), where('startAt', '<', to)),
    [from, to],
  );
  return useQueryData(range, toLesson);
}

export function newLessonId(): string {
  return doc(lessonsCollection).id;
}

export async function saveLesson(lesson: Lesson): Promise<void> {
  await setDoc(doc(lessonsCollection, lesson.id), lessonData(lesson));
}

export async function deleteLesson(id: string): Promise<void> {
  await deleteDoc(doc(lessonsCollection, id));
}

type Operation = { ref: DocumentReference; data: DocumentData | null; merge?: boolean };

// Один batch вміщує до 500 операцій.
async function commit(operations: Operation[]) {
  for (let start = 0; start < operations.length; start += 450) {
    const batch = writeBatch(db);
    for (const { ref, data, merge } of operations.slice(start, start + 450)) {
      if (data) batch.set(ref, data, { merge: Boolean(merge) });
      else batch.delete(ref);
    }
    await batch.commit();
  }
}

const saveOperation = (l: Lesson): Operation => ({
  ref: doc(lessonsCollection, l.id),
  data: lessonData(l),
});

async function write(series: Series, lessons: Lesson[], deleteIds: string[] = []) {
  // Серія оновлюється останньою, щоб після збою генерація повторилась.
  await commit([
    ...lessons.map(saveOperation),
    ...deleteIds.map((id) => ({ ref: doc(lessonsCollection, id), data: null })),
    { ref: doc(seriesCollection, series.id), data: seriesData(series) },
  ]);
}

/** Урок і платежі за нього зберігаються разом: або все, або нічого. */
export async function saveLessonWithPayments(lesson: Lesson, payments: PaymentInput[]) {
  await commit([
    saveOperation(lesson),
    ...payments.map((payment) => ({
      ref: doc(collection(db, 'payments')),
      data: { ...payment, currency: 'UAH', createdAt: Timestamp.now() },
    })),
  ]);
}

/** Дані учнів, потрібні, щоб порахувати наслідки зміни. */
export async function loadStudentData(studentIds: string[]): Promise<StudentData[]> {
  return Promise.all(
    studentIds.map(async (studentId) => {
      const [lessons, payments] = await Promise.all([
        getDocs(query(lessonsCollection, where('studentIds', 'array-contains', studentId))),
        getDocs(query(collection(db, 'payments'), where('studentId', '==', studentId))),
      ]);
      return {
        studentId,
        lessons: lessons.docs.map(toLesson),
        payments: payments.docs.map(toPayment),
      };
    }),
  );
}

/**
 * Готує нову ціну учня з дати: уроки, які зміняться, і функцію збереження.
 * Проведені й оплачені уроки не змінюються.
 */
export async function planPriceChange(studentId: string, fromDate: string, priceMinor: number) {
  const found = await getDocs(
    query(seriesCollection, where('studentIds', 'array-contains', studentId)),
  );
  // Спершу догенеровуємо серії до обраної дати, щоб стара ціна не потрапила за неї.
  const allSeries = await Promise.all(
    found.docs.map(async (item) => (await loadSeries(item.id, fromDate)).series),
  );
  const [data] = await loadStudentData([studentId]);
  const { lessons, payments } = data!;
  const ledger = buildLedger(chargesForStudent(lessons, studentId), payments);
  const changed = applyPriceChange(lessons, studentId, fromDate, priceMinor, ledger);

  return {
    changed,
    impacts: changeImpacts([data!], { saveLessons: changed }),
    save: () =>
      commit([
        ...changed.map(saveOperation),
        ...allSeries.map((series) => ({
          ref: doc(seriesCollection, series.id),
          data: seriesData({
            ...series,
            participants: series.participants.map((p) =>
              p.studentId === studentId ? { ...p, priceMinor } : p,
            ),
          }),
        })),
        {
          ref: doc(db, 'students', studentId),
          data: { pricing: { type: 'perLesson', amountMinor: priceMinor } },
          merge: true,
        },
      ]),
  };
}

/** Створює кілька серій одним записом, щоб не лишилося половини після збою. */
export async function createSeries(inputs: Omit<Series, 'id' | 'generatedUntil'>[]) {
  const until = horizonDate(kyivDate(new Date()));
  const operations = inputs.flatMap((input) => {
    const draft: Series = { ...input, id: doc(seriesCollection).id, generatedUntil: '' };
    const { series, lessons } = extendSeries(draft, until)!;
    return [
      ...lessons.map(saveOperation),
      { ref: doc(seriesCollection, series.id), data: seriesData(series) },
    ];
  });
  await commit(operations);
}

/** Догенеровує уроки всіх серій на 3 місяці наперед. */
export async function extendAllSeries(): Promise<void> {
  const until = horizonDate(kyivDate(new Date()));
  const snapshot = await getDocs(seriesCollection);
  for (const item of snapshot.docs) {
    const result = extendSeries({ ...(item.data() as Series), id: item.id }, until);
    if (result) await write(result.series, result.lessons);
  }
}

/** Серія та всі її уроки, з догенерованими принаймні по тиждень fromDate. */
async function loadSeries(seriesId: string, fromDate: string) {
  const snapshot = await getDoc(doc(seriesCollection, seriesId));
  if (!snapshot.exists()) throw new Error('Серію не знайдено');
  let series = { ...(snapshot.data() as Series), id: seriesId };
  const found = await getDocs(query(lessonsCollection, where('seriesId', '==', seriesId)));
  const lessons = found.docs.map(toLesson);
  const extended = extendSeries(series, endOfWeek(fromDate));
  if (extended) {
    series = extended.series;
    await write(series, extended.lessons);
    lessons.push(...extended.lessons);
  }
  return { series, lessons };
}

export async function getSeries(seriesId: string): Promise<Series | null> {
  const snapshot = await getDoc(doc(seriesCollection, seriesId));
  return snapshot.exists() ? { ...(snapshot.data() as Series), id: seriesId } : null;
}

export async function changeSeriesFrom(
  seriesId: string,
  fromDate: string,
  change: SeriesChange,
): Promise<void> {
  const loaded = await loadSeries(seriesId, fromDate);
  const result = changeSeries(loaded.series, loaded.lessons, fromDate, change);
  await write(result.series, result.lessons);
}

export async function stopSeriesFrom(seriesId: string, fromDate: string): Promise<void> {
  const loaded = await loadSeries(seriesId, fromDate);
  const result = stopSeries(loaded.series, loaded.lessons, fromDate);
  await write(result.series, [], result.deleteIds);
}
