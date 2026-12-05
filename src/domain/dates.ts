import { DateTime } from 'luxon';

export const ZONE = 'Europe/Kyiv';

/** Calendar date of a moment in Kyiv, YYYY-MM-DD. */
export function kyivDate(moment: Date): string {
  return DateTime.fromJSDate(moment, { zone: ZONE }).toFormat('yyyy-MM-dd');
}

/** The moment for a Kyiv date and time. */
export function kyivDateTime(date: string, time: string): Date {
  const result = DateTime.fromISO(`${date}T${time}`, { zone: ZONE });
  if (!result.isValid) throw new Error(`Invalid date or time: ${date} ${time}`);
  return result.toJSDate();
}

/** Both bounds are inclusive. */
export interface Period {
  from: string;
  to: string;
}

export function inPeriod(date: string, { from, to }: Period): boolean {
  return date >= from && date <= to;
}

/** Calendar month of a date; offset -1 is the previous one. */
export function monthPeriod(date: string, offset = 0): Period {
  const month = DateTime.fromISO(date, { zone: ZONE }).plus({ months: offset });
  return { from: month.startOf('month').toISODate()!, to: month.endOf('month').toISODate()! };
}
