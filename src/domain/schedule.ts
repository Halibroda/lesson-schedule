import { DateTime } from 'luxon';
import { kyivDate, kyivDateTime, ZONE } from './dates';
import { generateLessons } from './series';
import type { Lesson, Series } from './types';

const day = (date: string) => DateTime.fromISO(date, { zone: ZONE });

/** Sunday of the date's week. Series are generated in whole weeks. */
export function endOfWeek(date: string): string {
  return day(date).endOf('week').toISODate()!;
}

/** How far ahead series lessons must exist: about 3 months. */
export function horizonDate(today: string): string {
  return endOfWeek(day(today).plus({ months: 3 }).toISODate()!);
}

export function dayBefore(date: string): string {
  return day(date).minus({ days: 1 }).toISODate()!;
}

/** New series lessons up to until and the updated series; null if nothing to add. */
export function extendSeries(
  series: Series,
  until: string,
): { series: Series; lessons: Lesson[] } | null {
  if (series.generatedUntil >= until) return null;
  return {
    series: { ...series, generatedUntil: until },
    lessons: generateLessons(series, until),
  };
}

export interface SeriesChange {
  weekday: number;
  startTime: string;
  durationMin: number;
  participants: Series['participants'];
}

/**
 * "This and following": changes the series and planned lessons from fromDate.
 * Completed and cancelled are untouched. Manually changed keep their time but get new prices.
 */
export function changeSeries(
  series: Series,
  lessons: Lesson[],
  fromDate: string,
  change: SeriesChange,
): { series: Series; lessons: Lesson[] } {
  const studentIds = change.participants.map((p) => p.studentId);
  const updated = lessons
    .filter((l) => isPlannedFrom(l, series.id, fromDate))
    .map((lesson): Lesson => {
      const participants = Object.fromEntries(
        change.participants.map((p) => [
          p.studentId,
          { priceMinor: p.priceMinor, billable: true },
        ]),
      );
      const next = { ...lesson, participants, studentIds };
      if (lesson.isException) return next;
      // The lesson stays in the same week, the ID does not change.
      const date = day(lesson.originalDate!).set({ weekday: change.weekday as 1 }).toISODate()!;
      return {
        ...next,
        startAt: kyivDateTime(date, change.startTime),
        durationMin: change.durationMin,
      };
    });
  return { series: { ...series, ...change, studentIds }, lessons: updated };
}

/** Stops a series from fromDate: returns IDs of planned lessons to delete. */
export function stopSeries(
  series: Series,
  lessons: Lesson[],
  fromDate: string,
): { series: Series; deleteIds: string[] } {
  return {
    series: { ...series, endDate: dayBefore(fromDate) },
    deleteIds: lessons.filter((l) => isPlannedFrom(l, series.id, fromDate)).map((l) => l.id),
  };
}

// Compare with the original series date: a moved lesson keeps its place in the series.
function isPlannedFrom(lesson: Lesson, seriesId: string, fromDate: string): boolean {
  return (
    lesson.seriesId === seriesId &&
    lesson.status === 'planned' &&
    (lesson.originalDate ?? kyivDate(lesson.startAt)) >= fromDate
  );
}
