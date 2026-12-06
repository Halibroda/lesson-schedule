import { useEffect, useMemo, useState } from 'react';
import { useAllMoney } from '../data/money';
import { useStudents } from '../data/students';
import { summarize, type Summary } from '../domain/summary';

/** Reminders about lessons and money; refreshed every minute as time passes. */
export function useSummary(): Summary | null {
  const students = useStudents();
  const { lessons, payments } = useAllMoney();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  return useMemo(
    () =>
      students.data && lessons.data && payments.data
        ? summarize(lessons.data, payments.data, students.data, now)
        : null,
    [students.data, lessons.data, payments.data, now],
  );
}
