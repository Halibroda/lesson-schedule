import { describe, expect, it } from 'vitest';
import { kyivDateTime } from './dates';
import { lesson, payment } from './testing';
import { summarize } from './summary';
import type { Student } from './types';

const student = (id: string, archived = false): Student => ({
  id,
  name: id,
  contact: '',
  note: '',
  currency: 'UAH',
  pricing: { type: 'perLesson', amountMinor: 100 },
  defaultDurationMin: 60,
  archived,
  createdAt: new Date(),
});
const at = (date: string, time: string) => kyivDateTime(date, time);
const planned = (date: string) => lesson(date, { a: 100 }, { status: 'planned' });

describe('summary', () => {
  const now = at('2026-12-10', '13:00');
  const students = [student('a')];

  it('counts today, finds the next one and the unmarked past ones', () => {
    const result = summarize(
      [planned('2026-12-09'), planned('2026-12-10'), lesson('2026-12-08', { a: 100 })],
      [],
      students,
      now,
    );
    // The lesson of 10 Dec starts at 12:00 and ended at 13:00.
    expect(result).toMatchObject({ todayCount: 1, next: null, unmarked: 2, debtors: 1 });
  });

  it('picks the nearest lesson later today', () => {
    const later = { ...planned('2026-12-10'), id: 'later', startAt: at('2026-12-10', '16:00') };
    expect(summarize([later], [], students, now).next?.id).toBe('later');
  });

  it('does not count paid students or archived ones as debtors', () => {
    const done = lesson('2026-12-08', { a: 100 });
    expect(summarize([done], [payment('2026-12-08', 100)], students, now).debtors).toBe(0);
    expect(summarize([done], [], [student('a', true)], now).debtors).toBe(0);
  });
});
