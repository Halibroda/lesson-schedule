import { Alert, Button, Group, Modal, Stack, Text, TextInput } from '@mantine/core';
import { useState } from 'react';
import { kyivDate } from '../domain/dates';
import { movedLesson, slotProblem } from '../domain/restore';
import type { Lesson } from '../domain/types';
import { formatDate } from '../lib/format';
import { kyivTime } from '../schedule/lessonForm';

interface Props {
  studentName: string;
  lessons: Lesson[];
  onClose: () => void;
  /** dropped: ids to delete; moved: lessons with their new time. */
  onRestore: (dropped: string[], moved: Lesson[]) => void;
}

/** Passed lessons nobody marked: show when they were, drop them or give them a new time. */
export function RestoreDialog({ studentName, lessons, onClose, onRestore }: Props) {
  const [slots, setSlots] = useState(() =>
    Object.fromEntries(lessons.map((l) => [l.id, { date: '', time: kyivTime(l.startAt) }])),
  );
  const [error, setError] = useState<string | null>(null);
  const today = kyivDate(new Date());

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
              <TextInput
                type="date"
                label="New date"
                min={today}
                value={slots[lesson.id]!.date}
                onChange={(e) => change(lesson.id, 'date', e.currentTarget.value)}
              />
              <TextInput
                type="time"
                label="Time"
                value={slots[lesson.id]!.time}
                onChange={(e) => change(lesson.id, 'time', e.currentTarget.value)}
              />
            </Group>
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
