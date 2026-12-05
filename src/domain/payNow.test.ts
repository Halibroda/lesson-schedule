import { describe, expect, it } from 'vitest';
import { changeImpacts } from './change';
import { payNow } from './payNow';
import { lesson, payment } from './testing';

const today = lesson('2026-12-08');
const data = (lessons = [today], payments = [] as ReturnType<typeof payment>[]) => ({
  studentId: 'a',
  lessons,
  payments,
});

describe('payment on completion', () => {
  it('suggests the lesson price when there is no debt', () => {
    expect(payNow(data(), today)).toEqual({ needed: 20000, olderDebt: 0, suggested: 20000 });
  });

  it('takes free credit into account', () => {
    const result = payNow(data([today], [payment('2026-12-01', 5000)]), today);
    expect(result).toMatchObject({ needed: 15000, suggested: 15000 });
  });

  it('needs nothing if the prepayment is enough', () => {
    expect(payNow(data([today], [payment('2026-12-01', 20000)]), today).needed).toBe(0);
  });

  it('shows older debt that is covered first', () => {
    const result = payNow(data([lesson('2026-12-01'), today]), today);
    expect(result).toEqual({ needed: 40000, olderDebt: 20000, suggested: 20000 });
  });

  it('a payment made on completion needs no confirmation for a past lesson', () => {
    const paid = data([today], [payment('2026-12-08', 20000)]);
    const impacts = changeImpacts([paid], {
      saveLessons: [lesson('2026-12-01')],
      addPayments: [payment('2026-12-09', 20000)],
    });
    // Balance and statuses of existing lessons do not change, so there is no impact.
    expect(impacts).toEqual([]);
  });
});
