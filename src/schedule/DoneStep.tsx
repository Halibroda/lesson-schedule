import { Alert, Anchor, Button, Checkbox, Group, Loader, Paper, Stack, Text, TextInput } from '@mantine/core';
import { useEffect, useState } from 'react';
import { loadStudentData } from '../data/lessons';
import type { PaymentInput } from '../data/payments';
import type { StudentData } from '../domain/change';
import { markDone } from '../domain/charges';
import { kyivDate } from '../domain/dates';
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

/** Completing a lesson: who attended and who paid right away. */
export function DoneStep({ lesson, nameOf, saving, onBack, onSubmit }: Props) {
  const [present, setPresent] = useState(lesson.studentIds);
  /** Amount text for those paying now. No key means not paying. */
  const [paying, setPaying] = useState<Record<string, string>>({});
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

  const done = markDone(
    lesson,
    lesson.studentIds.filter((id) => !present.includes(id)),
  );

  function submit() {
    const payments: PaymentInput[] = [];
    for (const [studentId, text] of Object.entries(paying)) {
      if (!present.includes(studentId)) continue;
      const amountMinor = parseMoney(text);
      if (!amountMinor) return setError(`Enter the payment amount: ${nameOf(studentId)}.`);
      payments.push({ studentId, amountMinor, paidOn: kyivDate(new Date()), note: '' });
    }
    onSubmit(done, payments);
  }

  function togglePaying(studentId: string, suggested: number) {
    setPaying((current) => {
      const next = { ...current };
      if (studentId in next) delete next[studentId];
      else next[studentId] = priceText(suggested);
      return next;
    });
  }

  return (
    <Stack gap="xs">
      <Text fw={600}>Who attended and who paid</Text>
      {!data && !error && <Loader size="sm" aria-label="Loading balances" />}
      {lesson.studentIds.map((id) => {
        const here = present.includes(id);
        const student = data?.find((d) => d.studentId === id);
        const info = here && student ? payNow(student, done) : null;
        const text = paying[id];
        const amount = text === undefined ? null : parseMoney(text);
        const free = lesson.participants[id]!.priceMinor === 0;
        return (
          <Paper key={id} withBorder p="xs">
            <Stack gap="xs">
              <Checkbox
                label={`${nameOf(id)}: attended`}
                checked={here}
                onChange={(e) => {
                  const checked = e.currentTarget.checked;
                  setPresent((list) => (checked ? [...list, id] : list.filter((x) => x !== id)));
                }}
              />
              {info && info.needed === 0 && !free && (
                <Text size="sm" c="green">
                  The lesson is already covered by the balance.
                </Text>
              )}
              {info && info.needed > 0 && (
                <>
                  <Checkbox
                    label="Paid now"
                    checked={text !== undefined}
                    onChange={() => togglePaying(id, info.suggested)}
                  />
                  {text !== undefined && (
                    <>
                      <TextInput
                        label="Amount, UAH"
                        inputMode="decimal"
                        value={text}
                        onChange={(e) => {
                          const value = e.currentTarget.value;
                          setPaying((current) => ({ ...current, [id]: value }));
                        }}
                      />
                      {amount !== null && amount < info.needed && (
                        <Alert color="orange" p="xs">
                          {info.olderDebt > 0
                            ? `There is ${formatMoney(info.olderDebt)} of debt for older lessons, money covers it first. `
                            : ''}
                          This lesson will stay unpaid.{' '}
                          <Anchor
                            component="button"
                            type="button"
                            size="sm"
                            onClick={() =>
                              setPaying((c) => ({ ...c, [id]: priceText(info.needed) }))
                            }
                          >
                            Pay {formatMoney(info.needed)}
                          </Anchor>
                        </Alert>
                      )}
                    </>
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
