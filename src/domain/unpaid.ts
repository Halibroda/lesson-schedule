import { chargesForStudent } from './charges';
import { buildLedger } from './ledger';
import type { Lesson, Payment } from './types';

/**
 * Lessons where at least one participant's charge is not covered by payments.
 * Needs all lessons and payments of those students, not only the visible period.
 */
export function unpaidLessonIds(lessons: Lesson[], payments: Payment[]): Set<string> {
  const studentIds = new Set(lessons.flatMap((lesson) => lesson.studentIds));
  const unpaid = new Set<string>();
  for (const studentId of studentIds) {
    const { charges } = buildLedger(
      chargesForStudent(lessons, studentId),
      payments.filter((payment) => payment.studentId === studentId),
    );
    for (const charge of charges) if (!charge.paid) unpaid.add(charge.lessonId);
  }
  return unpaid;
}
