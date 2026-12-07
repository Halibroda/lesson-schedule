import type { DatesSetArg, EventChangeArg } from '@fullcalendar/core';
import enGbLocale from '@fullcalendar/core/locales/en-gb';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import luxonPlugin from '@fullcalendar/luxon3';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { Alert, Button, Group, Menu, Paper, Stack, Text, Title } from '@mantine/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAllMoney } from '../data/money';
import { saveLesson, useLessonsBetween } from '../data/lessons';
import { useStudents } from '../data/students';
import { formatMoney } from '../domain/money';
import { conflictingIds } from '../domain/conflicts';
import { kyivDate, ZONE } from '../domain/dates';
import { gridHours } from '../domain/hours';
import type { Lesson } from '../domain/types';
import { summarize } from '../domain/summary';
import { unpaidLessonIds } from '../domain/unpaid';
import { calendarLessons } from '../domain/visible';
import { scheduleName } from '../domain/display';
import { lessonLinks } from '../domain/link';
import { ExternalLinkIcon } from '../layout/icons';
import { formatShortDateTime } from '../lib/format';
import { kyivTime } from './lessonForm';
import { LessonModal, type Target } from './LessonModal';
import './calendar.css';

const fullDate = { day: '2-digit', month: 'short', year: 'numeric' } as const;
const columnDate = { weekday: 'short', day: '2-digit', month: 'short' } as const;

// Dates as "05 Dec 2026". The month view keeps its "December 2026" title.
const calendarViews = {
  timeGridDay: { titleFormat: fullDate, dayHeaderFormat: columnDate },
  timeGridWeek: { titleFormat: fullDate, dayHeaderFormat: columnDate },
  listWeek: { titleFormat: fullDate, listDaySideFormat: fullDate },
};

