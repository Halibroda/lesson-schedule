import type { Lesson } from './types';

/** Найближчий запланований урок учня, який ще не почався. */
export function nextLesson(lessons: Lesson[], studentId: string, now: Date): Lesson | undefined {
  return lessons
    .filter((l) => l.status === 'planned' && l.studentIds.includes(studentId) && l.startAt >= now)
    .sort((a, b) => a.startAt.getTime() - b.startAt.getTime())[0];
}
