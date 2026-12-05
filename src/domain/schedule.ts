import { DateTime } from 'luxon';
import { kyivDate, kyivDateTime, ZONE } from './dates';
import { generateLessons } from './series';
import type { Lesson, Series } from './types';

const day = (date: string) => DateTime.fromISO(date, { zone: ZONE });

/** Неділя тижня, на який припадає дата. Серії створюються цілими тижнями. */
export function endOfWeek(date: string): string {
  return day(date).endOf('week').toISODate()!;
}

/** До якої дати мають існувати уроки серій: приблизно на 3 місяці наперед. */
export function horizonDate(today: string): string {
  return endOfWeek(day(today).plus({ months: 3 }).toISODate()!);
}

export function dayBefore(date: string): string {
  return day(date).minus({ days: 1 }).toISODate()!;
}

/** Нові уроки серії до until та оновлена серія; null, якщо додавати нічого. */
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
 * «Цей і всі наступні»: змінює серію та заплановані уроки з fromDate.
 * Проведені й скасовані не чіпає. Вручну змінені зберігають свій час, але отримують нові ціни.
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
      // Урок лишається в тому самому тижні, ID не змінюється.
      const date = day(lesson.originalDate!).set({ weekday: change.weekday as 1 }).toISODate()!;
      return {
        ...next,
        startAt: kyivDateTime(date, change.startTime),
        durationMin: change.durationMin,
      };
    });
  return { series: { ...series, ...change, studentIds }, lessons: updated };
}

/** Припиняє серію з fromDate: повертає ID запланованих уроків, які треба видалити. */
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

// Порівнюємо з початковою датою серії: перенесений урок лишається на своєму місці в ній.
function isPlannedFrom(lesson: Lesson, seriesId: string, fromDate: string): boolean {
  return (
    lesson.seriesId === seriesId &&
    lesson.status === 'planned' &&
    (lesson.originalDate ?? kyivDate(lesson.startAt)) >= fromDate
  );
}
