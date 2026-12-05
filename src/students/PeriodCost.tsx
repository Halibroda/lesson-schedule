import { Alert, Group, Paper, Stack, Text, Title } from '@mantine/core';
import { useState } from 'react';
import { PeriodPicker } from '../components/PeriodPicker';
import { kyivDate, monthPeriod } from '../domain/dates';
import type { Ledger } from '../domain/ledger';
import { dueForPeriod, lessonsCost } from '../domain/period';
import { horizonDate } from '../domain/schedule';
import type { Lesson } from '../domain/types';

interface Props {
  studentId: string;
  lessons: Lesson[];
  ledger: Ledger;
  money: (amount: number) => string;
}

/** How much the student's lessons cost in a period and how much is left to pay. */
export function PeriodCost({ studentId, lessons, ledger, money }: Props) {
  const today = kyivDate(new Date());
  const [period, setPeriod] = useState(() => monthPeriod(today));
  const valid = period.from && period.to && period.from <= period.to;
  const cost = lessonsCost(lessons, studentId, period);
  const due = dueForPeriod(ledger, lessons, studentId, period);

  return (
    <Stack gap="xs">
      <Title order={3}>Cost for a period</Title>
      <PeriodPicker period={period} onChange={setPeriod} />
      {!valid && <Alert color="orange">Enter a valid period.</Alert>}
      {period.to > horizonDate(today) && (
        <Alert color="orange">
          Series lessons are created about 3 months ahead, so later ones are not included.
        </Alert>
      )}
      {valid && (
        <Paper withBorder p="sm">
          <Row label={`Completed lessons (${cost.completedCount})`} value={money(cost.completed)} />
          <Row label={`Planned lessons (${cost.plannedCount})`} value={money(cost.planned)} />
          <Row label="Lessons cost" value={money(cost.total)} strong />
          {due.debtBefore > 0 && (
            <Row label="Debt before period" value={money(due.debtBefore)} />
          )}
          <Row label="To be paid" value={money(due.total)} strong />
          <Text size="xs" c="dimmed" mt={4}>
            “To be paid” takes into account what is already paid and the money on balance.
          </Text>
        </Paper>
      )}
    </Stack>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <Group justify="space-between" wrap="nowrap">
      <Text size="sm" fw={strong ? 700 : undefined}>
        {label}
      </Text>
      <Text size="sm" fw={strong ? 700 : undefined}>
        {value}
      </Text>
    </Group>
  );
}
