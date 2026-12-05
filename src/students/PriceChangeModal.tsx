import { Alert, Button, Group, Modal, Stack, Text, TextInput } from '@mantine/core';
import { useState } from 'react';
import { ImpactDialog, type Confirmation } from '../components/ImpactDialog';
import { planPriceChange } from '../data/lessons';
import { kyivDate } from '../domain/dates';
import { parseMoney } from '../domain/money';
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
      setError('Не вдалося змінити ціну.');
    }
    setBusy(false);
  }

  function prepare() {
    const priceMinor = parseMoney(price);
    if (priceMinor === null) return setError('Вкажіть нову ціну, наприклад 500.');
    if (!from) return setError('Вкажіть дату.');
    void run(async () => {
      const plan = await planPriceChange(student.id, from, priceMinor);
      setConfirmation({
        title: 'Підтвердити нову ціну',
        message: `Із ${formatDate(from)} зміниться уроків: ${plan.changed.length}. Проведені й оплачені не зміняться.`,
        impacts: plan.impacts,
        action: () =>
          void run(async () => {
            await plan.save();
            onClose();
          }),
      });
    });
  }

  return (
    <Modal opened onClose={onClose} title="Нова ціна з дати">
      <Stack>
        <Text size="sm" c="dimmed">
          Оновить ставку учня, його серії та вже створені уроки з обраної дати.
        </Text>
        <TextInput
          label="Нова ціна за урок, грн"
          inputMode="decimal"
          value={price}
          onChange={(e) => setPrice(e.currentTarget.value)}
        />
        <TextInput
          type="date"
          label="Діє з"
          value={from}
          onChange={(e) => setFrom(e.currentTarget.value)}
        />
        {error && <Alert color="red">{error}</Alert>}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Скасувати
          </Button>
          <Button onClick={prepare} loading={busy}>
            Далі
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
