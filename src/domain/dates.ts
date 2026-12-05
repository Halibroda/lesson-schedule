import { DateTime } from 'luxon';

export const ZONE = 'Europe/Kyiv';

/** Календарна дата моменту часу за Києвом, YYYY-MM-DD. */
export function kyivDate(moment: Date): string {
  return DateTime.fromJSDate(moment, { zone: ZONE }).toFormat('yyyy-MM-dd');
}

/** Момент часу за київськими датою та годиною. */
export function kyivDateTime(date: string, time: string): Date {
  const result = DateTime.fromISO(`${date}T${time}`, { zone: ZONE });
  if (!result.isValid) throw new Error(`Некоректні дата або час: ${date} ${time}`);
  return result.toJSDate();
}

/** Обидві межі включно. */
export interface Period {
  from: string;
  to: string;
}

export function inPeriod(date: string, { from, to }: Period): boolean {
  return date >= from && date <= to;
}

/** Календарний місяць дати; offset -1 — попередній. */
export function monthPeriod(date: string, offset = 0): Period {
  const month = DateTime.fromISO(date, { zone: ZONE }).plus({ months: offset });
  return { from: month.startOf('month').toISODate()!, to: month.endOf('month').toISODate()! };
}
