import { Alert, Button, Group, Modal, Stack, TextInput } from '@mantine/core';
import { useState } from 'react';
import { createPayment } from '../data/payments';
import { kyivDate } from '../domain/dates';
import { parseMoney } from '../domain/money';
import { priceText } from '../schedule/lessonForm';

interface Props {
  studentId: string;
  studentName: string;
  suggestedMinor?: number;
  onClose: () => void;
}

export function PaymentModal({ studentId, studentName, suggestedMinor, onClose }: Props) {
  const [amount, setAmount] = useState(suggestedMinor ? priceText(suggestedMinor) : '');
  const [paidOn, setPaidOn] = useState(() => kyivDate(new Date()));
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const amountMinor = parseMoney(amount);
    if (!amountMinor) return setError('Вкажіть суму, більшу за нуль.');
    if (!paidOn) return setError('Вкажіть дату.');
    setSaving(true);
    setError(null);
    try {
      await createPayment({ studentId, amountMinor, paidOn, note: note.trim() });
      onClose();
    } catch (e) {
      console.error(e);
      setError('Не вдалося зберегти платіж.');
      setSaving(false);
    }
  }

  return (
    <Modal opened onClose={onClose} title={`Платіж: ${studentName}`} zIndex={250}>
      <form onSubmit={save} noValidate>
        <Stack>
          <TextInput
            label="Сума, грн"
            inputMode="decimal"
            data-autofocus
            value={amount}
            onChange={(e) => setAmount(e.currentTarget.value)}
          />
          <TextInput
            type="date"
            label="Дата платежу"
            value={paidOn}
            onChange={(e) => setPaidOn(e.currentTarget.value)}
          />
          <TextInput label="Нотатка" value={note} onChange={(e) => setNote(e.currentTarget.value)} />
          {error && <Alert color="red">{error}</Alert>}
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Скасувати
            </Button>
            <Button type="submit" loading={saving}>
              Внести
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
