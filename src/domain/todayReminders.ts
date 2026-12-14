import { kyivDate } from './dates';
import { webLink } from './link';
import { lessonTime } from './reminder';
import type { Lesson, Student } from './types';

export interface ReminderRow {
  /** Name of the "sent" record: the same for the same lesson, student and day. */
  key: string;
  date: string;
  lessonId: string;
  studentId: string;
  name: string;
  /** HH:mm in Kyiv. */
  time: string;
  startAt: Date;
  /** A usable chat address, or null when the student has none. */
  chatLink: string | null;
  sent: boolean;
}

export const reminderKey = (date: string, lessonId: string, studentId: string) =>
  `${date}_${lessonId}_${studentId}`;

/** One row per student of every planned lesson today, by time. Archived students are left out. */
export function todayReminders(
  lessons: Lesson[],
  students: Pick<Student, 'id' | 'name' | 'archived' | 'chatLink'>[],
  sentKeys: Set<string>,
  today: string,
): ReminderRow[] {
  const rows: ReminderRow[] = [];
  for (const lesson of lessons) {
    if (lesson.status !== 'planned' || kyivDate(lesson.startAt) !== today) continue;
    for (const studentId of lesson.studentIds) {
      const student = students.find((s) => s.id === studentId);
      if (!student || student.archived) continue;
      const key = reminderKey(today, lesson.id, studentId);
      rows.push({
        key,
        date: today,
        lessonId: lesson.id,
        studentId,
        name: student.name,
        time: lessonTime(lesson.startAt),
        startAt: lesson.startAt,
        chatLink: webLink(student.chatLink),
        sent: sentKeys.has(key),
      });
    }
  }
  return rows.sort(
    (a, b) => a.startAt.getTime() - b.startAt.getTime() || a.name.localeCompare(b.name),
  );
}

/** Rows that still need a message: they have a chat and nothing was sent. */
export const pendingReminders = (rows: ReminderRow[]) =>
  rows.filter((row) => row.chatLink && !row.sent);
