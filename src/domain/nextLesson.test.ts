import { describe, expect, it } from 'vitest';
import { kyivDateTime } from './dates';
import { nextLesson } from './nextLesson';
import { lesson } from './testing';

const planned = (date: string, status: 'planned' | 'cancelled' = 'planned') =>
  lesson(date, { a: 1 }, { status });
const now = kyivDateTime('2026-12-05', '12:00');

describe('наступний урок', () => {
  it('бере найближчий майбутній запланований', () => {
    const lessons = [
      planned('2026-12-20'),
      planned('2026-12-01'),
      planned('2026-12-07', 'cancelled'),
      planned('2026-12-10'),
    ];
    expect(nextLesson(lessons, 'a', now)?.id).toBe('2026-12-10');
  });

  it('нічого не повертає для іншого учня', () => {
    expect(nextLesson([planned('2026-12-10')], 'b', now)).toBeUndefined();
  });
});
