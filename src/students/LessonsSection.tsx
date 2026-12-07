import { ActionIcon, Alert, Badge, Box, Button, Collapse, Divider, Group, Paper, SegmentedControl, Stack, Text } from '@mantine/core';
import { DateTime } from 'luxon';
import { useState } from 'react';
import { ExpandRow } from '../components/ExpandRow';
import { OpenLinkButton } from '../components/OpenLinkButton';
import { PeriodPicker } from '../components/PeriodPicker';
import { Section } from '../components/Section';
import { kyivDate, monthPeriod, type Period } from '../domain/dates';
import type { Ledger } from '../domain/ledger';
import { dueForPeriod, lessonsCost } from '../domain/period';
import { horizonDate } from '../domain/schedule';
import { lessonRows, periodSummary, type LessonRow, type RowStatus } from '../domain/studentRows';
import type { Lesson } from '../domain/types';
import { formatDate } from '../lib/format';

interface Props {
  studentId: string;
  lessons: Lesson[];
  ledger: Ledger;
  money: (amount: number) => string;
  /** The student's lesson link, opened from planned lessons. */
  link?: string;
  onCancel: (row: LessonRow) => void;
}

type Filter = 'all' | 'debt' | 'planned';

const BADGE: Record<RowStatus, { color: string; label: string }> = {
  planned: { color: 'violet', label: 'Planned' },
  unpaid: { color: 'red', label: 'Unpaid' },
  paid: { color: 'green', label: 'Paid' },
};

const monthLabel = (date: string) =>
  DateTime.fromISO(date, { locale: 'en-US' }).toFormat('LLL yyyy');

