import { Alert, Button, Group, Loader, Paper, Stack, Switch, Text, Title, UnstyledButton } from '@mantine/core';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStudents } from '../data/students';
import { formatMoney } from '../domain/money';
import { priceFor } from '../domain/pricing';
import { StudentForm } from './StudentForm';

export function StudentsPage() {
  const { data, failed } = useStudents();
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
      {!students && !failed && <Loader aria-label="Завантаження" />}
      {students?.length === 0 && (
        <Text c="dimmed">{showArchived ? 'Архів порожній.' : 'Ще немає жодного учня.'}</Text>
      )}
      {students?.map((student) => (
        <UnstyledButton key={student.id} component={Link} to={`/students/${student.id}`}>
          <Paper withBorder p="sm">
            <Group justify="space-between" wrap="nowrap">
              <div>
                <Text fw={500}>{student.name}</Text>
                <Text size="sm" c="dimmed">
                  {student.contact}
                </Text>
              </div>
              <Text size="sm" style={{ whiteSpace: 'nowrap' }}>
                {formatMoney(priceFor(student.pricing), student.currency)}
              </Text>
            </Group>
          </Paper>
        </UnstyledButton>
      ))}

      {adding && <StudentForm onClose={() => setAdding(false)} />}
    </Stack>
  );
}
