import { describe, expect, it } from 'vitest';
import { formatDate, formatShortDateTime } from './format';

describe('date format', () => {
  it('writes day, short month and year', () => {
    expect(formatDate('2026-01-05')).toBe('05 Jan 2026');
    expect(formatDate('2026-09-30')).toBe('30 Sep 2026');
  });

  it('writes the short form with weekday and time', () => {
    expect(formatShortDateTime('2026-12-08', '14:00')).toBe('Tue 08 Dec, 14:00');
  });
});
