import { describe, expect, it } from 'vitest';
import { kyivDateTime } from './dates';
import { movedLesson, slotProblem, staleLessons } from './restore';
import { lesson } from './testing';

const now = kyivDateTime('2026-12-10', '12:00');
const planned = (date: string, prices: Record<string, number> = { a: 100 }, extra = {}) =>
  lesson(date, prices, { status: 'planned', ...extra });

describe('stale lessons', () => {
  const students = [
    { id: 'a', archived: true },
    { id: 'b', archived: true },
    { id: 'c', archived: false },
  ];

  it('keeps only passed planned lessons that were hidden', () => {
    const all = [
      planned('2026-12-01'),
      planned('2026-12-20'),
      lesson('2026-12-02'),
      planned('2026-12-03', { a: 100, b: 100 }),
      planned('2026-12-04', { a: 100, c: 100 }),
    ];
    expect(staleLessons(all, 'a', students, now).map((l) => l.id)).toEqual(['2026-12-01', '2026-12-03']);
  });

  it('does not touch a lesson that has not ended yet', () => {
    const only = [planned('2026-12-10')];
    expect(staleLessons(only, 'a', students, kyivDateTime('2026-12-10', '12:59'))).toHaveLength(0);
    expect(staleLessons(only, 'a', students, kyivDateTime('2026-12-10', '13:00'))).toHaveLength(1);
  });
});

describe('moving a lesson', () => {
  it('makes a series lesson an exception and keeps its original date', () => {
    const moved = movedLesson(planned('2026-12-01', { a: 100 }, { seriesId: 's', originalDate: '2026-12-01' }), {
      date: '2026-12-15',
      time: '14:00',
    });
    expect(moved).toMatchObject({ isException: true, originalDate: '2026-12-01', seriesId: 's' });
    expect(moved.startAt).toEqual(kyivDateTime('2026-12-15', '14:00'));
  });

  it('leaves a one-off lesson as it is', () => {
    expect(movedLesson(planned('2026-12-01'), { date: '2026-12-15', time: '14:00' }).isException).toBe(false);
  });
});

describe('slot problem', () => {
  it('rejects broken and passed slots', () => {
    expect(slotProblem({ date: '', time: '14:00' }, now)).toBe('date');
    expect(slotProblem({ date: '2026-12-09', time: '14:00' }, now)).toBe('past');
    expect(slotProblem({ date: '2026-12-10', time: '11:00' }, now)).toBe('past');
    expect(slotProblem({ date: '2026-12-10', time: '13:00' }, now)).toBeNull();
  });
});
