import { Alert, Anchor, Button, Checkbox, Group, Loader, Paper, Stack, Text, TextInput } from '@mantine/core';
import { useEffect, useState } from 'react';
import { loadStudentData } from '../data/lessons';
import type { PaymentInput } from '../data/payments';
import type { StudentData } from '../domain/change';
import { chargesForStudent, markDone } from '../domain/charges';
import { kyivDate } from '../domain/dates';
import { buildLedger } from '../domain/ledger';
import { formatMoney, parseMoney } from '../domain/money';
import { payNow } from '../domain/payNow';
import type { Lesson } from '../domain/types';
import { priceText } from './lessonForm';

interface Props {
  lesson: Lesson;
  nameOf: (studentId: string) => string;
  saving: boolean;
  onBack: () => void;
  onSubmit: (done: Lesson, payments: PaymentInput[]) => void;
}

/** Completing a lesson: attendance (group only) and, separately, payment received now. */
export function DoneStep({ lesson, nameOf, saving, onBack, onSubmit }: Props) {
  const [present, setPresent] = useState(lesson.studentIds);
  /** Price as input text: a lesson may turn out free or discounted. */
  const [prices, setPrices] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(lesson.participants).map(([id, p]) => [id, priceText(p.priceMinor)]),
    ),
  );
  /** No key: not paying. null: the suggested amount. Text: typed by hand. */
  const [paying, setPaying] = useState<Record<string, string | null>>({});
  const [data, setData] = useState<StudentData[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadStudentData(lesson.studentIds)
      .then((loaded) => active && setData(loaded))
      .catch((e) => {
        console.error(e);
        if (active) setError('Could not load balances. You can still complete the lesson without payment.');
      });
    return () => {
      active = false;
    };
  }, [lesson]);

  const priceOf = (studentId: string) => parseMoney(prices[studentId] ?? '');

  // While a price field is being edited and is not a number, hints use the saved price.
  const priced: Lesson = {
    ...lesson,
    participants: Object.fromEntries(
      Object.entries(lesson.participants).map(([id, p]) => [
        id,
        { ...p, priceMinor: priceOf(id) ?? p.priceMinor },
      ]),
    ),
  };
  const done = markDone(
    priced,
    lesson.studentIds.filter((id) => !present.includes(id)),
  );

  const infoFor = (studentId: string) => {
    const student = data?.find((d) => d.studentId === studentId);
    return student ? payNow(student, done) : null;
  };

  /** For this lesson, or its full price when the money goes to the balance. */
  const suggestedText = (studentId: string) =>
    priceText(infoFor(studentId)?.suggested || done.participants[studentId]!.priceMinor);

  function submit() {
    const invalid = present.find((id) => priceOf(id) === null);
    if (invalid) return setError(`Enter the lesson price: ${nameOf(invalid)}.`);
    const payments: PaymentInput[] = [];
    for (const [studentId, text] of Object.entries(paying)) {
      const amountMinor = parseMoney(text ?? suggestedText(studentId));
      if (!amountMinor) return setError(`Enter the payment amount: ${nameOf(studentId)}.`);
      payments.push({ studentId, amountMinor, paidOn: kyivDate(new Date()), note: '' });
    }
    onSubmit(done, payments);
  }

  function togglePaying(studentId: string) {
    setPaying((current) => {
      const next = { ...current };
      if (studentId in next) delete next[studentId];
      else next[studentId] = null;
      return next;
    });
  }

  const group = lesson.studentIds.length > 1;

  return (
    <Stack gap="xs">
      <Text fw={600}>{group ? 'Attendance and payment' : 'Payment'}</Text>
      {!data && !error && <Loader size="sm" aria-label="Loading balances" />}
      {lesson.studentIds.map((id) => {
        const here = present.includes(id);
        const price = done.participants[id]!.priceMinor;
        const student = data?.find((d) => d.studentId === id);
        const info = infoFor(id);
        const credit = student
          ? buildLedger(chargesForStudent(student.lessons, id), student.payments).freeCredit
          : 0;
        const text = id in paying ? (paying[id] ?? suggestedText(id)) : undefined;
        const amount = text === undefined ? null : parseMoney(text);
        return (
          <Paper key={id} withBorder p="sm">
            <Stack gap="xs">
              <Text fw={500}>{nameOf(id)}</Text>
              <TextInput
                label="Lesson price, UAH"
                aria-label={`${nameOf(id)} lesson price`}
                inputMode="decimal"
                disabled={!here}
                value={prices[id]}
                onChange={(e) => {
                  const value = e.currentTarget.value;
                  setError(null);
                  setPrices((current) => ({ ...current, [id]: value }));
                }}
              />
              <Group gap="xl">
                {group && (
                  <Checkbox
                    label="Attended"
                    aria-label={`${nameOf(id)} attended`}
                    checked={here}
                    onChange={(e) => {
                      const checked = e.currentTarget.checked;
                      setPresent((list) =>
                        checked ? [...list, id] : list.filter((x) => x !== id),
                      );
                    }}
                  />
                )}
                <Checkbox
                  label="Paid now"
                  aria-label={`${nameOf(id)} paid now`}
                  disabled={!info}
                  checked={text !== undefined}
                  onChange={() => togglePaying(id)}
                />
              </Group>
              {!here && (
                <Text size="sm" c="dimmed">
                  Absent: this lesson will not be charged.
                </Text>
              )}
              {here && price === 0 && (
                <Text size="sm" c="dimmed">
                  Free lesson: nothing will be charged.
                </Text>
              )}
              {here && info && price > 0 && text === undefined && (
                <Text size="sm" c="dimmed">
                  {info.needed === 0
                    ? `Paid in advance: ${formatMoney(price)} will be taken from the ${formatMoney(credit)} on balance.`
                    : credit > 0 && info.olderDebt === 0
                      ? `${formatMoney(credit)} on balance, ${formatMoney(info.needed)} more is needed.`
                      : 'Without a payment the lesson will be marked unpaid.'}
                </Text>
              )}
              {text !== undefined && (
                <>
                  <TextInput
                    label="Amount received, UAH"
                    inputMode="decimal"
                    value={text}
                    onChange={(e) => {
                      const value = e.currentTarget.value;
                      setPaying((current) => ({ ...current, [id]: value }));
                    }}
                  />
                  {here && info?.needed === 0 && price > 0 && (
                    <Text size="sm" c="dimmed">
                      This lesson is already paid in advance, so the money stays on the balance for
                      future lessons.
                    </Text>
                  )}
                  {info && amount !== null && amount < info.needed && (
                    <Alert color="orange" p="xs">
                      {info.olderDebt > 0
                        ? `Older lessons are owed ${formatMoney(info.olderDebt)}, and they are paid first. `
                        : ''}
                      This lesson will stay unpaid.{' '}
                      <Anchor
                        component="button"
                        type="button"
                        size="sm"
                        onClick={() => setPaying((c) => ({ ...c, [id]: priceText(info.needed) }))}
                      >
                        Pay {formatMoney(info.needed)}
                      </Anchor>
                    </Alert>
                  )}
                </>
              )}
            </Stack>
          </Paper>
        );
      })}
      {error && <Alert color="red">{error}</Alert>}
      <Group justify="flex-end">
        <Button variant="default" onClick={onBack}>
          Back
        </Button>
        <Button color="green" onClick={submit} loading={saving}>
          Mark as completed
        </Button>
      </Group>
    </Stack>
  );
}
