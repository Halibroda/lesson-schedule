import { Alert, Button, Divider, Group, Skeleton, Stack, Text, TextInput } from '@mantine/core';
import { useState } from 'react';
import { Section } from '../components/Section';
import { allowEmail, revokeEmail, useAllowedEmails } from '../data/access';
import { normalizeEmail } from '../domain/access';
import { auth } from '../lib/firebase';
import { toast } from '../lib/toast';

/** Who can sign in. Anyone on the list sees all the data. */
export function AccessSection() {
  const list = useAllowedEmails();
  const me = auth.currentUser?.email?.toLowerCase() ?? '';
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);

  async function add() {
    const email = normalizeEmail(input);
    if (!email) {
      setError('Enter a valid email.');
      return;
    }
    if (list.data?.some((entry) => entry.email === email)) {
      setError('This email already has access.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await allowEmail(email, me);
      setInput('');
      toast(`${email} can now sign in`);
    } catch (e) {
      console.error(e);
      setError('Could not add the email. Try again.');
    }
    setBusy(false);
  }

  async function remove(email: string) {
    setError(null);
    try {
      await revokeEmail(email);
      setRemoving(null);
      toast(`${email} no longer has access`);
    } catch (e) {
      console.error(e);
      setError('Could not remove the email. Try again.');
    }
  }

  return (
    <Section title="Access">
      <Stack gap="xs">
        <Text size="sm" c="dimmed">
          People with these Google accounts can sign in and see all students, lessons and payments.
        </Text>
        {list.failed && <Alert color="red">Could not load the list.</Alert>}
        {!list.failed && !list.data && <Skeleton h={60} aria-label="Loading" />}
        {list.data
          ?.slice()
          .sort((a, b) => a.email.localeCompare(b.email))
          .map((entry, index) => (
            <div key={entry.email}>
              {index > 0 && <Divider mb="xs" />}
              <Group justify="space-between" wrap="nowrap">
                <div style={{ minWidth: 0 }}>
                  <Text style={{ overflowWrap: 'anywhere' }}>{entry.email}</Text>
                  {entry.email === me && (
                    <Text size="xs" c="dimmed">
                      You
                    </Text>
                  )}
                </div>
                {entry.email !== me &&
                  (removing === entry.email ? (
                    <Group gap="xs" wrap="nowrap">
                      <Button size="compact-sm" variant="default" onClick={() => setRemoving(null)}>
                        Keep
                      </Button>
                      <Button size="compact-sm" color="red" onClick={() => void remove(entry.email)}>
                        Remove
                      </Button>
                    </Group>
                  ) : (
                    <Button size="compact-sm" variant="light" color="red" onClick={() => setRemoving(entry.email)}>
                      Remove access
                    </Button>
                  ))}
              </Group>
            </div>
          ))}
        <Group align="flex-start" wrap="nowrap" mt="xs">
          <TextInput
            style={{ flex: 1 }}
            type="email"
            aria-label="Email to give access to"
            placeholder="name@gmail.com"
            value={input}
            onChange={(e) => {
              setInput(e.currentTarget.value);
              setError(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && void add()}
          />
          <Button onClick={() => void add()} loading={busy}>
            Give access
          </Button>
        </Group>
        {error && <Alert color="red">{error}</Alert>}
        <Text size="xs" c="dimmed">
          Use the Google account the person signs in with. You cannot remove your own access.
        </Text>
      </Stack>
    </Section>
  );
}
