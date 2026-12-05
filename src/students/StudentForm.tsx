import { Alert, Button, Group, Modal, NumberInput, Stack, Textarea, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useState } from 'react';
import { createStudent, updateStudent, type StudentInput } from '../data/students';
import { parseMoney } from '../domain/money';
import { priceFor } from '../domain/pricing';
import type { Student } from '../domain/types';

interface Props {
  /** Без student форма створює нового учня. */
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
      rate: student ? String(priceFor(student.pricing) / 100).replace('.', ',') : '',
      duration: student?.defaultDurationMin ?? 60,
      note: student?.note ?? '',
    },
    validate: {
      name: (value) =>
        !value.trim() ? 'Вкажіть ім’я' : value.length > 200 ? 'Занадто довге ім’я' : null,
      rate: (value) => (parseMoney(value) === null ? 'Вкажіть суму, наприклад 500' : null),
      duration: (value) =>
        Number.isInteger(value) && value > 0 ? null : 'Вкажіть тривалість у хвилинах',
    },
  });

  const submit = form.onSubmit(async (values) => {
    const input: StudentInput = {
      name: values.name.trim(),
      contact: values.contact.trim(),
      note: values.note.trim(),
      pricing: { type: 'perLesson', amountMinor: parseMoney(values.rate)! },
      defaultDurationMin: values.duration,
    };
    setSaving(true);
    setFailed(false);
    try {
      await (student ? updateStudent(student.id, input) : createStudent(input));
      onClose();
    } catch (error) {
      console.error(error);
      setFailed(true);
      setSaving(false);
    }
  });

  return (
    <Modal opened onClose={onClose} title={student ? 'Редагувати учня' : 'Новий учень'}>
      <form onSubmit={submit} noValidate>
        <Stack>
          <TextInput label="Ім’я" withAsterisk data-autofocus {...form.getInputProps('name')} />
          <TextInput label="Контакт" placeholder="Телефон або Telegram" {...form.getInputProps('contact')} />
          <TextInput
            label="Ставка за урок, грн"
            withAsterisk
            inputMode="decimal"
            description={student ? 'Ціни вже створених уроків не зміняться.' : undefined}
            {...form.getInputProps('rate')}
          />
          <NumberInput
            label="Тривалість уроку, хв"
            min={1}
            allowDecimal={false}
            {...form.getInputProps('duration')}
          />
          <Textarea label="Нотатка" autosize minRows={2} {...form.getInputProps('note')} />
          {failed && <Alert color="red">Не вдалося зберегти. Спробуйте ще раз.</Alert>}
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Скасувати
            </Button>
            <Button type="submit" loading={saving}>
              Зберегти
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
