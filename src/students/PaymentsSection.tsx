import { Box, Button, Divider, Text } from '@mantine/core';
import { ExpandRow } from '../components/ExpandRow';
import { Section } from '../components/Section';
import type { Ledger } from '../domain/ledger';
import { formatDate } from '../lib/format';

interface Props {
  ledger: Ledger;
  dateOf: (lessonId: string) => string | undefined;
  money: (amount: number) => string;
  onDelete: (paymentId: string, label: string) => void;
}

export function PaymentsSection({ ledger, dateOf, money, onDelete }: Props) {
  const payments = [...ledger.payments].reverse();
  return (
    <Section title="Payments" right={<Text size="sm" c="dimmed">{payments.length}</Text>}>
      {payments.length === 0 && <Text c="dimmed">No payments yet.</Text>}
      {payments.map((payment, index) => {
        const label = `${formatDate(payment.paidOn)}, ${money(payment.amountMinor)}`;
        return (
          <Box key={payment.id}>
            {index > 0 && <Divider />}
            <ExpandRow
              head={
                <>
                  <div>
                    <Text>{formatDate(payment.paidOn)}</Text>
                    {payment.covers.length === 0 && (
                      <Text size="xs" c="dimmed">
                        On balance
                      </Text>
                    )}
                  </div>
                  <Text fw={500}>{money(payment.amountMinor)}</Text>
                </>
              }
            >
              {payment.covers.length === 0 ? (
                <Text size="sm" c="dimmed">
                  Not applied to any lesson yet.
                </Text>
              ) : (
                <Text size="sm" c="dimmed">
                  Covers:{' '}
                  {payment.covers.map((c) => `${dateOf(c.lessonId)} (${money(c.amountMinor)})`).join(', ')}
                </Text>
              )}
              {payment.note && <Text size="sm">{payment.note}</Text>}
              <Button variant="light" color="red" size="compact-sm" mt={6} onClick={() => onDelete(payment.id, label)}>
                Delete payment
              </Button>
            </ExpandRow>
          </Box>
        );
      })}
    </Section>
  );
}
