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

describe('оплата під час проведення', () => {
  it('без боргу пропонує ціну уроку', () => {
    expect(payNow(data(), today)).toEqual({ needed: 20000, olderDebt: 0, suggested: 20000 });
  });

  it('враховує вільні кошти', () => {
    const result = payNow(data([today], [payment('2026-12-01', 5000)]), today);
    expect(result).toMatchObject({ needed: 15000, suggested: 15000 });
  });

  it('нічого не треба, якщо передоплати вистачає', () => {
    expect(payNow(data([today], [payment('2026-12-01', 20000)]), today).needed).toBe(0);
  });

  it('показує старий борг, який закриється першим', () => {
    const result = payNow(data([lesson('2026-12-01'), today]), today);
    expect(result).toEqual({ needed: 40000, olderDebt: 20000, suggested: 20000 });
  });

  it('платіж разом із проведенням не вимагає підтвердження для минулого уроку', () => {
    const paid = data([today], [payment('2026-12-08', 20000)]);
    const impacts = changeImpacts([paid], {
      saveLessons: [lesson('2026-12-01')],
      addPayments: [payment('2026-12-09', 20000)],
    });
    // Баланс і статуси наявних уроків не змінюються, тож наслідків немає.
    expect(impacts).toEqual([]);
  });
});
