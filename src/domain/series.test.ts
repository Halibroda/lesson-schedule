import { describe, expect, it } from 'vitest';
import { applyPriceChange, generateLessons, isLocked } from './series';
import { ledgerFor, lesson, payment } from './testing';
import type { Series } from './types';

const series: Series = {
  id: 's',
  participants: [{ studentId: 'a', priceMinor: 20000 }],
  studentIds: ['a'],
  weekday: 1,
  startTime: '15:00',
  durationMin: 60,
  currency: 'UAH',
  startDate: '2026-10-14',
  generatedUntil: '',
};

describe('series generation', () => {
  it('keeps 15:00 Kyiv time after the switch to winter time', () => {
    const result = generateLessons(series, '2026-10-26');
    expect(result.map((l) => [l.id, l.startAt.toISOString()])).toEqual([
      ['s_2026-10-19', '2026-10-19T12:00:00.000Z'],
      ['s_2026-10-26', '2026-10-26T13:00:00.000Z'],
    ]);
  });

  it('does not duplicate existing or generated ones and respects endDate', () => {
    const result = generateLessons(
      { ...series, generatedUntil: '2026-10-19', endDate: '2026-11-09' },
      '2026-12-31',
      new Set(['s_2026-11-02']),
    );
    expect(result.map((l) => l.originalDate)).toEqual(['2026-10-26', '2026-11-09']);
  });
});

describe('locking and price change', () => {
  const lessons = [
    lesson('2026-12-01'),
    lesson('2026-12-08'),
    lesson('2026-12-15', { a: 20000, b: 15000 }, { status: 'planned' }),
  ];
  const ledger = ledgerFor(lessons, [payment('2026-12-01', 20000)]);

  it('locks only a completed and paid lesson', () => {
    expect(lessons.map((l) => isLocked(l, [ledger]))).toEqual([true, false, false]);
  });

  it('applies from the chosen date and only to this student', () => {
    const changed = applyPriceChange(lessons, 'a', '2026-12-09', 25000, ledger);
    expect(changed.map((l) => l.id)).toEqual(['2026-12-15']);
    expect(changed[0]!.participants).toMatchObject({
      a: { priceMinor: 25000 },
      b: { priceMinor: 15000 },
    });
  });

  it('leaves paid ones alone even with an early date', () => {
    const changed = applyPriceChange(lessons, 'a', '2026-01-01', 25000, ledger);
    expect(changed.map((l) => l.id)).toEqual(['2026-12-08', '2026-12-15']);
  });
});
