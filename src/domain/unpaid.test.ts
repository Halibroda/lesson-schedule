import { describe, expect, it } from 'vitest';
import { lesson, payment } from './testing';
import { unpaidLessonIds } from './unpaid';

describe('unpaid lessons', () => {
  const first = lesson('2026-12-01', { a: 100 });
  const second = lesson('2026-12-02', { a: 100 });

  it('covers the oldest lessons first', () => {
    expect([...unpaidLessonIds([second, first], [payment('2026-12-01', 100)])]).toEqual([second.id]);
  });

  it('marks a group lesson if any participant has not paid', () => {
    const group = lesson('2026-12-03', { a: 100, b: 100 });
    expect(unpaidLessonIds([group], [payment('2026-12-01', 100, 'a')]).has(group.id)).toBe(true);
  });

  it('ignores planned lessons', () => {
    expect(unpaidLessonIds([lesson('2026-12-04', { a: 100 }, { status: 'planned' })], []).size).toBe(0);
  });
});