export function SchedulePage() {
  const [narrow] = useState(() => window.innerWidth < 768);
  const [range, setRange] = useState(() => ({ from: new Date(), to: new Date() }));
  const [target, setTarget] = useState<Target | null>(null);
  const [moveFailed, setMoveFailed] = useState(false);
  const lessons = useLessonsBetween(range.from, range.to);
  const students = useStudents();
  // Payment status depends on the whole history, not only the visible period.
  const money = useAllMoney();
  const calendar = useRef<FullCalendar>(null);
  const navigate = useNavigate();

  // A lesson that was just added or changed pulses for a moment.
  const previous = useRef<{ key: string; signatures: Map<string, string> } | null>(null);
  const [pulsing, setPulsing] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!lessons.data) return;
    const key = `${range.from.getTime()}-${range.to.getTime()}`;
    const signatures = new Map(
      lessons.data.map((l) => [
        l.id,
        [l.startAt.getTime(), l.durationMin, l.status, l.studentIds.join(), l.note].join('|'),
      ]),
    );
    const before = previous.current;
    previous.current = { key, signatures };
    // The first data of a period is not a change.
    if (!before || before.key !== key) return;
    const changed = [...signatures]
      .filter(([id, signature]) => before.signatures.get(id) !== signature)
      .map(([id]) => id);
    if (changed.length > 0) setPulsing(new Set(changed));
  }, [lessons.data, range]);
  useEffect(() => {
    if (pulsing.size === 0) return;
    const timer = setTimeout(() => setPulsing(new Set()), 2400);
    return () => clearTimeout(timer);
  }, [pulsing]);

  const summary = useMemo(
    () =>
      students.data && money.lessons.data && money.payments.data
        ? summarize(money.lessons.data, money.payments.data, students.data, new Date())
        : null,
    [students.data, money.lessons.data, money.payments.data],
  );
  const names = new Map(students.data?.map((s) => [s.id, s.name]));

  const { events, hours } = useMemo(() => {
    const names = new Map(students.data?.map((s) => [s.id, scheduleName(s.name)]));
    // Wait for students, otherwise lessons of archived ones would flash.
    const visible = students.data ? calendarLessons(lessons.data ?? [], students.data) : [];
    const conflicts = conflictingIds(visible);
    // No marks until both are loaded, otherwise paid lessons would flash as unpaid.
    const unpaid =
      money.lessons.data && money.payments.data
        ? unpaidLessonIds(money.lessons.data, money.payments.data)
        : new Set<string>();
    const events = visible.map((lesson) => ({
      id: lesson.id,
      title:
        (conflicts.has(lesson.id) ? '⚠ ' : '') +
        lesson.studentIds.map((id) => names.get(id) ?? '…').join(', '),
      start: lesson.startAt,
      end: new Date(lesson.startAt.getTime() + lesson.durationMin * 60_000),
      classNames: [
        `lesson-${lesson.status}`,
        ...(conflicts.has(lesson.id) ? ['lesson-conflict'] : []),
        ...(unpaid.has(lesson.id) ? ['lesson-unpaid'] : []),
        ...(pulsing.has(lesson.id) ? ['lesson-pulse'] : []),
      ],
      editable: lesson.status === 'planned',
      extendedProps: { lesson },
    }));
    return { events, hours: gridHours(visible) };
  }, [lessons.data, students.data, money.lessons.data, money.payments.data, pulsing]);

  function datesSet({ start, end }: DatesSetArg) {
    setRange((current) =>
      current.from.getTime() === start.getTime() && current.to.getTime() === end.getTime()
        ? current
        : { from: start, to: end },
    );
  }

  // Dragging and resizing affect only this lesson.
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

  /** Jumps to the lesson's day and opens it. */
  function openLesson(lesson: Lesson) {
    calendar.current?.getApi().gotoDate(lesson.startAt);
    setTarget({ lesson });
  }

  const now = () => ({ date: kyivDate(new Date()), time: kyivTime(new Date()).slice(0, 2) + ':00' });

  return (
    <Stack>
      <Group justify="space-between">
        <Title order={2}>Schedule</Title>
        <Button onClick={() => setTarget(now())}>Add lesson</Button>
      </Group>
      {summary && (
        <Paper bg="var(--app-head-cell-bg)" p="sm">
          <Group gap="xl" justify="space-between">
            <Text fw={500}>
              {summary.todayCount === 0
                ? 'No lessons today'
                : `Today: ${summary.todayCount} ${summary.todayCount === 1 ? 'lesson' : 'lessons'}`}
              {summary.next &&
                `, next at ${kyivTime(summary.next.startAt)} with ${summary.next.studentIds
                  .map((id) => names.get(id) ?? '…')
                  .join(', ')}`}
            </Text>
            <Group gap="md">
              {summary.unmarked > 0 && (
                <Menu position="bottom-end" shadow="md" width={280} withinPortal>
                  <Menu.Target>
                    <Button variant="light" color="red" size="compact-sm" rightSection="▾">
                      {summary.unmarked} {summary.unmarked === 1 ? 'lesson' : 'lessons'} to mark
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    {summary.unmarkedLessons.slice(0, 12).map((lesson) => (
                      <Menu.Item key={lesson.id} onClick={() => openLesson(lesson)}>
                        <Text size="sm" fw={500}>
                          {lesson.studentIds.map((id) => names.get(id) ?? '…').join(', ')}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {formatShortDateTime(kyivDate(lesson.startAt), kyivTime(lesson.startAt))}
                        </Text>
                      </Menu.Item>
                    ))}
                    {summary.unmarkedLessons.length > 12 && (
                      <Menu.Label>and {summary.unmarkedLessons.length - 12} older ones</Menu.Label>
                    )}
                  </Menu.Dropdown>
                </Menu>
              )}
              {summary.debtors > 0 && (
                <Menu position="bottom-end" shadow="md" width={260} withinPortal>
                  <Menu.Target>
                    <Button variant="light" color="red" size="compact-sm" rightSection="▾">
                      {summary.debtors} {summary.debtors === 1 ? 'student owes' : 'students owe'} money
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    {summary.debtorList.map(({ student, debt }) => (
                      <Menu.Item
                        key={student.id}
                        rightSection={
                          <Text size="sm" fw={600} c="red">
                            {formatMoney(debt, student.currency)}
                          </Text>
                        }
                        onClick={() => navigate(`/students/${student.id}`)}
                      >
                        {student.name}
                      </Menu.Item>
                    ))}
                  </Menu.Dropdown>
                </Menu>
              )}
            </Group>
          </Group>
        </Paper>
      )}
      {(lessons.failed || students.failed || money.lessons.failed || money.payments.failed) && (
        <Alert color="red">Could not load the schedule.</Alert>
      )}
      {moveFailed && <Alert color="red">Could not move the lesson.</Alert>}
      <FullCalendar
        ref={calendar}
        plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin, luxonPlugin]}
        locale={enGbLocale}
        views={calendarViews}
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
        slotMinTime={`${String(hours.from).padStart(2, '0')}:00:00`}
        slotMaxTime={`${String(hours.to).padStart(2, '0')}:00:00`}
        eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
        events={events}
        datesSet={datesSet}
        dateClick={({ dateStr }) =>
          setTarget({ date: dateStr.slice(0, 10), time: dateStr.slice(11, 16) || '15:00' })
        }
        eventContent={(arg) => {
          const lesson = arg.event.extendedProps.lesson as Lesson;
          const links = lesson.status === 'planned' ? lessonLinks(lesson, students.data ?? []) : [];
          return (
            <>
              <div className="fc-event-main-frame">
                {arg.timeText && <div className="fc-event-time">{arg.timeText}</div>}
                <div className="fc-event-title-container">
                  <div className="fc-event-title fc-sticky">{arg.event.title}</div>
                </div>
              </div>
              {links.length > 0 && (
                <span className="lesson-links">
                  {links.map(({ name, url }) => (
                    <a
                      key={url}
                      className="lesson-link"
                      data-lesson-link
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={links.length > 1 ? `Open link: ${name}` : 'Open lesson link'}
                      aria-label={links.length > 1 ? `Open link: ${name}` : 'Open lesson link'}
                    >
                      <ExternalLinkIcon />
                    </a>
                  ))}
                </span>
              )}
            </>
          );
        }}
        eventClick={({ event, jsEvent }) => {
          // The small link button opens the lesson itself, not the editor.
          if ((jsEvent.target as HTMLElement).closest('[data-lesson-link]')) return;
          setTarget({ lesson: event.extendedProps.lesson as Lesson });
        }}
        eventChange={(arg) => void move(arg)}
      />
      {target && students.data && (
        <LessonModal target={target} students={students.data} onClose={() => setTarget(null)} />
      )}
    </Stack>
  );
}
