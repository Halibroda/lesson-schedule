import { describe, expect, it } from 'vitest';
import { pendingReminders, reminderKey, todayReminders } from './todayReminders';
import type { Lesson } from './types';

const lesson = (id: string, iso: string, studentIds: string[], status: Lesson['status'] = 'planned'): Lesson => ({
  id,
  startAt: new Date(iso),
  durationMin: 60,
  status,
  currency: 'UAH',
  participants: {},
  studentIds,
  isException: false,
  note: '',
});
const students = [
  { id: 'a', name: 'Anna', archived: false, chatLink: 't.me/anna' },
  { id: 'b', name: 'Boris', archived: false },
  { id: 'c', name: 'Old', archived: true, chatLink: 't.me/old' },
];

describe('todayReminders', () => {
  const today = '2026-12-14';
  const lessons = [
    lesson('l2', '2026-12-14T17:10:00Z', ['a', 'b']),
    lesson('l1', '2026-12-14T10:00:00Z', ['a']),
    lesson('l3', '2026-12-14T11:00:00Z', ['a'], 'cancelled'),
    lesson('l4', '2026-12-15T10:00:00Z', ['a']),
    lesson('l5', '2026-12-14T12:00:00Z', ['c']),
  ];
  const sent = new Set([reminderKey(today, 'l1', 'a')]);
  const rows = todayReminders(lessons, students, sent, today);

  it('lists today planned lessons per student by time', () => {
    expect(rows.map((r) => `${r.time} ${r.name}`)).toEqual(['12:00 Anna', '19:10 Anna', '19:10 Boris']);
  });
  it('marks sent and missing chats', () => {
    expect(rows.map((r) => r.sent)).toEqual([true, false, false]);
    expect(rows[2]!.chatLink).toBeNull();
  });
  it('pending is everything not marked sent, chat or not', () => {
    expect(pendingReminders(rows).map((r) => r.name)).toEqual(['Anna', 'Boris']);
  });
});
