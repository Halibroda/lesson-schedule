import type { Lesson } from './types';

type Timed = Pick<Lesson, 'id' | 'startAt' | 'durationMin' | 'status'>;

const end = (lesson: Timed) => lesson.startAt.getTime() + lesson.durationMin * 60_000;

/** Уроки перетинаються в часі. Урок встик не конфліктує, скасовані не враховуються. */
export function overlaps(a: Timed, b: Timed): boolean {
  return (
    a.id !== b.id &&
    a.status !== 'cancelled' &&
    b.status !== 'cancelled' &&
    a.startAt.getTime() < end(b) &&
    b.startAt.getTime() < end(a)
  );
}

export function conflictingIds(lessons: Timed[]): Set<string> {
  return new Set(lessons.filter((a) => lessons.some((b) => overlaps(a, b))).map((l) => l.id));
}

/** Найраніший наявний урок, з яким перетинається хоч один із нових. */
export function firstConflict<T extends Timed>(candidates: Timed[], existing: T[]) {
  const sorted = [...candidates].sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
  for (const candidate of sorted) {
    const other = existing.find((lesson) => overlaps(candidate, lesson));
    if (other) return { candidate, other };
  }
  return null;
}
