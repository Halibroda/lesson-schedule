import { Alert, Anchor, Badge, Box, Button, Divider, Group, Paper, SimpleGrid, Skeleton, Stack, Text, Title } from '@mantine/core';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatedMoney } from '../components/AnimatedMoney';
import { Section } from '../components/Section';
import { toast } from '../lib/toast';
import { ImpactDialog, type Confirmation } from '../components/ImpactDialog';
import { deletePayment } from '../data/payments';
import { updateStudent, useStudentLessons, useStudentPayments, useStudents } from '../data/students';
import { changeImpacts } from '../domain/change';
import { chargesForStudent } from '../domain/charges';
import { kyivDate } from '../domain/dates';
import { buildLedger } from '../domain/ledger';
import { formatMoney } from '../domain/money';
import { priceFor } from '../domain/pricing';
import type { Student } from '../domain/types';
import { formatDate } from '../lib/format';
import { PaymentModal } from '../payments/PaymentModal';
import { PeriodCost } from './PeriodCost';
import { PriceChangeModal } from './PriceChangeModal';
import { billingLessons } from '../domain/visible';
import { StudentForm } from './StudentForm';

export function StudentPage() {
  const { id = '' } = useParams();
  const students = useStudents();
  const lessons = useStudentLessons(id);
  const payments = useStudentPayments(id);
  const [editing, setEditing] = useState(false);
  const [dialog, setDialog] = useState<'payment' | 'price' | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const ledger = useMemo(
    () =>
      lessons.data && payments.data
        ? buildLedger(chargesForStudent(lessons.data, id), payments.data)
        : null,
    [lessons.data, payments.data, id],
  );

  if (students.failed || lessons.failed || payments.failed) {
    return <Alert color="red">Could not load student data.</Alert>;
  }
  if (!students.data) {
    return (
      <Stack maw={640} mx="auto" aria-label="Loading">
        <Skeleton h={36} w="50%" />
        <Skeleton h={90} />
        <Skeleton h={200} />
      </Stack>
    );
  }

  const student = students.data.find((item) => item.id === id);
  if (!student) return <Text>Student not found.</Text>;

  const money = (amount: number) => formatMoney(amount, student.currency);
  const lessonDate = new Map(
    ledger?.charges.map((c) => [c.lessonId, formatDate(kyivDate(c.startAt))]),
  );

  async function run(action: () => Promise<void>, message: string, done?: string) {
    setFailure(null);
    try {
      await action();
      if (done) toast(done);
    } catch (error) {
      console.error(error);
      setFailure(message);
    }
  }

  const toggleArchive = () =>
    run(
      () => updateStudent(id, { archived: !student.archived }),
      'Could not update the archive.',
      student.archived
        ? `${student.name} is back from the archive`
        : `${student.name} moved to the archive`,
    );

  function askDeletePayment(paymentId: string, label: string) {
    setConfirmation({
      title: 'Delete payment?',
      message: label,
      impacts: changeImpacts(
        [{ studentId: id, lessons: lessons.data!, payments: payments.data! }],
        { deletePaymentId: paymentId },
      ),
      action: () =>
        void run(() => deletePayment(paymentId), 'Could not delete the payment.', 'Payment deleted'),
    });
  }

  return (
    <Stack maw={640} mx="auto">
      <Anchor component={Link} to="/students" size="sm">
        ← All students
      </Anchor>
      <Group justify="space-between">
        <Group>
          <Title order={2}>{student.name}</Title>
          {student.archived && <Badge color="gray">Archived</Badge>}
        </Group>
        <Group>
          <Button variant="default" onClick={() => setEditing(true)}>
            Edit
          </Button>
          <Button variant="subtle" onClick={toggleArchive}>
            {student.archived ? 'Restore from archive' : 'Archive'}
          </Button>
        </Group>
      </Group>
      {failure && <Alert color="red">{failure}</Alert>}
      <Group>
        <Button onClick={() => setDialog('payment')}>Add payment</Button>
        <Button variant="default" onClick={() => setDialog('price')}>
          New price from date
        </Button>
      </Group>

      <Section title="Profile">
        {student.contact && <Text>{student.contact}</Text>}
        <Text size="sm" c="dimmed">
          {money(priceFor(student.pricing))} per lesson, {student.defaultDurationMin} min
        </Text>
        {student.note && <Text style={{ whiteSpace: 'pre-wrap' }}>{student.note}</Text>}
      </Section>

      {!ledger ? (
        <Skeleton h={200} aria-label="Loading" />
      ) : (
        <>
          <Section title="Balance">
            <SimpleGrid cols={3} spacing="xs">
              <Stat label="Balance" amount={ledger.balance} currency={student.currency} color={ledger.balance < 0 ? 'red' : undefined} />
              <Stat label="Free credit" amount={ledger.freeCredit} currency={student.currency} />
              <Stat label="Lesson debt" amount={ledger.debt} currency={student.currency} color={ledger.debt > 0 ? 'red' : undefined} />
            </SimpleGrid>
          </Section>

          <PeriodCost studentId={id} lessons={billingLessons(lessons.data!, student)} ledger={ledger} money={money} />

          <Section title="Lesson charges">
            {ledger.charges.length === 0 && <Text c="dimmed">No charges yet.</Text>}
            {[...ledger.charges].reverse().map((charge, index) => (
              <Box key={charge.lessonId}>
                {index > 0 && <Divider my={8} />}
                <Group justify="space-between">
                  <Text>{lessonDate.get(charge.lessonId)}</Text>
                  <Group gap="xs">
                    <Text>{money(charge.amountMinor)}</Text>
                    <Badge color={charge.paid ? 'green' : 'red'} variant="light">
                      {charge.paid ? 'Paid' : 'Unpaid'}
                    </Badge>
                  </Group>
                </Group>
              </Box>
            ))}
          </Section>

          <Section title="Payments">
            {ledger.payments.length === 0 && <Text c="dimmed">No payments yet.</Text>}
            {[...ledger.payments].reverse().map((payment, index) => (
              <Box key={payment.id}>
                {index > 0 && <Divider my={8} />}
                <Group justify="space-between">
                  <Text>{formatDate(payment.paidOn)}</Text>
                  <Text fw={500}>{money(payment.amountMinor)}</Text>
                </Group>
                <Text size="sm" c="dimmed">
                  {payment.covers.length === 0
                    ? 'Still on balance'
                    : `Lessons: ${payment.covers
                        .map((c) => `${lessonDate.get(c.lessonId)} (${money(c.amountMinor)})`)
                        .join(', ')}`}
                </Text>
                {payment.note && <Text size="sm">{payment.note}</Text>}
                <Button
                  variant="subtle"
                  color="red"
                  size="compact-sm"
                  mt={4}
                  onClick={() =>
                    askDeletePayment(
                      payment.id,
                      `${formatDate(payment.paidOn)}, ${money(payment.amountMinor)}`,
                    )
                  }
                >
                  Delete
                </Button>
              </Box>
            ))}
          </Section>
        </>
      )}

      {editing && <StudentForm student={student} onClose={() => setEditing(false)} />}
      {dialog === 'payment' && (
        <PaymentModal studentId={id} studentName={student.name} onClose={() => setDialog(null)} />
      )}
      {dialog === 'price' && (
        <PriceChangeModal student={student} onClose={() => setDialog(null)} />
      )}
      {confirmation && (
        <ImpactDialog
          confirmation={confirmation}
          nameOf={() => student.name}
          onClose={() => setConfirmation(null)}
        />
      )}
    </Stack>
  );
}

function Stat({
  label,
  amount,
  currency,
  color,
}: {
  label: string;
  amount: number;
  currency: Student['currency'];
  color?: string;
}) {
  return (
    <Paper bg="var(--app-head-cell-bg)" p="xs">
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text fw={600} c={color}>
        <AnimatedMoney amount={amount} currency={currency} />
      </Text>
    </Paper>
  );
}
