import { useCallback, useEffect, useState } from 'react';
import { loadStudentData } from '../data/lessons';
import { chargesForStudent } from '../domain/charges';
import { buildLedger, type Ledger } from '../domain/ledger';
import type { Lesson } from '../domain/types';

/** Balances of lesson participants, to show payment status. */
export function useLedgers(lesson: Lesson | undefined) {
  const [ledgers, setLedgers] = useState(new Map<string, Ledger>());
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!lesson || lesson.status === 'planned') return;
    let active = true;
    loadStudentData(lesson.studentIds)
      .then((data) => {
        if (!active) return;
        setLedgers(
          new Map(
            data.map(({ studentId, lessons, payments }) => [
              studentId,
              buildLedger(chargesForStudent(lessons, studentId), payments),
            ]),
          ),
        );
      })
      .catch(console.error);
    return () => {
      active = false;
    };
  }, [lesson, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return { get: (studentId: string) => ledgers.get(studentId), reload };
}
