import { describe, expect, it } from 'vitest';
import { toExportJson } from './backup';

describe('експорт', () => {
  it('зберігає ID, вкладені поля та перетворює Timestamp на ISO', () => {
    const at = new Date('2026-12-05T10:00:00Z');
    const json = toExportJson(
      { lessons: [{ id: 'l1', data: { startAt: { toDate: () => at }, list: [{ a: 1 }] } }] },
      at,
    );
    expect(JSON.parse(json)).toEqual({
      version: 1,
      exportedAt: '2026-12-05T10:00:00.000Z',
      lessons: [{ id: 'l1', startAt: '2026-12-05T10:00:00.000Z', list: [{ a: 1 }] }],
    });
  });
});
