import { Stack, Text, Title } from '@mantine/core';
import { Section } from '../components/Section';
import { ThemeSwitch } from '../theme/ThemeSwitch';
import { AccessSection } from './AccessSection';
import { BackupSection } from './BackupSection';
import { ReminderSection } from './ReminderSection';

export function SettingsPage() {
  return (
    <Stack maw={640} mx="auto">
      <Title order={2}>Settings</Title>
      <Section title="Theme">
        <Stack gap="xs">
          <Text size="sm" c="dimmed">
            The colours of the app. The choice is remembered on this device.
          </Text>
          <ThemeSwitch />
        </Stack>
      </Section>
      <ReminderSection />
      <BackupSection />
      <AccessSection />
    </Stack>
  );
}
