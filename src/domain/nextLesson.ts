import type { Lesson } from './types';

/** The student's nearest planned lesson that has not started yet. */
export function nextLesson(lessons: Lesson[], studentId: string, now: Date): Lesson | undefined {
  return lessons
    .filter((l) => l.status === 'planned' && l.studentIds.includes(studentId) && l.startAt >= now)
    .sort((a, b) => a.startAt.getTime() - b.startAt.getTime())[0];
}
