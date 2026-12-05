import type { StudentData } from './change';
import { chargesForStudent } from './charges';
import { buildLedger } from './ledger';
import { sum } from './money';
import type { Lesson, Payment } from './types';

export interface PayNow {
  /** Скільки треба внести, щоб цей урок став оплаченим. */
  needed: number;
  /** Неоплачені старіші уроки: гроші спершу закриють їх. */
  olderDebt: number;
  /** Сума, яку пропонуємо за замовчуванням: за цей урок з урахуванням вільних коштів. */
  suggested: number;
}

/** lesson — урок у тому вигляді, в якому він буде збережений проведеним. */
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
