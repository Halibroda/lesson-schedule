import { Alert, Button, Group, Modal, NumberInput, Stack, Textarea, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useState } from 'react';
import { createStudent, updateStudent, type StudentInput } from '../data/students';
import { webLink } from '../domain/link';
import { parseMoney } from '../domain/money';
import { toast } from '../lib/toast';
import { priceFor } from '../domain/pricing';
import type { Student } from '../domain/types';

interface Props {
  /** Without a student the form creates a new one. */
  student?: Student;
  onClose: () => void;
}

export function StudentForm({ student, onClose }: Props) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const form = useForm({
    initialValues: {
      name: student?.name ?? '',
      contact: student?.contact ?? '',
      link: student?.link ?? '',
      chatLink: student?.chatLink ?? '',
      rate: student ? String(priceFor(student.pricing) / 100) : '',
      duration: student?.defaultDurationMin ?? 60,
      note: student?.note ?? '',
    },
    validate: {
      name: (value) =>
        !value.trim() ? 'Enter a name' : value.length > 200 ? 'The name is too long' : null,
      link: (value) =>
        value.trim() && !webLink(value) ? 'Enter a web address, for example meet.google.com/abc' : null,
      chatLink: (value) =>
        value.trim() && !webLink(value) ? 'Enter a web address, for example t.me/username' : null,
      rate: (value) => (parseMoney(value) === null ? 'Enter an amount, for example 500' : null),
      duration: (value) =>
        Number.isInteger(value) && value > 0 ? null : 'Enter a duration in minutes',
    },
  });

  const submit = form.onSubmit(async (values) => {
    const input: StudentInput = {
      name: values.name.trim(),
      contact: values.contact.trim(),
      link: webLink(values.link) ?? '',
      chatLink: webLink(values.chatLink) ?? '',
      note: values.note.trim(),
      pricing: { type: 'perLesson', amountMinor: parseMoney(values.rate)! },
      defaultDurationMin: values.duration,
    };
    setSaving(true);
    setFailed(false);
    try {
      await (student ? updateStudent(student.id, input) : createStudent(input));
      toast(student ? 'Student saved' : `${input.name} added`);
      onClose();
    } catch (error) {
      console.error(error);
      setFailed(true);
      setSaving(false);
    }
  });

  return (
    <Modal opened onClose={onClose} title={student ? 'Edit student' : 'New student'}>
      <form onSubmit={submit} noValidate>
        <Stack>
          <TextInput label="Name" withAsterisk data-autofocus {...form.getInputProps('name')} />
          <TextInput label="Contact" placeholder="Phone or Telegram" {...form.getInputProps('contact')} />
          <TextInput
            label="Lesson link"
            description="Optional. A video call or class address."
            placeholder="https://meet.google.com/..."
            inputMode="url"
            {...form.getInputProps('link')}
          />
          <TextInput
            label="Chat link"
            description="Optional. Where to send reminders: a Telegram, Instagram or other chat address."
            placeholder="https://t.me/..."
            inputMode="url"
            {...form.getInputProps('chatLink')}
          />
          <TextInput
            label="Rate per lesson, UAH"
            withAsterisk
            inputMode="decimal"
            description={student ? 'Prices of existing lessons will not change.' : undefined}
            {...form.getInputProps('rate')}
          />
          <NumberInput
            label="Lesson duration, min"
            min={1}
            allowDecimal={false}
            {...form.getInputProps('duration')}
          />
          <Textarea label="Note" autosize minRows={2} {...form.getInputProps('note')} />
          {failed && <Alert color="red">Could not save. Try again.</Alert>}
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
