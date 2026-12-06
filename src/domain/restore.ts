import { DateTime } from 'luxon';
import { kyivDate, kyivDateTime, ZONE } from './dates';
import type { Lesson, Student } from './types';

/**
 * Planned lessons of a student that were hidden while they were archived and have already passed.
 * Restoring the student would bring them back as lessons nobody marked, so they are dropped
 * or moved. Lessons that others still attend were never hidden and stay as they are.
 */
export function staleLessons(
  lessons: Lesson[],
  studentId: string,
  students: Pick<Student, 'id' | 'archived'>[],
  now: Date,
): Lesson[] {
  const archived = new Set(students.filter((s) => s.archived).map((s) => s.id));
  const ended = (lesson: Lesson) =>
    DateTime.fromJSDate(lesson.startAt, { zone: ZONE }).plus({ minutes: lesson.durationMin }).toJSDate() <= now;
  return lessons
    .filter(
      (lesson) =>
        lesson.status === 'planned' &&
        lesson.studentIds.includes(studentId) &&
        lesson.studentIds.every((id) => archived.has(id)) &&
        ended(lesson),
    )
    .sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
}

export interface NewSlot {
  date: string;
  time: string;
}

/**
 * The same lesson at a new time. A lesson of a series becomes an exception,
 * and keeps its original date so the series does not create it again.
 */
export function movedLesson(lesson: Lesson, slot: NewSlot): Lesson {
  const startAt = kyivDateTime(slot.date, slot.time);
  return {
    ...lesson,
    startAt,
    isException: lesson.isException || Boolean(lesson.seriesId),
  };
}

export type SlotProblem = 'date' | 'past' | null;

/** A new slot must be a real date and time that has not passed yet. */
export function slotProblem(slot: NewSlot, now: Date): SlotProblem {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(slot.date) || !/^\d{2}:\d{2}$/.test(slot.time)) return 'date';
  const at = DateTime.fromISO(`${slot.date}T${slot.time}`, { zone: ZONE });
  if (!at.isValid) return 'date';
  return slot.date < kyivDate(now) || at.toJSDate() <= now ? 'past' : null;
}
