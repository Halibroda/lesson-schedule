import { describe, expect, it } from 'vitest';
import { kyivDate, monthPeriod } from './dates';
import { dueForPeriod, earnedInPeriod } from './period';
import { ledgerFor, lesson, payment } from './testing';

const december = { from: '2026-12-01', to: '2026-12-31' };

const lessons = [
  lesson('2026-11-30'),
  lesson('2026-12-01', { a: 20000, b: 15000 }),
  lesson('2026-12-31'),
  lesson('2026-12-15', { a: 20000 }, { id: 'planned', status: 'planned' }),
  lesson('2027-01-01'),
];

describe('зароблене за період', () => {
  it('рахує нарахування і платежі з обома межами включно', () => {
    const payments = [payment('2026-11-30', 100), payment('2026-12-31', 5000)];
    expect(earnedInPeriod(lessons, payments, december)).toEqual({
      earned: 55000,
      earnedByStudent: { a: 40000, b: 15000 },
      received: 5000,
    });
  });
});

describe('до сплати за період', () => {
  it('враховує старий борг, неоплачене, заплановане та вільні кошти', () => {
    const ledger = ledgerFor(lessons, [payment('2026-12-02', 10000)]);
    expect(dueForPeriod(ledger, lessons, 'a', december)).toEqual({
      debtBefore: 20000,
      unpaidInPeriod: 40000,
      plannedInPeriod: 20000,
      freeCredit: 10000,
      total: 70000,
    });
  });

  it('не буває від’ємним при великій передоплаті', () => {
    const ledger = ledgerFor(lessons, [payment('2026-12-02', 500000)]);
    expect(dueForPeriod(ledger, lessons, 'a', december).total).toBe(0);
  });
});

describe('київські дати', () => {
  it('визначає день за Києвом, а не за UTC', () => {
    expect(kyivDate(new Date('2026-11-30T22:30:00Z'))).toBe('2026-12-01');
  });
});

describe('місяць', () => {
  it('повертає межі поточного та попереднього', () => {
    expect(monthPeriod('2026-12-05')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(monthPeriod('2027-01-15', -1)).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });
});
