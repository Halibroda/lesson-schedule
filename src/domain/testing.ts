// Фабрики для тестів.
import { chargesForStudent } from './charges';
import { kyivDateTime } from './dates';
import { buildLedger } from './ledger';
import type { Lesson, Payment } from './types';

export function lesson(
  date: string,
  prices: Record<string, number> = { a: 20000 },
  overrides: Partial<Lesson> = {},
): Lesson {
  return {
    id: date,
    startAt: kyivDateTime(date, '12:00'),
    durationMin: 60,
    status: 'done',
    currency: 'UAH',
    participants: Object.fromEntries(
      Object.entries(prices).map(([id, priceMinor]) => [id, { priceMinor, billable: true }]),
    ),
    studentIds: Object.keys(prices),
    isException: false,
    note: '',
    ...overrides,
  };
}

export function payment(paidOn: string, amountMinor: number, studentId = 'a'): Payment {
  return {
    id: `p-${paidOn}-${amountMinor}`,
    studentId,
    amountMinor,
    currency: 'UAH',
    paidOn,
    note: '',
    createdAt: kyivDateTime(paidOn, '12:00'),
  };
}

export function ledgerFor(lessons: Lesson[], payments: Payment[], studentId = 'a') {
  return buildLedger(chargesForStudent(lessons, studentId), payments);
}
