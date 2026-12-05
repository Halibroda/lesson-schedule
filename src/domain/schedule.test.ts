import { describe, expect, it } from 'vitest';
import { kyivDate } from './dates';
import { changeSeries, extendSeries, horizonDate, stopSeries } from './schedule';
import { generateLessons } from './series';
import type { Lesson, Series } from './types';

const series: Series = {
  id: 's',
  participants: [{ studentId: 'a', priceMinor: 20000 }],
  studentIds: ['a'],
  weekday: 1,
  startTime: '15:00',
  durationMin: 60,
  currency: 'UAH',
  startDate: '2026-12-07',
  generatedUntil: '2026-12-27',
};

// Mondays 7, 14, 21 December.
const lessons: Lesson[] = generateLessons({ ...series, generatedUntil: '' }, '2026-12-27');

const change = {
  weekday: 3,
  startTime: '17:00',
  durationMin: 90,
  participants: [{ studentId: 'a', priceMinor: 30000 }],
};

describe('horizon and extension', () => {
  it('ends on a Sunday about 3 months ahead', () => {
    expect(horizonDate('2026-12-05')).toBe('2027-03-07');
  });

  it('adds only new weeks', () => {
    const result = extendSeries(series, '2027-01-10')!;
    expect(result.lessons.map((l) => l.originalDate)).toEqual(['2026-12-28', '2027-01-04']);
    expect(result.series.generatedUntil).toBe('2027-01-10');
    expect(extendSeries(series, '2026-12-27')).toBeNull();
  });
});

describe('"this and following" change', () => {
  it('moves time and price from the date without changing IDs', () => {
    const result = changeSeries(series, lessons, '2026-12-14', change);
    expect(result.lessons.map((l) => [l.id, kyivDate(l.startAt), l.durationMin])).toEqual([
      ['s_2026-12-14', '2026-12-16', 90],
      ['s_2026-12-21', '2026-12-23', 90],
    ]);
    expect(result.lessons[0]!.participants.a!.priceMinor).toBe(30000);
    expect(result.series).toMatchObject({ weekday: 3, startTime: '17:00' });
  });

  it('leaves completed and cancelled alone, changes only price of moved ones', () => {
    const mixed: Lesson[] = [
      { ...lessons[0]!, status: 'done' },
      { ...lessons[1]!, status: 'cancelled' },
      { ...lessons[2]!, isException: true },
    ];
    const result = changeSeries(series, mixed, '2026-12-07', change);
    expect(result.lessons).toHaveLength(1);
    expect(result.lessons[0]!.startAt).toEqual(lessons[2]!.startAt);
    expect(result.lessons[0]!.participants.a!.priceMinor).toBe(30000);
  });
});

describe('stopping a series', () => {
  it('sets an end date and deletes only following planned lessons', () => {
    const mixed = [lessons[0]!, { ...lessons[1]!, status: 'done' as const }, lessons[2]!];
    const result = stopSeries(series, mixed, '2026-12-14');
    expect(result.series.endDate).toBe('2026-12-13');
    expect(result.deleteIds).toEqual(['s_2026-12-21']);
  });
});
