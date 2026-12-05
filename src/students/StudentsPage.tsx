import { Alert, Button, Group, Loader, Paper, Stack, Switch, Text, Title, UnstyledButton } from '@mantine/core';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAllMoney } from '../data/money';
import { useStudents } from '../data/students';
import { chargesForStudent } from '../domain/charges';
import { kyivDate } from '../domain/dates';
import { buildLedger } from '../domain/ledger';
import { formatMoney } from '../domain/money';
import { nextLesson } from '../domain/nextLesson';
import { priceFor } from '../domain/pricing';
import type { Lesson, Payment, Student } from '../domain/types';
import { formatDateTime } from '../lib/format';
import { kyivTime } from '../schedule/lessonForm';
import { StudentForm } from './StudentForm';

export function StudentsPage() {
  const { data, failed } = useStudents();
  const { lessons, payments } = useAllMoney();
  const [showArchived, setShowArchived] = useState(false);
  const [adding, setAdding] = useState(false);

  const students = data
    ?.filter((student) => student.archived === showArchived)
    .sort((a, b) => a.name.localeCompare(b.name, 'uk'));

  return (
    <Stack maw={640}>
      <Group justify="space-between">
        <Title order={2}>Учні</Title>
        <Button onClick={() => setAdding(true)}>Додати учня</Button>
      </Group>
      <Switch
        label="Показати архів"
        checked={showArchived}
        onChange={(event) => setShowArchived(event.currentTarget.checked)}
      />

      {failed && <Alert color="red">Не вдалося завантажити учнів.</Alert>}
      {(lessons.failed || payments.failed) && (
        <Alert color="red">Не вдалося завантажити баланси та уроки.</Alert>
      )}
      {!students && !failed && <Loader aria-label="Завантаження" />}
      {students?.length === 0 && (
        <Text c="dimmed">{showArchived ? 'Архів порожній.' : 'Ще немає жодного учня.'}</Text>
      )}
      {students?.map((student) => (
        <StudentCard
          key={student.id}
          student={student}
          lessons={lessons.data}
          payments={payments.data}
        />
      ))}

      {adding && <StudentForm onClose={() => setAdding(false)} />}
    </Stack>
  );
}

interface CardProps {
  student: Student;
  /** null, поки дані ще не завантажені. */
  lessons: Lesson[] | null;
  payments: Payment[] | null;
}

function StudentCard({ student, lessons, payments }: CardProps) {
  const money = (amount: number) => formatMoney(amount, student.currency);
  const balance =
    lessons && payments
      ? buildLedger(
          chargesForStudent(lessons, student.id),
          payments.filter((p) => p.studentId === student.id),
        ).balance
      : null;
  const next = lessons && nextLesson(lessons, student.id, new Date());

  return (
    <UnstyledButton component={Link} to={`/students/${student.id}`}>
      <Paper withBorder p="sm">
        <Group justify="space-between" wrap="nowrap" align="flex-start">
          <div style={{ minWidth: 0 }}>
            <Text fw={500}>{student.name}</Text>
            <Text size="sm" c="dimmed">
              {student.contact}
            </Text>
          </div>
          <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
            <Text size="xs" c="dimmed">
              Баланс
            </Text>
            <Text
              fw={600}
              c={balance === null || balance === 0 ? undefined : balance < 0 ? 'red' : 'green'}
            >
              {balance === null ? '…' : money(balance)}
            </Text>
          </div>
        </Group>
        <Group justify="space-between" mt="xs" gap="xs">
          <Text size="sm">{money(priceFor(student.pricing))} за урок</Text>
          <Text size="sm" c="dimmed">
            {!lessons
              ? '…'
              : next
                ? `Наступний урок: ${formatDateTime(kyivDate(next.startAt), kyivTime(next.startAt))}`
                : 'Уроків не заплановано'}
          </Text>
        </Group>
      </Paper>
    </UnstyledButton>
  );
}
