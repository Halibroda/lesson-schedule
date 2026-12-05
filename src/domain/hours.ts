import { DateTime } from 'luxon';
import { ZONE } from './dates';
import type { Lesson } from './types';

/**
 * Whole hours the day and week grid shows: 10:00 to 21:00 in Kyiv,
 * widened so that every given lesson fits.
 */
export function gridHours(lessons: Pick<Lesson, 'startAt' | 'durationMin'>[]) {
  let from = 10;
  let to = 21;
  for (const lesson of lessons) {
    const start = DateTime.fromJSDate(lesson.startAt, { zone: ZONE });
    const end = start.plus({ minutes: lesson.durationMin });
    // Past midnight the lesson continues at the top of the next day.
    if (end > start.startOf('day').plus({ days: 1 })) return { from: 0, to: 24 };
    from = Math.min(from, start.hour);
    const endsNextDay = !end.hasSame(start, 'day');
    to = Math.max(to, endsNextDay ? 24 : Math.ceil(end.hour + end.minute / 60));
  }
  return { from, to };
}
