import { DateTime } from 'luxon';
import { useMemo } from 'react';
import { useLessonsBetween } from '../data/lessons';
import { firstConflict } from '../domain/conflicts';
import { kyivDate, kyivDateTime, ZONE } from '../domain/dates';
import { horizonDate } from '../domain/schedule';
import { generateLessons } from '../domain/series';
import type { Lesson, Student } from '../domain/types';
import { formatDate } from '../lib/format';
import { isDuration, kyivTime, slotSeries, type FormValues } from './lessonForm';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

/**
 * Попередження про перетини для того, що зараз введено у формі.
 * Ключ — день тижня для щотижневого уроку або 'single' для разового.
 */
export function useConflicts(values: FormValues, students: Student[], ownId?: string) {
  const date = DATE.test(values.date) ? values.date : kyivDate(new Date());
  const [from, to] = useMemo(() => {
    const day = DateTime.fromISO(date, { zone: ZONE }).startOf('day');
    const last = values.repeat ? horizonDate(kyivDate(new Date())) : date;
    return [
      // Попередній день: урок міг початися до півночі.
      day.minus({ days: 1 }).toJSDate(),
      DateTime.fromISO(last, { zone: ZONE }).plus({ days: 1 }).endOf('day').toJSDate(),
    ];
  }, [date, values.repeat]);
  const { data } = useLessonsBetween(from, to);

  const draft = (id: string, startAt: Date, durationMin: number): Lesson => ({
    id,
    startAt,
    durationMin,
    status: 'planned',
    currency: 'UAH',
    participants: {},
    studentIds: [],
    isException: false,
    note: '',
  });

  const candidates: [string, Lesson[]][] = values.repeat
    ? slotSeries(values)
        .filter((s) => TIME.test(s.startTime) && isDuration(s.durationMin))
        .map((slot) => [
          String(slot.weekday),
          generateLessons(
            {
              ...slot,
              id: `new-${slot.weekday}`,
              startDate: date,
              participants: [],
              studentIds: [],
              generatedUntil: '',
            },
            horizonDate(kyivDate(new Date())),
          ),
        ])
    : TIME.test(values.time) && isDuration(values.duration) && DATE.test(values.date)
      ? [
          [
            'single',
            [
              draft(
                ownId ?? 'new',
                kyivDateTime(values.date, values.time),
                Number(values.duration),
              ),
            ],
          ],
        ]
      : [];

  const warnings = new Map<string, string>();
  for (const [key, lessons] of candidates) {
    const found = firstConflict(lessons, data ?? []);
    if (!found) continue;
    const { candidate, other } = found;
    const names = other.studentIds
      .map((id) => students.find((s) => s.id === id)?.name ?? '…')
      .join(', ');
    warnings.set(
      key,
      `Перетинається з: ${names}, ${kyivTime(other.startAt)}` +
        (key === 'single' ? '' : `. Перший раз ${formatDate(kyivDate(candidate.startAt))}`),
    );
  }
  return warnings;
}
