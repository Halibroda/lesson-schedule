import { Group, Paper, Stack, Text } from '@mantine/core';
import { AnimatedMoney } from '../components/AnimatedMoney';
import { ExpandRow } from '../components/ExpandRow';
import type { Ledger } from '../domain/ledger';
import type { Student } from '../domain/types';

interface Props {
  ledger: Ledger;
  student: Student;
  dateOf: (lessonId: string) => string | undefined;
  money: (amount: number) => string;
}

/** The one number that matters: how much to pay now, and what it is made of. */
export function ToPayCard({ ledger, student, dateOf, money }: Props) {
  const unpaid = ledger.charges.filter((charge) => !charge.paid);
  const toPay = Math.max(0, ledger.debt - ledger.freeCredit);
  const settled = ledger.debt === 0;

  return (
    <Paper withBorder p="sm" style={{ borderColor: settled ? undefined : 'var(--unpaid-badge-bg)' }}>
      <ExpandRow
        head={
          <div>
            <Text size="xs" c="dimmed">
              {settled ? 'All settled' : 'To pay now'}
            </Text>
            <Text fz={26} fw={700} c={settled ? 'green.8' : 'red.7'} lh={1.2}>
              <AnimatedMoney amount={toPay} currency={student.currency} />
            </Text>
            <Text size="sm" c="dimmed">
              {settled
                ? ledger.freeCredit > 0
                  ? `Credit left ${money(ledger.freeCredit)}`
                  : 'No debt'
                : ledger.freeCredit > 0
                  ? `Debt ${money(ledger.debt)} − on balance ${money(ledger.freeCredit)}`
                  : `${unpaid.length} unpaid ${unpaid.length === 1 ? 'lesson' : 'lessons'}`}
            </Text>
          </div>
        }
      >
        <Stack gap={2}>
          {unpaid.map((charge) => (
            <Line key={charge.lessonId} label={`Lesson ${dateOf(charge.lessonId)}`} value={money(charge.amountMinor)} />
          ))}
          {ledger.freeCredit > 0 && <Line label="On balance" value={`−${money(ledger.freeCredit)}`} />}
          <Line label="Balance" value={money(ledger.balance)} dimmed />
          {unpaid.length === 0 && ledger.freeCredit === 0 && (
            <Text size="sm" c="dimmed">
              Nothing owed.
            </Text>
          )}
        </Stack>
      </ExpandRow>
    </Paper>
  );
}

function Line({ label, value, dimmed }: { label: string; value: string; dimmed?: boolean }) {
  return (
    <Group justify="space-between" wrap="nowrap">
      <Text size="sm" c={dimmed ? 'dimmed' : undefined}>
        {label}
      </Text>
      <Text size="sm" c={dimmed ? 'dimmed' : undefined}>
        {value}
      </Text>
    </Group>
  );
}
