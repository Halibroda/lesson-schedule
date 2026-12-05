import { describe, expect, it } from 'vitest';
import { conflictingIds, firstConflict } from './conflicts';
import { kyivDateTime } from './dates';
import { lesson } from './testing';

const at = (id: string, time: string, status: 'planned' | 'cancelled' = 'planned') =>
  lesson('2026-12-10', { a: 1 }, { id, status, startAt: kyivDateTime('2026-12-10', time) });

describe('конфлікти уроків', () => {
  it('позначає обидва уроки, що перетинаються', () => {
    expect([...conflictingIds([at('1', '15:00'), at('2', '15:30'), at('3', '18:00')])]).toEqual([
      '1',
      '2',
    ]);
  });

  it('не вважає конфліктом урок встик і скасований', () => {
    expect(conflictingIds([at('1', '15:00'), at('2', '16:00')]).size).toBe(0);
    expect(conflictingIds([at('1', '15:00'), at('2', '15:00', 'cancelled')]).size).toBe(0);
  });

  it('не конфліктує сам із собою', () => {
    expect(firstConflict([at('1', '15:00')], [at('1', '15:00')])).toBeNull();
    expect(firstConflict([at('new', '15:30')], [at('1', '15:00')])?.other.id).toBe('1');
  });
});
