import { inPeriod, kyivDate, type Period } from './dates';
import type { Ledger } from './ledger';
import type { Lesson } from './types';

export type RowStatus = 'planned' | 'paid' | 'unpaid';

export interface LessonRow {
  lesson: Lesson;
  /** Calendar date in Kyiv, YYYY-MM-DD. */
  date: string;
  amountMinor: number;
  status: RowStatus;
  /** A cancelled lesson that is still charged. */
  chargedCancellation: boolean;
}

/**
 * Lessons to show on a student's card, newest first: everything in the period,
 * plus unpaid lessons from before it, so the debt can be traced.
 * Cancelled and missed lessons that are not charged are left out.
 */
export function lessonRows(
  lessons: Lesson[],
  studentId: string,
  ledger: Ledger,
  period: Period,
): LessonRow[] {
  const charges = new Map(ledger.charges.map((charge) => [charge.lessonId, charge]));
  const rows: LessonRow[] = [];

  for (const lesson of lessons) {
    const participant = lesson.participants[studentId];
    if (!participant) continue;
    const date = kyivDate(lesson.startAt);
    const base = {
      lesson,
      date,
      amountMinor: participant.priceMinor,
      chargedCancellation: lesson.status === 'cancelled',
    };

    if (lesson.status === 'planned') {
      if (inPeriod(date, period)) rows.push({ ...base, status: 'planned' });
      continue;
    }
    const charge = charges.get(lesson.id);
    if (!charge) continue;
    const owed = !charge.paid && date < period.from;
    if (inPeriod(date, period) || owed) {
      rows.push({ ...base, status: charge.paid ? 'paid' : 'unpaid' });
    }
  }

  return rows.sort((a, b) => b.lesson.startAt.getTime() - a.lesson.startAt.getTime());
}

/** The same lesson, no longer charged to this student; a lesson only they attend is cancelled. */
export function withoutCharge(lesson: Lesson, studentId: string): Lesson {
  const participants = Object.fromEntries(
    Object.entries(lesson.participants).map(([id, participant]) => [
      id,
      id === studentId ? { ...participant, billable: false } : participant,
    ]),
  );
  const alone = lesson.studentIds.length === 1;
  return {
    ...lesson,
    participants,
    status: alone || lesson.status === 'cancelled' ? 'cancelled' : lesson.status,
    isException: true,
  };
}

export interface PeriodSummary {
  completedCount: number;
  completed: number;
  plannedCount: number;
  planned: number;
  cost: number;
  /** Unpaid and not yet held lessons before the period. */
  debtBefore: number;
  /** Completed lessons in the period that are already covered. */
  alreadyPaid: number;
  /** Free credit that reduces the amount. */
  credit: number;
  toPay: number;
}

export interface SummaryInput {
  cost: { completedCount: number; completed: number; plannedCount: number; planned: number; total: number };
  due: {
    debtBefore: number;
    plannedBefore: number;
    unpaidInPeriod: number;
    plannedInPeriod: number;
    total: number;
  };
}

/** Rows that add up: cost + debt before − already paid − credit = to be paid. */
export function periodSummary({ cost, due }: SummaryInput): PeriodSummary {
  const earlier = due.debtBefore + due.plannedBefore;
  const gross = earlier + due.unpaidInPeriod + due.plannedInPeriod;
  return {
    completedCount: cost.completedCount,
    completed: cost.completed,
    plannedCount: cost.plannedCount,
    planned: cost.planned,
    cost: cost.total,
    debtBefore: earlier,
    alreadyPaid: cost.completed - due.unpaidInPeriod,
    credit: gross - due.total,
    toPay: due.total,
  };
}
