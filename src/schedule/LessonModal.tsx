import { OpenLinkButton } from '../components/OpenLinkButton';
import { ReminderButton } from '../components/ReminderButton';
import { DateField, TimeField } from '../components/DateTimeFields';
import {
  Alert,
  Badge,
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
import { ImpactDialog, type Confirmation } from '../components/ImpactDialog';
import {
  changeSeriesFrom,
  createSeries,
  deleteLesson,
  getSeries,
  loadStudentData,
  newLessonId,
  saveLesson,
  saveLessonWithPayments,
  stopSeriesFrom,
} from '../data/lessons';
import { changeImpacts, type Change } from '../domain/change';
import { cancelLesson, markDone } from '../domain/charges';
import { kyivDate, kyivDateTime } from '../domain/dates';
import { generateLessons } from '../domain/series';
import { formatMoney } from '../domain/money';
import { lessonTime } from '../domain/reminder';
import { newPayment, payNow } from '../domain/payNow';
import { toast } from '../lib/toast';
import type { Lesson, Student } from '../domain/types';
import { formatDate } from '../lib/format';
import { PaymentModal } from '../payments/PaymentModal';
import { useConflicts } from './useConflicts';
import { useLedgers } from './useLedgers';
import { WeekdaySlots, weekdayNames } from './WeekdaySlots';
import type { PaymentInput } from '../data/payments';
import { DoneStep } from './DoneStep';
import {
  lessonValues,
  newValues,
  participantList,
  seriesValues,
  slotSeries,
  validate,
  withStudents,
  type FormValues,
} from './lessonForm';

const weekdays = weekdayNames.map((label, index) => ({ value: String(index + 1), label }));

/** What to tell the person after a lesson was saved. */
function savedMessage(saved: Lesson, previous?: Lesson): string {
  if (!previous) return 'Lesson added';
  if (saved.status === 'done' && previous.status !== 'done') return 'Lesson marked as completed';
  if (saved.status === 'cancelled' && previous.status !== 'cancelled') return 'Lesson cancelled';
  if (saved.status === 'planned' && previous.status === 'cancelled') return 'Lesson is back in the schedule';
  return 'Lesson saved';
}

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
  const [unlocked, setUnlocked] = useState(false);
  /** Which step is being confirmed: completion or cancellation, with participants. */
  const [step, setStep] = useState<'done' | 'cancel' | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [paying, setPaying] = useState<{ studentId: string; amount: number } | null>(null);
  const ledgers = useLedgers(lesson);
  const [studentsOpen, setStudentsOpen] = useState(false);
  const warnings = useConflicts(values, students, lesson?.id);

  const charged = lesson ? Object.values(lesson.participants).some((p) => p.billable) : false;
  const cancelled = lesson?.status === 'cancelled';
  // Completed and charged cancellations affect the balance: editing only after unlocking.
  const accounted = lesson?.status === 'done' || (cancelled && charged);
  const editable = accounted ? unlocked : !cancelled;
  const planned = !lesson || lesson.status === 'planned';
  const today = kyivDate(new Date());
  const fromDate = lesson?.originalDate ?? '';

  const set = (changes: Partial<FormValues>) => setValues((v) => ({ ...v, ...changes }));
  const options = students
    .filter((s) => !s.archived || values.studentIds.includes(s.id))
    .map((s) => ({ value: s.id, label: s.name }));
  const nameOf = (id: string) => students.find((s) => s.id === id)?.name ?? 'Unknown student';

  async function run(action: () => Promise<void>, message: string) {
    setSaving(true);
    setError(null);
    try {
      await action();
      toast(message);
      onClose();
    } catch (e) {
      console.error(e);
      setError('Could not save. Try again.');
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
      if (!series) throw new Error('Series not found');
      setValues(seriesValues(series));
      setMode(next);
    } catch (e) {
      console.error(e);
      setError('Could not load the series.');
    }
  }

  /** Saves; if the change affects money of a completed lesson, shows the impact first. */
  async function guarded(change: Change, studentIds: string[], always: boolean) {
    setSaving(true);
    setError(null);
    const apply = () =>
      run(
        () =>
          change.deleteLessonId
            ? deleteLesson(change.deleteLessonId)
            : saveLesson(change.saveLessons![0]!),
        change.deleteLessonId ? 'Lesson deleted' : savedMessage(change.saveLessons![0]!, lesson),
      );
    try {
      const impacts = changeImpacts(await loadStudentData(studentIds), change);
      setSaving(false);
      if (always || impacts.some((i) => i.impact.needsConfirmation)) {
        setConfirmation({ title: 'Review changes', impacts, action: () => void apply() });
      } else {
        await apply();
      }
    } catch (e) {
      console.error(e);
      setError('Could not check payments. Try again.');
      setSaving(false);
    }
  }

  const guardedSave = (next: Lesson, always = false) =>
    guarded(
      { saveLessons: [next] },
      [...new Set([...(lesson?.studentIds ?? []), ...next.studentIds])],
      always,
    );

  const remove = () =>
    accounted
      ? void guarded({ deleteLessonId: lesson!.id }, lesson!.studentIds, true)
      : confirming === 'delete'
        ? void run(() => deleteLesson(lesson!.id), 'Lesson deleted')
        : setConfirming('delete');

  function save() {
    const problem = validate(values, mode);
    if (problem) {
      setError(problem);
      return;
    }
    const list = participantList(values);
    const durationMin = Number(values.duration);
    if (mode === 'following') {
      void run(
        () =>
          changeSeriesFrom(lesson!.seriesId!, fromDate, {
            weekday: Number(values.weekday),
            startTime: values.time,
            durationMin,
            participants: list,
          }),
        'Series updated',
      );
      return;
    }

    if (!lesson && values.repeat) {
      const series = slotSeries(values).map((slot) => ({
        ...slot,
        participants: list,
        studentIds: values.studentIds,
      }));
      const empty = series.some(
        (s) =>
          s.endDate &&
          generateLessons({ ...s, id: 'check', generatedUntil: '' }, s.endDate).length === 0,
      );
      if (empty) {
        setError('One of the days has no lesson before the end date. Remove it or change the date.');
        return;
      }
      void run(() => createSeries(series), 'Weekly lessons added');
      return;
    }

    const startAt = kyivDateTime(values.date, values.time);
    const status = lesson ? values.status : values.done ? 'done' : 'planned';
    if (status === 'done' && values.date > today) {
      setError('A future lesson cannot be marked as completed.');
      return;
    }
    const moved =
      lesson &&
      (startAt.getTime() !== lesson.startAt.getTime() || durationMin !== lesson.durationMin);
    void guardedSave(
      {
        id: lesson?.id ?? newLessonId(),
        seriesId: lesson?.seriesId,
        originalDate: lesson?.originalDate,
        startAt,
        durationMin,
        status,
        currency: 'UAH',
        participants: Object.fromEntries(
          list.map((p) => [
            p.studentId,
            {
              priceMinor: p.priceMinor,
              billable: status === 'planned' || (values.billable[p.studentId] ?? true),
            },
          ]),
        ),
        studentIds: values.studentIds,
        isException: Boolean(lesson?.isException || (lesson?.seriesId && moved)),
        note: values.note.trim(),
      },
      accounted,
    );
  }

  function openStep(next: 'done' | 'cancel') {
    setStep(next);
    // Cancellation is without charge by default.
    setChecked([]);
  }

  async function finishDone(done: Lesson, payments: PaymentInput[]) {
    setSaving(true);
    setError(null);
    const apply = () =>
      run(
        () => saveLessonWithPayments(done, payments),
        payments.length > 0 ? 'Lesson completed and payment added' : 'Lesson marked as completed',
      );
    try {
      const impacts = changeImpacts(await loadStudentData(done.studentIds), {
        saveLessons: [done],
        addPayments: payments.map((p) => newPayment(p.studentId, p.amountMinor, p.paidOn)),
      });
      setSaving(false);
      if (impacts.some((i) => i.impact.needsConfirmation)) {
        setConfirmation({ title: 'Review changes', impacts, action: () => void apply() });
      } else {
        await apply();
      }
    } catch (e) {
      console.error(e);
      setError('Could not save. Try again.');
      setSaving(false);
    }
  }

  /** One click for a single-student lesson: completed, and the student paid for it. */
  async function quickDonePaid() {
    setSaving(true);
    setError(null);
    try {
      const done = markDone(lesson!);
      const [data] = await loadStudentData(lesson!.studentIds);
      const needed = data ? payNow(data, done).suggested : 0;
      const payments: PaymentInput[] =
        needed > 0 ? [{ studentId: lesson!.studentIds[0]!, amountMinor: needed, paidOn: today, note: '' }] : [];
      await finishDone(done, payments);
    } catch (e) {
      console.error(e);
      setError('Could not save. Try again.');
      setSaving(false);
    }
  }

  const finishCancel = () =>
    void guardedSave({ ...cancelLesson(lesson!, checked), isException: true });

  const restore = () =>
    guardedSave({
      ...lesson!,
      status: 'planned',
      participants: Object.fromEntries(
        Object.entries(lesson!.participants).map(([id, p]) => [id, { ...p, billable: true }]),
      ),
    });

  const title = !lesson ? 'New lesson' : editable ? 'Edit lesson' : 'Lesson';

  return (
    <Modal opened onClose={onClose} title={title}>
      <Stack>
        {lesson && lesson.status === 'planned' && (
          <Group gap="xs">
            {lesson.studentIds.map((id) => (
              <OpenLinkButton
                key={id}
                link={students.find((s) => s.id === id)?.link}
                label={lesson.studentIds.length > 1 ? `Open link: ${nameOf(id)}` : 'Open lesson link'}
              />
            ))}
            {lesson.studentIds.map((id) => (
              <ReminderButton
                key={`remind-${id}`}
                chatLink={students.find((s) => s.id === id)?.chatLink}
                time={lessonTime(lesson.startAt)}
                label={lesson.studentIds.length > 1 ? `Remind: ${nameOf(id)}` : 'Send reminder'}
              />
            ))}
          </Group>
        )}
        {lesson && !editable && (
          <>
            <Alert color={cancelled ? 'gray' : 'green'}>
              {cancelled ? (charged ? 'Cancelled with charge' : 'Cancelled') : 'Completed'}
            </Alert>
            <Text>
              {formatDate(kyivDate(lesson.startAt))}, {values.time}, {lesson.durationMin} min
            </Text>
            {lesson.studentIds.map((id) => {
              const participant = lesson.participants[id]!;
              const ledger = ledgers.get(id);
              const charge = ledger?.charges.find((c) => c.lessonId === lesson.id);
              return (
                <Group key={id} justify="space-between">
                  <Text>
                    {nameOf(id)}: {formatMoney(participant.priceMinor)}
                  </Text>
                  {!participant.billable ? (
                    <Badge color="gray" variant="light">
                      Not charged
                    </Badge>
                  ) : charge?.paid ? (
                    <Badge color="green" variant="light">
                      Paid
                    </Badge>
                  ) : charge ? (
                    <Group gap="xs">
                      <Badge color="red" variant="light">
                        Unpaid
                      </Badge>
                      <Button
                        size="compact-sm"
                        variant="light"
                        onClick={() =>
                          setPaying({
                            studentId: id,
                            amount: Math.max(0, charge.amountMinor - ledger!.freeCredit),
                          })
                        }
                      >
                        Add payment
                      </Button>
                    </Group>
                  ) : null}
                </Group>
              );
            })}
            {lesson.note && <Text c="dimmed">{lesson.note}</Text>}
          </>
        )}

        {lesson && step && (
          <Text c="dimmed">
            {formatDate(kyivDate(lesson.startAt))}, {values.time}, {lesson.durationMin} min
          </Text>
        )}

        {editable && !step && (
          <>
            {accounted && (
              <>
                <Alert color="orange">
                  This lesson is already counted in the balance. The impact is shown before saving.
                </Alert>
                <NativeSelect
                  label="Status"
                  data={[
                    { value: 'done', label: 'Completed' },
                    { value: 'cancelled', label: 'Cancelled' },
                    { value: 'planned', label: 'Planned' },
                  ]}
                  value={values.status}
                  onChange={(e) => {
                    const status = e.currentTarget.value as Lesson['status'];
                    set({
                      status,
                      billable: Object.fromEntries(
                        values.studentIds.map((id) => [id, status !== 'cancelled']),
                      ),
                    });
                  }}
                />
              </>
            )}
            {lesson?.seriesId && planned && (
              <SegmentedControl
                value={mode}
                onChange={(v) => void switchMode(v as 'single' | 'following')}
                data={[
                  { value: 'single', label: 'This one only' },
                  { value: 'following', label: 'This and following' },
                ]}
              />
            )}
            {mode === 'following' && (
              <Text size="sm" c="dimmed">
                Changes apply from {formatDate(fromDate)}. Completed and cancelled lessons will not
                change.
              </Text>
            )}
            <MultiSelect
              label="Students"
              description="Several students make a group lesson"
              data={options}
              value={values.studentIds}
              onChange={(ids) => setValues((v) => withStudents(v, ids, students))}
              searchable
              dropdownOpened={studentsOpen}
              onDropdownOpen={() => setStudentsOpen(true)}
              onDropdownClose={() => setStudentsOpen(false)}
              onOptionSubmit={() => setStudentsOpen(false)}
              onClick={() => setStudentsOpen(true)}
              nothingFoundMessage="Nothing found"
            />
            {values.studentIds.map((id) => (
              <TextInput
                key={id}
                label={`Price for ${nameOf(id)}, UAH`}
                inputMode="decimal"
                value={values.prices[id] ?? ''}
                onChange={(e) => set({ prices: { ...values.prices, [id]: e.currentTarget.value } })}
              />
            ))}
            {accounted &&
              values.status !== 'planned' &&
              values.studentIds.map((id) => (
                <Checkbox
                  key={id}
                  label={`Charge ${nameOf(id)}`}
                  checked={values.billable[id] ?? true}
                  onChange={(e) =>
                    set({ billable: { ...values.billable, [id]: e.currentTarget.checked } })
                  }
                />
              ))}
            {!lesson && (
              <SegmentedControl
                value={values.repeat ? 'weekly' : 'once'}
                onChange={(v) => set({ repeat: v === 'weekly', done: false })}
                data={[
                  { value: 'once', label: 'One-off' },
                  { value: 'weekly', label: 'Weekly' },
                ]}
              />
            )}
            {values.repeat ? (
              <>
                <WeekdaySlots
                  slots={values.slots}
                  defaults={{ time: values.time, duration: values.duration }}
                  warnings={warnings}
                  onChange={(slots) => set({ slots })}
                />
                <Group grow>
                  <DateField
                    label="Starting from"
                    value={values.date}
                    onChange={(date) => set({ date })}
                  />
                  <DateField
                    label="Until (optional)"
                    clearable
                    value={values.endDate}
                    onChange={(endDate) => set({ endDate })}
                  />
                </Group>
              </>
            ) : (
              <>
            <Group grow>
              {mode === 'single' ? (
                <DateField label="Date" value={values.date} onChange={(date) => set({ date })} />
              ) : (
                <NativeSelect
                  label="Weekday"
                  data={weekdays}
                  value={values.weekday}
                  onChange={(e) => set({ weekday: e.currentTarget.value })}
                />
              )}
              <TimeField label="Time (Kyiv)" value={values.time} onChange={(time) => set({ time })} />
            </Group>
            <NumberInput
              label="Duration, min"
              min={1}
              allowDecimal={false}
              value={values.duration}
              onChange={(duration) => set({ duration })}
            />
            {mode === 'single' && warnings.has('single') && (
              <Alert color="red" p="xs">
                {warnings.get('single')}
              </Alert>
            )}
            {!lesson && values.date <= today && (
              <Checkbox
                label="Already completed"
                checked={values.done}
                onChange={(e) => set({ done: e.currentTarget.checked })}
              />
            )}
              </>
            )}
            {mode === 'single' && !values.repeat && (
              <Textarea
                label="Note"
                autosize
                value={values.note}
                onChange={(e) => set({ note: e.currentTarget.value })}
              />
            )}
          </>
        )}

        {error && <Alert color="red">{error}</Alert>}

        {step === 'done' && (
          <DoneStep
            lesson={lesson!}
            nameOf={nameOf}
            saving={saving}
            onBack={() => setStep(null)}
            onSubmit={(done, payments) => void finishDone(done, payments)}
          />
        )}

        {step === 'cancel' && (
          <Stack gap="xs">
            <Text fw={600}>Who should be charged</Text>
            <Checkbox.Group value={checked} onChange={setChecked}>
              <Stack gap="xs">
                {lesson!.studentIds.map((id) => (
                  <Checkbox key={id} value={id} label={nameOf(id)} />
                ))}
              </Stack>
            </Checkbox.Group>
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setStep(null)}>
                Back
              </Button>
              <Button onClick={finishCancel} loading={saving}>
                Cancel lesson
              </Button>
            </Group>
          </Stack>
        )}

        {lesson && lesson.status === 'planned' && mode === 'single' && !step && (
          <Stack gap="xs">
            {lesson.studentIds.length === 1 && (
              <Button
                fullWidth
                color="green"
                disabled={saving || kyivDate(lesson.startAt) > today}
                onClick={() => void quickDonePaid()}
              >
                Completed and paid
              </Button>
            )}
            <Group grow wrap="nowrap">
              <Button
                variant={lesson.studentIds.length === 1 ? 'light' : 'filled'}
                color="green"
                disabled={saving || kyivDate(lesson.startAt) > today}
                onClick={() => openStep('done')}
              >
                Completed
              </Button>
              <Button variant="light" color="orange" disabled={saving} onClick={() => openStep('cancel')}>
                Cancel lesson
              </Button>
            </Group>
          </Stack>
        )}

        {!step && (
          <Group justify="space-between">
            <Group gap="xs">
              {accounted && !unlocked && (
                <Button variant="default" onClick={() => setUnlocked(true)}>
                  Unlock to edit
                </Button>
              )}
              {lesson && cancelled && !charged && (
                <Button variant="light" onClick={() => void restore()} disabled={saving}>
                  Restore to schedule
                </Button>
              )}
              {lesson && !lesson.seriesId && (!accounted || unlocked) && (
                <Button variant="subtle" color="red" disabled={saving} onClick={remove}>
                  {confirming === 'delete' ? 'R u sure?' : 'Delete'}
                </Button>
              )}
              {lesson?.seriesId && editable && mode === 'following' && (
                <Button
                  variant="subtle"
                  color="red"
                  disabled={saving}
                  onClick={() =>
                    confirming === 'stop'
                      ? void run(() => stopSeriesFrom(lesson.seriesId!, fromDate), 'Series stopped')
                      : setConfirming('stop')
                  }
                >
                  {confirming === 'stop' ? 'R u sure?' : 'Stop series'}
                </Button>
              )}
            </Group>
            {editable && (
              <Button onClick={save} loading={saving}>
                {mode === 'single' && warnings.size > 0 ? 'Save despite conflict' : 'Save'}
              </Button>
            )}
          </Group>
        )}

        {confirmation && (
          <ImpactDialog
            confirmation={confirmation}
            nameOf={nameOf}
            onClose={() => setConfirmation(null)}
          />
        )}
        {paying && (
          <PaymentModal
            studentId={paying.studentId}
            studentName={nameOf(paying.studentId)}
            suggestedMinor={paying.amount}
            onClose={() => {
              setPaying(null);
              ledgers.reload();
            }}
          />
        )}
      </Stack>
    </Modal>
  );
}
