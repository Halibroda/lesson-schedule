import { Alert, Button, Group, Modal, Stack, Text } from '@mantine/core';
import type { StudentImpact } from '../domain/change';
import { kyivDate } from '../domain/dates';
import type { LedgerCharge } from '../domain/ledger';
import { formatMoney } from '../domain/money';
import { formatDate } from '../lib/format';

export interface Confirmation {
  title: string;
  message?: string;
  impacts: StudentImpact[];
  action: () => void;
}

interface Props {
  confirmation: Confirmation;
  nameOf: (studentId: string) => string;
  onClose: () => void;
}

const dates = (charges: LedgerCharge[]) =>
  charges.map((c) => formatDate(kyivDate(c.startAt))).join(', ');

export function ImpactDialog({ confirmation, nameOf, onClose }: Props) {
  return (
    <Modal opened onClose={onClose} title={confirmation.title} zIndex={300}>
      <Stack>
        {confirmation.message && <Text>{confirmation.message}</Text>}
        {confirmation.impacts.map(({ studentId, impact }) => (
          <div key={studentId}>
            <Text fw={600}>{nameOf(studentId)}</Text>
            <Text size="sm">
              Баланс: {formatMoney(impact.balanceBefore)} → {formatMoney(impact.balanceAfter)}
            </Text>
            {impact.becameUnpaid.length > 0 && (
              <Alert color="red" p="xs">
                Стануть неоплаченими: {dates(impact.becameUnpaid)}
              </Alert>
            )}
            {impact.removedPaid.length > 0 && (
              <Text size="sm">
                Оплачені уроки, що не будуть нараховуватись: {dates(impact.removedPaid)}
              </Text>
            )}
            {impact.becamePaid.length > 0 && (
              <Text size="sm">Стануть оплаченими: {dates(impact.becamePaid)}</Text>
            )}
          </div>
        ))}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Скасувати
          </Button>
          <Button
            color="orange"
            onClick={() => {
              onClose();
              confirmation.action();
            }}
          >
            Підтвердити
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
