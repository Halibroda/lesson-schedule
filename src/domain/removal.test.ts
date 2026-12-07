import { describe, expect, it } from 'vitest';
import { lessonWithout, seriesWithout } from './removal';
import type { Lesson, Series } from './types';

const lesson: Lesson = {
  id: 'l1',
  startAt: new Date('2026-12-10T10:00:00Z'),
  durationMin: 60,
  status: 'planned',
  currency: 'UAH',
  participants: { a: { priceMinor: 100, billable: true }, b: { priceMinor: 200, billable: true } },
  studentIds: ['a', 'b'],
  isException: false,
  note: '',
};

const series: Series = {
  id: 's1',
  participants: [
    { studentId: 'a', priceMinor: 100 },
    { studentId: 'b', priceMinor: 200 },
  ],
  studentIds: ['a', 'b'],
  weekday: 1,
  startTime: '10:00',
  durationMin: 60,
  currency: 'UAH',
  startDate: '2026-12-07',
  generatedUntil: '2027-03-01',
};

describe('removing a student from shared records', () => {
  it('keeps a group lesson for the others', () => {
    const result = lessonWithout(lesson, 'a')!;
    expect(result.studentIds).toEqual(['b']);
    expect(Object.keys(result.participants)).toEqual(['b']);
  });

  it('drops a lesson only that student attends', () => {
    expect(lessonWithout(lessonWithout(lesson, 'a')!, 'b')).toBeNull();
  });

  it('keeps a group series for the others', () => {
    const result = seriesWithout(series, 'b')!;
    expect(result.studentIds).toEqual(['a']);
    expect(result.participants).toEqual([{ studentId: 'a', priceMinor: 100 }]);
  });

  it('drops a series only that student attends', () => {
    expect(seriesWithout(seriesWithout(series, 'a')!, 'b')).toBeNull();
  });
});
