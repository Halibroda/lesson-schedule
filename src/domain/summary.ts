import { DateTime } from 'luxon';
import { chargesForStudent } from './charges';
import { kyivDate, ZONE } from './dates';
import { buildLedger } from './ledger';
import type { Lesson, Payment, Student } from './types';
import { calendarLessons } from './visible';

export interface Summary {
  todayCount: number;
  /** The nearest lesson later today. */
  next: Lesson | null;
  /** Planned lessons whose time has passed: they still need to be marked. */
  unmarked: number;
  /** Active students with unpaid lessons. */
  debtors: number;
}

export function summarize(
  lessons: Lesson[],
  payments: Payment[],
  students: Student[],
  now: Date,
): Summary {
  const visible = calendarLessons(lessons, students);
  const today = kyivDate(now);
  const todays = visible.filter((l) => l.status !== 'cancelled' && kyivDate(l.startAt) === today);
  const next = todays
    .filter((l) => l.status === 'planned' && l.startAt > now)
    .sort((a, b) => a.startAt.getTime() - b.startAt.getTime())[0];
  const ended = (l: Lesson) =>
    DateTime.fromJSDate(l.startAt, { zone: ZONE }).plus({ minutes: l.durationMin }).toJSDate() <= now;

  const debtors = students.filter((student) => {
    if (student.archived) return false;
    const { debt } = buildLedger(
      chargesForStudent(lessons, student.id),
      payments.filter((p) => p.studentId === student.id),
    );
    return debt > 0;
  }).length;

  return {
    todayCount: todays.length,
    next: next ?? null,
    unmarked: visible.filter((l) => l.status === 'planned' && ended(l)).length,
    debtors,
  };
}
