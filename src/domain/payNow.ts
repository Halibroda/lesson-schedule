import type { StudentData } from './change';
import { chargesForStudent } from './charges';
import { buildLedger } from './ledger';
import { sum } from './money';
import type { Lesson, Payment } from './types';

export interface PayNow {
  /** How much must be paid for this lesson to become paid. */
  needed: number;
  /** Older unpaid lessons: money covers them first. */
  olderDebt: number;
  /** Default suggestion: for this lesson, taking free credit into account. */
  suggested: number;
}

/** lesson: as it will be saved once completed. */
export function payNow({ studentId, lessons, payments }: StudentData, lesson: Lesson): PayNow {
  const next = [...lessons.filter((l) => l.id !== lesson.id), lesson];
  const ledger = buildLedger(chargesForStudent(next, studentId), payments);
  const index = ledger.charges.findIndex((c) => c.lessonId === lesson.id);
  const charge = ledger.charges[index];
  if (!charge || charge.paid) return { needed: 0, olderDebt: 0, suggested: 0 };

  const olderDebt = sum(ledger.charges.slice(0, index).filter((c) => !c.paid));
  const needed = olderDebt + charge.amountMinor - ledger.freeCredit;
  return { needed, olderDebt, suggested: Math.min(needed, charge.amountMinor) };
}

export function newPayment(studentId: string, amountMinor: number, paidOn: string): Payment {
  return {
    id: `new-${studentId}`,
    studentId,
    amountMinor,
    currency: 'UAH',
    paidOn,
    note: '',
    createdAt: new Date(),
  };
}
