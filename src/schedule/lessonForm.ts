import { DateTime } from 'luxon';
import { kyivDate, ZONE } from '../domain/dates';
import { parseMoney } from '../domain/money';
import { priceFor } from '../domain/pricing';
import type { Lesson, Series, Student } from '../domain/types';

export interface Slot {
  time: string;
  duration: number | string;
}

export interface FormValues {
  studentIds: string[];
  /** Prices as input text, in hryvnias. */
  prices: Record<string, string>;
  date: string;
  time: string;
  weekday: string;
  duration: number | string;
  note: string;
  repeat: boolean;
  /** Days of a weekly lesson: key is weekday 1–7. */
  slots: Record<string, Slot>;
  /** Save a new lesson as completed right away (for past ones). */
  done: boolean;
  status: Lesson['status'];
  billable: Record<string, boolean>;
  endDate: string;
}

export const priceText = (amountMinor: number) => String(amountMinor / 100);

export function kyivTime(moment: Date): string {
  return DateTime.fromJSDate(moment, { zone: ZONE }).toFormat('HH:mm');
}

const weekdayOf = (date: string) => String(DateTime.fromISO(date).weekday);

export function newValues(date: string, time: string): FormValues {
  return {
    studentIds: [],
    prices: {},
    date,
    time,
    weekday: weekdayOf(date),
    duration: 60,
    note: '',
    repeat: false,
    slots: {},
    done: false,
    status: 'planned',
    billable: {},
    endDate: '',
  };
}

export function lessonValues(lesson: Lesson): FormValues {
  const date = kyivDate(lesson.startAt);
  return {
    ...newValues(date, kyivTime(lesson.startAt)),
    studentIds: lesson.studentIds,
    prices: Object.fromEntries(
      Object.entries(lesson.participants).map(([id, p]) => [id, priceText(p.priceMinor)]),
    ),
    duration: lesson.durationMin,
    note: lesson.note,
    status: lesson.status,
    billable: Object.fromEntries(
      Object.entries(lesson.participants).map(([id, p]) => [id, p.billable]),
    ),
  };
}

export function seriesValues(series: Series): FormValues {
  return {
    ...newValues(series.startDate, series.startTime),
    studentIds: series.studentIds,
    prices: Object.fromEntries(
      series.participants.map((p) => [p.studentId, priceText(p.priceMinor)]),
    ),
    weekday: String(series.weekday),
    duration: series.durationMin,
  };
}

/** Fills in each new participant's rate, and the duration for the first one. */
export function withStudents(
  values: FormValues,
  studentIds: string[],
  students: Student[],
): FormValues {
  const byId = new Map(students.map((s) => [s.id, s]));
  const prices = Object.fromEntries(
    studentIds.map((id) => {
      const student = byId.get(id);
      return [id, values.prices[id] ?? (student ? priceText(priceFor(student.pricing)) : '')];
    }),
  );
  const first = values.studentIds.length === 0 ? byId.get(studentIds[0] ?? '') : undefined;
  const duration = first?.defaultDurationMin;
  return {
    ...values,
    slots: duration
      ? Object.fromEntries(
          Object.entries(values.slots).map(([day, slot]) => [day, { ...slot, duration }]),
        )
      : values.slots,
    studentIds,
    prices,
    duration: first?.defaultDurationMin ?? values.duration,
  };
}

export function participantList(values: FormValues) {
  return values.studentIds.map((studentId) => ({
    studentId,
    priceMinor: parseMoney(values.prices[studentId] ?? '')!,
  }));
}

export const isDuration = (value: number | string) => Number.isInteger(value) && Number(value) > 0;

export function validate(values: FormValues, mode: 'single' | 'following'): string | null {
  if (values.studentIds.length === 0) return 'Choose at least one student.';
  if (values.studentIds.some((id) => parseMoney(values.prices[id] ?? '') === null)) {
    return 'Enter a price for each student, for example 400.';
  }
  if (mode === 'single' && !values.date) return 'Enter a date.';
  const slots = values.repeat ? Object.values(values.slots) : [values];
  if (slots.length === 0) return 'Choose at least one weekday.';
  if (slots.some((slot) => !slot.time)) return 'Enter a time.';
  if (slots.some((slot) => !isDuration(slot.duration))) return 'Enter a duration in minutes.';
  if (values.repeat && values.endDate && values.endDate < values.date) {
    return 'The repeat end is earlier than the first lesson.';
  }
  return null;
}

/** Series matching the chosen days (without participants). */
export function slotSeries(values: FormValues) {
  return Object.entries(values.slots).map(([weekday, slot]) => ({
    weekday: Number(weekday),
    startTime: slot.time,
    durationMin: Number(slot.duration),
    startDate: values.date,
    endDate: values.endDate || undefined,
    currency: 'UAH' as const,
  }));
}
