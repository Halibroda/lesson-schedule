import { Alert, Button, Group, Stack, Text, Textarea, TextInput } from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import { Section } from '../components/Section';
import { saveReminderSettings, useReminderSettings } from '../data/reminder';
import {
  buildReminder,
  DEFAULT_REMINDER,
  EMOJI_SPOT,
  MAX_TEMPLATE_LENGTH,
  parseEmojis,
  TIME_SPOT,
} from '../domain/reminder';
import { toast } from '../lib/toast';

/** 08:00, 08:30 ... 21:30, then again. */
function previewTime(tick: number): string {
  const slot = tick % 28;
  return `${String(8 + Math.floor(slot / 2)).padStart(2, '0')}:${slot % 2 ? '30' : '00'}`;
}

/** A repeatable random sequence, so the preview only changes when asked to. */
function seeded(seed: number): () => number {
  let a = seed * 2654435761 + 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function ReminderSection() {
  const saved = useReminderSettings();
  // Until something is typed, the fields show what is saved (it may arrive after the first render).
  const [draftTemplate, setTemplate] = useState<string | null>(null);
  const [draftEmojis, setEmojis] = useState<string | null>(null);
  const template = draftTemplate ?? saved.template;
  const emojis = draftEmojis ?? saved.emojis.join(' ');
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  // The preview changes every second: the time walks through the half hours, the emoji are redrawn.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  const area = useRef<HTMLTextAreaElement>(null);

  const pool = parseEmojis(emojis);
  const preview = buildReminder({ template, emojis: pool }, previewTime(tick), seeded(tick + 1));
  const changed = template !== saved.template || pool.join(' ') !== saved.emojis.join(' ');

  /** Puts a spot or an emoji where the cursor is, or at the end. */
  function insert(text: string) {
    const el = area.current;
    const at = el?.selectionStart ?? template.length;
    const end = el?.selectionEnd ?? at;
    setTemplate(template.slice(0, at) + text + template.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(at + text.length, at + text.length);
    });
  }

  async function save() {
    setSaving(true);
    setFailed(false);
    try {
      await saveReminderSettings({ template, emojis: pool });
      toast('Reminder saved');
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
    setSaving(false);
  }

  return (
    <Section title="Lesson reminder">
      <Stack gap="xs">
        <Textarea
          ref={area}
          label="Message"
          autosize
          minRows={3}
          maxLength={MAX_TEMPLATE_LENGTH}
          value={template}
          onChange={(e) => setTemplate(e.currentTarget.value)}
        />
        <Group gap="xs">
          <Button variant="light" size="compact-sm" onClick={() => insert(EMOJI_SPOT)}>
            Add random emoji here
          </Button>
          <Button variant="light" size="compact-sm" onClick={() => insert(TIME_SPOT)}>
            Add lesson time here
          </Button>
        </Group>
        <TextInput
          label="Emoji to choose from"
          description="Type or paste emoji, separated by spaces."
          value={emojis}
          onChange={(e) => setEmojis(e.currentTarget.value)}
        />
        <Text size="sm" c="dimmed">
          Preview:
        </Text>
        <Alert color="gray" p="xs" style={{ whiteSpace: 'pre-wrap' }}>
          {preview || ' '}
        </Alert>
        <Group justify="flex-end">
          <Group gap="xs">
            <Button
              variant="default"
              onClick={() => {
                setTemplate(DEFAULT_REMINDER.template);
                setEmojis(DEFAULT_REMINDER.emojis.join(' '));
              }}
            >
              Reset
            </Button>
            <Button onClick={() => void save()} loading={saving} disabled={!changed || !template.trim()}>
              Save
            </Button>
          </Group>
        </Group>
        {failed && <Alert color="red">Could not save. Try again.</Alert>}
      </Stack>
    </Section>
  );
}
