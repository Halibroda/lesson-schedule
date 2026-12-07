import { Alert, Button, Group, Modal, Stack, Text, TextInput } from '@mantine/core';
import { useState } from 'react';

interface Props {
  name: string;
  lessonCount: number;
  paymentCount: number;
  onClose: () => void;
  onDelete: () => Promise<void>;
}

/** Deleting a student cannot be undone, so the name has to be typed. */
export function DeleteStudentDialog({ name, lessonCount, paymentCount, onClose, onDelete }: Props) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const matches = typed.trim().toLowerCase() === name.trim().toLowerCase();

  async function submit() {
    setBusy(true);
    setFailed(false);
    try {
      await onDelete();
    } catch (error) {
      console.error(error);
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <Modal opened onClose={onClose} title={`Delete ${name}?`} closeOnClickOutside={!busy}>
      <Stack>
        <Text>
          This permanently deletes the student with {lessonCount} lessons and {paymentCount}{' '}
          payments, and removes them from planned series. Group lessons stay for the other students.
          It cannot be undone. To keep the history, archive the student instead.
        </Text>
        <TextInput
          label={`Type "${name}" to confirm`}
          data-autofocus
          value={typed}
          onChange={(e) => setTyped(e.currentTarget.value)}
        />
        {failed && <Alert color="red">Could not delete. Try again.</Alert>}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button color="red" disabled={!matches} loading={busy} onClick={() => void submit()}>
            Delete everything
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
