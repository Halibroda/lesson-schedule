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
} from 'firebase/firestore';
import { useMemo } from 'react';
import { kyivDate } from '../domain/dates';
import {
  changeSeries,
  endOfWeek,
  extendSeries,
  horizonDate,
  stopSeries,
  type SeriesChange,
} from '../domain/schedule';
import type { Lesson, Series } from '../domain/types';
import { db } from '../lib/firebase';
import { toLesson } from './converters';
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

async function write(series: Series, lessons: Lesson[], deleteIds: string[] = []) {
  // Один batch вміщує до 500 операцій; серія оновлюється останньою,
  // щоб після збою генерація повторилась.
  const operations = [
    ...lessons.map((l) => ({ ref: doc(lessonsCollection, l.id), data: lessonData(l) })),
    ...deleteIds.map((id) => ({ ref: doc(lessonsCollection, id), data: null })),
    { ref: doc(seriesCollection, series.id), data: seriesData(series) },
  ];
  for (let start = 0; start < operations.length; start += 450) {
    const batch = writeBatch(db);
    for (const { ref, data } of operations.slice(start, start + 450)) {
      if (data) batch.set(ref, data);
      else batch.delete(ref);
    }
    await batch.commit();
  }
}

export async function createSeries(input: Omit<Series, 'id' | 'generatedUntil'>): Promise<void> {
  const draft: Series = { ...input, id: doc(seriesCollection).id, generatedUntil: '' };
  const until = endOfWeek(
    [horizonDate(kyivDate(new Date())), horizonDate(input.startDate)].sort()[0]!,
  );
  const { series, lessons } = extendSeries(draft, until)!;
  await write(series, lessons);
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
