import { describe, expect, it } from 'vitest';
import { lesson } from './testing';
import { billingLessons, calendarLessons } from './visible';

const students = [
  { id: 'a', archived: true },
  { id: 'b', archived: false },
];
const shown = (status: 'planned' | 'done', prices: Record<string, number>) =>
  calendarLessons([lesson('2026-12-10', prices, { status })], students).length === 1;

describe('calendar lessons', () => {
  it('hides a planned lesson of an archived student', () => {
    expect(shown('planned', { a: 1 })).toBe(false);
  });

  it('keeps the history of an archived student', () => {
    expect(shown('done', { a: 1 })).toBe(true);
  });

  it('keeps a group lesson with an active student', () => {
    expect(shown('planned', { a: 1, b: 1 })).toBe(true);
  });
});

describe('billing lessons', () => {
  const lessons = [
    lesson('2026-12-01', { a: 1 }),
    lesson('2026-12-10', { a: 1 }, { status: 'planned' }),
  ];

  it('drops planned lessons only for an archived student', () => {
    expect(billingLessons(lessons, { archived: true }).map((l) => l.id)).toEqual(['2026-12-01']);
    expect(billingLessons(lessons, { archived: false })).toHaveLength(2);
  });
});
