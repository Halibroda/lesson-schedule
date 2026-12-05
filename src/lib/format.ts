import { DateTime } from 'luxon';

// en-US gives three-letter months everywhere ("Sep", not "Sept").
const parse = (date: string) => DateTime.fromISO(date, { locale: 'en-US' });

/** YYYY-MM-DD → "05 Dec 2026" */
export function formatDate(date: string): string {
  return parse(date).toFormat('dd LLL yyyy');
}

/** "Tue 08 Dec, 14:00" */
export function formatShortDateTime(date: string, time: string): string {
  return `${parse(date).toFormat('ccc dd LLL')}, ${time}`;
}
