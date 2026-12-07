import { Alert, Button, Stack, Text } from '@mantine/core';
import { useState } from 'react';
import { Section } from '../components/Section';
import { downloadBackup } from '../data/backup';
import { formatDate } from '../lib/format';
import { kyivDate } from '../domain/dates';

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

  return (
    <Section title="Backup">
      <Stack gap="xs">
        <Text size="sm" c="dimmed">
          Creates a file with all students, lessons and payments and downloads it. Keep it
          somewhere safe.
        </Text>
        <Button onClick={create} loading={busy} w="fit-content">
          Create and download backup
        </Button>
        <Text size="sm" c="dimmed">
          {last ? `Last backup from this device: ${formatDate(last)}` : 'No backup made from this device yet.'}
        </Text>
        {failed && <Alert color="red">Could not create a backup. Check your connection.</Alert>}
      </Stack>
    </Section>
  );
}
