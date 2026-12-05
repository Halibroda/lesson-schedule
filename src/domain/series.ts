import { DateTime } from 'luxon';
import { kyivDate, kyivDateTime, ZONE } from './dates';
import type { Ledger } from './ledger';
import type { Lesson, Series } from './types';

export function lessonId(seriesId: string, originalDate: string): string {
  return `${seriesId}_${originalDate}`;
}

/**
 * Series lessons from startDate to until that are not among existingIds.
 * Starts after generatedUntil, so deleted lessons are not restored.
 */
export function generateLessons(
  series: Series,
  until: string,
  existingIds: ReadonlySet<string> = new Set(),
): Lesson[] {
  const end = series.endDate && series.endDate < until ? series.endDate : until;
  let day = DateTime.fromISO(series.startDate, { zone: ZONE });
  day = day.plus({ days: (series.weekday - day.weekday + 7) % 7 });

  const lessons: Lesson[] = [];
  for (; day.toISODate()! <= end; day = day.plus({ weeks: 1 })) {
    const date = day.toISODate()!;
    const id = lessonId(series.id, date);
    if (date <= series.generatedUntil || existingIds.has(id)) continue;
    lessons.push({
      id,
      seriesId: series.id,
      originalDate: date,
      startAt: kyivDateTime(date, series.startTime),
      durationMin: series.durationMin,
      status: 'planned',
      currency: series.currency,
      participants: Object.fromEntries(
        series.participants.map((p) => [p.studentId, { priceMinor: p.priceMinor, billable: true }]),
      ),
      studentIds: [...series.studentIds],
      isException: false,
      note: '',
    });
  }
  return lessons;
}

/** Completed (or cancelled with charge) and paid by at least one student. */
export function isLocked(lesson: Lesson, ledgers: Ledger[]): boolean {
  return (
    lesson.status !== 'planned' &&
    ledgers.some((ledger) => ledger.charges.some((c) => c.lessonId === lesson.id && c.paid))
  );
}

/**
 * New price for a student from fromDate. Returns only changed lessons;
 * completed and paid ones are left alone.
 */
export function applyPriceChange(
  lessons: Lesson[],
  studentId: string,
  fromDate: string,
  priceMinor: number,
  ledger: Ledger,
): Lesson[] {
  return lessons.flatMap((lesson) => {
    const participant = lesson.participants[studentId];
    if (
      !participant ||
      participant.priceMinor === priceMinor ||
      kyivDate(lesson.startAt) < fromDate ||
      isLocked(lesson, [ledger])
    ) {
      return [];
    }
    const participants = { ...lesson.participants, [studentId]: { ...participant, priceMinor } };
    return [{ ...lesson, participants }];
  });
}
