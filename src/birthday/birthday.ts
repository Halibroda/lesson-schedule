import { DateTime } from 'luxon';
import { ZONE } from '../domain/dates';

/** The birthday: 9 December. The greeting appears for that one day only. */
const MONTH = 12;
const DAY = 9;

export function isBirthday(now: Date = new Date()): boolean {
  const day = DateTime.fromJSDate(now, { zone: ZONE });
  return day.month === MONTH && day.day === DAY;
}

/** The greeting is shown on the birthday only, in every build. */
export function showBirthday(now: Date = new Date()): boolean {
  return isBirthday(now);
}
