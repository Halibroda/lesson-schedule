import type { Currency, Lesson } from './types';

/** Нарахування одному учню за один урок. Не зберігається, а виводиться з уроку. */
export interface Charge {
  lessonId: string;
  studentId: string;
  startAt: Date;
  amountMinor: number;
  currency: Currency;
}

export function allCharges(lessons: Lesson[]): Charge[] {
  return lessons
    .filter((lesson) => lesson.status !== 'planned')
    .flatMap((lesson) =>
      Object.entries(lesson.participants)
        .filter(([, participant]) => participant.billable)
        .map(([studentId, participant]) => ({
          lessonId: lesson.id,
          studentId,
          startAt: lesson.startAt,
          amountMinor: participant.priceMinor,
          currency: lesson.currency,
        })),
    );
}

export function chargesForStudent(lessons: Lesson[], studentId: string): Charge[] {
  return allCharges(lessons).filter((charge) => charge.studentId === studentId);
}

export function markDone(lesson: Lesson, absentIds: string[] = []): Lesson {
  return withStatus(lesson, 'done', (studentId) => !absentIds.includes(studentId));
}

/** chargedIds — учні, з яких стягується оплата попри скасування. */
export function cancelLesson(lesson: Lesson, chargedIds: string[] = []): Lesson {
  return withStatus(lesson, 'cancelled', (studentId) => chargedIds.includes(studentId));
}

function withStatus(
  lesson: Lesson,
  status: Lesson['status'],
  isBillable: (studentId: string) => boolean,
): Lesson {
  const participants = Object.fromEntries(
    Object.entries(lesson.participants).map(([studentId, participant]) => [
      studentId,
      { ...participant, billable: isBillable(studentId) },
    ]),
  );
  return { ...lesson, status, participants };
}
