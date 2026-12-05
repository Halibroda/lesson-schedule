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
import { formatShortDateTime } from '../lib/format';
import { kyivTime } from '../schedule/lessonForm';
import { StudentForm } from './StudentForm';

export function StudentsPage() {
  const { data, failed } = useStudents();
  const { lessons, payments } = useAllMoney();
  const [showArchived, setShowArchived] = useState(false);
  const [adding, setAdding] = useState(false);

  const students = data
    ?.filter((student) => student.archived === showArchived)
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));

  return (
    <Stack maw={960}>
      <Group justify="space-between">
        <Title order={2}>Students</Title>
        <Button onClick={() => setAdding(true)}>Add student</Button>
      </Group>
      <Switch
        label="Show archive"
        checked={showArchived}
        onChange={(event) => setShowArchived(event.currentTarget.checked)}
      />

      {failed && <Alert color="red">Could not load students.</Alert>}
      {(lessons.failed || payments.failed) && (
        <Alert color="red">Could not load balances and lessons.</Alert>
      )}
      {!students && !failed && <Loader aria-label="Loading" />}
      {students?.length === 0 && (
        <Text c="dimmed">{showArchived ? 'The archive is empty.' : 'No students yet.'}</Text>
      )}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
          gap: 'var(--mantine-spacing-sm)',
        }}
      >
        {students?.map((student) => (
          <StudentCard
            key={student.id}
            student={student}
            lessons={lessons.data}
            payments={payments.data}
          />
        ))}
      </div>

      {adding && <StudentForm onClose={() => setAdding(false)} />}
    </Stack>
  );
}

interface CardProps {
  student: Student;
  /** null while data is still loading. */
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
    <UnstyledButton component={Link} to={`/students/${student.id}`} h="100%">
      <Paper withBorder p="sm" h="100%">
        <Stack gap={4} h="100%">
          <div>
            <Text fw={500} truncate>
              {student.name}
            </Text>
            {/* An empty line keeps tiles aligned when there is no contact. */}
            <Text size="xs" c="dimmed" truncate>
              {student.contact || '\u00a0'}
            </Text>
          </div>
          <Text
            fw={700}
            size="lg"
            aria-label="Balance"
            c={balance === null || balance === 0 ? undefined : balance < 0 ? 'red' : 'green'}
          >
            {balance === null ? '…' : money(balance)}
          </Text>
          <Text size="xs">{money(priceFor(student.pricing))} per lesson</Text>
          <Text size="xs" c="dimmed">
            {!lessons
              ? '…'
              : next
                ? `Next: ${formatShortDateTime(kyivDate(next.startAt), kyivTime(next.startAt))}`
                : 'No lessons planned'}
          </Text>
        </Stack>
      </Paper>
    </UnstyledButton>
  );
}
