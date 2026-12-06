import { Alert, Button, Group, Modal, Stack, TextInput } from '@mantine/core';
import { useState } from 'react';
import { createPayment } from '../data/payments';
import { kyivDate } from '../domain/dates';
import { formatMoney, parseMoney } from '../domain/money';
import { toast } from '../lib/toast';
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
    if (!amountMinor) return setError('Enter an amount greater than zero.');
    if (!paidOn) return setError('Enter a date.');
    setSaving(true);
    setError(null);
    try {
      await createPayment({ studentId, amountMinor, paidOn, note: note.trim() });
      toast(`Payment added: ${formatMoney(amountMinor)}, ${studentName}`);
      onClose();
    } catch (e) {
      console.error(e);
      setError('Could not save the payment.');
      setSaving(false);
    }
  }

  return (
    <Modal opened onClose={onClose} title={`Payment: ${studentName}`} zIndex={250}>
      <form onSubmit={save} noValidate>
        <Stack>
          <TextInput
            label="Amount, UAH"
            inputMode="decimal"
            data-autofocus
            value={amount}
            onChange={(e) => setAmount(e.currentTarget.value)}
          />
          <TextInput
            type="date"
            label="Payment date"
            value={paidOn}
            onChange={(e) => setPaidOn(e.currentTarget.value)}
          />
          <TextInput label="Note" value={note} onChange={(e) => setNote(e.currentTarget.value)} />
          {error && <Alert color="red">{error}</Alert>}
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Add
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
