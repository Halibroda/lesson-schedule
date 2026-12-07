import type { Lesson, Series } from './types';

/**
 * The lesson without this student. A lesson only they attend is gone (null);
 * a group lesson stays for the others.
 */
export function lessonWithout(lesson: Lesson, studentId: string): Lesson | null {
  const studentIds = lesson.studentIds.filter((id) => id !== studentId);
  if (studentIds.length === 0) return null;
  const participants = Object.fromEntries(
    Object.entries(lesson.participants).filter(([id]) => id !== studentId),
  );
  return { ...lesson, studentIds, participants };
}

/** The series without this student; null when nobody else is in it. */
export function seriesWithout(series: Series, studentId: string): Series | null {
  const studentIds = series.studentIds.filter((id) => id !== studentId);
  if (studentIds.length === 0) return null;
  return {
    ...series,
    studentIds,
    participants: series.participants.filter((p) => p.studentId !== studentId),
  };
}
