import type { Lesson, Student } from './types';

/**
 * Lessons to show in the calendar. A planned lesson is hidden once all its students are archived.
 * Nothing is deleted, so restoring a student brings the lessons back.
 */
export function calendarLessons(
  lessons: Lesson[],
  students: Pick<Student, 'id' | 'archived'>[],
): Lesson[] {
  const archived = new Set(students.filter((s) => s.archived).map((s) => s.id));
  return lessons.filter(
    (lesson) => lesson.status !== 'planned' || !lesson.studentIds.every((id) => archived.has(id)),
  );
}

/** Lessons to count money for one student: an archived one will not attend the planned ones. */
export function billingLessons(lessons: Lesson[], student: Pick<Student, 'archived'>): Lesson[] {
  return student.archived ? lessons.filter((lesson) => lesson.status !== 'planned') : lessons;
}
