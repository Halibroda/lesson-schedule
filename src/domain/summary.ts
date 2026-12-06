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
  /** Planned lessons whose time has passed: they still need to be marked. Oldest first. */
  unmarkedLessons: Lesson[];
  /** Active students with unpaid lessons, the biggest debt first. */
  debtorList: { student: Student; debt: number }[];
  unmarked: number;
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

  const debtorList = students
    .filter((student) => !student.archived)
    .map((student) => ({
      student,
      debt: buildLedger(
        chargesForStudent(lessons, student.id),
        payments.filter((p) => p.studentId === student.id),
      ).debt,
    }))
    .filter((row) => row.debt > 0)
    .sort((a, b) => b.debt - a.debt);
  const unmarkedLessons = visible
    .filter((l) => l.status === 'planned' && ended(l))
    .sort((a, b) => a.startAt.getTime() - b.startAt.getTime());

  return {
    todayCount: todays.length,
    next: next ?? null,
    unmarkedLessons,
    debtorList,
    unmarked: unmarkedLessons.length,
    debtors: debtorList.length,
  };
}
