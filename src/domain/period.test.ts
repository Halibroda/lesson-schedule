import { describe, expect, it } from 'vitest';
import { kyivDate, monthPeriod } from './dates';
import { dueForPeriod, earnedInPeriod, lessonsCost } from './period';
import { ledgerFor, lesson, payment } from './testing';

const december = { from: '2026-12-01', to: '2026-12-31' };

const lessons = [
  lesson('2026-11-30'),
  lesson('2026-12-01', { a: 20000, b: 15000 }),
  lesson('2026-12-31'),
  lesson('2026-12-15', { a: 20000 }, { id: 'planned', status: 'planned' }),
  lesson('2027-01-01'),
];

describe('earned in period', () => {
  it('counts charges and payments with both bounds inclusive', () => {
    const payments = [payment('2026-11-30', 100), payment('2026-12-31', 5000)];
    expect(earnedInPeriod(lessons, payments, december)).toEqual({
      earned: 55000,
      earnedByStudent: { a: 40000, b: 15000 },
      received: 5000,
    });
  });
});

describe('due for period', () => {
  it('includes old debt, unpaid, planned and free credit', () => {
    const ledger = ledgerFor(lessons, [payment('2026-12-02', 10000)]);
    expect(dueForPeriod(ledger, lessons, 'a', december)).toEqual({
      debtBefore: 20000,
      unpaidInPeriod: 40000,
      plannedInPeriod: 20000,
      freeCredit: 10000,
      total: 70000,
    });
  });

  it('is never negative with a large prepayment', () => {
    const ledger = ledgerFor(lessons, [payment('2026-12-02', 500000)]);
    expect(dueForPeriod(ledger, lessons, 'a', december).total).toBe(0);
  });
});

describe('Kyiv dates', () => {
  it('uses the Kyiv day, not UTC', () => {
    expect(kyivDate(new Date('2026-11-30T22:30:00Z'))).toBe('2026-12-01');
  });
});

describe('month', () => {
  it('returns bounds of the current and previous month', () => {
    expect(monthPeriod('2026-12-05')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(monthPeriod('2027-01-15', -1)).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });
});

describe('lessons cost for a student', () => {
  it('adds completed and planned lessons of this student only', () => {
    expect(lessonsCost(lessons, 'a', december)).toEqual({
      completedCount: 2,
      completed: 40000,
      plannedCount: 1,
      planned: 20000,
      total: 60000,
    });
    expect(lessonsCost(lessons, 'b', december).total).toBe(15000);
  });
});
