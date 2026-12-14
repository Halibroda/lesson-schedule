import { useEffect, useMemo, useState } from 'react';
import { kyivDate, kyivDateTime } from '../domain/dates';
import { todayReminders, type ReminderRow } from '../domain/todayReminders';
import { useLessonsBetween } from './lessons';
import { useSentKeys } from './remindersSent';
import { useStudents } from './students';

/** Today's reminders (Kyiv date, follows midnight), or null while loading. */
export function useTodayReminders(): { today: string; rows: ReminderRow[] | null } {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const today = kyivDate(now);
  const range = useMemo(() => {
    const from = kyivDateTime(today, '00:00');
    // Day length varies with daylight saving, so take the start of the next date.
    const tomorrow = kyivDate(new Date(from.getTime() + 36 * 3600_000));
    return { from, to: kyivDateTime(tomorrow, '00:00') };
  }, [today]);
  const lessons = useLessonsBetween(range.from, range.to);
  const students = useStudents();
  const sent = useSentKeys(today);

  const rows = useMemo(
    () =>
      lessons.data && students.data && sent
        ? todayReminders(lessons.data, students.data, sent, today)
        : null,
    [lessons.data, students.data, sent, today],
  );
  return { today, rows };
}