/** Lessons of a period with their payment status, the period total, and the cancel actions. */
export function LessonsSection({ studentId, lessons, ledger, money, link, onCancel }: Props) {
  const today = kyivDate(new Date());
  const [period, setPeriod] = useState<Period>(() => monthPeriod(today));
  const [custom, setCustom] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');

  const valid = Boolean(period.from && period.to && period.from <= period.to);
  const isMonth = valid && monthPeriod(period.from).to === period.to && monthPeriod(period.from).from === period.from;
  const shift = (offset: number) => setPeriod(monthPeriod(period.from || today, offset));

  const rows = valid ? lessonRows(lessons, studentId, ledger, period) : [];
  const shown = rows.filter(
    (row) => filter === 'all' || (filter === 'debt' ? row.status === 'unpaid' : row.status === 'planned'),
  );
  const summary = valid
    ? periodSummary({
        cost: lessonsCost(lessons, studentId, period),
        due: dueForPeriod(ledger, lessons, studentId, period),
      })
    : null;

  const groups = new Map<string, LessonRow[]>();
  for (const row of shown) {
    const key = row.date.slice(0, 7);
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const paymentDate = new Map(ledger.payments.map((p) => [p.id, formatDate(p.paidOn)]));
  const charges = new Map(ledger.charges.map((c) => [c.lessonId, c]));

  return (
    <Section
      title="Lessons"
      right={
        <Group gap={4} wrap="nowrap">
          <ActionIcon variant="subtle" color="gray" aria-label="Previous month" onClick={() => shift(-1)}>
            ‹
          </ActionIcon>
          <Text size="sm" fw={500} miw={72} ta="center">
            {isMonth ? monthLabel(period.from) : 'Custom'}
          </Text>
          <ActionIcon variant="subtle" color="gray" aria-label="Next month" onClick={() => shift(1)}>
            ›
          </ActionIcon>
          <Button
            variant={custom ? 'filled' : 'default'}
            size="compact-xs"
            aria-pressed={custom}
            onClick={() => setCustom((on) => !on)}
          >
            Dates
          </Button>
        </Group>
      }
    >
      <Stack gap="xs">
        <Collapse expanded={custom}>
          <Paper bg="var(--app-head-cell-bg)" p="xs">
            <PeriodPicker period={period} onChange={setPeriod} />
          </Paper>
        </Collapse>
        {!valid && <Alert color="orange">Enter a valid period.</Alert>}
        {valid && period.to > horizonDate(today) && (
          <Alert color="orange">
            Series lessons are created about 3 months ahead, so later ones are not included.
          </Alert>
        )}

        {summary && (
          <Paper bg="var(--app-head-cell-bg)" px="sm">
            <ExpandRow
              head={
                <>
                  <Text size="sm" c="dimmed">
                    Period total
                  </Text>
                  <Text size="sm" fw={700} c={summary.toPay > 0 ? 'red.7' : 'green.8'}>
                    {summary.toPay > 0 ? `To pay ${money(summary.toPay)}` : 'Settled'}
                  </Text>
                </>
              }
            >
              <Stack gap={2}>
                <Line label={`Completed lessons (${summary.completedCount})`} value={money(summary.completed)} />
                <Line label={`Planned lessons (${summary.plannedCount})`} value={money(summary.planned)} />
                <Line label="Lessons cost" value={money(summary.cost)} strong />
                {summary.debtBefore > 0 && <Line label="Earlier lessons" value={money(summary.debtBefore)} />}
                {summary.alreadyPaid > 0 && <Line label="Already paid" value={`−${money(summary.alreadyPaid)}`} />}
                {summary.credit > 0 && <Line label="On balance" value={`−${money(summary.credit)}`} />}
                <Line label="To be paid" value={money(summary.toPay)} strong />
              </Stack>
            </ExpandRow>
          </Paper>
        )}

        <SegmentedControl
          size="xs"
          value={filter}
          onChange={(value) => setFilter(value as Filter)}
          data={[
            { value: 'all', label: 'All' },
            { value: 'debt', label: 'Debt' },
            { value: 'planned', label: 'Planned' },
          ]}
        />

        {valid && shown.length === 0 && <Text c="dimmed">No lessons here.</Text>}
        {[...groups].map(([month, items]) => (
          <Box key={month}>
            <Text size="xs" fw={700} c="dimmed" tt="uppercase">
              {monthLabel(`${month}-01`)}
            </Text>
            {items.map((row, index) => (
              <Box key={row.lesson.id}>
                <Divider my={index === 0 ? 2 : 0} />
                <ExpandRow
                  head={
                    <>
                      <Text>{formatDate(row.date)}</Text>
                      <Group gap="xs" wrap="nowrap">
                        <Text>{money(row.amountMinor)}</Text>
                        <Badge color={BADGE[row.status].color} variant="light">
                          {BADGE[row.status].label}
                        </Badge>
                      </Group>
                    </>
                  }
                >
                  <Stack gap="xs" align="flex-start">
                    <Text size="sm" c="dimmed">
                      {detail(row, charges.get(row.lesson.id)?.coveredBy ?? [], paymentDate, money)}
                    </Text>
                    {row.status === 'planned' && <OpenLinkButton link={link} />}
                    <Actions row={row} onCancel={onCancel} />
                  </Stack>
                </ExpandRow>
              </Box>
            ))}
          </Box>
        ))}
      </Stack>
    </Section>
  );
}

function detail(
  row: LessonRow,
  coveredBy: { paymentId: string; amountMinor: number }[],
  paymentDate: Map<string, string>,
  money: (amount: number) => string,
): string {
  if (row.status === 'planned') return 'Not charged yet. It is billed after the lesson.';
  const kind = row.chargedCancellation ? 'Cancelled, still charged.' : 'Completed.';
  if (row.status === 'unpaid') return `${kind} Waiting for payment.`;
  if (coveredBy.length === 0) return `${kind} Free lesson.`;
  return `${kind} Paid by ${coveredBy
    .map((c) => `${paymentDate.get(c.paymentId)} (${money(c.amountMinor)})`)
    .join(', ')}.`;
}

function Actions({ row, onCancel }: { row: LessonRow; onCancel: (row: LessonRow) => void }) {
  if (row.status === 'planned' && row.lesson.studentIds.length > 1) {
    return (
      <Text size="sm" c="dimmed">
        Group lesson: cancel it in the schedule.
      </Text>
    );
  }
  return (
    <Button variant="light" color="red" size="compact-sm" onClick={() => onCancel(row)}>
      {row.status === 'planned' ? 'Cancel lesson' : 'Cancel charge'}
    </Button>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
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
