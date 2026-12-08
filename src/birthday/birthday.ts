import { DateTime } from 'luxon';
import { ZONE } from '../domain/dates';

/** The birthday: 9 December. The greeting appears for that one day only. */
const MONTH = 12;
const DAY = 9;

export function isBirthday(now: Date = new Date()): boolean {
  const day = DateTime.fromJSDate(now, { zone: ZONE });
  return day.month === MONTH && day.day === DAY;
}

/**
 * The teacher's build (--mode teacher) shows the greeting only on the day itself.
 * Every other build (dev and the developer's own site) shows it any day, for testing.
 * Add ?birthday=off to hide it there.
 */
export function showBirthday(now: Date = new Date()): boolean {
  if (import.meta.env.MODE === 'teacher') return isBirthday(now);
  return new URLSearchParams(window.location.search).get('birthday') !== 'off';
}
