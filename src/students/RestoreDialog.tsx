import { DateField, TimeField } from '../components/DateTimeFields';
import { Alert, Button, Group, Modal, Stack, Text } from '@mantine/core';
import { DateTime } from 'luxon';
import { useMemo, useState } from 'react';
import { useLessonsBetween } from '../data/lessons';
import { overlaps } from '../domain/conflicts';
import { kyivDate, ZONE } from '../domain/dates';
import { movedLesson, slotProblem } from '../domain/restore';
import type { Lesson, Student } from '../domain/types';
import { calendarLessons } from '../domain/visible';
import { formatDate } from '../lib/format';
import { kyivTime } from '../schedule/lessonForm';

interface Props {
  studentName: string;
  students: Student[];
  lessons: Lesson[];
  onClose: () => void;
  /** dropped: ids to delete; moved: lessons with their new time. */
  onRestore: (dropped: string[], moved: Lesson[]) => void;
}

/** Passed lessons nobody marked: show when they were, drop them or give them a new time. */
export function RestoreDialog({ studentName, students, lessons, onClose, onRestore }: Props) {
  const [slots, setSlots] = useState(() =>
    Object.fromEntries(lessons.map((l) => [l.id, { date: '', time: kyivTime(l.startAt) }])),
  );
  const [error, setError] = useState<string | null>(null);
  const today = kyivDate(new Date());

  const dates = Object.values(slots).map((slot) => slot.date).filter(Boolean).sort();
  const firstDate = dates[0] ?? today;
  const lastDate = dates[dates.length - 1] ?? today;
  const [from, to] = useMemo(() => {
    const first = DateTime.fromISO(firstDate, { zone: ZONE }).startOf('day');
    const last = DateTime.fromISO(lastDate, { zone: ZONE }).endOf('day');
    // A day more on each side: a lesson may run past midnight.
    return [first.minus({ days: 1 }).toJSDate(), last.plus({ days: 1 }).toJSDate()];
  }, [firstDate, lastDate]);
  const { data: existing } = useLessonsBetween(from, to);

  const candidates = lessons.flatMap((lesson) => {
    const slot = slots[lesson.id]!;
    return slot.date && !slotProblem(slot, new Date(0)) ? [movedLesson(lesson, slot)] : [];
  });
  const conflicts = new Map<string, string>();
  for (const candidate of candidates) {
    const others = [
      ...calendarLessons(existing ?? [], students),
      ...candidates.filter((c) => c.id !== candidate.id),
    ];
    const other = others.find((lesson) => overlaps(candidate, lesson));
    if (!other) continue;
    const end = new Date(other.startAt.getTime() + other.durationMin * 60_000);
    const names = other.studentIds.map((id) => students.find((s) => s.id === id)?.name ?? '…').join(', ');
    conflicts.set(candidate.id, `Overlaps with: ${names}, ${kyivTime(other.startAt)} - ${kyivTime(end)}`);
  }

  const change = (id: string, part: 'date' | 'time', value: string) => {
    setError(null);
    setSlots((current) => ({ ...current, [id]: { ...current[id]!, [part]: value } }));
  };

  function restore() {
    const now = new Date();
    const moved: Lesson[] = [];
    const dropped: string[] = [];
    for (const lesson of lessons) {
      const slot = slots[lesson.id]!;
      if (!slot.date) {
        dropped.push(lesson.id);
      } else if (slotProblem(slot, now)) {
        setError(`${formatDate(kyivDate(lesson.startAt))}: choose a time that has not passed yet.`);
        return;
      } else {
        moved.push(movedLesson(lesson, slot));
      }
    }
    onRestore(dropped, moved);
  }

  return (
    <Modal opened onClose={onClose} title={`Restore ${studentName}`} zIndex={300}>
      <Stack>
        <Text size="sm">
          These lessons passed while {studentName} was in the archive and were never marked. Pick a
          new date for the ones you want to keep. The rest will be removed.
        </Text>
        {lessons.map((lesson) => (
          <div key={lesson.id}>
            <Text fw={500}>
              Was {formatDate(kyivDate(lesson.startAt))}, {kyivTime(lesson.startAt)}
              {lesson.durationMin ? ` (${lesson.durationMin} min)` : ''}
            </Text>
            <Group grow align="flex-end" mt={4}>
              <DateField
                label="New date"
                min={today}
                clearable
                value={slots[lesson.id]!.date}
                onChange={(value) => change(lesson.id, 'date', value)}
              />
              <TimeField
                label="Time"
                value={slots[lesson.id]!.time}
                onChange={(value) => change(lesson.id, 'time', value)}
              />
            </Group>
            {conflicts.has(lesson.id) && (
              <Text size="xs" c="orange.8" mt={2}>
                {conflicts.get(lesson.id)}
              </Text>
            )}
            {!slots[lesson.id]!.date && (
              <Text size="xs" c="dimmed" mt={2}>
                Will be removed
              </Text>
            )}
          </div>
        ))}
        {error && <Alert color="red">{error}</Alert>}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={restore}>Restore</Button>
        </Group>
      </Stack>
    </Modal>
  );
}
