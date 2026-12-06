import { describe, expect, it } from 'vitest';
import { dueForPeriod, lessonsCost } from './period';
import { lessonRows, periodSummary, withoutCharge } from './studentRows';
import { ledgerFor, lesson, payment } from './testing';

const january = { from: '2027-01-01', to: '2027-01-31' };

const lessons = [
  lesson('2026-11-10'),
  lesson('2026-12-05'),
  lesson('2026-12-12', { a: 20000 }, { status: 'cancelled', participants: { a: { priceMinor: 20000, billable: false } } }),
  lesson('2027-01-12', { a: 20000 }, { status: 'planned' }),
  lesson('2027-01-19', { a: 20000 }, { status: 'planned' }),
  lesson('2027-02-02', { a: 20000 }, { status: 'planned' }),
];

describe('lesson rows', () => {
  const ledger = ledgerFor(lessons, [payment('2026-11-11', 20000)]);

  it('shows the period and older unpaid lessons, newest first', () => {
    const rows = lessonRows(lessons, 'a', ledger, january);
    expect(rows.map((r) => [r.date, r.status])).toEqual([
      ['2027-01-19', 'planned'],
      ['2027-01-12', 'planned'],
      ['2026-12-05', 'unpaid'],
    ]);
  });

  it('hides an uncharged cancellation and paid lessons before the period', () => {
    const dates = lessonRows(lessons, 'a', ledger, january).map((r) => r.date);
    expect(dates).not.toContain('2026-12-12');
    expect(dates).not.toContain('2026-11-10');
  });
});

describe('without charge', () => {
  it('cancels a lesson only this student attends', () => {
    const result = withoutCharge(lesson('2026-12-05'), 'a');
    expect(result.status).toBe('cancelled');
    expect(result.participants.a!.billable).toBe(false);
  });

  it('keeps a group lesson for the others', () => {
    const result = withoutCharge(lesson('2026-12-05', { a: 100, b: 100 }), 'a');
    expect(result.status).toBe('done');
    expect(result.participants.a!.billable).toBe(false);
    expect(result.participants.b!.billable).toBe(true);
  });
});

describe('period summary', () => {
  it('adds up to the amount to be paid', () => {
    const ledger = ledgerFor(lessons, [payment('2026-11-11', 20000), payment('2026-12-06', 5000)]);
    const s = periodSummary({
      cost: lessonsCost(lessons, 'a', january),
      due: dueForPeriod(ledger, lessons, 'a', january),
    });
    expect(s.cost + s.debtBefore - s.alreadyPaid - s.credit).toBe(s.toPay);
    expect(s).toMatchObject({ plannedCount: 2, debtBefore: 20000, credit: 5000, toPay: 55000 });
  });
});
