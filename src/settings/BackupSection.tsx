import { Alert, Button, FileButton, Group, Modal, Stack, Text } from '@mantine/core';
import { useState } from 'react';
import { Section } from '../components/Section';
import { downloadBackup, restoreBackup } from '../data/backup';
import { parseBackup, type BackupContent } from '../domain/backup';
import { kyivDate } from '../domain/dates';
import { formatDate } from '../lib/format';
import { toast } from '../lib/toast';

const KEY = 'lastBackup';

function lastBackup(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function BackupSection() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [last, setLast] = useState(lastBackup);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, setPending] = useState<BackupContent | null>(null);
  const [restoring, setRestoring] = useState(false);

  async function create() {
    setBusy(true);
    setFailed(false);
    try {
      await downloadBackup();
      const today = kyivDate(new Date());
      setLast(today);
      try {
        localStorage.setItem(KEY, today);
      } catch {
        // The date is only a hint.
      }
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
    setBusy(false);
  }

  async function pick(file: File | null) {
    if (!file) return;
    setProblem(null);
    try {
      setPending(parseBackup(await file.text()));
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Could not read the file.');
    }
  }

  async function restore() {
    if (!pending) return;
    setRestoring(true);
    setProblem(null);
    try {
      await restoreBackup(pending);
      setPending(null);
      toast('Data restored from the backup');
    } catch (error) {
      console.error(error);
      setProblem('Could not restore everything. Check your connection and try the same file again.');
      setPending(null);
    }
    setRestoring(false);
  }

  const count = (name: keyof BackupContent['collections']) => pending?.collections[name].length ?? 0;

  return (
    <Section title="Backup">
      <Stack gap="xs">
        <Text size="sm" c="dimmed">
          Creates a file with all students, lessons and payments and downloads it. Keep it
          somewhere safe.
        </Text>
        <Group>
          <Button onClick={create} loading={busy}>
            Create and download backup
          </Button>
          <FileButton onChange={(file) => void pick(file)} accept="application/json,.json">
            {(props) => (
              <Button variant="default" {...props}>
                Restore from file
              </Button>
            )}
          </FileButton>
        </Group>
        <Text size="sm" c="dimmed">
          {last ? `Last backup from this device: ${formatDate(last)}` : 'No backup made from this device yet.'}
        </Text>
        {failed && <Alert color="red">Could not create a backup. Check your connection.</Alert>}
        {problem && <Alert color="red">{problem}</Alert>}
      </Stack>

      {pending && (
        <Modal opened onClose={() => !restoring && setPending(null)} title="Restore from backup?" zIndex={300}>
          <Stack>
            <Text>
              Backup
              {pending.exportedAt ? ` from ${formatDate(kyivDate(new Date(pending.exportedAt)))}` : ''}:{' '}
              {count('students')} students, {count('lessons')} lessons, {count('payments')} payments,{' '}
              {count('series')} weekly series.
            </Text>
            <Alert color="orange">
              Everything in the app now will be replaced by this file. Students, lessons and
              payments added after the backup was made will be deleted. Make a new backup first if
              you may need the current data.
            </Alert>
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setPending(null)} disabled={restoring}>
                Cancel
              </Button>
              <Button color="red" onClick={() => void restore()} loading={restoring}>
                Replace data
              </Button>
            </Group>
          </Stack>
        </Modal>
      )}
    </Section>
  );
}
