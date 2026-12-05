import { chargesForStudent } from './charges';
import { previewLedgerChange, type LedgerImpact } from './impact';
import { buildLedger } from './ledger';
import type { Lesson, Payment } from './types';

/** A change that has not been saved yet. */
export interface Change {
  saveLessons?: Lesson[];
  deleteLessonId?: string;
  deletePaymentId?: string;
  addPayments?: Payment[];
}

export interface StudentData {
  studentId: string;
  lessons: Lesson[];
  payments: Payment[];
}

export interface StudentImpact {
  studentId: string;
  impact: LedgerImpact;
}

/** Impact for every student whose balance or payment allocation changes. */
export function changeImpacts(students: StudentData[], change: Change): StudentImpact[] {
  return students.flatMap(({ studentId, lessons, payments }) => {
    const next = new Map(lessons.map((l) => [l.id, l]));
    for (const lesson of change.saveLessons ?? []) next.set(lesson.id, lesson);
    if (change.deleteLessonId) next.delete(change.deleteLessonId);

    const impact = previewLedgerChange(
      buildLedger(chargesForStudent(lessons, studentId), payments),
      buildLedger(
        chargesForStudent([...next.values()], studentId),
        [
          ...payments.filter((p) => p.id !== change.deletePaymentId),
          ...(change.addPayments ?? []).filter((p) => p.studentId === studentId),
        ],
      ),
    );
    const changed =
      impact.balanceBefore !== impact.balanceAfter ||
      impact.freeCreditBefore !== impact.freeCreditAfter ||
      impact.becameUnpaid.length > 0 ||
      impact.becamePaid.length > 0 ||
      impact.removedPaid.length > 0;
    return changed ? [{ studentId, impact }] : [];
  });
}
