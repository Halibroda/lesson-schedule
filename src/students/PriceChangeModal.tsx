import { Alert, Button, Group, Modal, Stack, Text, TextInput } from '@mantine/core';
import { useState } from 'react';
import { ImpactDialog, type Confirmation } from '../components/ImpactDialog';
import { planPriceChange } from '../data/lessons';
import { kyivDate } from '../domain/dates';
import { parseMoney } from '../domain/money';
import { toast } from '../lib/toast';
import type { Student } from '../domain/types';
import { formatDate } from '../lib/format';

export function PriceChangeModal({ student, onClose }: { student: Student; onClose: () => void }) {
  const [price, setPrice] = useState('');
  const [from, setFrom] = useState(() => kyivDate(new Date()));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      console.error(e);
      setError('Could not change the price.');
    }
    setBusy(false);
  }

  function prepare() {
    const priceMinor = parseMoney(price);
    if (priceMinor === null) return setError('Enter a new price, for example 500.');
    if (!from) return setError('Enter a date.');
    void run(async () => {
      const plan = await planPriceChange(student.id, from, priceMinor);
      setConfirmation({
        title: 'Confirm new price',
        message: `Lessons changing from ${formatDate(from)}: ${plan.changed.length}. Completed and paid ones will not change.`,
        impacts: plan.impacts,
        action: () =>
          void run(async () => {
            await plan.save();
            toast('New price saved');
            onClose();
          }),
      });
    });
  }

  return (
    <Modal opened onClose={onClose} title="New price from date">
      <Stack>
        <Text size="sm" c="dimmed">
          Updates the student's rate, their series and existing lessons from the chosen date.
        </Text>
        <TextInput
          label="New price per lesson, UAH"
          inputMode="decimal"
          value={price}
          onChange={(e) => setPrice(e.currentTarget.value)}
        />
        <TextInput
          type="date"
          label="Effective from"
          value={from}
          onChange={(e) => setFrom(e.currentTarget.value)}
        />
        {error && <Alert color="red">{error}</Alert>}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={prepare} loading={busy}>
            Next
          </Button>
        </Group>
      </Stack>
      {confirmation && (
        <ImpactDialog
          confirmation={confirmation}
          nameOf={() => student.name}
          onClose={() => setConfirmation(null)}
        />
      )}
    </Modal>
  );
}
