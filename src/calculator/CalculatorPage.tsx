import { Alert, Anchor, Button, Group, Loader, Paper, SimpleGrid, Stack, Text, TextInput, Title } from '@mantine/core';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { downloadBackup } from '../data/backup';
import { useAllMoney } from '../data/money';
import { useStudents } from '../data/students';
import { chargesForStudent } from '../domain/charges';
import { kyivDate, monthPeriod } from '../domain/dates';
import { buildLedger } from '../domain/ledger';
import { formatMoney } from '../domain/money';
import { dueForPeriod, earnedInPeriod, type Due } from '../domain/period';
import { horizonDate } from '../domain/schedule';
import type { Lesson, Payment, Student } from '../domain/types';

export function CalculatorPage() {
  const today = kyivDate(new Date());
  const [period, setPeriod] = useState(() => monthPeriod(today));
  const students = useStudents();
  const { lessons, payments } = useAllMoney();
  const failed = students.failed || lessons.failed || payments.failed;
  const valid = period.from && period.to && period.from <= period.to;

  return (
    <Stack maw={640}>
      <Title order={2}>Калькулятор</Title>
      <Group grow>
        <TextInput
          type="date"
          label="З"
          value={period.from}
          onChange={(e) => setPeriod({ ...period, from: e.currentTarget.value })}
        />
        <TextInput
          type="date"
          label="По"
          value={period.to}
          onChange={(e) => setPeriod({ ...period, to: e.currentTarget.value })}
        />
      </Group>
      <Group gap="xs">
        <Button variant="default" size="xs" onClick={() => setPeriod(monthPeriod(today))}>
          Цей місяць
        </Button>
        <Button variant="default" size="xs" onClick={() => setPeriod(monthPeriod(today, -1))}>
          Минулий місяць
        </Button>
        <Button variant="default" size="xs" onClick={() => setPeriod(monthPeriod(today, 1))}>
          Наступний місяць
        </Button>
      </Group>

      {failed && <Alert color="red">Не вдалося завантажити дані.</Alert>}
      {!valid && <Alert color="orange">Вкажіть коректний період.</Alert>}
      {period.to > horizonDate(today) && (
        <Alert color="orange">
          Уроки серій створені приблизно на 3 місяці наперед, тому подальші в суму не входять.
        </Alert>
      )}

      {!failed &&
        (students.data && lessons.data && payments.data ? (
          valid && (
            <Results
              students={students.data}
              lessons={lessons.data}
              payments={payments.data}
              period={period}
            />
          )
        ) : (
          <Loader aria-label="Завантаження" />
        ))}

      <Backup />
    </Stack>
  );
}

interface ResultsProps {
  students: Student[];
  lessons: Lesson[];
  payments: Payment[];
  period: { from: string; to: string };
}

function Results({ students, lessons, payments, period }: ResultsProps) {
  const sorted = [...students].sort((a, b) => a.name.localeCompare(b.name, 'uk'));
  const earnings = earnedInPeriod(lessons, payments, period);
  const due = sorted
    .map((student) => {
      const ledger = buildLedger(
        chargesForStudent(lessons, student.id),
        payments.filter((p) => p.studentId === student.id),
      );
      return { student, due: dueForPeriod(ledger, lessons, student.id, period) };
    })
    .filter((row) => row.due.total > 0);
  const earned = sorted.filter((s) => earnings.earnedByStudent[s.id]);

  return (
    <>
      <Title order={3}>Зароблено</Title>
      <SimpleGrid cols={2} spacing="xs">
        <Total label="Проведені уроки" value={earnings.earned} />
        <Total label="Отримано платежів" value={earnings.received} />
      </SimpleGrid>
      {earned.map((student) => (
        <Group key={student.id} justify="space-between">
          <Text>{student.name}</Text>
          <Text>{formatMoney(earnings.earnedByStudent[student.id]!)}</Text>
        </Group>
      ))}

      <Title order={3}>До сплати</Title>
      <Total label="Разом" value={due.reduce((sum, row) => sum + row.due.total, 0)} />
      {due.length === 0 && <Text c="dimmed">За цей період платити нікому не потрібно.</Text>}
      {due.map((row) => (
        <DueCard key={row.student.id} student={row.student} due={row.due} />
      ))}
    </>
  );
}

function DueCard({ student, due }: { student: Student; due: Due }) {
  const rows: [string, number][] = [
    ['Борг до періоду', due.debtBefore],
    ['Неоплачені проведені', due.unpaidInPeriod],
    ['Заплановані', due.plannedInPeriod],
    ['Вільні кошти', -due.freeCredit],
  ];
  return (
    <Paper withBorder p="sm">
      <Group justify="space-between">
        <Anchor component={Link} to={`/students/${student.id}`} fw={500}>
          {student.name}
        </Anchor>
        <Text fw={700}>{formatMoney(due.total)}</Text>
      </Group>
      {rows
        .filter(([, amount]) => amount !== 0)
        .map(([label, amount]) => (
          <Group key={label} justify="space-between">
            <Text size="sm" c="dimmed">
              {label}
            </Text>
            <Text size="sm" c="dimmed">
              {formatMoney(amount)}
            </Text>
          </Group>
        ))}
    </Paper>
  );
}

function Total({ label, value }: { label: string; value: number }) {
  return (
    <Paper withBorder p="xs">
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text fw={700}>{formatMoney(value)}</Text>
    </Paper>
  );
}

function Backup() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function download() {
    setBusy(true);
    setFailed(false);
    try {
      await downloadBackup();
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
    setBusy(false);
  }

  return (
    <Stack gap="xs" mt="lg">
      <Title order={3}>Резервна копія</Title>
      <Text size="sm" c="dimmed">
        Усі учні, уроки та платежі одним файлом. Зберігайте його в надійному місці.
      </Text>
      <Button variant="default" onClick={download} loading={busy} w="fit-content">
        Експорт у JSON
      </Button>
      {failed && <Alert color="red">Не вдалося зробити копію. Перевірте з’єднання.</Alert>}
    </Stack>
  );
}
