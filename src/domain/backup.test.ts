import { describe, expect, it } from 'vitest';
import { parseBackup, toExportJson } from './backup';

describe('export', () => {
  it('keeps IDs and nested fields and converts Timestamp to ISO', () => {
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

describe('reading a backup', () => {
  const at = new Date('2026-12-05T10:00:00Z');
  const stamp = { toDate: () => at };
  const file = toExportJson(
    {
      students: [{ id: 's1', data: { name: 'A', createdAt: stamp } }],
      series: [],
      lessons: [{ id: 'l1', data: { startAt: stamp, studentIds: ['s1'] } }],
      payments: [{ id: 'p1', data: { amountMinor: 100, createdAt: stamp } }],
    },
    at,
  );

  it('reads back what was exported', () => {
    const backup = parseBackup(file);
    expect(backup.exportedAt).toBe('2026-12-05T10:00:00.000Z');
    expect(backup.collections.lessons).toEqual([
      { id: 'l1', data: { startAt: '2026-12-05T10:00:00.000Z', studentIds: ['s1'] } },
    ]);
    expect(backup.collections.series).toEqual([]);
  });

  it('rejects other files with a reason', () => {
    expect(() => parseBackup('nope')).toThrow('not a backup');
    expect(() => parseBackup('{"version":2}')).toThrow('newer version');
    expect(() => parseBackup(JSON.stringify({ version: 1, students: [] }))).toThrow('series');
  });

  it('rejects a broken entry or date', () => {
    const broken = JSON.parse(file);
    broken.lessons[0].startAt = 'yesterday';
    expect(() => parseBackup(JSON.stringify(broken))).toThrow('broken date');
    const noId = JSON.parse(file);
    delete noId.students[0].id;
    expect(() => parseBackup(JSON.stringify(noId))).toThrow('broken entry');
  });
});
