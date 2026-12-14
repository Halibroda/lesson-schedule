import { Alert, Button, Group, Loader, Progress, Stack, Text, Title } from '@mantine/core';
import { useCopyReminder, useSendReminder } from '../components/useSendReminder';
import { Section } from '../components/Section';
import { markSent, unmarkSent } from '../data/remindersSent';
import { useTodayReminders } from '../data/useTodayReminders';
import { pendingReminders, type ReminderRow } from '../domain/todayReminders';
import { formatDate } from '../lib/format';
import { toastError } from '../lib/toast';
import { ReminderSection } from '../settings/ReminderSection';

export function RemindersPage() {
  const { today, rows } = useTodayReminders();
  const send = useSendReminder();
  const copy = useCopyReminder();

  async function remind(row: ReminderRow) {
    if (row.chatLink) send(row.chatLink, row.time);
    else copy(row.time);
    try {
      await markSent(row);
    } catch (error) {
      console.error(error);
      toastError('Could not save the "sent" mark.');
    }
  }

  async function undo(row: ReminderRow) {
    try {
      await unmarkSent(row.key);
    } catch (error) {
      console.error(error);
      toastError('Could not remove the mark.');
    }
  }

  const total = rows?.length ?? 0;
  const sentCount = rows?.filter((r) => r.sent).length ?? 0;
  const next = rows ? pendingReminders(rows)[0] : undefined;

  return (
    <Stack maw={640} mx="auto">
      <Title order={2}>Reminders</Title>
      <Section
        title={`Today, ${formatDate(today)}`}
        right={
          rows && total > 0 ? (
            <Text size="sm" c="dimmed">
              {sentCount} of {total} sent
            </Text>
          ) : undefined
        }
      >
        {!rows ? (
          <Loader size="sm" aria-label="Loading" />
        ) : rows.length === 0 ? (
          <Text c="dimmed">No lessons planned for today.</Text>
        ) : (
          <Stack gap="xs">
            <Progress value={(sentCount / total) * 100} color="green" size="xs" />
            {next ? (
              <Button onClick={() => void remind(next)}>
                Send next reminder: {next.name}, {next.time}
              </Button>
            ) : (
              <Alert color="green">All reminders are sent.</Alert>
            )}
            {rows.map((row) => (
              <Group
                key={row.key}
                wrap="nowrap"
                justify="space-between"
                py={6}
                style={{ borderTop: '1px solid var(--mantine-color-default-border)' }}
              >
                <Group wrap="nowrap" gap="md" style={{ minWidth: 0 }}>
                  <Text fw={500} w={48} c={row.sent ? 'dimmed' : undefined}>
                    {row.time}
                  </Text>
                  <Text truncate c={row.sent ? 'dimmed' : undefined}>
                    {row.name}
                  </Text>
                </Group>
                {row.sent ? (
                  <Group gap="xs" wrap="nowrap">
                    <Text size="sm" c="green">
                      Sent
                    </Text>
                    <Button variant="subtle" size="compact-xs" color="gray" onClick={() => void undo(row)}>
                      Undo
                    </Button>
                  </Group>
                ) : (
                  <Group gap="xs" wrap="nowrap">
                    {!row.chatLink && (
                      <Text size="sm" c="dimmed">
                        No chat link
                      </Text>
                    )}
                    <Button variant="light" size="compact-sm" onClick={() => void remind(row)}>
                      {row.chatLink ? 'Remind' : 'Copy message'}
                    </Button>
                  </Group>
                )}
              </Group>
            ))}
            <Text size="xs" c="dimmed">
              The button copies the message and opens the student's chat. Without a chat link it
              only copies the message. Either way the student is marked as sent.
            </Text>
          </Stack>
        )}
      </Section>
      <ReminderSection />
    </Stack>
  );
}
