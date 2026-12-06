import { allCharges } from './charges';
import { inPeriod, kyivDate, type Period } from './dates';
import type { Ledger } from './ledger';
import { assertSameCurrency, sum } from './money';
import type { Lesson, Payment } from './types';

export interface Earnings {
  /** Value of completed lessons and charged cancellations in the period. */
  earned: number;
  earnedByStudent: Record<string, number>;
  /** Payments actually received in the period. */
  received: number;
}

export function earnedInPeriod(lessons: Lesson[], payments: Payment[], period: Period): Earnings {
  const charges = allCharges(lessons).filter((c) => inPeriod(kyivDate(c.startAt), period));
  const received = payments.filter((p) => inPeriod(p.paidOn, period));
  assertSameCurrency([...charges, ...received]);

  const earnedByStudent: Record<string, number> = {};
  for (const charge of charges) {
    earnedByStudent[charge.studentId] =
      (earnedByStudent[charge.studentId] ?? 0) + charge.amountMinor;
  }
  return { earned: sum(charges), earnedByStudent, received: sum(received) };
}

export interface Due {
  /** Unpaid lessons before the period starts. */
  debtBefore: number;
  /** Unpaid completed lessons in the period. */
  unpaidInPeriod: number;
  /** Lessons in the period not yet held. */
  plannedInPeriod: number;
  /** Lessons before the period not yet held: free credit goes to them first. */
  plannedBefore: number;
  freeCredit: number;
  total: number;
}

/** How much a student owes for a period. ledger must be built for the same student. */
export function dueForPeriod(
  ledger: Ledger,
  lessons: Lesson[],
  studentId: string,
  period: Period,
): Due {
  const unpaid = ledger.charges.filter((charge) => !charge.paid);
  const debtBefore = sum(unpaid.filter((c) => kyivDate(c.startAt) < period.from));
  const unpaidInPeriod = sum(unpaid.filter((c) => inPeriod(kyivDate(c.startAt), period)));
  const planned = (keep: (date: string) => boolean) =>
    lessons
      .filter((l) => l.status === 'planned' && keep(kyivDate(l.startAt)))
      .reduce((total, l) => total + (l.participants[studentId]?.priceMinor ?? 0), 0);
  const plannedInPeriod = planned((date) => inPeriod(date, period));
  const plannedBefore = planned((date) => date < period.from);
  const { freeCredit } = ledger;
  // Free credit pays for the oldest lessons first, so earlier ones use it up before this period.
  const earlier = debtBefore + plannedBefore;
  const creditLeft = Math.max(0, freeCredit - earlier);

  return {
    debtBefore,
    unpaidInPeriod,
    plannedInPeriod,
    plannedBefore,
    freeCredit,
    total: Math.max(0, Math.max(0, earlier - freeCredit) + unpaidInPeriod + plannedInPeriod - creditLeft),
  };
}

export interface LessonsCost {
  completedCount: number;
  completed: number;
  plannedCount: number;
  planned: number;
  total: number;
}

/** What the student's lessons in the period cost, paid or not. */
export function lessonsCost(lessons: Lesson[], studentId: string, period: Period): LessonsCost {
  const inRange = lessons.filter(
    (l) => l.participants[studentId] && inPeriod(kyivDate(l.startAt), period),
  );
  // Completed lessons and charged cancellations.
  const charged = inRange.filter(
    (l) => l.status !== 'planned' && l.participants[studentId]!.billable,
  );
  const upcoming = inRange.filter((l) => l.status === 'planned');
  const value = (list: Lesson[]) =>
    list.reduce((total, l) => total + l.participants[studentId]!.priceMinor, 0);

  return {
    completedCount: charged.length,
    completed: value(charged),
    plannedCount: upcoming.length,
    planned: value(upcoming),
    total: value(charged) + value(upcoming),
  };
}
