import type { DatesSetArg, EventChangeArg } from '@fullcalendar/core';
import ukLocale from '@fullcalendar/core/locales/uk';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import luxonPlugin from '@fullcalendar/luxon3';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { Alert, Button, Group, Stack, Title } from '@mantine/core';
import { useMemo, useState } from 'react';
import { saveLesson, useLessonsBetween } from '../data/lessons';
import { useStudents } from '../data/students';
import { conflictingIds } from '../domain/conflicts';
import { kyivDate, ZONE } from '../domain/dates';
import type { Lesson } from '../domain/types';
import { kyivTime } from './lessonForm';
import { LessonModal, type Target } from './LessonModal';
import './calendar.css';

export function SchedulePage() {
  const [narrow] = useState(() => window.innerWidth < 768);
  const [range, setRange] = useState(() => ({ from: new Date(), to: new Date() }));
  const [target, setTarget] = useState<Target | null>(null);
  const [moveFailed, setMoveFailed] = useState(false);
  const lessons = useLessonsBetween(range.from, range.to);
  const students = useStudents();

  const events = useMemo(() => {
    const names = new Map(students.data?.map((s) => [s.id, s.name]));
    const conflicts = conflictingIds(lessons.data ?? []);
    return (lessons.data ?? []).map((lesson) => ({
      id: lesson.id,
      title:
        (conflicts.has(lesson.id) ? '⚠ ' : '') +
        lesson.studentIds.map((id) => names.get(id) ?? '…').join(', '),
      start: lesson.startAt,
      end: new Date(lesson.startAt.getTime() + lesson.durationMin * 60_000),
      classNames: [
        `lesson-${lesson.status}`,
        ...(conflicts.has(lesson.id) ? ['lesson-conflict'] : []),
      ],
      editable: lesson.status === 'planned',
      extendedProps: { lesson },
    }));
  }, [lessons.data, students.data]);

  function datesSet({ start, end }: DatesSetArg) {
    setRange((current) =>
      current.from.getTime() === start.getTime() && current.to.getTime() === end.getTime()
        ? current
        : { from: start, to: end },
    );
  }

  // Перетягування та зміна тривалості стосуються лише цього уроку.
  async function move({ event, revert }: EventChangeArg) {
    const lesson = event.extendedProps.lesson as Lesson;
    setMoveFailed(false);
    try {
      await saveLesson({
        ...lesson,
        startAt: event.start!,
        durationMin: event.end
          ? Math.round((event.end.getTime() - event.start!.getTime()) / 60_000)
          : lesson.durationMin,
        isException: Boolean(lesson.seriesId),
      });
    } catch (error) {
      console.error(error);
      revert();
      setMoveFailed(true);
    }
  }

  const now = () => ({ date: kyivDate(new Date()), time: kyivTime(new Date()).slice(0, 2) + ':00' });

  return (
    <Stack>
      <Group justify="space-between">
        <Title order={2}>Розклад</Title>
        <Button onClick={() => setTarget(now())}>Додати урок</Button>
      </Group>
      {(lessons.failed || students.failed) && (
        <Alert color="red">Не вдалося завантажити розклад.</Alert>
      )}
      {moveFailed && <Alert color="red">Не вдалося перенести урок.</Alert>}
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin, luxonPlugin]}
        locale={ukLocale}
        timeZone={ZONE}
        initialView={narrow ? 'listWeek' : 'timeGridWeek'}
        headerToolbar={
          narrow
            ? { left: 'prev,next', center: 'title', right: 'today' }
            : { left: 'prev,next today', center: 'title', right: 'timeGridDay,timeGridWeek,dayGridMonth,listWeek' }
        }
        footerToolbar={narrow ? { center: 'timeGridDay,listWeek,dayGridMonth' } : false}
        height="auto"
        allDaySlot={false}
        nowIndicator
        slotMinTime="07:00:00"
        slotMaxTime="23:00:00"
        eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
        events={events}
        datesSet={datesSet}
        dateClick={({ dateStr }) =>
          setTarget({ date: dateStr.slice(0, 10), time: dateStr.slice(11, 16) || '15:00' })
        }
        eventClick={({ event }) => setTarget({ lesson: event.extendedProps.lesson as Lesson })}
        eventChange={(arg) => void move(arg)}
      />
      {target && students.data && (
        <LessonModal target={target} students={students.data} onClose={() => setTarget(null)} />
      )}
    </Stack>
  );
}
