import {
  Alert,
  Button,
  Checkbox,
  Group,
  Modal,
  MultiSelect,
  NativeSelect,
  NumberInput,
  SegmentedControl,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { useState } from 'react';
import {
  changeSeriesFrom,
  createSeries,
  deleteLesson,
  getSeries,
  newLessonId,
  saveLesson,
  stopSeriesFrom,
} from '../data/lessons';
import { cancelLesson } from '../domain/charges';
import { kyivDate, kyivDateTime } from '../domain/dates';
import type { Lesson, Student } from '../domain/types';
import { formatDate } from '../lib/format';
import {
  lessonValues,
  newValues,
  participantList,
  seriesValues,
  validate,
  withStudents,
  type FormValues,
} from './lessonForm';

const weekdays = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П’ятниця', 'Субота', 'Неділя'].map(
  (label, index) => ({ value: String(index + 1), label }),
);

export type Target = { lesson: Lesson } | { date: string; time: string };

interface Props {
  target: Target;
  students: Student[];
  onClose: () => void;
}

export function LessonModal({ target, students, onClose }: Props) {
  const lesson = 'lesson' in target ? target.lesson : undefined;
  const [values, setValues] = useState<FormValues>(() =>
    'lesson' in target ? lessonValues(target.lesson) : newValues(target.date, target.time),
  );
  const [mode, setMode] = useState<'single' | 'following'>('single');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState<'delete' | 'stop' | null>(null);

  const charged = lesson ? Object.values(lesson.participants).some((p) => p.billable) : false;
  const cancelled = lesson?.status === 'cancelled';
  // Проведені та платно скасовані уроки впливають на баланс: тут лише перегляд.
  const readOnly = lesson?.status === 'done' || (cancelled && charged);
  const editable = !readOnly && !cancelled;
  const fromDate = lesson?.originalDate ?? '';

  const set = (changes: Partial<FormValues>) => setValues((v) => ({ ...v, ...changes }));
  const options = students
    .filter((s) => !s.archived || values.studentIds.includes(s.id))
    .map((s) => ({ value: s.id, label: s.name }));
  const nameOf = (id: string) => students.find((s) => s.id === id)?.name ?? 'Невідомий учень';

  async function run(action: () => Promise<void>) {
    setSaving(true);
    setError(null);
    try {
      await action();
      onClose();
    } catch (e) {
      console.error(e);
      setError('Не вдалося зберегти. Спробуйте ще раз.');
      setSaving(false);
    }
  }

  async function switchMode(next: 'single' | 'following') {
    setError(null);
    if (next === 'single') {
      setValues(lessonValues(lesson!));
      setMode(next);
      return;
    }
    try {
      const series = await getSeries(lesson!.seriesId!);
      if (!series) throw new Error('Серію не знайдено');
      setValues(seriesValues(series));
      setMode(next);
    } catch (e) {
      console.error(e);
      setError('Не вдалося завантажити серію.');
    }
  }

  function save() {
    const problem = validate(values, mode);
    if (problem) {
      setError(problem);
      return;
    }
    const list = participantList(values);
    const durationMin = Number(values.duration);
    if (mode === 'following') {
      void run(() =>
        changeSeriesFrom(lesson!.seriesId!, fromDate, {
          weekday: Number(values.weekday),
          startTime: values.time,
          durationMin,
          participants: list,
        }),
      );
      return;
    }

    const startAt = kyivDateTime(values.date, values.time);
    if (!lesson && values.repeat) {
      void run(() =>
        createSeries({
          participants: list,
          studentIds: values.studentIds,
          weekday: new Date(`${values.date}T00:00:00Z`).getUTCDay() || 7,
          startTime: values.time,
          durationMin,
          currency: 'UAH',
          startDate: values.date,
          endDate: values.endDate || undefined,
        }),
      );
      return;
    }

    const moved =
      lesson &&
      (startAt.getTime() !== lesson.startAt.getTime() || durationMin !== lesson.durationMin);
    void run(() =>
      saveLesson({
        id: lesson?.id ?? newLessonId(),
        seriesId: lesson?.seriesId,
        originalDate: lesson?.originalDate,
        startAt,
        durationMin,
        status: 'planned',
        currency: 'UAH',
        participants: Object.fromEntries(
          list.map((p) => [p.studentId, { priceMinor: p.priceMinor, billable: true }]),
        ),
        studentIds: values.studentIds,
        isException: Boolean(lesson?.isException || (lesson?.seriesId && moved)),
        note: values.note.trim(),
      }),
    );
  }

  const cancel = () => run(() => saveLesson({ ...cancelLesson(lesson!), isException: true }));

  const restore = () =>
    run(() =>
      saveLesson({
        ...lesson!,
        status: 'planned',
        participants: Object.fromEntries(
          Object.entries(lesson!.participants).map(([id, p]) => [id, { ...p, billable: true }]),
        ),
      }),
    );

  const title = !lesson ? 'Новий урок' : readOnly || cancelled ? 'Урок' : 'Редагувати урок';

  return (
    <Modal opened onClose={onClose} title={title}>
      <Stack>
        {lesson && !editable && (
          <>
            <Alert color={cancelled ? 'gray' : 'green'}>
              {cancelled ? (charged ? 'Скасований з оплатою' : 'Скасований') : 'Проведений'}
            </Alert>
            <Text>
              {formatDate(kyivDate(lesson.startAt))}, {values.time}, {lesson.durationMin} хв
            </Text>
            <Text>{lesson.studentIds.map(nameOf).join(', ')}</Text>
            {lesson.note && <Text c="dimmed">{lesson.note}</Text>}
          </>
        )}

        {editable && (
          <>
            {lesson?.seriesId && (
              <SegmentedControl
                value={mode}
                onChange={(v) => void switchMode(v as 'single' | 'following')}
                data={[
                  { value: 'single', label: 'Лише цей' },
                  { value: 'following', label: 'Цей і наступні' },
                ]}
              />
            )}
            {mode === 'following' && (
              <Text size="sm" c="dimmed">
                Зміни діятимуть із {formatDate(fromDate)}. Проведені та скасовані уроки не
                зміняться.
              </Text>
            )}
            <MultiSelect
              label="Учні"
              description="Кілька учнів — груповий урок"
              data={options}
              value={values.studentIds}
              onChange={(ids) => setValues((v) => withStudents(v, ids, students))}
              searchable
              nothingFoundMessage="Не знайдено"
            />
            {values.studentIds.map((id) => (
              <TextInput
                key={id}
                label={`Ціна для: ${nameOf(id)}, грн`}
                inputMode="decimal"
                value={values.prices[id] ?? ''}
                onChange={(e) => set({ prices: { ...values.prices, [id]: e.currentTarget.value } })}
              />
            ))}
            <Group grow>
              {mode === 'single' ? (
                <TextInput
                  type="date"
                  label="Дата"
                  value={values.date}
                  onChange={(e) => set({ date: e.currentTarget.value })}
                />
              ) : (
                <NativeSelect
                  label="День тижня"
                  data={weekdays}
                  value={values.weekday}
                  onChange={(e) => set({ weekday: e.currentTarget.value })}
                />
              )}
              <TextInput
                type="time"
                label="Час (Київ)"
                value={values.time}
                onChange={(e) => set({ time: e.currentTarget.value })}
              />
            </Group>
            <NumberInput
              label="Тривалість, хв"
              min={1}
              allowDecimal={false}
              value={values.duration}
              onChange={(duration) => set({ duration })}
            />
            {!lesson && (
              <>
                <Checkbox
                  label="Повторювати щотижня"
                  checked={values.repeat}
                  onChange={(e) => set({ repeat: e.currentTarget.checked })}
                />
                {values.repeat && (
                  <TextInput
                    type="date"
                    label="Повторювати до (необов’язково)"
                    value={values.endDate}
                    onChange={(e) => set({ endDate: e.currentTarget.value })}
                  />
                )}
              </>
            )}
            {mode === 'single' && !values.repeat && (
              <Textarea
                label="Нотатка"
                autosize
                value={values.note}
                onChange={(e) => set({ note: e.currentTarget.value })}
              />
            )}
          </>
        )}

        {error && <Alert color="red">{error}</Alert>}

        <Group justify="space-between">
          <Group gap="xs">
            {lesson && editable && mode === 'single' && (
              <Button variant="light" color="orange" onClick={cancel} disabled={saving}>
                Скасувати урок
              </Button>
            )}
            {lesson && cancelled && !charged && (
              <Button variant="light" onClick={restore} disabled={saving}>
                Повернути в розклад
              </Button>
            )}
            {lesson && !readOnly && !lesson.seriesId && (
              <Button
                variant="subtle"
                color="red"
                disabled={saving}
                onClick={() =>
                  confirming === 'delete'
                    ? void run(() => deleteLesson(lesson.id))
                    : setConfirming('delete')
                }
              >
                {confirming === 'delete' ? 'Точно видалити?' : 'Видалити'}
              </Button>
            )}
            {lesson?.seriesId && editable && mode === 'following' && (
              <Button
                variant="subtle"
                color="red"
                disabled={saving}
                onClick={() =>
                  confirming === 'stop'
                    ? void run(() => stopSeriesFrom(lesson.seriesId!, fromDate))
                    : setConfirming('stop')
                }
              >
                {confirming === 'stop' ? 'Точно припинити?' : 'Припинити серію'}
              </Button>
            )}
          </Group>
          {editable && (
            <Button onClick={save} loading={saving}>
              Зберегти
            </Button>
          )}
        </Group>
      </Stack>
    </Modal>
  );
}
